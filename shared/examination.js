'use strict';
window.MissyExamination = function ({send, context, reveal, navigate, warn}) {
  const $ = id => document.getElementById(id);
  const modes = {inspect:'Inspect',distance:'Measure distance',angle:'Measure angle',pin:'Pin',section:'Section'};
  const instructions = {
    inspect:'',distance:'Select two points.',angle:'Select three points. The middle point is the vertex.',
    pin:'Select a point, then enter its note.',section:'Choose a plane and move it through the model.'
  };
  const labels = {solid:'Show',ghost:'Ghost',hidden:'Hide',solo:'Solo'};
  const ledgers = new Map();
  let retryHint='',state=null,panelOpen=false,sequence=0,pending=null,reopen=null,reopenTimer=0,awaitingRestore=null,partsKey='',marksKey='',modeKey='',annotationKey='',imported=null;
  function command(action,value,extra={}) {send({type:'shell-examine',action,value,...extra});}
  function supports(name){return state?.capabilities?.includes(name);}
  function requestSnapshot(){
    if(pending)return Promise.reject(new Error('A view capture is already in progress.'));
    const requestId=++sequence;
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{pending=null;reject(new Error('The model did not confirm the requested view.'));},3500);
      pending={requestId,resolve:value=>{clearTimeout(timer);pending=null;resolve(value);}};
      command('snapshot',null,{requestId});
    });
  }
  function text(id,value){if($(id).textContent!==value)$(id).textContent=value;}
  function showParts(){
    const parts=Array.isArray(state.parts)?state.parts:[];
    const signature=JSON.stringify(parts.map(p=>[p.id,p.name,p.parent]));
    if(signature!==partsKey){
      partsKey=signature;marksKey='';
      const frag=document.createDocumentFragment(),rows=new Map();
      for(const part of parts){
        const row=document.createElement('div'),label=document.createElement('label');
        label.append(document.createTextNode(part.name));
        const select=document.createElement('select');
        select.setAttribute('aria-label',part.name+' visibility');
        for(const [key,value] of Object.entries(labels))select.add(new Option(value,key));
        select.dataset.id=String(part.id);
        select.onchange=()=>command('visibility',{id:part.id,state:select.value});
        select.onkeydown=e=>{
          if(!['1','2','3','4'].includes(e.key))return;
          e.preventDefault();select.value=Object.keys(labels)[Number(e.key)-1];select.onchange();
        };
        const counter=document.createElement('span');counter.className='exam-count';counter.dataset.id=String(part.id);
        label.append(select,counter);row.append(label);
        rows.set(String(part.id),{row,count:0,children:null});
      }
      for(const part of parts){
        const item=rows.get(String(part.id)),parent=rows.get(String(part.parent));
        if(!parent || parent===item){frag.append(item.row);continue;}
        if(!parent.children){
          parent.children=document.createElement('details');
          const summary=document.createElement('summary');parent.children.append(summary);parent.row.append(parent.children);
        }
        parent.count++;parent.children.append(item.row);
      }
      for(const {children,count} of rows.values())if(children)children.firstElementChild.textContent=count+' nested parts';
      $('exam-parts').replaceChildren(frag);
    }
    const byId=new Map(parts.map(p=>[String(p.id),p])),counts=new Map();
    function count(items,kind){
      for(const item of items||[]){
        const touched=new Set();
        for(const pt of item.points||[item]){
          let k=String(pt.partId??pt.id);
          while(byId.has(k)&&!touched.has(k)){touched.add(k);k=String(byId.get(k).parent);}
        }
        for(const k of touched){const value=counts.get(k)||[0,0];value[kind]++;counts.set(k,value);}
      }
    }
    count(state.measurements,0);count(state.pins,1);
    const marks=JSON.stringify([parts.map(x=>x.state),Array.from(counts)]);
    if(marks===marksKey)return;
    marksKey=marks;
    for(const select of $('exam-parts').querySelectorAll('select')){
      const val=byId.get(select.dataset.id)?.state||'solid';
      if(select.value!==val)select.value=val;
    }
    for(const el of $('exam-parts').querySelectorAll('.exam-count')){
      const [m,p]=counts.get(el.dataset.id)||[0,0],out=[];
      if(m)out.push(m+' measurement'+(m===1?'':'s'));
      if(p)out.push(p+' pin'+(p===1?'':'s'));
      const label=out.join(', ');if(el.textContent!==label)el.textContent=label;
    }
  }
  // Old signed board reports can have duplicate ordinals after a deletion.
  // Leave their signed fields intact during verification and replay.
  function displayedPins(view){
    const pins=view.pins||[];
    if(!view.scene.startsWith('r2-board-'))return pins;
    return pins.map((pin,i)=>({...pin,label:'Pin '+(i+1)+' \u00b7 '+view.parts.find(part=>part.id===pin.id).name}));
  }
  function render(){
    $('exam-panel').hidden=!state || !panelOpen;
    $('exam-mode-label').hidden=!state || state.mode==='inspect';
    if(!state)return;
    const mode=modes[state.mode]?state.mode:'inspect';
    text('exam-mode-label',!panelOpen&&retryHint?modes[mode]+' - '+retryHint:modes[mode]);
    if(!panelOpen)return;
    const enabled=Object.keys(modes).filter(k=>k==='inspect'||supports(k)||(k==='section'&&supports('plane')));
    const signature=enabled.join(',');
    if(signature!==modeKey){modeKey=signature;$('exam-mode').replaceChildren(...enabled.map(k=>new Option(modes[k],k)));}
    $('exam-mode').value=mode;
    const hint=state.scene==='9PKV' && mode==='distance'
      ? 'Select two points. Rotate to separate overlapping crosshairs.'
      : instructions[mode];
    const draft=state.measurements?.at(-1);
    const angleDraft=state.scene==='9PKV' && mode==='angle' && draft?.type==='angle' && !draft.complete;
    text('exam-instruction',angleDraft
      ? (draft.points.length===1?'Select the vertex.':'Select the third point to complete the angle.')
      : retryHint||state.pendingLabel||hint);
    $('exam-plane-label').hidden=mode!=='section'||!supports('plane');
    $('exam-offset-label').hidden=mode!=='section'||!supports('offset');
    $('exam-explode-label').hidden=!supports('explode');
    $('exam-plane').value=state.plane||'off';
    $('exam-offset').value=Number(state.offset)||0;
    $('exam-explode').value=Number(state.explode)||0;
    $('exam-tree').hidden=!supports('visibility') || !state.parts?.length;
    if(!$('exam-tree').hidden&&$('exam-tree').open)showParts();
    const measurements=state.measurements||[], pins=displayedPins(state);
    const readout=(entry,index)=>{
      const board=state.boardMeasurementReferences?.[index];
      if(board && index<measurements.length){
        const names=board.endpoints.map(point=>point.partName+(point.role==='vertex'?' (vertex)':''));
        const value=entry.type==='distance'?entry.label.replace('model units','assembled model units'):entry.label;
        return value+' — '+names.join(' → ');
      }
      const refs=state.pointReferences?.[entry.entry];
      if(!refs?.length)return entry.label;
      const endpoints=refs.map((ref,i)=>{
        const position=ref.position==='deposited-ca-center'?'deposited C\u03b1 centre':'rendered surface';
        return ref.chain+' '+ref.authorResidue+' ('+position+(entry.vertexIndex===i?', vertex':'')+')';
      });
      return entry.label+' \u2014 '+endpoints.join(' \u2192 ');
    };
    text('exam-values',[...measurements,...pins].map(readout).filter(Boolean).join(' \u00b7 '));
    const items=[...measurements.map((entry,i)=>['measurement',i,entry.label]),...pins.map((entry,i)=>['pin',i,entry.label])];
    const key=JSON.stringify(items);
    if(key!==annotationKey){
      annotationKey=key;
      const choice=$('exam-item');
      choice.replaceChildren(...items.map(([kind,i,label])=>new Option(label||kind+' '+(i+1),kind+'/'+i)));
      choice.selectedIndex=items.length-1;
    }
    $('exam-item-label').hidden=!items.length;
    $('exam-delete').hidden=!items.length||!supports('delete');
    const [kind,index]=$('exam-item').value.split('/');
    $('exam-note-label').hidden=kind!=='pin';
    if(document.activeElement!==$('exam-note'))$('exam-note').value=pins[index]?.note||'';
    $('exam-clear').hidden=!(pins.length||measurements.length)||!supports('clear');
  }
  function reset(){
    state=null;panelOpen=false;partsKey='';marksKey='';modeKey='';annotationKey='';
    $('exam-tree').open=false;text('exam-report-status','');
    $('exam-saved-label').hidden=!imported || imported.length<2;
    render();
  }
  function receive(msg){
    const value=msg.state;
    if(value==null){reset();return;}
    if(typeof value.scene!=='string'||!Array.isArray(value.capabilities))return;
    if(state && state.scene!==value.scene)reset();
    state=value;
    retryHint=typeof msg.retry==='string'?msg.retry:'';
    if(awaitingRestore && msg.requestId===awaitingRestore.id){
      const original=awaitingRestore.event.state;
      const fields=['mode','plane','offset','explode','parts','measurements','pins','camera','visibilityOverrides','pending','selected','pointReferences','coordinateFrame','boardMeasurementReferences'];
      // CATRINA ABI v1 word two counts scene edits, including the restore itself.
      const nativeEqual=!original.nativeRecord || (original.nativeRecord[0]===value.nativeRecord?.[0] &&
        sameView(original.nativeRecord.slice(2),value.nativeRecord.slice(2)));
      // Compare legacy signed figures in their original representation. Native
      // coordinates and the original first-leg length must still match exactly
      // within the same numerical tolerance as a current report.
      let replay=value;
      if(original.scene==='9PKV' && original.measurements?.length &&
          original.measurements.every(m=>!Object.hasOwn(m,'type'))){
        replay={...value,measurements:value.measurements.map(m=>({
          entry:m.entry,label:m.label,points:m.points,value:m.firstLegAngstrom??m.value
        }))};
      }
      const matches=nativeEqual&&fields.every(key=>original[key]===undefined || sameView(original[key],replay[key]));
      message(matches?'Reopened verified view '+(awaitingRestore.index+1)+'.':'The renderer returned a different view. Check the figure before using it.');
      clearTimeout(reopenTimer);awaitingRestore=null;
    }
    if(pending && msg.requestId===pending.requestId)pending.resolve(structuredClone(value));
    render();
    applyReopen();
  }
  function toggle(){
    if(!state)return false;
    panelOpen=!panelOpen;render();reveal();return true;
  }
  function escape(){
    if(!state)return false;
    if(state.mode!=='inspect'){command('mode','inspect');reveal();return true;}
    if(panelOpen){panelOpen=false;render();$('scene-controls').focus();return true;}
    return false;
  }
  function shortcut(e){
    if(!state || e.ctrlKey || e.altKey || e.metaKey || e.repeat ||
       e.target?.closest?.('input,textarea,select,button,[contenteditable=true]') || document.querySelector('dialog[open]'))return false;
    const mode={m:'distance',p:'pin',s:'section'}[e.key.toLowerCase()];
    if(!mode || (!supports(mode) && !(mode==='section'&&supports('plane'))))return false;
    panelOpen=true;command('mode',mode);render();reveal();return true;
  }
  $('exam-tree').ontoggle=()=>{if(state&&panelOpen&&$('exam-tree').open)showParts();};
  $('exam-mode').onchange=e=>command('mode',e.target.value);
  $('exam-plane').onchange=e=>command('plane',e.target.value);
  for(const name of ['offset','explode'])$('exam-'+name).oninput=e=>command(name,Number(e.target.value));
  $('exam-item').onchange=render;
  $('exam-delete').onclick=()=>{
    const [kind,i]=$('exam-item').value.split('/');
    if(kind && i!==undefined)command('delete',{kind,index:Number(i)});
  };
  $('exam-note').onchange=e=>{
    const [kind,i]=$('exam-item').value.split('/');
    if(kind==='pin')command('pin-note',{index:Number(i),note:e.target.value});
  };
  $('exam-clear').onclick=()=>command('clear');
  const message=value=>text('exam-report-status',value);
  function serialise_view(snapshot,where){
    // Part names, ancestry and tool availability are supplied by the hashed renderer.
    const {parts,capabilities,canUndo,...saved}=snapshot;
    if(snapshot.scene.startsWith('r2-board-'))saved.pins=displayedPins(snapshot);
    saved.partVisibility=(parts||[]).filter(p=>p.state&&p.state!=='solid').map(p=>[p.id,p.state]);
    return {action:'save-view',module:where.module,destination:where.destination,
      modelHash:MissyExaminationModels[where.module],state:saved};
  }
  $('exam-export').onclick=async()=>{
    const where=context();
    $('exam-export').disabled=true;
    try{
      const snapshot=await requestSnapshot(),now=context();
      if(now.module!==where.module || now.destination!==where.destination || snapshot.scene!==state?.scene)
        throw new Error('The displayed model changed during capture.');
      const event=serialise_view(snapshot,where);
      const key=[where.module,event.modelHash,snapshot.scene].join('/');
      const events=[...(ledgers.get(key)||[]),event];
      const report=await CurveStudy.signFigures(events);
      const link=document.createElement('a');
      const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
      link.href=url;link.download='MISSY-'+where.module+'-'+where.destination+'-view.json';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),2000);
      ledgers.set(key,events);message('Saved signed view '+events.length+'.');
    }catch(error){message(error.message);}
    finally{$('exam-export').disabled=false;}
  };
  function sameView(a,b){
    if(typeof a==='number' && typeof b==='number')return Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(a),Math.abs(b));
    if(a===b)return true;
    if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
    const keys=Object.keys(a);
    return keys.length===Object.keys(b).length && keys.every(k=>Object.hasOwn(b,k)&&sameView(a[k],b[k]));
  }
  function applyReopen(){
    if(!reopen||!state)return false;
    const {event,index}=reopen,where=context();
    if(where.module!==event.module || where.destination!==event.destination || state.scene!==event.state.scene)return false;
    clearTimeout(reopenTimer);reopen=null;panelOpen=true;
    const id=++sequence;
    const saved=event.state, visibility=new Map(saved.partVisibility||[]);
    const reconstructed={...saved,parts:state.parts.map(p=>({...p,state:visibility.get(p.id)||'solid'}))};
    awaitingRestore={id,index,event:{...event,state:reconstructed}};
    reopenTimer=setTimeout(()=>{if(awaitingRestore?.id!==id)return;awaitingRestore=null;
      const note='The renderer did not confirm the stored view.';message(note);warn(note);},5000);
    command('restore',reconstructed,{requestId:id});render();
    message('Verified signature and history. Restoring view '+(index+1)+'…');return true;
  }
  function admitted(){
    if(!reopen)return;
    const where=context(),event=reopen.event;
    if(where.module===event.module && where.destination===event.destination && !applyReopen())
      command('enter',event.state.scene);
  }
  function restore(index){
    const event=imported?.[index];
    if(!event)return;
    clearTimeout(reopenTimer);reopen=null;awaitingRestore=null;
    if(MissyExaminationModels[event.module]!==event.modelHash){message('This view requires the participant release that created it.');return;}
    reopen={event,index};
    if(applyReopen())return;
    reopenTimer=setTimeout(()=>{
      if(!reopen)return;
      reopen=null;const note='The recorded model view did not open.';message(note);warn(note);
    },15000);
    const where=context();
    if(where.module===event.module && where.destination===event.destination){admitted();return;}
    if(!navigate(event.module,event.destination)){
      clearTimeout(reopenTimer);reopen=null;message('The recorded destination is unavailable.');
    }
  }
  $('exam-import').onclick=()=>$('exam-file').click();
  $('exam-file').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    try{
      if(file.size>8*1024*1024)throw new Error('View report exceeds 8 MiB.');
      const events=await CurveStudy.verifyFigures(JSON.parse(await file.text()));
      imported=events;
      const select=$('exam-saved');
      select.replaceChildren(...events.map((ev,i)=>new Option((i+1)+' · '+ev.destination,String(i))));
      select.value=String(events.length-1);$('exam-saved-label').hidden=events.length===1;
      restore(events.length-1);
    }catch(error){message(error.message);}
  };
  $('exam-saved').onchange=e=>restore(Number(e.target.value));
  return {receive,admitted,toggle,escape,shortcut,reset,get available(){return !!state;},get open(){return panelOpen;},
    get editing(){return !!state&&state.mode!=='inspect';}};
};
