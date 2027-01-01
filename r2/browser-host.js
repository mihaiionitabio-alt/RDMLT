/* SPDX-License-Identifier: GPL-3.0-only
 * Platform transport only. No JSON parsing, scientific calculations, menus,
 * layout rules, SOP evaluation, chart specifications or command interpretation.
 */
(async function () {
  "use strict";
  const canvas=document.getElementById('display'),status=document.getElementById('platform-status');
  let paintFrame=()=>MissyBrowser.blit(engine,canvas);
  let recovery,engine,last=performance.now(),examine=()=>{};
  window.missyExportRows = function (element) {
    if (element !== canvas || !engine || typeof engine._native_chart_rows !== 'function') return null;
    const capacity = engine._native_chart_rows(0, 0);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 30000) return null;
    const stride = 6;
    const ptr = engine._malloc(capacity * stride * 8);
    if (!ptr) throw new Error('Insufficient memory for the plotted observations.');
    try {
      const count = engine._native_chart_rows(ptr, capacity);
      if (!count) return null;
      if (count < 0 || count > capacity) throw new Error('Unexpected chart observation count.');
      const rows = [['Run serial', 'Filed run slot (0 = current)', 'Series', 'Well / series index', 'X', 'X unit', 'Y', 'Y unit']];
      const buffer = engine.HEAPF64;
      const thermal = ['Primary block', 'Secondary block', 'Setpoint'];
      for (let i = 0; i < count; i++) {
        const offset = ptr / 8 + i * stride;
        const mode = buffer[offset + 2], series = buffer[offset + 3];
        rows.push([buffer[offset], buffer[offset + 1], mode === 1 ? thermal[series - 1] : mode === 2 ? 'YY' : 'FAM',
          series, buffer[offset + 4], mode === 1 ? 'min' : 'cycle', buffer[offset + 5], mode === 1 ? '°C' : 'raw counts']);
      }
      return rows;
    } finally { engine._free(ptr); }
  };
  const decoder=new TextDecoder();
  function refusal(){
    return ['Run was not filed.','History full (32 runs). Save your runs before starting a new session.',
      'Instrument busy. Wait until it is idle.','Expected 2 bytes to 64 MiB.',
      'Requires a compatible R2 native run record.'][engine._native_import_status?.()] || 'R2 could not file this run.';
  }
  let voiceContextRevision=0;
  function input(bytes, entry) {
    voiceContextRevision++;
    return MissyBrowser.input(engine, bytes, entry);
  }
  // The shell cannot distinguish native subpages sharing one menu destination.
  // Keep the visited navigation records per shell visit, never copies of experiment data.
  const histories=new Map();
  let routePtr=0, visit=null, pending=null, trail=[], notified=null;
  function restoreRoute(state){
    engine.HEAP32.set(state,routePtr/4);engine._native_route(1,routePtr);
  }
  const readerViewport=document.getElementById('native-viewport');
  let inSettings=false, resizeRequest=0, lastFit='';
  function settingsOverlap(){
    // Read the native hit regions after a reflow. Some cases have six rows,
    // others only two. The Fortran layout supplies the positions of both the
    // editable values and their Save settings footer.
    const capacity=5+7*200, ptr=engine._malloc(capacity*4);
    if(!ptr)return null;
    try{
      engine._native_probe(ptr,capacity);
      const values=engine.HEAP32, header=ptr>>>2, count=Math.min(200,values[header+1]);
      let lastValue=-Infinity, firstSave=Infinity;
      for(let i=0;i<count;i++){
        const start=header+5+i*7, action=values[start], y=values[start+3];
        if(action===30)lastValue=Math.max(lastValue,y+values[start+5]);
        if(action===12)firstSave=Math.min(firstSave,y);
      }
      return Math.max(0,lastValue+8-firstSave);
    }finally{engine._free(ptr);}
  }
  function fitInstrument(){
    resizeRequest=0;
    if(!engine || !readerViewport || !readerViewport.classList.contains('is-reading'))return;
    // Scrollbars and paint zoom must not change the instrument's logical layout.
    const availableWidth=readerViewport.offsetWidth, availableHeight=readerViewport.offsetHeight;
    if(!availableWidth || !availableHeight)return;
    const key=[availableWidth,availableHeight,inSettings].join('/');
    if(lastFit===key)return;
    lastFit=key;
    let height=Math.min(1080,Math.max(800,Math.round(availableHeight/1.35)));
    const widthFor=h=>Math.min(1920,Math.max(1440,Math.round(h*availableWidth/availableHeight)));
    engine._native_event(5,widthFor(height),height,0);
    if(inSettings){
      const overlap=settingsOverlap();
      // Additional vertical room is shared between the two native card rows.
      if(overlap===null || overlap>0){
        height=overlap===null?1080:Math.min(1080,height+2*(overlap+1));
        engine._native_event(5,widthFor(height),height,0);
      }
    }
    // In a direct console launch the loading dialog covers the native
    // viewport. Keep the final geometry, but do not rasterize an invisible
    // DNA animation. The native reference pass seeds that scene in theatre_warm.
    if(!directEntry || shellPainted)paintFrame();
  }
  function queueFit(){
    if(!resizeRequest)resizeRequest=requestAnimationFrame(fitInstrument);
  }
  function observeSettingsPage(){
    if(!capturePtr || !readerViewport)return;
    engine._native_status(capturePtr);
    const showingSettings=engine.HEAP32[capturePtr>>>2]===7;
    if(showingSettings===inSettings)return;
    inSettings=showingSettings;
    queueFit();
  }
  function recordRoute(){
    if(!routePtr || visit===null || pending!==null)return;
    engine._native_route(0,routePtr);
    const heap=engine.HEAP32, at=routePtr/4, page=heap[at];
    if(page<0)return;
    const top=trail.at(-1);
    // The Results page retains selection within a visit. Refresh the saved
    // route in place on ordinary frames, copying only new history entries.
    if(top && page===top[0] && (page===2 ||
        (heap[at+1]===top[1] && heap[at+2]===top[2] && heap[at+3]===top[3]))){
      for(let i=1;i<16;i++)top[i]=heap[at+i];
    }else trail.push(heap.slice(at,at+16));
    if(trail.length>128)trail.shift();
    const open=trail.length>1;
    if(open!==notified){notified=open;parent.postMessage({type:'r2-local-back',open},'*');}
  }
  // The R2 exporter stores each RDMLt verbatim in a ZIP. Inner XML/JSON may be compressed.
  // Read only self-generated archives. Never inspect a user's imported history slot.
  function* storedMembers(bytes,nested=false){
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    for(let i=0;i+30<=bytes.length && view.getUint32(i,true)===0x04034b50;){
      const size=view.getUint32(i+18,true),len=view.getUint16(i+26,true);
      const start=i+30+len+view.getUint16(i+28,true);
      if((!nested && view.getUint16(i+8,true)!==0)||start+size>bytes.length)throw Error('Unexpected R2 archive layout.');
      yield [decoder.decode(bytes.subarray(i+30,i+30+len)),bytes.subarray(start,start+size)];
      i=start+size;
    }
  }
  let capturePtr=0,seenHistory=0,sensorBias=0;
  const generated=new Set(),generatedSlots=new Map();
  let transferPending=false,transferError='';
  function reportTransfer(){
    MissyAlerts.set('R2-215',!!transferError,{pending:generated.size},null,reportTransfer,transferError,[
      {label:'Local export',detail:transferError},
      {label:'History slots awaiting transfer',detail:[...generated].sort((a,b)=>a-b).join(', ')}
    ]);
  }
  function reportBias(){
    if(!capturePtr)return;
    engine._native_status(capturePtr);
    sensorBias=engine.HEAP32[(capturePtr>>>2)+10];
    MissyAlerts.set('R2-302',sensorBias===1,{bias:sensorBias},null,reportBias,0,[
      {label:'Protocol and profile',detail:'Sensor fault is 1 (simulated sensor bias). Select 0 for normal operation.'}
    ]);
  }
  function reportImport(snapshot,count){
    const refused=snapshot.filter(x=>!['Run filed','Profile applied'].includes(x.status)).length;
    const revision=Symbol('R2 import');
    const check=()=>MissyAlerts.set('R2-110',refused>0,
      {submitted:snapshot.length,accepted:snapshot.length-refused,refused},
      ()=>MissyBrowser.importReceipt(snapshot,count),check,revision,[
        {label:'Latest receipt',detail:refused+' of '+snapshot.length+' selected items refused. Show evidence to inspect this receipt.'}
      ]);
    check();
  }
  function observeHistory(importing=false){
    if(!capturePtr||recovery?.waiting)return;
    engine._native_status(capturePtr);
    const a=engine.HEAP32,p=capturePtr>>>2,count=a[p+1];
    if(sensorBias!==a[p+10]){
      reportBias();
    }
    if(!inConsole)return;
    if(!importing&&count>seenHistory){
      for(let slot=seenHistory+1;slot<=count;slot++)generated.add(slot);
      transferPending=true;
    }
    seenHistory=count;
    // Package a batch once it finishes, leaving user-requested output untouched.
    if(!transferPending||a[p+5]||a[p+6]||importing)return;
    transferPending=false;
    try{
      if(!engine._native_history_export())throw Error('Could not snapshot the R2 run history.');
      const bytes=engine.HEAPU8.subarray(engine._native_output(),engine._native_output()+engine._native_output_size());
      const unseen=new Set(generated),problems=[];
      for(const [name,archive] of storedMembers(bytes)){
        const id=Number(/^MISSY_native_run_(\d+)\.rdmlt$/i.exec(name)?.[1]);
        if(!unseen.delete(id))continue;
        try{
          const parts=new Map(storedMembers(archive,true));
          // Native status 1 marks a completed run eligible for QC.
          const record=parts.get('native-run.txt');
          const header=record&&decoder.decode(record.subarray(0,128));
          const runStatus=header&&/^MISSY-NATIVE-3\r?\n\d+ \d+ (\d+) /.exec(header);
          if(!runStatus)throw Error('Missing native run status.');
          if(runStatus[1]==='1'){
            if(!parts.has('analysis/missy.sop.json')||!parts.has('rdml_data.xml'))throw Error('Missing QC profile or data.');
            const payload=archive.slice();
            parent.postMessage({type:'generated-qc',name,bytes:payload},'*',[payload.buffer]);
            generatedSlots.set(id,archive.slice());
          }
          generated.delete(id);
        }catch(error){problems.push('Slot '+id+': '+String(error.message||error));}
      }
      if(unseen.size)problems.push('Missing from snapshot: '+[...unseen].join(', ')+'.');
      transferError=problems.join(' ');
    }catch(error){
      transferError=String(error.message||error);
      console.warn('R2 automatic QC transfer failed. Manual export is available.',error);
    }
    reportTransfer();
  }
  let lastDetail=0;
  function requests(){
    if(recovery?.replaying)return;
    recordRoute();
    observeSettingsPage();
    examine();
    const detail=engine._native_visual_detail()||examine.scene?.()||0;
    if(inConsole && detail!==lastDetail){
      lastDetail=detail;
      parent.postMessage({type:'shell-r2-part-state',part:detail},'*');
    }
    for(let i=0;i<8;i++){
      const request=engine._native_request();if(!request)break;
      if(request===1)document.getElementById('platform-file').click();
      if(request===4)window.open('wiki/index.html','_blank','noopener,noreferrer');
      if(request===2){
        if(capturePtr)engine._native_status(capturePtr);
        const slot=capturePtr?engine.HEAP32[(capturePtr>>>2)+2]:0;
        MissyBrowser.download(engine,decoder,generatedSlots.get(slot));
      }
    }
  }
  const settingsKey='MISSY_R2_F90_settings_v3';
  let settingsRestored=false,settingsBlocked=false,lastSettings='',settingsTime=0;
  function reportSettings(){
    MissyAlerts.set('R2-212',settingsBlocked,{blocked:Number(settingsBlocked)},null,reportSettings,0,[
      {label:'Settings persistence',detail:'This session stopped writing settings after a read, validation or write failure. Save your profile before reloading.'}
    ]);
  }
  function syncSettings(t){
    if(recovery?.waiting||!engine._native_settings_ready())return;
    if(!settingsRestored){
      settingsRestored=true;
      try{
        const saved=localStorage.getItem(settingsKey);
        if(saved){
          if(input(new TextEncoder().encode(saved),'_native_restore_settings')!==1){settingsBlocked=true;reportSettings();engine._native_storage_state(3);return;}
          lastSettings=saved;engine._native_storage_state(2);
        }
      }catch(e){settingsBlocked=true;reportSettings();engine._native_storage_state(3);}
    }
    if(settingsBlocked||t-settingsTime<1000)return;
    settingsTime=t;
    const p=engine._native_settings_data(),n=engine._native_settings_size();
    const text=decoder.decode(engine.HEAPU8.subarray(p,p+n));
    if(text===lastSettings)return;
    try{localStorage.setItem(settingsKey,text);lastSettings=text;engine._native_storage_state(1);}
    catch(e){settingsBlocked=true;reportSettings();engine._native_storage_state(3);}
  }
  addEventListener('beforeunload',()=>{
    if(!directEntry || shellPainted)syncSettings(Number.MAX_SAFE_INTEGER);
  });
  const inConsole=new URLSearchParams(location.search).has('console-host') && parent!==self;
  if(inConsole){
    const qc=document.getElementById('qc-dialog');
    new MutationObserver(()=>parent.postMessage({type:'workbench-modal',open:qc.open},'*'))
      .observe(qc,{attributes:true,attributeFilter:['open']});
  }
  let shellRun=!inConsole, shellPainted=false;
  // Only the native reference pass is safe before a destination is chosen.
  // Do not enter component checks, create a visit or touch recovery settings.
  let primeTimer=0, primeTurns=0;
  function stopPriming(){
    clearTimeout(primeTimer);primeTimer=0;
  }
  function primeReference(){
    primeTimer=0;
    if(!directEntry || !capturePtr || pending!==null || shellRun || shellPainted ||
       recovery.waiting || recovery.error || document.hidden || !frameElement?.inert ||
       !innerWidth || !innerHeight || primeTurns>=80)return;
    // A hidden but sized frame may not receive its first animation callback.
    if(!lastFit && readerViewport){
      fitInstrument();
      if(!lastFit)return;
    }
    engine._native_status(capturePtr);
    if(engine.HEAP32[capturePtr>>>2]!==-2)return;
    primeTurns++;
    engine._native_tick(80);
    // One ordinary bootstrap tick per task. The foreground bridge takes over
    // from the native phase on selection, even if the menu closed mid-pass.
    primeTimer=setTimeout(primeReference,0);
  }
  addEventListener('message',e=>{
    if(!inConsole || e.source!==parent)return;
    if(e.data?.type==='shell-prime-r2'){
      stopPriming();
      if(e.data.run===true)primeTimer=setTimeout(primeReference,0);
      return;
    }
    if(e.data?.type==='shell-destination'){
      stopPriming();
      pending=e.data.visit??0;
    }
    if(e.data?.type==='shell-save-view' && e.data.discard)histories.delete(e.data.visit);
    if(e.data?.type==='r2-go-back' && pending===null && trail.length>1){
      trail.pop();restoreRoute(trail.at(-1));paintFrame();requests();return;
    }
    if(e.data?.type==='shell-r2-part-back' && (engine?._native_visual_detail()||examine.scene?.())){
      engine._native_event(4,0,0,27); paintFrame(); requests(); return;
    }
    if(e.data?.type==='shell-import-runs' && e.data.bytes){
      let ok=0,err='';
      try{ok=MissyBrowser.input(engine,new Uint8Array(e.data.bytes),'_native_import_run');}catch(ex){err=String(ex.message||ex);}
      observeHistory(true);requests();paintFrame();
      const retained=capturePtr?engine.HEAP32[(capturePtr>>>2)+1]:0;
      reportImport([{name:e.data.name||'Run archive',status:ok===1?'Run filed':err||refusal()}],retained);
      parent.postMessage({type:'shell-runs-imported',request:e.data.request,count:ok===1?1:0,
        rejected:ok===1?[]:[{name:e.data.name,reason:err||refusal()}]},'*');
      return;
    }
    if(e.data?.type!=='shell-run')return;
    shellRun=e.data.run===true;
    
  });
  const directEntry=inConsole && new URLSearchParams(location.search).has('direct');
  let pollDestination;
  function frame(t){
    if(recovery.replaying){last=t;requestAnimationFrame(frame);return;}
    const navigating=pollDestination && pollDestination();
    if(inConsole && (!directEntry || shellPainted))examine();
    if(inConsole && !shellPainted && !directEntry){
      paintFrame();shellPainted=true;
      parent.postMessage({type:'shell-painted'},'*');
    }
    if(inConsole && (!shellRun || navigating)){last=t;requestAnimationFrame(frame);return;}

    if(recovery.waiting){
      recovery.offer(restored=>{
        seenHistory=restored[1];settingsRestored=true;
        last=performance.now();paintFrame();
      });
    }
    const changed=engine._native_tick(t-last);last=t;
    if(changed)paintFrame();
    requests();observeHistory();syncSettings(t);requestAnimationFrame(frame);
  }
  try{
    engine=await MissyBrowser.load();
    // Exposed for diagnostics only; all UI decisions are made by exported Fortran procedures.
    recovery=await MissyR2Recovery(engine,canvas);
    // Opt in once, before the first direct console tick. Native code checks
    // the initial model and key. Persisted settings apply only after boot.
    // Recovery, standalone and disk fallback retain the full calculation.
    if(directEntry && !recovery.waiting && !recovery.error)engine._native_reference_enable?.();
    window.NativeTransport={engine,recovery};
    if(inConsole && window.MissyNativeFooter){
      paintFrame=MissyNativeFooter(engine,canvas,()=>{
        const s=voiceState(),bits=engine._native_audio_flags();
        return {status:s?(s.busy?'Running':'Ready'):'Preparing',runs:s?.filed??null,
          sound:!!(bits&1),voice:!!(bits&2)};
      },(kind,on)=>{
        const flag=kind==='sound'?1:kind==='voice'?2:0;
        if(!flag||typeof on!=='boolean')return false;
        const bits=engine._native_set_audio(flag,Number(on));
        return bits>=0&&!!(bits&flag)===on;
      });
    }
    // The engine owns the grammar and run identity. The browser handles the
    // operator's confirmation and invalidates it on any intervening UI edit.
    const reviseVoiceContext=()=>{voiceContextRevision++;};
    for(const event of ['pointerdown','keydown','change']){
      document.addEventListener(event,e=>{
        if(!e.target?.closest?.('#voice-confirm,#voice-dock'))reviseVoiceContext();
      },true);
    }
    function voiceIntent(text){
      if(typeof text!=='string'||text.length<1||text.length>190)return 0;
      const bytes=new TextEncoder().encode(text);
      if(bytes.length>190)return 0;
      const ptr=engine._malloc(bytes.length);
      if(!ptr)return 0;
      try{
        engine.HEAPU8.set(bytes,ptr);
        return engine._native_voice_intent(ptr,bytes.length);
      }finally{engine._free(ptr);}
    }
    function voiceTarget(kind){
      if(recovery.waiting||recovery.replaying)return [];
      const ptr=engine._malloc(16);
      if(!ptr)return [];
      try{
        engine._native_voice_target(kind,ptr);
        return Array.from(engine.HEAP32.subarray(ptr/4,ptr/4+4));
      }finally{engine._free(ptr);}
    }
    function voiceRefusal(message){
      window.MissyVoice?.report('error',message);
      return false;
    }
    function voiceState(){
      if(!capturePtr||recovery.waiting||recovery.replaying)return null;
      engine._native_status(capturePtr);
      const at=capturePtr>>>2,values=engine.HEAP32;
      return {page:values[at],filed:values[at+1],selected:values[at+2],busy:!!values[at+5]};
    }
    function unavailableVoiceAction(intent,state){
      if(!state)return 'Wait for simulation recovery.';
      const {filed,selected,busy}=state;
      if(intent===11&&!busy)return 'No simulated run is active.';
      if(intent===12&&!filed)return 'No filed runs yet.';
      if(intent>=15&&intent<=17&&!busy&&!filed)return 'Open or start a run to see graphs.';
      if(intent===13||intent===14){
        if(!filed)return 'No filed runs yet.';
        if(intent===13&&selected>=filed)return 'Already at the last filed run.';
        if(intent===14&&selected<=1)return 'Already at the first filed run.';
      }
      if(busy&&(intent===21||intent===24))return 'Available after the active run finishes.';
      if(intent===29){
        if(busy)return 'Wait for the simulated run to finish before exporting.';
        if(!selected||!filed)return 'Select a filed run to export.';
      }
      return '';
    }
    function voiceGuideEntries(){
      const state=voiceState();
      const items=[
        [1,'start run','Confirm to start the selected simulation or batch.'],
        [2,'stop run','Confirm to stop and file the active run.'],
        [11,'show live run','Open the active simulation.'],
        [13,'next run','Select the next filed run.'],
        [14,'previous run','Select the previous filed run.'],
        [15,'endogenous channel','Show reference-gene curves.'],
        [16,'target channel','Show target fluorescence curves.'],
        [17,'show temperature','Show the temperature chart.'],
        [20,'reset zoom','Reset the native chart scale and pan.'],
        [21,'show scenarios','Open simulated instrument faults.'],
        [22,'show references','Open instrument references.'],
        [23,'animation theatre','Open the instrument animations.'],
        [24,'configure profile','Open simulation settings.'],
        [25,'go home','Open instrument home.'],
        [27,'sound off','Mute instrument cues.'],
        [28,'sound on','Enable instrument cues.'],
        [5,'red alert','Play the manual alert cue.'],
        [4,'cancel red alert','Stop the manual alert cue.'],
        [29,'download run','Export the selected filed run.']
      ];
      return items.map(([id,phrase,note])=>{
        if(id===1||id===2){
          const ready=voiceTarget(id)[0];
          if(!ready)note=id===1?'Start is unavailable. Check the run controls.':'No simulated run is available to stop.';
        }
        return [phrase,unavailableVoiceAction(id,state)||note];
      });
    }
    function voiceGuard(text){
      const intent=voiceIntent(text);
      const reason=unavailableVoiceAction(intent,voiceState());
      if(reason)return voiceRefusal(reason);
      if(intent===0)return voiceRefusal('Unknown R2 command. Try “status report” or “help”.');
      if(intent!==1&&intent!==2)return true;
      const target=voiceTarget(intent);
      if(!target[0]){
        return voiceRefusal(intent===1?'Cannot start this simulation. Check the run controls.':'No simulated run is available to stop.');
      }
      const revision=voiceContextRevision, route=engine._native_console_location();
      const count=target[2];
      const prompt=intent===2?'Stop and file simulated run '+target[1]+'?':
        count===1?'Start simulated run '+target[1]+'?':'Start '+count+' simulated runs beginning with run '+target[1]+'?';
      return {confirm:prompt,label:intent===1?'Start run':'Stop and file',
        valid:()=>voiceContextRevision===revision&&engine._native_console_location()===route&&
          voiceTarget(intent).join(',')===target.join(',')};
    }
    window.MissyVoice?.bind({
      // Show the engine's readouts after dispatch, including when narration is off.
      reply(text){
        const intent=voiceIntent(text);
        if(![9,10,12,16].includes(intent)||!capturePtr)return '';
        engine._native_status(capturePtr);
        const i=capturePtr>>>2,a=engine.HEAP32;
        const page=a[i],filed=a[i+1],selected=a[i+2],cycle=a[i+3],running=!!a[i+5];
        if(intent===9)return 'R2 ' + (running?'running · cycle '+cycle:'idle')+' · '+filed+' filed';
        if(intent===12)return page===2?'Showing results · '+filed+' filed':'Results view unavailable.';
        if(intent===16)return page===1?'Showing target curves':'Graph view unavailable.';
        if(!filed)return 'No filed runs to review.';
        if(!selected)return 'Select a filed run to review its controls.';
        const ptr=engine._malloc(20*8);
        if(!ptr)return 'Control summary unavailable.';
        try{
          engine._native_review(ptr);
          const verdict=engine.HEAPF64[ptr/8];
          const labels={1:'Controls passed.',2:'Control check failed. Investigate.',
            3:'Partial or stopped run.',4:'Controls passed. Deliberate scenario requires review.'};
          return 'Filed run '+selected+' · '+(labels[verdict]||'Control verdict unavailable.');
        }finally{engine._free(ptr);}
      },
      guard:voiceGuard,
      guideEntries:voiceGuideEntries,
      examples:['Status report','Show live run','Start run','Stop run','Help'],
      routeEscapeAfterStop:e=>e.target===canvas && !e.altKey && !e.ctrlKey && !e.metaKey &&
        !document.querySelector('dialog[open]') && engine._native_console_location()===2,
      listen:()=>engine._native_event(10,0,0,16),
      command(text){
        if(typeof text!=='string')return false;
        const line=/^(computer|missy)\b/i.test(text)?text:'computer '+text;
        const kind=voiceIntent(line);
        if(kind===1||kind===2)return voiceRefusal('Use the run controls or microphone to confirm.');
        if(voiceGuard(line)!==true)return false;
        for(const letter of line)engine._native_event(8,0,0,letter.charCodeAt(0));
        engine._native_event(9,0,0,0);
        return true;
      }
    });
    if(parent!==self)examine=bindR2Examination(engine,canvas,()=>paintFrame());
    capturePtr=engine._malloc(48);if(inConsole){routePtr=engine._malloc(64);engine._native_route(2,routePtr);}
    if(inConsole)pollDestination=MissyConsoleNative('r2',engine,()=>{
      
      visit=pending;pending=null;notified=null;
      trail=histories.get(visit)||[];
      histories.set(visit,trail);
      if(trail.length)restoreRoute(trail.at(-1));
      requests();paintFrame();
      if(directEntry)shellPainted=true;
    },()=>{
      // One native render on the component screen initializes the voice pack
      // before dispatch, including pages that return early from native_render.
      if(directEntry && !shellPainted)engine._native_render();
    });
    MissyBrowser.bindCycleInspector(engine, canvas, status, 'thermalSamples');
    MissyBrowser.bindCanvas(engine,canvas,requests);
    canvas.addEventListener('pointermove',e=>{
      const r=canvas.getBoundingClientRect(), scale=Math.min(r.width/canvas.width,r.height/canvas.height);
      if(!scale)return;
      const x=Math.floor((e.clientX-r.left-(r.width-canvas.width*scale)/2)/scale);
      const y=Math.floor((e.clientY-r.top-(r.height-canvas.height*scale)/2)/scale);
      canvas.style.cursor=engine._native_visual_part_at(x,y)>0?'pointer':'';
    });
    canvas.addEventListener('keydown',e=>{
      // Leave traversal, browser shortcuts and function keys except Help to the browser.
      if(e.defaultPrevented||e.key==='Tab'||e.ctrlKey||e.metaKey||e.altKey||/^F(?:[2-9]|1[0-2])$/.test(e.key))return;
      e.preventDefault();
      const escape=e.key==='Escape';
      if(escape&&e.repeat)return;
      const scenario=escape&&engine._native_console_location()===2;
      engine._native_event(4,e.key.length===1?e.key.codePointAt(0):0,0,escape?27:e.keyCode);
      if(scenario&&engine._native_console_location()===1){
        // Native Escape returned home. Retire the closed branch, including any previews.
        // Help and numeric edits stay in Scenarios and keep their original history.
        if(inConsole)trail.length=0;
        paintFrame();
      }
      requests();
    });
    if(readerViewport){
      const sizeObserver=new ResizeObserver(queueFit);
      sizeObserver.observe(readerViewport);
      document.addEventListener('visibilitychange',queueFit);
      queueFit();
    }else if(inConsole){
      engine._native_event(5,1920,1080,0);
    }else{
      MissyBrowser.bindResize(engine);
    }
    const faults = new Map(Object.entries({cooling:11, led:6, noise:9}));
    const faultId = faults.get(new URLSearchParams(location.search).get('fault-game'));
    if (faultId) engine._native_event(11,0,0,faultId);

    document.getElementById('platform-file').addEventListener('change',async e=>{
      const files=Array.from(e.target.files),items=[];
      e.target.value='';
      for(const file of files){
        let status;
        try{
          if(file.size>67108864)throw Error('Exceeds the 64 MiB input limit.');
          const bytes=new Uint8Array(await file.arrayBuffer());
          const lead=bytes.find(x=>x!==9&&x!==10&&x!==13&&x!==32);
          if(/[.]json$/i.test(file.name)&&lead!==123)status='Refused. Expected a JSON profile object.';
          else if(lead===123&&!/[.]json$/i.test(file.name))status='Refused. JSON configuration requires an explicit .json profile.';
          else if(lead===123){
            input(bytes,'_native_file');
            status=engine._native_import_status()===0?'Profile applied':
              'Refused. '+(MissyBrowser.profileIssue(bytes,'r2')||'Profile was not applied.');
          }else status=input(bytes,'_native_import_run')===1?'Run filed':refusal();
        }catch(e){status=String(e.message||e)}
        items.push({name:file.name,status});
      }
      observeHistory(true);requests();paintFrame();
      const refused=items.filter(x=>!['Run filed','Profile applied'].includes(x.status)).length;

      if(items.length===1&&!refused)MissyAlerts.set('R2-110',false);
      if(items.length>1||items.some(x=>x.status!=='Run filed')){
        const ptr=engine._malloc(48);engine._native_status(ptr);
        const count=engine.HEAP32[(ptr>>>2)+1];engine._free(ptr);
        const snapshot=items.map(({name,status})=>({name,status}));
        reportImport(snapshot,count);
        MissyBrowser.importReceipt(snapshot,count);
      }
    });
    MissyAlerts.ready();
    if(inConsole)parent.postMessage({type:'shell-prepared'},'*');
    requestAnimationFrame(frame);
  }catch(e){if(inConsole)parent.postMessage({type:'shell-failed',message:String(e.message||e)},'*');MissyAlerts.fail();if(!status.isConnected)document.body.append(status);status.textContent='The native module could not start: '+e.message;console.error(e);}
})();
