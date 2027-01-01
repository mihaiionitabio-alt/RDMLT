/* SPDX-License-Identifier: GPL-3.0-only
 * Replay the native instrument's inputs and acquired time slices. Only the
 * engine interprets an action, advances the virtual plant or derives results.
 * Imported runs remain on disk. A matching original is required on replay.
 */
window.MissyR2Recovery=async function (engine,canvas) {
  'use strict';
  const store=MissyCheckpoint.open('r2','v1',{checkReplay:true});
  // The decoder changed, but this build's Wasm and replay inputs are unchanged.
  // A fresh native build omits the compatibility ID and uses its own hash.
  const build=window.R2_FORTRAN_BUILD_INFO?.replaySha256 ?? window.R2_FORTRAN_BUILD_INFO?.generatedSha256;
  const originals={}, steps=[];
  const ptr=engine._malloc(80);
  const info=document.createElement('output');
  info.id='r2-recovery-status'; info.setAttribute('role','status');
  info.style.cssText='position:fixed;left:1rem;bottom:1rem;max-width:80vw;padding:.5rem 1rem;background:#231a2d;color:white;border:1px solid #d5a5df;border-radius:.5rem;z-index:8';
  info.hidden=true; document.body.append(info);
  const announce=text=>{info.hidden=!text;info.textContent=text;};
  const state=()=>{engine._native_status(ptr);return Array.from(engine.HEAP32.subarray(ptr/4,ptr/4+12));};
  const readProfile=()=>{const p=engine._native_settings_data(),n=engine._native_settings_size();
    return new TextDecoder().decode(engine.HEAPU8.subarray(p,p+n));};
  const hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
  const when=()=>Date.now();
  let stamp=null, saved=null, replaying=false, initialized=false, active=false, busy=false;
  let failure='',lastSave=0,lastCycle=-1,emptyTicks=0, generation=0, checkpointTail=Promise.resolve(), hashTail=Promise.resolve();
  let geometry=null, embedded=false, clockCalls=0, successfulWrites=0;
  let replayTouched=false;
  engine.simulationClock=()=>{clockCalls++;return stamp??Date.now();};
  function failed(e){failure=String(e?.message||e);announce('R2 recovery · '+failure);}
  try{saved=await store.load();}catch(e){
    if(String(e?.message).includes('damaged or from a different version'))saved={invalid:true};
    else failed(e);
  }
  function append(item){steps.push(item);}
  function initialize(){
    if(initialized||saved||failure||replaying||state()[0]<0)return;
    initialized=true;
    append(['base',readProfile(),embedded,geometry,engine._native_console_location()]);
  }
  function recordState(status){
    const cycle=status[3], live=status[5]===1 || status[6]>0;
    if(live){emptyTicks=0;active=true;}
    if(!live||failure)return;
    const now=performance.now();
    if(busy||now-lastSave<1000&&lastCycle===cycle)return;
    // Freeze the input boundary synchronously. Hashes of accepted imports can
    // finish asynchronously without advancing this committed point.
    const copy=steps.slice(), gen=generation;
    busy=true;lastSave=now;lastCycle=cycle;
    checkpointTail=checkpointTail.then(async()=>{
      await hashTail;if(gen!==generation)return;
      await store.save({format:1,build,steps:copy,state:status});
      successfulWrites++;
    }).catch(failed).finally(()=>{busy=false;});
  }
  function endIfFiled(s){
    if(!active||s[5]||s[6])return;
    if(++emptyTicks<2)return; // A selected scenario queue can start on the next tick.
    active=false;generation++;lastCycle=-1;
    checkpointTail=checkpointTail.then(()=>store.clear()).catch(failed);
  }
  function wrap(name,handler){
    const original=engine[name];originals[name]=original;
    engine[name]=(...args)=>handler(original,args);
  }
  function clocked(original,args,time=null){
    stamp=time??when();clockCalls=0;
    try{return original(...args);}finally{stamp=null;}
  }
  wrap('_native_tick',(orig,args)=>{
    if(saved && !replaying && state()[0]<0)originals._native_console_view(1);
    const before=state(),wall=when();
    if((saved||replaying)&&before[0]>=0)return 0;
    initialize();
    const result=clocked(orig,args,wall),after=state();
    if(initialized && (before[5]||before[6]||active||after[5]||after[6])){
      append(clockCalls?['t',args[0],wall]:['t',args[0]]);
      recordState(after);endIfFiled(after);
    }
    initialize();return result;
  });
  let dragging=false;
  wrap('_native_event',(orig,args)=>{
    const [kind,x,y,value]=args;
    if(kind===5)geometry=[x,y];
    if(replaying || saved&&kind!==5&&kind!==7)return;
    initialize();const wall=when(),was=initialized;
    const before=kind===9?state():null;
    const numericEdit=kind===4&&engine._native_editing()!==0;
    const result=clocked(orig,args,wall);
    if(was && kind===9){
      // Record only the action the Fortran command interpreter accepted.
      // Discard the dictated characters, including unknown words.
      const after=state();
      if(before[5]!==after[5])append(['voice',after[5]?'start':'stop',wall]);
      else if(before[0]!==after[0]||before[2]!==after[2]){
        originals._native_route(0,ptr);append(['r',Array.from(engine.HEAP32.subarray(ptr/4,ptr/4+16))]);
      }
      recordState(after);
    }else if(was && ![7,8,9,10].includes(kind) && (kind!==2||dragging)){
      const keyAllowed=kind!==4||[8,13,27,32,37,39,112,191].includes(value)||numericEdit&&/^[0-9+.,Ee-]$/.test(String.fromCharCode(x));
      if(keyAllowed){
        const item=['e',kind,x,y,value];if(clockCalls)item.push(wall);append(item);
        recordState(state());
      }
    }
    if(kind===1||kind===3)dragging=kind===1;
    initialize();return result;
  });
  wrap('_native_console_view',(orig,args)=>{
    if(replaying)return 0;
    const was=initialized,result=orig(...args);
    if(result===1 && was && !saved&&!replaying)append(['v',args[0]]);
    initialize();return result;
  });
  wrap('_native_route',(orig,args)=>{
    if(replaying&&args[0]===1)return;
    if(args[0]===2)embedded=true;
    const result=orig(...args);
    if(args[0]===1&&initialized&&!saved&&!replaying)append(['r',Array.from(engine.HEAP32.subarray(args[1]/4,args[1]/4+16))]);
    return result;
  });
  for(const name of ['_native_restore_settings','_native_file','_native_import_run']){
    wrap(name,(original,args)=>{
      if(saved||replaying)return 0;
      initialize();
      const out=original(...args);
      if(!initialized)return out;
      if(name==='_native_import_run' && out===1){
        const body=engine.HEAPU8.slice(args[0],args[0]+args[1]), item=['i','',body.length];
        append(item);hashTail=hashTail.then(async()=>{item[1]=await hash(body);}).catch(failed);
      }else if(name==='_native_restore_settings'?out===1:name==='_native_file'&&engine._native_import_status()===0){
        append(['p',readProfile()]);
      }
      return out;
    });
  }
  function writeInput(name,bytes){
    const addr=engine._malloc(bytes.length);
    if(!addr)throw Error('Insufficient memory to replay the saved input.');
    try{engine.HEAPU8.set(bytes,addr);return originals[name](addr,bytes.length);}finally{engine._free(addr);}
  }
  const writeProfile=json=>{if(writeInput('_native_restore_settings',new TextEncoder().encode(json))!==1)throw Error('Saved profile could not be restored.');};
  async function originalFiles(records){
    const required=new Set(records.filter(r=>r[0]==='i').map(r=>r[1])),found=new Map();
    if(!required.size)return found;
    return new Promise((resolve,reject)=>{
      const dialog=document.createElement('dialog'),title=document.createElement('h2'),label=document.createElement('label');
      title.textContent='Reconnect imported R2 runs'; label.textContent='Choose the original run files. Only matching files are used. ';
      const input=document.createElement('input');input.type='file';input.multiple=true;label.append(input);
      const note=document.createElement('p');note.setAttribute('role','status');
      const cancel=document.createElement('button');cancel.textContent='Cancel';
      const finish=()=>{dialog.close();dialog.remove();};
      cancel.onclick=()=>{finish();reject(Error('Original files are needed. Reopen R2 to resume.'));};
      dialog.oncancel=e=>{e.preventDefault();cancel.click();};
      input.onchange=async()=>{try{
        for(const file of input.files){if(file.size>67108864)continue;const bytes=new Uint8Array(await file.arrayBuffer());
          const id=await hash(bytes);if(required.has(id))found.set(id,bytes);}
        note.textContent=found.size+' of '+required.size+' matched.';
        if(required.size===found.size){finish();resolve(found);}
      }catch(e){finish();reject(e);}};
      dialog.append(title,label,note,cancel);document.body.append(dialog);dialog.showModal();
    });
  }
  const nextTask=()=>new Promise(resolve=>setTimeout(resolve,0));
  async function replay(s){
    if(!MissyCheckpoint.validReplay('r2',s)||s.build!==build)throw Error('Unsupported R2 recovery record.');
    const files=await originalFiles(s.steps);
    replayTouched=true;
    if(originals._native_console_view(1)!==1)throw Error('Instrument startup has not finished.');
    let start=performance.now();
    for(let i=0;i<s.steps.length;i++){
      const r=s.steps[i];
      switch(r[0]){
        case 'base':
          if(r[2])originals._native_route(2,ptr);
          if(r[3])originals._native_event(5,r[3][0],r[3][1],0);
          writeProfile(r[1]);originals._native_console_view(r[4]||1);break;
        case 'voice':
          if(!['start','stop'].includes(r[1]))throw Error('Unknown saved voice action.');
          for(const ch of 'computer '+r[1]+' run')originals._native_event(8,0,0,ch.charCodeAt(0));
          clocked(originals._native_event,[9,0,0,0],r[2]);break;
        case 'e':clocked(originals._native_event,r.slice(1,5),r[5]);break;
        case 't':clocked(originals._native_tick,[r[1]],r[2]);break;
        case 'v':originals._native_console_view(r[1]);break;
        case 'r':engine.HEAP32.set(r[1],ptr/4);originals._native_route(1,ptr);break;
        case 'p':writeProfile(r[1]);break;
        case 'i':if(writeInput('_native_import_run',files.get(r[1]))!==1)throw Error('Original run import failed.');break;
        default:throw Error('Unknown saved instrument action.');
      }
      // Outputs from past commands must never reopen a download or a file picker.
      engine._native_request();
      if(performance.now()-start>40){announce('Restoring R2 · '+Math.floor(100*i/s.steps.length)+'%');await nextTask();start=performance.now();}
    }
    const restored=state();
    if(!restored.slice(1).every((v,i)=>v===s.state[i+1]))throw Error('Replay disagrees with the saved run state. The saved checkpoint was retained.');
    steps.length=0;for(const entry of s.steps)steps.push(entry);
    active=true;initialized=true;originals._native_console_view(11);append(['v',11]);
    return restored;
  }
  let offering=false,locked=false;
  async function offer(onRestored){
    if(!saved||offering||locked||state()[0]<0)return;
    offering=true;const original=saved;
    try{
      const answer=await store.offer('R2',Array.isArray(original.state)?'Resume the simulated acquisition at cycle '+original.state[3]+' with '+original.state[1]+' previously filed runs.':'The saved acquisition must be checked before use.');
      if(answer==='discard'){
        await store.clear();saved=null;failure='';announce('');
        if(replayTouched)location.reload();else initialize();
        return;
      }
      replaying=true;engine.simulationReplay=true;announce('Restoring R2 simulation…');
      const restored=await replay(original);saved=null;onRestored(restored);announce('');
    }catch(e){
      locked=true;failed(e);
      const retry=document.createElement('button');retry.type='button';retry.textContent='Review recovery options';
      retry.style.cssText='display:block;margin:.5em 0;min-height:44px';
      retry.onclick=()=>{if(replayTouched){location.reload();return;}locked=false;failure='';announce('');};
      info.append(retry);retry.focus();
    }
    finally{engine.simulationReplay=false;replaying=false;offering=false;}
  }
  return {offer,get replaying(){return replaying;},get waiting(){return !!saved||replaying;},get writes(){return successfulWrites;},
    get savedAt(){return store.savedAt;},get error(){return failure;}};
};
