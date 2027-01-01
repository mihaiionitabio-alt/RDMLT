/* SPDX-License-Identifier: GPL-3.0-only
 * Browser transport plus a separate legacy-reader compatibility boundary.
 * Scientific calculations, application controls and pixels remain in Fortran.
 */
(async function () {
  "use strict";
  const canvas=document.getElementById('display'),status=document.getElementById('platform-status');
  let paintFrame=()=>MissyBrowser.blit(engine,canvas);
  let engine,last=performance.now(),therapyInput=false,reader,readerReady,readerResolve;
  const decoder=new TextDecoder();
  const syntheticArchives=new WeakSet();
  window.missyExportRows = function (element) {
    if (element !== canvas || !engine?._native_plot_count) return null;
    const count = engine._native_plot_count();
    if (count < 1) return null;
    const ptr = engine._malloc(168);
    if (!ptr) return null;
    try {
      const rows = [['Run serial', 'Source', 'Reaction', 'Sample', 'Target', 'Extraction', 'Replicate', 'Cycle', 'Plotted value', 'Value units']];
      const importedSource=syntheticArchives.has(submittedFiles.get(chosenRun())) ? 'Simulated demo (imported)' : 'Imported';
      const labels = new Map();
      const decode = address => {
        const bytes = engine.HEAPU8.subarray(address, address + 64);
        const end = bytes.indexOf(0);
        return decoder.decode(end < 0 ? bytes : bytes.subarray(0, end));
      };
      for (let i = 1; i <= count; i++) {
        engine._native_plot_row(i, ptr, ptr + 16);
        const [serial, virtual, mode, reaction, ext, rep] = engine.HEAP32.subarray((ptr + 16) / 4, (ptr + 40) / 4);
        if (!labels.has(reaction)) {
          engine._native_plot_labels(reaction, ptr + 40);
          labels.set(reaction, [decode(ptr + 40), decode(ptr + 104)]);
        }
        const units = mode === 3 ? 'log10(baseline-subtracted fluorescence, source units)' :
          mode === 1 ? 'Baseline-subtracted fluorescence (source units)' : 'Raw fluorescence (source units)';
        rows.push([serial, virtual ? 'Simulated' : importedSource, reaction, ...labels.get(reaction), ext, rep,
          engine.HEAPF64[ptr / 8], engine.HEAPF64[ptr / 8 + 1], units]);
      }
      return rows;
    } finally { engine._free(ptr); }
  };
  const pending=new Map();
  const overlay=document.createElement('div');overlay.style.cssText='position:fixed;inset:0;z-index:99;background:#0d0910;color:#ff9b64;display:none;align-items:center;justify-content:center;font:24px monospace;white-space:pre-wrap;padding:8vw;box-sizing:border-box';document.body.append(overlay);
  overlay.id='import-progress';overlay.setAttribute('role','status');
  const css=document.createElement('style');css.textContent=''
    +'#import-progress{flex-direction:column;gap:1em;font-size:clamp(18px,1vw,38px)!important;overflow-wrap:anywhere}'
    +'#import-progress .rail{width:min(72vw,32em);height:.55em;background:#432c48;border-radius:1em;overflow:hidden}'
    +'#import-progress .rail:before{content:"";display:block;width:40%;height:100%;background:linear-gradient(90deg,#d2a0cb,#ffaf77,#74e5e3);border-radius:1em;animation:travel 1.15s ease-in-out infinite alternate}'
    +'@keyframes travel{to{transform:translateX(150%)}}@media(prefers-reduced-motion:reduce){#import-progress .rail:before{animation:none}}'
    +'#sample-role-editor{width:min(92vw,72em)!important;max-width:95vw!important;font-size:clamp(16px,1vw,32px)!important}'
    +'#sample-role-editor summary{cursor:pointer;color:#ffc091;padding:.5em 0}#sample-role-editor td{overflow-wrap:anywhere}';
  document.head.append(css);
  function loading(s,busy=true){
    overlay.textContent=s;overlay.style.display='flex';
    if(busy){const rail=document.createElement('div');rail.className='rail';rail.setAttribute('role','progressbar');rail.setAttribute('aria-label','Loading file');overlay.append(rail);}
  }
  const paintProgress=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const pick=document.getElementById('platform-file');
  pick.addEventListener('cancel',()=>{performance.mark('picker-cancel');overlay.style.display='none';overlay.onclick=null});
  pick.addEventListener('change',()=>performance.mark('picker-change'));
  function openPicker(){
    performance.mark('picker-entry');loading('MISSY  /  OPENING FILE PICKER\nChoose a local file');
    // Browser picker permission belongs to this user gesture. Waiting for
    // animation frames can lose it when the first 4K paint is delayed.
    overlay.onclick=null;
    try{if(pick.showPicker)pick.showPicker();else pick.click();}
    catch{
      performance.mark('picker-fallback');
      loading('Confirm file selection',false);
      const choose=document.createElement('button'),cancel=document.createElement('button');
      choose.type=cancel.type='button';
      choose.textContent='Choose files';cancel.textContent='Cancel';
      choose.onclick=()=>{overlay.replaceChildren();overlay.style.display='none';pick.click();};
      cancel.onclick=()=>{overlay.replaceChildren();overlay.style.display='none';canvas.focus();};
      overlay.append(choose,cancel);choose.focus();
    }
  }
  addEventListener('message',e=>{
    if(!reader||e.source!==reader.contentWindow)return;
    if(e.data?.channel==='missy-therapy-reader-ready')readerResolve();
    if(e.data?.channel==='missy-pcrd-prompt' && pending.size){
      const open=e.data.open===true;
      reader.hidden=!open;
      for(const request of pending.values()){
        clearTimeout(request.timer);
        if(!open)request.restart();
      }
      if(open)reader.focus();
    }
    if(e.data?.channel==='missy-therapy-import'){
      const p=pending.get(e.data.id);if(!p)return;pending.delete(e.data.id);clearTimeout(p.timer);
      e.data.error?p.reject(Error(e.data.error)):p.resolve(e.data.result);
    }
  });
  async function decodeFile(file){
    if(!reader){readerReady=new Promise(r=>readerResolve=r);reader=document.createElement('iframe');reader.hidden=true;reader.title='Local instrument file reader';reader.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:100';reader.src='reader/missy-reader.html';document.body.append(reader);}
    await Promise.race([readerReady,new Promise((_,r)=>setTimeout(()=>r(Error('Compatibility reader did not start.')),45000))]);
    const ab=await file.arrayBuffer(),id=crypto.randomUUID();
    return new Promise((resolve,reject)=>{
      const request={resolve,reject,restart(){
        request.timer=setTimeout(()=>{pending.delete(id);reject(Error('Reader timed out; no run imported.'));},120000);
      }};
      pending.set(id,request);
      request.restart();
      reader.contentWindow.postMessage({channel:'missy-therapy-import',id,name:file.name,bytes:ab,interactive:true},'*',[ab]);
    });
  }
  function input(bytes, entry) {
    const result = MissyBrowser.input(engine, bytes, entry);
    if ((entry === '_native_therapy_file' || entry === '_native_optical_file') && result !== 1) {
      const issue=entry==='_native_therapy_file'&&MissyBrowser.profileIssue(bytes,'catrina');
      if(issue)throw Error(issue);
      throw Error('Fortran rejected the profile or measurements: check limits, identifiers and history capacity. No invalid data were accepted.');
    }
  }
  // The released therapy_model uses th=8. Check immediately before the
  // synchronous transaction, after all asynchronous review and decoding.
  function requireHistorySpace(n){
    const ptr=statusPtr();
    if(!ptr)throw Error('Could not check the run history. No import started.');
    try{
      engine._native_therapy_status(ptr);
      const at=ptr>>>2,free=8-engine.HEAP32[at+1];
      if(engine.HEAP32[at]===1)throw Error('Finish the active acquisition before importing a run.');
      if(n>free)throw Error('Insufficient run history space. Required slots '+n+', available '+free+'. The active profile is unchanged.');
    }finally{engine._free(ptr)}
  }
  function importReviewed(record,telemetry,original,container=null){
    requireHistorySpace(1);
    const encoder=new TextEncoder();
    const ascii=JSON.stringify(record.roleSop).replace(/[^\x00-\x7f]/g,c=>
      '\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
    if(record.profile)input(encoder.encode(record.profile),'_native_therapy_file');
    try{
      if (original && MissyBrowser.input(engine,original,'_native_run_source')!==1)
        throw Error('The original source file could not be preserved in the RDMLt archive.');
      if(MissyBrowser.input(engine,encoder.encode(ascii),'_native_role_sop')!==1)
        throw Error('The sample-role SOP could not be attached.');
      if(MissyBrowser.input(engine,encoder.encode(telemetry??''),'_native_run_telemetry')!==1)
        throw Error('The source telemetry table could not be attached.');
      input(encoder.encode(record.data),'_native_therapy_file');
      const slot=chosenRun();
      if(container)submittedFiles.set(slot,container);else submittedFiles.delete(slot);
      sourceRuns.set(slot,record.procedure?{procedure:record.procedure,analysis:record.profileSop,sampleRoles:record.roleSop}:null);
    }finally{
      const empty=new Uint8Array();
      if(engine._native_run_source)MissyBrowser.input(engine,empty,'_native_run_source');
      MissyBrowser.input(engine,empty,'_native_role_sop');
      MissyBrowser.input(engine,empty,'_native_run_telemetry');
    }
    if(record.optical){input(encoder.encode(record.optical),'_native_optical_file');engine._native_command(1471,0);}
  }
  addEventListener('message',async ev=>{
    if(ev.source!==parent || ev.data?.type!=='shell-import-runs' || !ev.data.bytes)return;
    const {name,bytes,request}=ev.data;
    let count=0,reason='';
    try{
      // The native reader expects normalized records, not an RDMLt zip.
      loading('Reading the local RDMLt archive...');
      const container=new File([bytes],name);
      const result=await decodeFile(container);
      overlay.style.display='none';
      if(result.records?.length!==1)throw Error('Select one RDMLt run at a time.');
      const reviewed=await MissySampleRoles.review(result.records);
      if(!reviewed)throw Error('Sample review cancelled.');
      importReviewed(reviewed[0],result.telemetry?.[0],result.originals?.[0],container);
      count=1;
    }catch(ex){reason=String(ex.message||ex);}
    overlay.style.display='none';
    if(reason!=='Sample review cancelled.')reportImport([{name,status:reason?'Refused. '+reason:'1 run filed'}],
      {submitted:1,accepted:count,refused:1-count,retained:historyCount()});
    parent.postMessage({type:'shell-runs-imported',request,count,original:count&&ev.data.project?bytes:null,rejected:count?[]:[{name,reason}]},'*');
    requests();paintFrame();
  });
  const sourceList=document.getElementById('all-sources');
  document.getElementById('refs-close').onclick=()=>sourceList.close();
  sourceList.onclose=()=>{
    engine._native_command(parent===self?1:1823,0);paintFrame();canvas.focus();
  };
  const demos=document.getElementById('demo-files');
  demos.querySelector('#demo-close').onclick=()=>demos.close();
  demos.onclose = () => {
    if (!demos.open && !document.querySelector('dialog[open]')) {
      canvas.focus({preventScroll:true});
      paintFrame();
    }
  };
  demos.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || e.defaultPrevented || !demos.open) return;
    const nodes = demos.querySelectorAll(
      'button:enabled,a[href],summary,input:enabled,select:enabled,textarea:enabled,[tabindex]');
    // Oversized galleries retain the browser's native modal traversal.
    if (nodes.length > 1024) return;
    const stops = [];
    for (const node of nodes) {
      if (node.tabIndex >= 0 && !node.matches(':disabled') && !node.closest('[inert],[hidden]') &&
          node.getClientRects().length && getComputedStyle(node).visibility === 'visible')
        stops.push(node);
    }
    const i = stops.indexOf(document.activeElement);
    if (i >= 0 && (e.shiftKey ? i > 0 : i < stops.length - 1)) return;
    e.preventDefault();
    (stops[e.shiftKey ? stops.length - 1 : 0] || demos.querySelector('#demo-close')).focus();
  });
  let presetDepth=-1;
  const sourceRuns=new Map(),submittedFiles=new Map(),statusPtr=()=>engine._malloc(64);
  function chosenRun(){
    const ptr=statusPtr();engine._native_therapy_status(ptr);
    const id=engine.HEAP32[ptr/4+2];engine._free(ptr);return id;
  }
  const sopButton=document.createElement('button'),sopView=document.createElement('dialog');
  sopButton.id='run-sop';sopButton.hidden=true;sopButton.textContent='View SOP JSON';
  sopView.id='run-sop-view';sopView.setAttribute('aria-label','Experiment SOP');
  sopView.innerHTML='<header><strong>Experiment SOP</strong><button>Back</button></header><pre></pre>';
  const downloadSource=document.createElement('button');
  downloadSource.id='download-submitted';
  downloadSource.hidden=true;
  downloadSource.textContent='Download original file';
  downloadSource.onclick=()=>{
    const file=submittedFiles.get(chosenRun());if(!file)return;
    const link=document.createElement('a');
    link.download=file.name;link.href=URL.createObjectURL(file);
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  // Keep file actions outside the native source table at every zoom level.
  document.getElementById('review-tools').prepend(sopButton,downloadSource);
  document.body.append(sopView);
  sopView.querySelector('button').onclick=()=>sopView.close();
  sopButton.onclick=()=>{
    const sop=sourceRuns.get(chosenRun());if(!sop)return;
    sopView.querySelector('pre').textContent=JSON.stringify(sop,null,2);sopView.showModal();
  };
  window.demoPayload=Object.create(null);
  async function demoFile(button){
    const id=button.dataset.direct,a=button.parentElement.querySelector('a');
    let bytes;
    if(location.protocol==='file:'){
      const tag=document.createElement('script');
      try{
        await new Promise((ok,fail)=>{
          tag.onload=ok;tag.onerror=()=>fail(Error('Demo payload unavailable.'));
          tag.src='previews/open-'+Number(id)+'.js';document.head.append(tag);
        });
        if(typeof Uint8Array.fromBase64==='function')bytes=Uint8Array.fromBase64(window.demoPayload[id]);
        else{
          const raw=atob(window.demoPayload[id]);bytes=new Uint8Array(raw.length);
          for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
        }
      }finally{tag.remove();delete window.demoPayload[id]}
    }else{
      const response=await fetch(a.href,{cache:'no-store'});
      if(!response.ok)throw Error('Demo file unavailable.');
      bytes=await response.arrayBuffer();
    }
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==button.dataset.hash)throw Error('Demo version mismatch. Reload the participant package.');
    return new File([bytes],a.download);
  }
  if(parent!==self&&!new URLSearchParams(location.search).has('console-story')){
    let opening=null;
    demos.addEventListener('close',()=>{opening=null});
    for(const entry of demos.querySelectorAll('article .actions')){
      const button=document.createElement('button');button.textContent='Open in MISSY analysis';
      button.className='demo-qc';entry.querySelector('a').before(button);
    }
    demos.addEventListener('click',async event=>{
      const button=event.target.closest('.demo-qc');if(!button||button.disabled)return;
      if(opening){
        let notice=demos.querySelector('.pending-archive');
        if(!notice){
          notice=document.createElement('p');notice.className='pending-archive';
          notice.setAttribute('role','status');
        }
        notice.textContent='Another archive is being checked. No second request was submitted.';
        button.after(notice);return;
      }
      const ticket=opening=Symbol('open');
      button.disabled=true;button.textContent='Checking archive...';
      try{
        const anchor=button.parentElement.querySelector('[data-direct]');
        const file=await demoFile(anchor),bytes=await file.arrayBuffer();
        if(opening!==ticket||!demos.open||!button.isConnected)return;
        parent.postMessage({type:'demo-to-qc',returnCard:button.closest('article[data-card]')?.dataset.card,archives:[{name:'Demo '+anchor.dataset.direct+' - '+file.name,bytes}]},'*',[bytes]);
      }catch(err){button.after(document.createTextNode(err.message))}
      finally{
        if(opening===ticket){opening=null;demos.querySelector('.pending-archive')?.remove()}
        button.disabled=false;button.textContent='Open in MISSY analysis'
      }
    });

  }
  demos.addEventListener('click',async event=>{
    const button=event.target.closest('[data-direct]');if(!button||button.disabled)return;
    const depth=engine._native_command(1822,0),pos=demos.querySelector('#demo-list').scrollTop;
    button.disabled=true;demos.close();loading('Opening experiment in CATRINA...');
    try{
      await paintProgress();
      const container=await demoFile(button);
      syntheticArchives.add(container);
      const result=await decodeFile(container);
      if(result.records.length!==1||!result.records[0].procedure)throw Error('Expected one experiment with an embedded SOP.');
      const [record]=await MissySampleRoles.review(result.records,true);
      importReviewed(record,result.telemetry?.[0],result.originals?.[0],container);
      engine._native_command(1816,0);
      engine._native_command(1005,0);
      presetDepth=depth;
      paintFrame();requests();overlay.style.display='none';
      demos.querySelector('#demo-list').scrollTop=pos;
    }catch(error){
      loading('Unable to open experiment\n'+error.message+'\nClick to return.',false);
      overlay.onclick=()=>{overlay.onclick=null;overlay.style.display='none';demos.showModal()};
    }finally{button.disabled=false}
  });


  demos.addEventListener('click',event=>{
    const button=event.target.closest('[data-preset]');
    if(!button)return;
    const id=Number(button.dataset.preset);
    if(!Number.isInteger(id)||id<1||id>6)return;
    demos.close();
    presetDepth=engine._native_command(1822,0);
    engine._native_command(1816,0);
    engine._native_command(1024,id);paintFrame();requests();
  });
  const modalObserver=new MutationObserver(()=>{
    if(parent!==self)parent.postMessage({type:'workbench-modal',open:!!document.querySelector('dialog[open]')},'*');
  });
  for(const dialog of document.querySelectorAll('dialog'))modalObserver.observe(dialog,{attributes:true,attributeFilter:['open']});
  new MutationObserver(records=>{
    for(const record of records)for(const node of record.addedNodes){
      if(node.nodeName==='DIALOG')modalObserver.observe(node,{attributes:true,attributeFilter:['open']});
    }
    if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeName==='DIALOG')))
      parent.postMessage({type:'workbench-modal',open:!!document.querySelector('dialog[open]')},'*');
  }).observe(document.body,{childList:true});

  // The alert feed retains aggregate counts only. The local receipt owns names and messages.
  function historyCount(){
    const ptr=statusPtr();
    if(!ptr)return null;
    try{engine._native_therapy_status(ptr);return engine.HEAP32[ptr/4+1];}
    finally{engine._free(ptr);}
  }
  function reportImport(snapshot,facts){
    if(!facts.refused){MissyAlerts.set('CA-110',false);return;}
    const batch=Symbol('CATRINA batch');
    const open=()=>{
      const current=document.getElementById('import-receipt');
      if(current?.open){current.querySelector('button:last-child')?.focus();return;}
      MissyBrowser.importReceipt(snapshot,facts.retained??historyCount()??'unknown');
    };
    const recheck=()=>{
      const lines=[];
      snapshot.forEach(({status},i)=>{
        if(!/^(Refused\.|Partial import,)/.test(status))return;
        const partial=status.startsWith('Partial');
        lines.push({label:'File '+(i+1)+' of '+snapshot.length+' · '+(partial?'Partially imported':'Refused'),
          detail:(partial?'Some runs were retained. ':'')+'Open the local receipt for the cause. Rechecking this record does not read the file again.',open});
      });
      MissyAlerts.set('CA-110',true,facts,open,recheck,batch,lines);
    };
    recheck();
  }
  let priorFeedback=0;
  function settingCheck(){
    priorFeedback=engine._native_entry_feedback();
    const open=()=>canvas.focus();
    MissyAlerts.set('CA-220',!!priorFeedback,{},open,settingCheck,0,[
      {label:'Invalid entry · Previous value retained',detail:'Read the workbench message below the fields. Select the field and use Backspace to remove the previous digits before typing a replacement. Press Enter to apply.',open}
    ]);
  }
  function capacityCheck(){
    const filed=historyCount(),free=filed==null?null:Math.max(0,8-filed),open=()=>canvas.focus();
    MissyAlerts.set('CA-212',true,{filed,available:free},open,capacityCheck,0,[
      {label:'Requested batch did not fit',detail:(free==null?'Check the history counter.':filed+' of 8 history slots used. '+free+' available.')+
        (free?' Choose a smaller batch and start it.':' Save the existing runs before opening another session.'),open}
    ]);
  }

  function requests(){
    if(engine._native_entry_feedback()!==priorFeedback)settingCheck();
    if(engine?._native_generate_notice?.()===1)
      {
        capacityCheck();
        if(parent!==self)parent.postMessage({type:'shell-generation-full',filed:historyCount()},'*');
      }
    for(let i=0;i<8;i++){
      const request=engine._native_request();if(!request)break;
      if(request===1||request===6){therapyInput=request===6;const f=document.getElementById('platform-file');f.accept=therapyInput?'.json,.txt,.ixo,.eds,.edt,.rdml,.rdmlt,.zpcr,.pcrd,.xml,.zip,.csv':'';openPicker();}
      if(request===33){
        const ptr=engine._malloc(1548*4);
        try {
          engine._native_probe(ptr,1548);
          const fault=['healthy','cooling','led','noise'][engine.HEAP32[ptr/4+1530]] || 'healthy';
          window.open('../investigations/analysis.html?fault='+fault,'_blank','noopener,noreferrer');
        } finally {engine._free(ptr);}
      }
      if(request===32){
        const dialog=document.getElementById('story-reference');
        if(!dialog.open)dialog.showModal();
      }
      if(request===34&&!sourceList.open){
        sourceList.showModal();
        sourceList.querySelector('ol').scrollTop=0;
      }
      if(request===7&&!demos.open)demos.showModal();
      if(request===8)playChapter(engine._native_audio_chapter());
      if(request===9)toggleChapterAudio();
      if(request===10){
        if(inConsole && chapterAudio){
          chapterAudio.pause();syncChapterClock(true);
          if(engine._native_console_location()===chapterNow)parent.postMessage({type:'shell-pause'},'*');
        }else stopChapterAudio();
      }
      if(request===11)listenVoice();
      if(request===12){soundOn=!soundOn;startAudio();platformState();}
      if(request===13){
        voiceOn=!voiceOn;
        if(inConsole && chapterAudio)chapterAudio.muted=!voiceOn;
        else if(!voiceOn)stopChapterAudio();else playChapter(engine._native_audio_chapter());
        platformState();
      }
      if(request===14)window.MissyVoice?.showGuide();
      if(request===16){
        const ptr=engine._native_reference_url(), size=engine._native_reference_url_size();
        const url=decoder.decode(engine.HEAPU8.subarray(ptr,ptr+size));
        const citations=Array.from(sourceList.querySelectorAll('[data-citation-source]'))
          .filter(item=>item.dataset.citationSource===url);
        if(!url || !citations.length){
          if(!sourceList.open)sourceList.showModal();
          sourceList.querySelector('ol').scrollTop=0;
          continue;
        }
        const dialog=document.createElement('dialog');
        dialog.id='local-source-citation';
        dialog.setAttribute('aria-labelledby','local-citation-heading');
        dialog.style.cssText='max-width:min(82vw,65ch);max-height:80vh;overflow:auto;overflow-wrap:anywhere;background:#18131c;color:#eee3ef;border:1px solid #956e94;padding:1.4em;font:clamp(17px,1.05vw,30px)/1.5 system-ui';
        const heading=document.createElement('h2');
        heading.id='local-citation-heading';
        heading.textContent=citations.length>1?'Citations for this source':'Source citation';
        dialog.append(heading);
        for(const item of citations){
          const citation=document.createElement('p');
          citation.textContent=item.textContent;
          dialog.append(citation);
        }
        const close=document.createElement('button');
        close.textContent='Back';
        close.style.font='inherit';
        close.addEventListener('click',()=>dialog.close());
        dialog.addEventListener('close',()=>{dialog.remove();canvas.focus();},{once:true});
        dialog.append(close);
        document.body.append(dialog);
        dialog.showModal();
      }

      if(request===2)MissyBrowser.download(engine,decoder,sourceRuns.has(chosenRun())?null:generatedSlots.get(chosenRun()));
    }
  }
  /* ------------------------------------------------------------------
     Synthesised sound cues and local commands for the shared voice guide.
     This layer handles presentation and transport only. Each scientific
     calculation and control decision stays in the Fortran engine, which
     this layer reaches exclusively through _native_command.
     ------------------------------------------------------------------ */
  let audio=null,soundOn=true,voiceOn=true,lastSeq=0,platformAt=0;
  const tone=(freq,dur,type,gain,delay)=>{
    if(!soundOn)return;
    startAudio();
    if(!audio)return;
    const t0=audio.currentTime+(delay||0);
    const o=audio.createOscillator(),g=audio.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(freq,t0);
    g.gain.setValueAtTime(0.0001,t0);
    g.gain.exponentialRampToValueAtTime(gain||0.06,t0+0.012);
    g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
    o.connect(g).connect(audio.destination);o.start(t0);o.stop(t0+dur+0.02);
  };
  const cue=k=>{
    if(!audio)return;
    if(k===1){tone(660,0.05,'triangle',0.035);}                      /* click        */
    else if(k===2){tone(523.25,0.12,'sine',0.05);tone(784,0.16,'sine',0.05,0.1);}   /* run started  */
    else if(k===3){tone(784,0.12,'sine',0.05);tone(1046.5,0.2,'sine',0.05,0.1);}    /* run finished */
    else if(k===4){tone(180,0.16,'square',0.03);}                    /* refused      */
    else if(k===5){tone(392,0.14,'sawtooth',0.035);tone(311,0.22,'sawtooth',0.035,0.13);} /* alert */
  };
  // Sound is on from the moment the page opens. The context is created at load; a browser that
  // will not start one before a gesture leaves it suspended, so every early gesture resumes it.
  const startAudio=()=>{
    if(!audio){try{audio=new (window.AudioContext||window.webkitAudioContext)();}catch(e){audio=null;}}
    if(audio&&audio.state==='suspended')audio.resume().catch(()=>{});
  };
  startAudio();
  for(const k of ['pointerdown','keydown','wheel','touchstart'])
    addEventListener(k,startAudio,{capture:true,passive:true});
  /* the engine raises a cue; the host polls it each frame */
  function pollSound(){
    if(!engine||!engine._native_probe)return;
    const n=7,q=engine._malloc(4*n);engine._native_probe(q,n);
    const c=engine.HEAP32[q/4+5],seq=engine.HEAP32[q/4+6];engine._free(q);
    if(seq!==lastSeq){lastSeq=seq;cue(c);}
  }
  /* ---- voice commands -------------------------------------------- */
  const COMMANDS=[
    ['status report|status',0,0,'Current workspace status'],
    ['home|go back|main menu',1,0,'Home'],
    ['prame expression|rna assay',1009,1,'Open the PRAME RNA assay'],
    ['tracking|dna assay|construct',1009,2,'Open the construct DNA assay'],
    ['demos|synthetic demos',1023,0,'Open the synthetic demos'],
    ['configuration|setup|design',1008,0,'Configuration'],
    ['patient codes|sample codes',1034,0,'Patient / sample codes'],
    ['plate map|plate|show plate|show plate map|show the plate map',1037,0,'Plate map'],
    ['start run|start simulation|start the run',1002,0,'Start the simulated run'],
    ['stop run|stop the run|stop simulation',1020,0,'Stop and file the simulated run'],
    ['curves|graph|chart|show curves|open curves|show graph|show chart',1007,0,'View curves'],
    ['quality|quality review|results|show results|check controls|check the controls|review controls|review the controls',1005,0,'Results and quality review'],
    ['research quality|research qc',1110,1,'Research QC'],
    ['all genes',1032,0,'Show all genes'],
    ['target only|only target',1032,1,'Show the target only'],
    ['references only|only references',1032,2,'Show the reference genes only'],
    ['all samples|every sample',1173,0,'Show every sample on the chart'],
    ['one sample|single sample',1831,0,'Show one sample'],
    ['show markers|show cq|show c q|show cq marks|show c q marks',1830,1,'Show Cq marks'],
    ['hide markers|hide cq|hide c q|hide cq marks|hide c q marks',1830,0,'Hide Cq marks'],
    ['cq marks|toggle cq|toggle c q',1040,0,'Toggle Cq marks'],
    ['next sample',1016,0,'Next sample'],
    ['previous sample|last sample',1015,0,'Previous sample'],
    ['singleplex|simplex',1833,1,'Set one assay per tube'],
    ['full multiplex|all assays in one tube',1833,3,'Set all assays in one tube'],
    ['multiplex|duplex pairs',1833,2,'Set paired multiplex tubes'],
    ['change layout',1833,0,'Switch between paired and singleplex layouts'],
    ['reaction calculator|pcr calculator',1450,0,'Reaction calculator'],
    ['fault scenarios|faults|scenario',1460,0,'Fault scenarios'],
    ['protocol|cycling protocol|thermal protocol',1462,0,'Thermal cycling protocol'],
    ['story|three d story|3d story',1026,0,'Open the 3D scientific story'],
    ['next plate|next plate map',1038,1,'Next plate'],
    ['previous plate|previous plate map',1038,-1,'Previous plate']
  ];
  // Match a whole command. A longer utterance must never hit a short alias.
  function voiceIntent(text){
    const t=String(text).toLowerCase().trim().replace(/^(?:computer|missy)[ ,]+/,'')
      .replace(/[.!?]+$/,'').replace(/\s+/g,' ');
    return COMMANDS.find(([aliases])=>aliases.split('|').includes(t));
  }
  function voiceState(){
    if(!engine||initializing||resumeSim.waiting)return null;
    const p=statusPtr();
    if(!p)return null;
    try{
      engine._native_startup_state(p);
      const page=engine.HEAP32[p/4];
      engine._native_therapy_status(p);
      const a=engine.HEAP32.slice(p/4,p/4+13);
      // The changing cycle is not part of the identity of a running simulation.
      return {page,active:!!a[0],filed:a[1],chosen:a[2],key:[page,...a.slice(0,7),...a.slice(8)].join('/')};
    }finally{engine._free(p);}
  }
  // Read only the command catalogue. Opening help must not evaluate a guard,
  // send a native command or alter a run. Shared status and results are listed above.
  function guideEntries(){
    if(inConsole)return [];
    const entries=[];
    for(const [aliases,id,,title] of COMMANDS){
      if(id===0||id===1005)continue;
      const names=aliases.split('|');
      const phrase=names.find(name=>name==='show the plate map'||name==='show curves')||names[0];
      let hint='';
      if([1002,1009,1833].includes(id))hint='Idle · confirm on screen';
      else if(id===1020)hint='Running · confirm on screen';
      else if([1008,1023,1034].includes(id))hint='Idle';
      else if(id===1110)hint='Select a recorded run';
      else if(id===1007)hint='Open or start a run';
      else if([1032,1040,1173,1830,1831,1015,1016].includes(id))hint='In Curves';
      else if(id===1038)hint='On a multi-plate map';
      entries.push([phrase,hint?title+' · '+hint:title]);
    }
    return entries;
  }
  function decline(message){
    window.MissyVoice?.report('error',message);
    return false;
  }
  function voiceBlocked(){
    return overlay.style.display!=='none'||pending.size||document.querySelector('dialog[open]:not(#voice-confirm)')||
      engine._native_editing();
  }
  function enabledControl(id,arg){
    const n=1409,p=engine._malloc(n*4);
    if(!p)return false;
    try{
      engine._native_probe(p,n);
      const a=engine.HEAP32.subarray(p/4,p/4+n);
      for(let i=9;i<9+7*a[1]&&i+6<n;i+=7)
        if(a[i]===id&&a[i+1]===arg&&a[i+6])return true;
      return false;
    }finally{engine._free(p);}
  }
  function voiceGuard(text){
    const intent=voiceIntent(text);
    if(!intent)return decline('No action taken. Say “Missy voice help” for commands.');
    const [,id,arg,title]=intent,s=voiceState();
    if(!s)return decline('CATRINA is still loading.');
    if(id===0)return true;
    if(inConsole)return decline('Open the CATRINA workbench to use this command.');
    if(voiceBlocked())return decline('Finish editing or close the open panel first.');
    if(id===1020&&!s.active)return decline('No simulation running.');
    if(id===1002&&s.filed>=8)return decline('Simulation history is full.');
    if(s.active&&[1002,1008,1009,1023,1034,1833].includes(id))return decline('A simulation is already running.');
    if(id===1005&&!s.filed||id===1110&&!s.chosen)return decline('Open a recorded run first.');
    if([1007,1032,1040,1173,1830,1831,1015,1016].includes(id)){
      if(!s.active&&!s.chosen)return decline('Open a run first.');
      if(id!==1007&&s.page!==103)return decline('Open curves first.');
    }
    if(id===1038&&s.page!==110)return decline('Open the plate map first.');
    if([1032,1038,1015,1016].includes(id)&&!enabledControl(id,arg))return decline('This control is unavailable in the current view.');
    if(![1002,1020,1009,1833].includes(id))return true;
    const label=id===1002?'Start run':id===1020?'Stop and file':id===1009?'Open profile':'Apply layout';
    return {confirm:'CATRINA · '+title+'?',label,valid:()=>!voiceBlocked()&&voiceState()?.key===s.key};
  }
  function runCommand(text,approved=false){
    const guard=voiceGuard(text);
    if(!guard)return null;
    if(guard.confirm&&!approved){decline('Use the on-screen control to confirm this action.');return null;}
    const [pat,id,arg,title]=voiceIntent(text);
    let note=title;
    if(id===0){
      const s=voiceState(),chapter=engine._native_console_location();
      note=inConsole?'CATRINA · '+(chapter>=1&&chapter<=9?'chapter '+chapter:'story'):
        'CATRINA · '+(s.active?'simulation running':'idle')+' · '+s.filed+' filed';
    }else{
      const accepted=engine._native_command(id,arg);requests();
      const state=voiceState();
      if(!accepted||!state||id===1002&&!state.active||id===1020&&state.active){
        decline('Command not applied. Check the CATRINA display.');return null;
      }
      if(id===1040||id===1830)note=engine._native_command(1832,0)&1?'Cq marks on':'Cq marks off';
      else if(id===1002)note='Simulation started.';
      else if(id===1020)note='Simulation stopped · '+state.filed+' filed';
      else if(id===1833)note='Layout applied.';
    }
    window.MissyVoice?.report('answer',note);
    return pat.split('|')[0];
  }
  let rec=null,listening=false;
  function listenVoice(){
    startAudio();
    const R=window.MissyVoice?.Recognition;
    if(!R){window.MissyVoice?.showGuide();return;}
    if(rec){rec.stop();return;}
    rec=new R();rec.lang='en-US';rec.continuous=true;rec.interimResults=true;
    rec.onstart=()=>{listening=true;platformState();};
    rec.onend=()=>{rec=null;listening=false;platformState();};
    rec.onerror=()=>{listening=false;platformState();};
    rec.onresult=e=>{
      for(let i=e.resultIndex;i<e.results.length;i++){
        if(!e.results[i].isFinal)continue;
        return !!runCommand(e.results[i][0].transcript,true);
      }
    };
    try{rec.start();}catch{
      rec=null;listening=false;platformState();
      decline('Could not start voice input. Check microphone access.');
    }
  }
  canvas.addEventListener('pointerdown',()=>{startAudio();},{once:true});
  /* ---- chapter narration -------------------------------------------
     One clip at a time: a new chapter stops and releases the previous one
     before the next is loaded, so narrations can never overlap. The engine
     is told what the audio is doing and draws the state itself.
     ------------------------------------------------------------------ */
  let chapterAudio=null,chapterToken=0,chapterNow=0,mediaClockKey='',resumeVisit=null,currentVisit=null;
  const visitAudio=new Map();
  function tellEngine(state,pos){
    if(engine&&engine._native_set_audio){engine._native_set_audio(state,Math.floor(pos||0));requests();}
  }
  function stopChapterAudio(){
    chapterToken++;chapterNow=0;mediaClockKey='';
    if(chapterAudio){
      const old=chapterAudio;chapterAudio=null;
      old.downloadController?.abort();
      if(old.src.startsWith('blob:'))URL.revokeObjectURL(old.src);
      old.pause();old.removeAttribute('src');old.load();old.remove();
    }
    tellEngine(0,0);
  }
  function syncChapterClock(inspecting=false){
    if(!inConsole)return;
    const sheet=window.CatrinaCues,record=sheet?.chapters[chapterNow-1];
    if(!record || !chapterAudio)return;
    const tick=Math.floor(chapterAudio.currentTime*20)*50;
    const ms=chapterAudio.ended?record.durationMs:Math.min(record.durationMs,Math.max(0,tick));
    const key=[chapterNow,ms,chapterAudio.ended,inspecting].join('/');
    if(mediaClockKey===key)return;
    mediaClockKey=key;
    let caption='';
    if(inspecting)sheet.hide();else caption=sheet.update(chapterNow,ms)||'';
    const elapsed=sheet.chapters.slice(0,chapterNow-1).reduce((sum,c)=>sum+c.durationMs,ms);
    const total=sheet.chapters.reduce((sum,c)=>sum+c.durationMs,0);
    if(inConsole)parent.postMessage({type:'shell-story-time',chapter:chapterNow,ms,elapsed,total,
      caption,inspecting,ended:chapterAudio.ended},'*');
  }
  window.MissyVoice?.bind({
    listen:listenVoice,
    guard:voiceGuard,guideEntries,
    command:text=>runCommand(text),
    speaking:()=>!!chapterAudio&&!chapterAudio.paused&&!chapterAudio.ended,
    stop(){
      if(!chapterAudio||chapterAudio.paused)return;
      chapterAudio.pause();
      if(inConsole){
        shellRun=false;lastTransport=false;
        if(storyPlaying())engine._native_command(1101,0);
        parent.postMessage({type:'shell-pause'},'*');
      }
      tellEngine(3,chapterAudio.currentTime);
    }
  });
  function resumeAudio(a){
    if(!a || a!==chapterAudio || a.ended || selectedPart || (inConsole && (!shellVisible || !shellRun)))return;
    if(!a.paused || a.dataset.starting)return;
    a.dataset.starting='yes';window.MissyVoice?.watch(a,'voiceAnswer');
    a.play().catch(async error=>{
      if(a!==chapterAudio || error.name!=='NotAllowedError' || !inConsole || !shellRun || !shellVisible)throw error;
      // Local-file frames can require a gesture inside the scene for audible playback.
      a.muted=true;
      await a.play();
      a.dataset.needsGesture='yes';
      parent.postMessage({type:'shell-audio-gesture',chapter:chapterNow,needed:true},'*');
    }).then(()=>{
      if(a===chapterAudio && !a.paused)tellEngine(2,a.currentTime);
    }).catch(error=>{
      if(a!==chapterAudio || error.name!=='NotAllowedError')return;
      tellEngine(3,a.currentTime);
      if(inConsole)parent.postMessage({type:'shell-audio-blocked',chapter:chapterNow},'*');
    }).finally(()=>{delete a.dataset.starting;});

  }
  function playChapter(n){
    if(!n||(!voiceOn&&!inConsole)){stopChapterAudio();return;}
    if(n===chapterNow&&chapterAudio){
      if(!inConsole && chapterAudio.ended)chapterAudio.currentTime=0;
      resumeAudio(chapterAudio);return;
    }
    stopChapterAudio();
    const token=++chapterToken;chapterNow=n;
    const a=document.createElement('audio');a.id='story-audio';a.hidden=true;a.preload='auto';
    a.muted=!voiceOn;const track='media/audio/ch'+String(n).padStart(2,'0')+'.mp3';
    document.body.append(a);chapterAudio=a;tellEngine(1,0);
    a.addEventListener('loadedmetadata',()=>{
      if(token!==chapterToken)return;
      restoreVisit(a);
      syncChapterClock(!projecting && inConsole);
    });
    a.addEventListener('timeupdate',()=>{if(token===chapterToken&&!a.paused)tellEngine(2,a.currentTime);});
    a.addEventListener('pause',()=>{if(token===chapterToken&&!a.ended)tellEngine(3,a.currentTime);});
    a.addEventListener('ended',()=>{
      if(token!==chapterToken)return;
      // The shell owns the 2.5 s grace; native standalone playback retains Play All.
      tellEngine(inConsole?3:4,a.duration||0);syncChapterClock(inConsole&&!projecting);
    });
    let triedDirect = false;
    a.addEventListener('error', () => {
      if (token !== chapterToken || a !== chapterAudio) return;
      if (!triedDirect && a.src.startsWith('blob:')) {
        triedDirect = true;
        const failed = a.src;
        attach(track);
        URL.revokeObjectURL(failed);
        return;
      }
      tellEngine(0,0);
      if (inConsole) parent.postMessage({type:'shell-audio-error',chapter:n}, location.protocol==='file:'?'*':location.origin);
    });
    const whenPlayable=()=>{
      if(token===chapterToken && (!inConsole || storyPlaying()!==null))resumeAudio(a);
    };
    if(inConsole){
      // A seek from the final frame can temporarily drop readyState to HAVE_METADATA.
      a.addEventListener('canplay',whenPlayable);
      a.addEventListener('seeked',whenPlayable);
    }else a.addEventListener('canplaythrough',whenPlayable,{once:true});
    // A loopback server without byte-range support cannot reliably seek an MP3.
    // Keep only the current chapter in memory. Drop late responses after navigation.
    function attach(src){
      if(a!==chapterAudio||token!==chapterToken)return;
      a.src=src;a.load();
    }
    if(inConsole){
      a.downloadController=new AbortController();
      fetch(track,{signal:a.downloadController.signal}).then(response=>{
        if(!response.ok)throw Error('Missing audio');
        return response.blob();
      }).then(blob=>{
        if(a===chapterAudio&&token===chapterToken)attach(URL.createObjectURL(blob));
      }).catch(e=>{if(e.name!=='AbortError')attach(track)});
    }else attach(track);
  }
  function restoreVisit(a){
    const saved=resumeVisit,visit=currentVisit;
    if(!saved||!a||a!==chapterAudio||saved.chapter!==chapterNow||!Number.isFinite(a.duration))return;
    const pos=Math.max(0,Math.min(saved.pos,a.duration));
    const confirm=()=>{
      if(a!==chapterAudio||currentVisit!==visit||saved!==resumeVisit)return;
      if(Math.abs(a.currentTime-pos)<=0.05){
        resumeVisit=null;mediaClockKey='';syncChapterClock(!projecting&&inConsole);
      }
    };
    if(Math.abs(a.currentTime-pos)<=0.05)return confirm();
    a.addEventListener('seeked',confirm,{once:true});a.currentTime=pos;
  }
  function toggleChapterAudio(){
    if(inConsole){parent.postMessage({type:shellRun?'shell-pause':'shell-play'},'*');return;}
    if(!voiceOn)return;
    if(!chapterAudio){playChapter(engine._native_audio_chapter());return;}
    if(chapterAudio.ended)chapterAudio.currentTime=0;
    if(chapterAudio.paused)resumeAudio(chapterAudio);else chapterAudio.pause();
  }
  function enableSceneAudio(e){
    if(!e.isTrusted || !voiceOn || !chapterAudio?.dataset.needsGesture)return;
    const a=chapterAudio;a.muted=false;delete a.dataset.needsGesture;
    if(inConsole)parent.postMessage({type:'shell-audio-gesture',chapter:chapterNow,needed:false},'*');
    resumeAudio(a);
  }
  addEventListener('pointerdown',enableSceneAudio,true);
  addEventListener('keydown',enableSceneAudio,true);
  addEventListener('pagehide',stopChapterAudio);
  function platformState(){
    if(engine?._native_platform_state)engine._native_platform_state(engine.HEAPU8.length/1048576,performance.memory?.usedJSHeapSize/1048576||-1,navigator.deviceMemory||0,listening?1:0,soundOn?1:0,voiceOn?1:0,0);
  }
  const inConsole=new URLSearchParams(location.search).has('console-story') && parent!==self;
  let shellRun=!inConsole, shellPainted=false, shellVisible=!inConsole, probe=0, lastTransport=null;
  let projecting=false, detail=false;
  const pauseSurface=document.getElementById('scene-pause');
  // IDs come from the Fortran rasteriser. Rendered parts and their leader labels
  // report the same ID at the visible pixel, including after camera motion.
  const partInfo=new Map([
    [1,['Engineered T-cell membrane','The outer surface of the illustrated T cell faces the target cell.']],
    [2,['T-cell nucleus','The nucleus is shown inside the illustrated T cell.']],
    [3,['T-cell receptor (TCR α/β)','The receptor faces the peptide–HLA complex on the target cell.']],
    [4,['CD3 signalling complex','CD3 is associated with the T-cell receptor on the T-cell side of the contact.']],
    [5,['CD8 co-receptor','CD8 sits on the T-cell side and can contact class I HLA.']],
    [6,['PRAME peptide','A short PRAME-derived peptide is presented in the HLA groove.']],
    [7,['HLA class I heavy chain','The heavy chain forms the peptide-binding groove at the target-cell surface.']],
    [8,['β2-microglobulin','This protein sits alongside the HLA class I heavy chain.']],
    [9,['LFA-1/ICAM-1 adhesion ring','The schematic ring marks adhesion between the two cells around the contact.']],
    [10,['Target-cell membrane','This simulated cell surface carries the illustrated peptide–HLA complex.']],
    [11,['PRAME transcription','The nuclear landmark marks where the target cell transcribes PRAME RNA.']],
    [12,['Ribosome and translation','This landmark represents the production of PRAME protein from RNA.']],
    [13,['Proteasome','This landmark represents the processing of protein into peptide fragments.']],
    [14,['TAP transporter','This landmark marks peptide transport into the endoplasmic reticulum.']],
    [15,['Peptide loading in the ER','The diagram places peptide loading onto HLA class I in the endoplasmic reticulum.']],
    [16,['Surface peptide–HLA complex','The assembled complex is presented at the target-cell surface.']],
    [17,['Peptide traffic','The illustrated particles trace a modelled route through the presentation pathway.']],
    [18,['Released granules','The illustrated granules mark release from the T-cell side of the contact.']],
    [21,['Body surface','The anatomical atlas supplies the outer body surface for orientation.']],
    [22,['Heart chambers','Atlas chamber surfaces locate the heart within the chest.']],
    [23,['Arterial vessels','The atlas shows the arterial vessel geometry.']],
    [24,['Veins','The atlas shows the geometry of the venous system.']],
    [25,['Lymph nodes','The atlas places lymphatic structures in anatomical context.']],
    [26,['Lungs','The lung surfaces locate the thoracic region in the atlas.']],
    [27,['Illustrative tumour nodule','This illustrative nodule marks a location in the body model.']],
    [28,['Cell on the blood route','The cell follows an illustrative trajectory through the vascular scene.']],
    [29,['Marker on the lymph route','The marker follows an illustrative trajectory through the lymphatic scene.']],
    [30,['Pulmonary trunk','The atlas shows the vessel leaving the heart toward the lungs.']],
    [31,['Spleen','The atlas shows the location and surface of the spleen.']],
    [32,['Thymus','The atlas shows the location and surface of the thymus.']],
    [40,['RNA template','The RNA strand serves as the template in this reverse-transcription illustration.']],
    [41,['DNA template strand 1','One of the illustrated DNA strands provides a template for synthesis.']],
    [42,['DNA template strand 2','The complementary DNA strand supplies the other template.']],
    [43,['Reverse primer','The primer marks the start of synthesis on its template.']],
    [44,['Forward primer','The forward primer defines one end of the illustrated amplicon.']],
    [45,['Synthesised DNA','The new strand follows the sequence of its template.']],
    [46,['Hydrolysis probe','The probe and its fragments represent the detection chemistry.']],
    [47,['Free nucleotides','These moving particles represent nucleotide building blocks in solution.']],
    [48,['Reporter','The reporter represents the fluorescent label on the probe.']],
    [49,['Quencher','The quencher represents the probe label associated with suppression of reporter fluorescence.']],
    [50,['Polymerase structure','The scene uses the deposited 8UCU structure as a polymerase model.']]
  ]);
  let cueCamera=null;
  let selectedPart=0,partChapter=0,lastPartKey='',pointerStart=null;
  function describePart(id){
    if(partInfo.has(id))return partInfo.get(id);
    if(id>=101 && id<=116 && id!==106)return ['Neighbouring cell '+(id-100),'A neighbouring cell in the packed-cell model supplies spatial context.'];
    return null;
  }
  function partDetails(id){
    const text=describePart(id);
    return text?{id,name:text[0],description:text[1],structure:[6,7,8,16].includes(id) && [3,9].includes(partChapter)}:null;
  }
  const standPanel=document.createElement('aside');
  standPanel.id='overview-inspection';standPanel.hidden=true;
  standPanel.setAttribute('aria-label','Selected model part');
  standPanel.style.cssText='position:fixed;bottom:1rem;left:1rem;z-index:5;max-width:min(42rem,92vw);padding:.6em 1em;color:#fff4ea;background:#211b28;font:500 clamp(16px,1vw,28px)/1.35 system-ui;border-left:4px solid #ffbd8b';
  standPanel.innerHTML='<strong id="overview-part-name"></strong> <span id="overview-part-description"></span> <button type="button" id="overview-structure">Inspect peptide–HLA</button> <button type="button" id="overview-dismiss">Return to scene</button>';
  if(!inConsole)document.body.append(standPanel);
  function emitPart(){
    const part=partDetails(selectedPart);
    const key=partChapter+'/'+selectedPart;
    if(lastPartKey===key)return;lastPartKey=key;
    if(inConsole)parent.postMessage({type:'shell-overview-part',chapter:partChapter,part},'*');
    else{
      standPanel.hidden=!part;
      if(part){
        standPanel.dataset.part=String(part.id);
        standPanel.querySelector('#overview-part-name').textContent=part.name;
        standPanel.querySelector('#overview-part-description').textContent=part.description;
        standPanel.querySelector('#overview-structure').hidden=!part.structure;
      }
    }
  }
  const partVisits=[];
  let hoverPart=0;
  function setHover(id){
    if(!engine||id===hoverPart)return;
    hoverPart=id;engine._native_command(1815,id);
  }
  function resumeOverview(){
    if(inConsole){parent.postMessage({type:'shell-play'},'*');return;}
    if(storyPlaying()===false)engine._native_command(1101,0);
    if(chapterAudio)resumeAudio(chapterAudio);
  }
  function choosePart(id,remember=true){
    if(!engine)return false;
    const chapter=engine._native_console_location();
    if(chapter<1 || chapter>9)return false;
    if(id && (!describePart(id) || engine._native_command(1814,id)!==1))return false;
    const previous={id:selectedPart,playing:storyPlaying()===true};
    if(remember && selectedPart!==id){
      const ptr=engine._malloc(72);
      try{if(engine._native_console_camera(0,ptr))previous.camera=Array.from(engine.HEAPF64.subarray(ptr/8,ptr/8+9));}
      finally{engine._free(ptr);}
    }
    const selected=engine._native_command(1811,id);
    if(selected!==id)return false;
    if(remember && selectedPart!==id)partVisits.push(previous);
    setHover(0);
    partChapter=chapter;selectedPart=id;
    if(id){
      if(chapterAudio && !chapterAudio.paused)chapterAudio.pause();
      if(storyPlaying())engine._native_command(1101,0);
      if(inConsole){shellRun=false;lastTransport=false;}
      window.CatrinaCues?.hide();
    }
    emitPart();mediaClockKey='';paintFrame();
    return true;
  }
  function restoreCueCamera(){
    if(!cueCamera)return;
    const saved=cueCamera;cueCamera=null;
    if(engine._native_console_location()!==saved.chapter)return;
    const ptr=engine._malloc(72);
    try{engine.HEAPF64.set(saved.pose,ptr/8);engine._native_console_camera(1,ptr);}
    finally{engine._free(ptr);}
  }
  function stepOutPart(){
    const previous=partVisits.pop();
    if(previous?.camera){
      const ptr=engine._malloc(72);
      try{engine.HEAPF64.set(previous.camera,ptr/8);engine._native_console_camera(1,ptr);}
      finally{engine._free(ptr);}
    }
    if(previous?.id && choosePart(previous.id,false))return;
    if(clearPart() && previous?.playing)resumeOverview();
  }
  function clearPart(){
    partVisits.length=0;setHover(0);
    if(!selectedPart)return false;
    engine._native_command(1811,0);selectedPart=0;restoreCueCamera();
    emitPart();mediaClockKey='';paintFrame();return true;
  }
  function pickPixel(clientX,clientY,projected){
    if(!engine)return 0;
    const chapter=engine._native_console_location();
    if(chapter<1 || chapter>9)return 0;
    const box=canvas.getBoundingClientRect();
    const scale=Math.min(box.width/canvas.width,box.height/canvas.height);
    const x=projected?(clientX-box.left)*canvas.width/box.width:
      (clientX-box.left-(box.width-canvas.width*scale)/2)/scale;
    const y=projected?(clientY-box.top)*canvas.height/box.height:
      (clientY-box.top-(box.height-canvas.height*scale)/2)/scale;
    if(x<0||y<0||x>=canvas.width||y>=canvas.height)return 0;
    return engine._native_command(1810,Math.floor(x)+canvas.width*Math.floor(y));
  }
  function inspectAt(x,y,projected){
    const id=pickPixel(x,y,projected);
    if(id>0)return choosePart(id);
    const cleared=clearPart();
    if(cleared)resumeOverview();
    return cleared;
  }
  function showStructure(){
    if(!engine || ![3,9].includes(engine._native_console_location()))return;
    if(inConsole)parent.postMessage({type:'shell-inspect-structure-open'},'*');
    clearPart();window.CatrinaCues?.hide();
    if(storyPlaying())engine._native_command(1101,0);
    if(inConsole){shellRun=false;lastTransport=false;}
    engine._native_command(1600,0);requests();paintFrame();
  }
  standPanel.querySelector('#overview-dismiss').onclick=()=>{clearPart();canvas.focus();};
  standPanel.querySelector('#overview-structure').onclick=showStructure;
  addEventListener('catrina-inspect-structure',showStructure);
  addEventListener('catrina-inspect-visible-part',e=>{if(Number.isInteger(e.detail) && choosePart(e.detail))e.preventDefault();});
  addEventListener('catrina-inspect-overview',e=>{
    if(e.detail!=='t-cell' || !engine || ![3,9].includes(engine._native_console_location()))return;
    if(choosePart(1))return;
    // The anatomy and cell panels occupy different depth bands of the same native scene.
    const ptr=engine._malloc(72);
    try{
      if(!engine._native_console_camera(0,ptr))return;
      const pose=engine.HEAPF64.slice(ptr/8,ptr/8+9);
      cueCamera={chapter:engine._native_console_location(),pose};
      const cell=pose.slice();cell[7]=760;cell[8]=760;
      engine.HEAPF64.set(cell,ptr/8);engine._native_console_camera(1,ptr);paintFrame();
      if(!choosePart(1)){restoreCueCamera();paintFrame();}
    }finally{engine._free(ptr);}
  });
  function listParts(){
    if(!engine || engine._native_console_location()<1 || engine._native_console_location()>9)return [];
    return [...partInfo.keys(),...Array.from({length:16},(_,i)=>101+i)].filter(id=>id!==106 && engine._native_command(1814,id)===1);
  }
  function cyclePart(direction){
    if(!engine || engine._native_console_location()<1 || engine._native_console_location()>9)return false;
    const ids=listParts();
    const from=ids.indexOf(selectedPart);
    for(let i=1;i<=ids.length;i++){
      const cursor=from<0 && direction<0?0:from;
      const id=ids[(cursor+direction*i+ids.length*2)%ids.length];
      if(engine._native_command(1814,id)===1)return choosePart(id);
    }
    return false;
  }
  addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!engine)return;
    const target=e.target===pauseSurface || e.target===canvas;
    if(e.key==='Escape' && selectedPart && !document.querySelector('dialog[open]')){
      e.preventDefault();e.stopImmediatePropagation();stepOutPart();return;
    }
    if(!target)return;
    const direction=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
    if(direction && cyclePart(direction)){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  canvas.addEventListener('pointerdown',e=>{
    if(e.isPrimary && e.button===0)pointerStart={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  });
  canvas.addEventListener('pointermove',e=>{
    if(pointerStart && Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)>5)pointerStart.moved=true;
    if(!pointerStart && !projecting){const id=pickPixel(e.clientX,e.clientY,false);setHover(id);canvas.style.cursor=id>0?'pointer':'';}
  });
  canvas.addEventListener('pointerup',e=>{
    const start=pointerStart;pointerStart=null;
    if(start?.id!==e.pointerId || start.moved || Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)return;
    // Run after native button dispatch so an instrument control can navigate first.
    const chapter=engine._native_console_location();
    queueMicrotask(()=>{if(chapter>=1 && chapter<=9 && chapter===engine._native_console_location())inspectAt(e.clientX,e.clientY,false);});
  });
  canvas.addEventListener('pointercancel',()=>{pointerStart=null;});
  pauseSurface.setAttribute('aria-label','Explore the model. Select a part by clicking or using the left and right arrow keys. Drag to orbit. Escape clears a selection.');

  for(const surface of [canvas,pauseSurface])surface.addEventListener('pointerleave',()=>setHover(0));
  function fitProjection(){
    if(!projecting)return;
    // The logical content spans [330,1920) x [110,816). Native input uses the full canvas after pause.
    const scale=Math.min(innerWidth/1590,innerHeight/706);
    const style=document.body.style;
    style.setProperty('--scene-width',1920*scale+'px');
    style.setProperty('--scene-height',1080*scale+'px');
    style.setProperty('--scene-left',((innerWidth-1590*scale)/2-330*scale)+'px');
    style.setProperty('--scene-top',((innerHeight-706*scale)/2-110*scale)+'px');
  }
  let gesture=null,activityAt=-Infinity,holdTimer=0;
  function activity(force=false){
    const now=performance.now();
    if(force||now-activityAt>=250){activityAt=now;parent.postMessage({type:'shell-activity'},'*');}
  }
  function forwardPointer(kind,x,y,scroll=0){
    // Fortran input is expressed in framebuffer pixels, including the hidden margins.
    const box=canvas.getBoundingClientRect();
    engine._native_event(kind,(x-box.left)*canvas.width/box.width,(y-box.top)*canvas.height/box.height,scroll);
  }
  function endGesture(){
    if(!gesture)return;
    const {id,drag}=gesture;
    gesture=null;
    clearInterval(holdTimer);
    if(drag)engine._native_event(7,0,0,0);
    if(pauseSurface.hasPointerCapture(id))pauseSurface.releasePointerCapture(id);
  }
  function setProjection(on,paintNow=true){
    if(projecting===on)return;
    if(!on)endGesture();
    projecting=on;
    engine._native_command(1680,on?1:0);
    if(paintNow)paintFrame();
    fitProjection();
    document.body.classList.toggle('projecting',on);

  }
  addEventListener('resize',fitProjection);
  function projectionTransport(){
    if(selectedPart && !shellRun)clearPart();
    parent.postMessage({type:shellRun?'shell-pause':'shell-play'},'*');
  }
  pauseSurface.addEventListener('pointerdown',e=>{
    if(!projecting||gesture||!e.isPrimary||e.button!==0)return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,start:e.timeStamp,drag:false};
    pauseSurface.setPointerCapture(e.pointerId);
    activity(true);
    holdTimer=setInterval(activity,500);
  });
  function moveGesture(e){
    if(!gesture.drag && Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>5){
      gesture.drag=true;
      forwardPointer(1,gesture.x,gesture.y);
    }
    if(gesture.drag)forwardPointer(2,e.clientX,e.clientY);
  }
  pauseSurface.addEventListener('pointermove',e=>{
    activity();
    if(gesture?.id===e.pointerId)moveGesture(e);
    else if(!gesture){const id=pickPixel(e.clientX,e.clientY,true);setHover(id);pauseSurface.style.cursor=id>0?'pointer':'grab';}
  });
  pauseSurface.addEventListener('pointerup',e=>{
    if(gesture?.id!==e.pointerId)return;
    moveGesture(e);
    const tap=!gesture.drag;
    if(gesture.drag)forwardPointer(3,e.clientX,e.clientY);
    endGesture();activity(true);
    if(tap){
      inspectAt(e.clientX,e.clientY,true);
      parent.postMessage({type:'shell-reveal'},'*');
    }
  });
  for(const name of ['pointercancel','lostpointercapture'])pauseSurface.addEventListener(name,e=>{
    if(gesture?.id===e.pointerId)endGesture();
  });
  pauseSurface.addEventListener('wheel',e=>{
    e.preventDefault();activity();forwardPointer(6,e.clientX,e.clientY,Math.sign(e.deltaY));
  },{passive:false});
  // Keyboard activation and assistive technologies can issue clicks without a pointer sequence.
  pauseSurface.addEventListener('click',e=>{if(e.detail===0)parent.postMessage({type:'shell-reveal'},'*');});
  addEventListener('keydown',e=>{
    if(!projecting || (e.code!=='Space' && e.key!=='Escape') ||
       document.querySelector('dialog[open]') || (e.code==='Space' && e.target?.closest('button:not(#scene-pause),a,area')))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    if(e.key==='Escape')parent.postMessage({type:'shell-escape'},'*');
    else {activity(true);projectionTransport();}
  },true);
  let lastProvenance='';
  function reportProvenance(isChapter){
    if(!isChapter){lastProvenance='';return;}
    const chapter=engine._native_console_location();
    if(chapter<1 || chapter>9)return;
    const matched=(chapter===3||chapter===9) && engine.HEAP32[probe/4+5]===1;
    const label=matched?'Experimental structure \u00b7 simulated motion':'Simulated teaching scene';
    const key=chapter+'|'+label;
    if(lastProvenance!==key){
      lastProvenance=key;
      parent.postMessage({type:'shell-provenance',id:'ch'+chapter,label},'*');
    }
  }
  let following=false;
  function storyPlaying(){
    if(!engine?._native_animation_state)return null;
    if(!probe)probe=engine._malloc(96);
    engine._native_animation_state(probe,probe+32);
    if(engine.HEAP32[probe/4]!==107)return null;
    return engine.HEAP32[probe/4+7]===1;
  }
  addEventListener('message',e=>{
    if(!inConsole || e.source!==parent)return;
    const d=e.data;
    if(d?.type==='story-return' && engine && d.chapter>=1 && d.chapter<=9){
      following=false;engine._native_console_view(d.chapter);requests();paintFrame();return;
    }
    if(d?.type==='story-follow' && engine && d.id===1220){
      following=true;setProjection(false);engine._native_command(d.id,0);requests();paintFrame();return;
    }
    if(d?.type==='story-camera' && engine && storyPlaying()!==null && [1157,1181,1182,1183,1184,1185,1186,1187].includes(d.id)){
      engine._native_command(d.id,d.arg);requests();paintFrame();
      storyPlaying();parent.postMessage({type:'story-labels',on:engine.HEAP32[probe/4+6]===1},'*');return;
    }
    if(d?.type==='shell-clear-part'){stepOutPart();return;}
    if(d?.type==='shell-part-structure' && partDetails(selectedPart)?.structure){showStructure();return;}
    if(d?.type==='shell-list-parts'){
      parent.postMessage({type:'shell-parts',chapter:engine?._native_console_location(),
        parts:listParts().map(id=>({id,name:describePart(id)[0]}))},'*');return;
    }
    if(d?.type==='shell-choose-part'){choosePart(d.id);return;}
    if(d?.type==='shell-save-view' && d.visit===currentVisit){
      if(d.discard)visitAudio.delete(d.visit);
      else if(chapterAudio)visitAudio.set(d.visit,resumeVisit?.chapter===chapterNow?resumeVisit:{chapter:chapterNow,pos:chapterAudio.currentTime});
    }
    if(d?.type==='shell-destination'){
      if(selectedPart && (d.id!=='ch'+partChapter || d.visit!==currentVisit))clearPart();
      currentVisit=d.visit;
      resumeVisit=visitAudio.get(d.visit)||null;
      if(resumeVisit?.chapter===chapterNow && chapterAudio && chapterAudio.readyState){
        restoreVisit(chapterAudio);
      }
    }
    if(d?.type==='shell-replay-final' && chapterNow===9 && chapterAudio){resumeVisit=null;chapterAudio.currentTime=0;resumeAudio(chapterAudio);}
    if(d?.type!=='shell-run')return;
    if(e.data.visible===true && !shellVisible)mediaClockKey='';
    shellRun=e.data.run===true;shellVisible=e.data.visible===true;
    detail=e.data.detail===true && !shellRun;
    const play=storyPlaying();
    if(shellVisible && play!==null && play!==shellRun){engine._native_command(1101,0);lastTransport=shellRun;}
    if(!shellRun && chapterAudio && !chapterAudio.paused)chapterAudio.pause();
    else if(shellRun && play!==null && chapterAudio?.readyState>=2)resumeAudio(chapterAudio);
  });
  let focusProbe=0,focusDirty=true,reportedFocus=null,reportedStructure=false;
  function reportFocus(onMolecule){
    if(onMolecule && !focusDirty)return;
    let focused=false;
    if(onMolecule){
      if(!focusProbe)focusProbe=engine._malloc(1558*4);
      engine._native_probe(focusProbe,1558);
      focused=engine.HEAP32[focusProbe/4+1548]>0;
    }
    focusDirty=!onMolecule;
    if(focused!==reportedFocus || onMolecule!==reportedStructure){
      reportedStructure=onMolecule;
      reportedFocus=focused;
      parent.postMessage({type:'shell-focus-state',focused,inStructure:onMolecule},'*');
    }
  }
  for(const name of ['pointerup','keydown'])window.addEventListener(name,()=>{focusDirty=true;},true);
  addEventListener('message',e=>{
    if(!inConsole || e.source!==parent || e.data?.type!=='shell-focus-back' || !engine)return;
    storyPlaying();
    if(engine.HEAP32[probe/4]===129){
      focusDirty=true;
      reportFocus(true);
      engine._native_command(1601,0);requests();paintFrame();
    }
    focusDirty=true;
  });
  const directEntry=inConsole && new URLSearchParams(location.search).has('direct');
  let pollDestination;
  const reviewTools=document.getElementById('review-tools');
  const qcReview=document.getElementById('qc-open'), roleReview=document.getElementById('role-settings');
  let demoPage=false;
  if(parent!==self && location.search.includes('workbench'))addEventListener('message',e=>{
    if(e.source!==parent || e.data?.type!=='workbench-back')return;
    if(sourceList.open)sourceList.close();
    else if(demos.open)demos.close();
    else if(document.querySelector('dialog[open]'))document.querySelector('dialog[open]').close();
    else if(demoPage){
      engine._native_startup_state(workbenchState);
      const originPage=engine.HEAP32[workbenchState/4];
      if(originPage===129){
        if(!focusProbe)focusProbe=engine._malloc(1558*4);
        engine._native_probe(focusProbe,1558);
        if(engine.HEAP32[focusProbe/4+1548]>0){
          engine._native_command(1601,0);paintFrame();canvas.focus();return;
        }
      }
      const wasChapter=originPage===107;
      engine._native_command(1823,0);paintFrame();requests();
      engine._native_startup_state(workbenchState);
      if(wasChapter && engine.HEAP32[workbenchState/4]!==107)stopChapterAudio();
      if(presetDepth>=0 && engine._native_command(1822,0)===presetDepth){
        presetDepth=-1;demos.showModal();
      }else canvas.focus();
    }
  });
  let workbenchState=0, workbenchPage=0, compactRows=false, initializing=false;
  function fitWorkbench(){
    // Native logical dimensions, not CSS magnification. On page 100 the last
    // rail ends at y=778, followed by a status line at height-25. On 101
    // draw_therapy_page chooses its larger value glyphs for rows >=42 tall.
    // Avoid allocating an 8K buffer on a 4K monitor or crowding the input rows.
    const host=document.getElementById('native-viewport');
    const extent=host?.clientHeight || Math.max(1,innerHeight-reviewTools.offsetHeight);
    let w=1920,h=1080;
    if(workbenchPage===100 && innerWidth<3000){
      w=Math.max(1600,Math.min(1920,Math.round(824*innerWidth/extent)));
      h=Math.max(824,Math.min(1080,Math.round(w*extent/Math.max(1,innerWidth))));
    }else if(workbenchPage===101 && innerWidth<3000){
      h=1024;
    }else if(compactRows && innerWidth<3000){
      // A seven-channel matrix ends at y=708. Keep its three notes and
      // action row clear. Unmapped user files retain the taller source table.
      w=1760;h=900;
    }
    engine._native_event(5,w,h,0);
  }
  // Compare history only across a synchronous simulation tick. Importing,
  // stopping, browsing history and manual exports all happen outside it.
  let captureState=0;
  const generatedSlots=new Map();
  function runningHistory(){
    if(!captureState)return -1;
    engine._native_therapy_status(captureState);
    const i=captureState/4;
    return engine.HEAP32[i]===1?engine.HEAP32[i+1]:-1;
  }
  const missingTransfers=new Set();
  function transferCheck(){
    for(const id of missingTransfers)if(generatedSlots.has(id))missingTransfers.delete(id);
    const open=()=>canvas.focus();
    const lines=Array.from(missingTransfers,id=>({label:'Run '+id+' · Automatic transfer unavailable',
      detail:'The simulated run is in CATRINA history. Open Results and quality, select this run and save the RDMLt manually. A later transfer for another run does not restore this archive.',open}));
    MissyAlerts.set('CA-215',!!lines.length,{missing:lines.length},open,transferCheck,[...missingTransfers].join(','),lines);
  }
  function captureCompletedRun(before){
    if(before<0)return;
    engine._native_therapy_status(captureState);
    const i=captureState/4,id=engine.HEAP32[i+1];
    if(id!==before+1||engine.HEAP32[i+2]!==id)return;
    // The usual UI request queue has already been serviced. Consume just
    // this export here so it cannot trigger a download or a second message.
    MissyAlerts.set('CA-212',false);
    generatedSlots.delete(id);sourceRuns.delete(id);submittedFiles.delete(id);
    try{
      engine._native_command(1006,0);
      if(engine._native_request()!==2)throw Error('Archive request failed');
      const bytes=MissyBrowser.bytes(engine),name='CATRINA-run-'+id+'.rdmlt';
      if(!bytes.length)throw Error('Archive is empty');
      const copy=bytes.slice();
      parent.postMessage({type:'generated-qc',name,bytes},'*',[bytes.buffer]);
      generatedSlots.set(id,copy);
    }catch(error){
      missingTransfers.add(id);
      console.warn('CATRINA could not archive simulated run '+id,error);
    }
    transferCheck();
  }
  // Simulation-only restart journal. The native engine owns the seed, cycle
  // boundaries, measurements and batch transitions. Reissue its own exported
  // profiles or demo numbers and the precise elapsed times it consumed.
  // Never persist the Wasm heap, file contents, input events or story timer.
  const resumeSim=(()=>{
    let cp,ptr,enabled=false,waiting=false,dirty=false,session=[],current=null,completed=0;
    let lastCycle=-1,lastSaved=0,preset=0,disabled=false;
    const encode=new TextEncoder(),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    function info(m=engine,p=ptr){
      m._native_therapy_status(p);
      return Array.from(m.HEAP32.subarray(p/4,p/4+16));
    }
    function warning(err){
      if(disabled)return;
      disabled=true;
      const note=document.createElement('div');
      note.setAttribute('role','status');
      note.style.cssText='position:fixed;left:1rem;bottom:1rem;max-width:min(38em,88vw);padding:.8em;background:#211624;color:#ffcf98;border:1px solid currentColor;z-index:102';
      note.textContent='Recovery unavailable · '+err.message+' ';
      const close=document.createElement('button');close.textContent='Dismiss';
      close.onclick=()=>note.remove();note.append(close);document.body.append(note);
    }
    function profile(m){
      m._native_command(1003,0);
      if(m._native_request()!==2)throw Error('Could not export simulation settings.');
      const text=decoder.decode(MissyBrowser.bytes(m));
      const data=JSON.parse(text);
      if(data.format!=='catrina-prame-profile/1'||data.patientCodes?.some(Boolean))
        throw Error('Profiles with custom sample codes stay in this session.');
      return text;
    }
    function check(ok){if(!ok)throw Error('The saved simulation could not be reproduced.');}
// The two-well teaching replay is a separate native clock. Save only
    // elapsed ticks and well controls, never mouse paths or keyboard input.
    let well=null,probePtr=0;
    function inspectWell(m,p){
      m._native_probe(p,1560);
      return Array.from(m.HEAP32.subarray(p/4+1409,p/4+1424));
    }
    function playWell(m,saved){
      const p=m._malloc(1560*4);
      try{
        check(p&&Array.isArray(saved.events)&&saved.events.length<=100000);
        check(typeof saved.profile==='string'&&saved.profile.length<65536&&JSON.parse(saved.profile).format==='catrina-prame-profile/1');
        check(MissyBrowser.input(m,encode.encode(saved.profile),'_native_therapy_file')===1);
        check(profile(m)===saved.profile);
        m._native_command(1499,0);
        for(const v of saved.events){
          if(Array.isArray(v)){
            check([1500,1501,1502,1503,1505,1506].includes(v[0])&&[-1,0,1].includes(v[1]));
            m._native_command(v[0],v[1]);
          }else{check(Number.isFinite(v)&&v>0);m._native_tick(v);}
        }
        check(same(inspectWell(m,p),saved.state));
      }finally{if(p)m._free(p);}
    }
    function recordControl(id,arg){
      if(well&&[1500,1501,1502,1503,1505,1506].includes(id)){
        well.events.push([id,arg]);lastSaved=0;
      }
    }
    function wellTick(ms){
      if(!well){
        check(info()[1]===completed);
        well={profile:profile(engine),events:[]};lastSaved=0;
        if(!probePtr)probePtr=engine._malloc(1560*4);
        check(probePtr);
      }
      if(ms>0&&(!well.paused||!lastSaved))well.events.push(ms);
      if(performance.now()-lastSaved<500&&lastSaved)return;
      const state=inspectWell(engine,probePtr);
      lastSaved=performance.now();
      if(state[6]===0&&state[2]===state[8]){
        if(dirty){dirty=false;cp.clear().catch(warning);}
        well.state=state;well.paused=true;return;
      }
      if(well.paused&&same(state,well.state))return;
      well.state=state;well.paused=state[6]===0;
      check(well.events.length<=100000);
      dirty=true;cp.save({runs:session,well}).catch(warning);
    }

    function replay(m,record){
      const p=m._malloc(64);
      try{
        check(p&&info(m,p)[1]===0&&Array.isArray(record.runs)&&(record.well||record.runs.length>0)&&record.runs.length<=8);
        for(const run of record.runs){
          check(Number.isInteger(run.demo)&&run.demo>=0&&run.demo<=6&&Array.isArray(run.ticks)&&run.ticks.length<=500000);
          if(run.demo)m._native_command(1024,run.demo);
          else{
            check(typeof run.profile==='string'&&run.profile.length<65536&&JSON.parse(run.profile).format==='catrina-prame-profile/1');
            check(MissyBrowser.input(m,encode.encode(run.profile),'_native_therapy_file')===1);
            check(profile(m)===run.profile);
            m._native_command(1002,0);
          }
          check(same(info(m,p),run.started));
          for(const ms of run.ticks){
            check(Number.isFinite(ms)&&ms>0);
            m._native_tick(ms);
          }
          if(run.stopped)m._native_command(1020,0);
          check(same(info(m,p),run.state));
        }
        if(record.well){check(!info(m,p)[0]);playWell(m,record.well);}
        else check(info(m,p)[0]===1);
        m._native_request();m._native_sound();
      }finally{if(p)m._free(p);}
    }
    async function init(){
      if(!window.MissyCheckpoint||!workbenchState||inConsole||location.search.includes('fault-game'))return;
      waiting=true;
      try{
        ptr=statusPtr();check(ptr);
        cp = MissyCheckpoint.open('catrina','v1',{checkReplay:true});
        let record;
        try {
          record = await cp.load();
        } catch (err) {
          if (err.code !== 'NO_USABLE_CHECKPOINT') throw err;
          if (!window.confirm('Neither CATRINA save is readable. Discard both CATRINA saves? Other workspaces and backup files will be kept.'))
            throw err;
          await cp.clear();
          warning(new Error('CATRINA slot cleared. Restore your backup in Status and reopen.'));
          return;
        }
        if(record){
          const state=record.well?.state||record.runs.at(-1).state;
          const decision=await cp.offer('CATRINA',record.well?'Two-well teaching replay at cycle '+state[0]+' of '+state[8]+'.':'Virtual run '+(state[1]+1)+' · cycle '+state[7]+' of '+state[14]+'. Earlier simulated runs will reopen in history.');
          if(decision==='discard')await cp.clear();
          else{
            // Validate on a disposable native instance before changing the workbench.
            const scratch=await MissyBrowser.load();
            replay(scratch,record);
            check(!info()[0]&&!info()[1]);
            replay(engine,record);
            session=record.runs;completed=info()[1];
            if(record.well){well=record.well;probePtr=engine._malloc(1560*4);check(probePtr);}
            else current=session.at(-1);
            lastCycle=state[7];dirty=true;
            fitWorkbench();paintFrame();
          }
        }
        enabled=true;
      }catch(err){warning(err);}
      finally{waiting=false;last=performance.now();}
    }
    function tick(ms,page){
      if(!enabled||disabled)return engine._native_tick(ms);
      let before;
      try{
        before=info();
        if(!before[0]&&current)finish(before,true);
        if(well&&page!==121){
          well=null;
          if(dirty){dirty=false;cp.clear().catch(warning);}
        }
        if(before[0]&&!current){
          check(before[1]===completed&&page!==107);
          current={demo:preset,profile:preset?null:profile(engine),started:before,ticks:[]};
          preset=0;session.push(current);lastCycle=-1;
        }
      }catch(err){warning(err);return engine._native_tick(ms);}
      const changed=engine._native_tick(ms);
      if(!current){
        if(page===121)try{wellTick(ms)}catch(err){warning(err);}
        return changed;
      }
      try{
        if(ms>0&&!(page>=120&&page<=129))current.ticks.push(ms);
        const state=info();
        if(!state[0])finish(state,false);
        else if(lastCycle!==state[7]||performance.now()-lastSaved>=500){
          check(current.ticks.length<=500000);
          lastSaved=performance.now();lastCycle=state[7];
          current.state=state;dirty=true;
          cp.save({runs:session}).catch(warning);
        }
      }catch(err){warning(err);}
      return changed;
    }
    function finish(state,stopped){
      current.state=state;current.stopped=stopped;completed=state[1];current=null;
      if(dirty){dirty=false;cp.clear().catch(warning);}
    }
    function watch(){
      const command=engine._native_command,event=engine._native_event;
      engine._native_event=(kind,x,y,value)=>{
        if(well&&!disabled&&kind===1){
          engine._native_probe(probePtr,1560);
          const a=engine.HEAP32.subarray(probePtr/4,probePtr/4+1560);
          for(let k=9+(a[1]-1)*7;k>=9;k-=7){
            if(a[k+6]&&x/a[4]>=a[k+2]&&x/a[4]<=a[k+2]+a[k+4]&&y/a[4]>=a[k+3]&&y/a[4]<=a[k+3]+a[k+5]){
              recordControl(a[k],a[k+1]);break;
            }
          }
        }
        return event(kind,x,y,value);
      };
      engine._native_command=(id,arg)=>{
        const wasIdle=id===1024&&enabled&&!disabled&&!info()[0];
        const keyboard=well&&!disabled&&id===1816&&arg===2;
        if(keyboard)engine._native_probe(probePtr,1560);
        const ret=command(id,arg);
        if(keyboard&&ret>0){
          const k=probePtr/4+9+(ret-1)*7;
          recordControl(engine.HEAP32[k],engine.HEAP32[k+1]);
        }else recordControl(id,arg);
        if(wasIdle&&info()[0])preset=arg;
        return ret;
      };
    }
    return {init,tick,watch,get waiting(){return waiting}};
  })();

  // A direct chapter already has its first native frame before the shell
  // reveals it. Coalesce only repaints within the first 50 ms cue interval. Keep
  // ticking and servicing requests, including when a track fails to load.
  let startupAudio=null, startupUntil=0, pendingPaint=false;
  function waitForStoryClock(isChapter){
    if(!startupAudio)return false;
    if(isChapter && shellRun && projecting && !gesture && !selectedPart &&
       startupAudio===chapterAudio && !startupAudio.error &&
       startupAudio.currentTime<0.05 && performance.now()<startupUntil)return true;
    startupAudio=null;
    return false;
  }
  let recoveryStarted=false;
  function frame(t){
    if(workbenchState){
      engine._native_startup_state(workbenchState);
      const page=engine.HEAP32[workbenchState/4];
      const selectedSlot=page===102?chosenRun():0;
      const hideSop=!sourceRuns.get(selectedSlot),hideDownload=!submittedFiles.has(selectedSlot);
      if(sopButton.hidden!==hideSop)sopButton.hidden=hideSop;
      if(downloadSource.hidden!==hideDownload)downloadSource.hidden=hideDownload;
      if(!downloadSource.hidden){
        const label=submittedFiles.get(selectedSlot).name+' · Entire submitted file. Export RDMLt creates a new copy with the current settings.';
        if(downloadSource.title!==label)downloadSource.title=label;
      }
      initializing=page===112 || page===113;
      if(!initializing&&!recoveryStarted){
        recoveryStarted=true;resumeSim.watch();resumeSim.init();
      }
      if(resumeSim.waiting){last=t;requestAnimationFrame(frame);return;}
      const canBack=engine._native_command(1822,0)>0 || !!document.querySelector('dialog[open]');
      if(demoPage!==canBack){
        demoPage=canBack;
        parent.postMessage({type:'demo-page',open:demoPage},'*');
      }
      const compact=page===119 || (page===102 && selectedSlot>0 &&
        (generatedSlots.has(selectedSlot) || syntheticArchives.has(submittedFiles.get(selectedSlot))));
      if(page!==workbenchPage || compact!==compactRows){
        workbenchPage=page;compactRows=compact;fitWorkbench();
      }
    }
    const locationCode=engine._native_console_location();
    const isChapter=locationCode>=1 && locationCode<=9;
    if(following && isChapter){following=false;parent.postMessage({type:'story-restored'},'*');}
    // Projection has its own camera controls. Keep the reader on ordinary
    // workbench and structure views without exposing unrelated QC actions.
    const hideReview=initializing || (inConsole && isChapter) || (!workbenchState && !inConsole);
    const hideQC=workbenchPage!==100 && !(parent!==self && workbenchPage===101);
    if(reviewTools.hidden!==hideReview || qcReview.hidden!==hideQC){
      if((hideReview && reviewTools.contains(document.activeElement)) ||
         (hideQC && [qcReview,roleReview].includes(document.activeElement)))canvas.focus();
      qcReview.hidden=roleReview.hidden=hideQC;
      reviewTools.hidden=hideReview;
      if(!hideReview && workbenchState)fitWorkbench();
    }
    if(pollDestination)pollDestination();
    if(selectedPart && engine._native_console_location()!==partChapter)clearPart();
    if(inConsole && !shellPainted && !directEntry){
      paintFrame();shellPainted=true;
      parent.postMessage({type:'shell-painted'},'*');
    }
    if(inConsole && !shellVisible){lastProvenance='';if(!directEntry)setProjection(false);last=t;requestAnimationFrame(frame);return;}
    if(!inConsole && selectedPart && storyPlaying()){clearPart();if(chapterAudio)resumeAudio(chapterAudio);}
    if(inConsole){
      const play=storyPlaying();
      reportFocus(engine.HEAP32[probe/4]===129);
      reportProvenance(play!==null);
      setProjection(play!==null);
      if(play!==null && !chapterAudio)playChapter(engine._native_console_location());
      if(chapterAudio){
        const inspecting=play===null || detail || !!selectedPart;
        if(inspecting && !chapterAudio.paused)chapterAudio.pause();
        syncChapterClock(inspecting);
      }else window.CatrinaCues?.hide();
      if(play!==null && play!==lastTransport){lastTransport=play;shellRun=play;parent.postMessage({type:'shell-transport',playing:play},'*');}
      if(!shellRun && play===null && engine.HEAP32[probe/4]!==129){last=t;requestAnimationFrame(frame);return;}
    }

    if(t-platformAt>1000){platformAt=t;platformState();}
    const before=runningHistory();
    const changed=resumeSim.tick(inConsole&&!shellRun?0:t-last,workbenchState?engine.HEAP32[workbenchState/4]:0);last=t;
    const paint=(changed || pendingPaint) && !waitForStoryClock(isChapter);
    pendingPaint=!paint && !!(changed || pendingPaint);
    const storyFrame=directEntry && isChapter && shellRun && paint;
    const start=storyFrame?performance.now():0;
    if(paint)paintFrame();
    requests();captureCompletedRun(before);pollSound();
    // A slow 4K paint can leave another frame due immediately. Give input
    // and transport messages a turn first. Keep the native elapsed-time clock.
    if(storyFrame && performance.now()-start>1000/60)
      setTimeout(()=>requestAnimationFrame(frame),0);
    else requestAnimationFrame(frame);
  }
  try{
    engine=await MissyBrowser.load();
    // Exposed for diagnostics only; all UI decisions are made by exported Fortran procedures.
    if(parent!==self && new URLSearchParams(location.search).has('workbench')){
      // Run the same startup checks before the first workbench frame.
      const state=engine._malloc(16);
      try{
        // The first native tick allocates pixels before check 1. Set the stage
        // first so we do not rasterize a hidden 5120 x 3600 introduction.
        engine._native_event(5,1920,1080,0);
        engine._native_command(1300,0);
        for(let i=0;i<64;i++){
          engine._native_tick(0);
          engine._native_startup_state(state);
          if(engine.HEAP32[state/4+2])break;
          if(engine.HEAP32[state/4+3]){engine._native_command(1301,0);break;}
        }
      }finally{engine._free(state);}
    }
    window.NativeTransport={engine};
    if((inConsole || location.search.includes('workbench')) && window.MissyNativeFooter){
      paintFrame=MissyNativeFooter(engine,canvas,()=>{
        if(inConsole)return {status:chapterAudio&&!chapterAudio.paused?'Playing':'Ready',
          runs:null,sound:soundOn,voice:voiceOn};
        const s=voiceState();
        return {status:s?(s.active?'Running':'Ready'):'Preparing',runs:s?.filed??null,
          sound:soundOn,voice:voiceOn};
      },(kind,on)=>{
        if(kind==='sound'){soundOn=on;if(on)startAudio();}
        else{
          voiceOn=on;
          if(chapterAudio)chapterAudio.muted=!on;
        }
        platformState();
        paintFrame();
        return true;
      });
    }
    if(parent!==self)parent.postMessage({type:'shell-run-ready'},'*');
    if(inConsole)pollDestination=MissyConsoleNative('catrina',engine,()=>{
      const play=storyPlaying(); if(play!==null && play!==shellRun){engine._native_command(1101,0);lastTransport=shellRun;}
      // The destination is painted below, after processing native requests.
      if(directEntry)setProjection(play!==null,false);
      requests();paintFrame();
      pendingPaint=false;
      startupAudio=directEntry && play!==null ? chapterAudio : null;
      startupUntil=performance.now()+1500;
    });
    // Registered after MissyConsoleNative has queued the target and visit.
    // While the shell covers the scene there is no animation to wait for.
    // Retain the normal post-paint acknowledgement and frame-loop fallback.
    if(directEntry)for(const type of ['pointerdown','wheel','keydown'])
      addEventListener(type,()=>{startupAudio=null;},{capture:true,passive:true});
    if(directEntry)addEventListener('message',e=>{
      if(e.source===parent && e.data?.type==='shell-destination' && !shellVisible)pollDestination();
    });
    if(inConsole && !directEntry){engine._native_command(1026,0);requests();}
    
    MissyBrowser.bindCanvas(engine,canvas,requests,12);
    for(const name of ['pointerleave','pointercancel','lostpointercapture'])
      canvas.addEventListener(name,()=>{engine._native_event(7,0,0,0);});
    // Keys are taken from the window, so typing still reaches the application when the canvas
    // has lost keyboard focus (clicking the page chrome, switching windows and back).
    canvas.addEventListener('blur',()=>{if(!demos.open)engine._native_command(1816,0)});
    canvas.addEventListener('keydown',e=>{
      if(projecting || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]'))return;
      const action=e.key==='Tab'?(e.shiftKey?-1:1):
        (e.key==='Enter'||e.key===' ')?2:e.key==='Escape'?0:null;
      if(action===null || (action===0 && !engine._native_command(1816,3)))return;
      if(action===2 && e.repeat){e.preventDefault();e.stopPropagation();return;}
      const selected=engine._native_command(1816,action);
      if(!selected && action!==0)return;
      e.preventDefault();e.stopPropagation();
      paintFrame();requests();
    });
    window.addEventListener('keydown',e=>{
      if(projecting || document.querySelector('dialog[open]') || e.target?.closest('input, button, select, textarea'))return;
      if(e.key==='Tab'||e.ctrlKey||e.metaKey||e.altKey)return;
      e.preventDefault();engine._native_event(4,e.key.length===1?e.key.codePointAt(0):0,0,e.keyCode);requests();});
    if(!inConsole && parent===self)canvas.focus();
    if(inConsole){
      engine._native_command(1821,0);
      // This engine doubles logical pixels at 1920 wide. Keep a fixed 4K stage;
      // the canvas uses object-fit:contain and the native pointer mapper follows it.
      engine._native_event(5,1920,1080,0);
    }else if(parent===self || new URLSearchParams(location.search).has('workbench')){
      if(parent!==self)engine._native_command(1821,0);
      workbenchState=engine._malloc(16);
      if(parent!==self)captureState=statusPtr();
      addEventListener('resize',fitWorkbench);
      fitWorkbench();
    }else MissyBrowser.bindResize(engine);
    const faults = new Map(Object.entries({cooling:1, led:2, noise:3}));
    const faultId = faults.get(new URLSearchParams(location.search).get('fault-game'));
    if (faultId) engine._native_command(1544,faultId);
    if(new URLSearchParams(location.search).get('fault-game')==='healthy'){engine._native_command(1544,0);engine._native_command(1545,0);}

    document.getElementById('platform-file').addEventListener('change',async e=>{
      const files=Array.from(e.target.files),items=[];
      let cancelled=false,failed=false,refused=0;
      e.target.value='';
      function retained(){
        const ptr=statusPtr();engine._native_therapy_status(ptr);
        const count=engine.HEAP32[ptr/4+1];engine._free(ptr);return count;
      }
      async function processOne(file){
          loading('MISSY / READING FILE\n'+file.name);await paintProgress();
          if(/\.json$/i.test(file.name) && file.size<=262144){
            let config;
            try{config=JSON.parse(await file.text());}catch{}
            if(config?.schema===MissySampleRoles.schema || config?.sampleRoles?.schema===MissySampleRoles.schema){
              const raw=config.sampleRoles??config;
              if('overrides' in raw&&(!Array.isArray(raw.overrides)||raw.overrides.length))
                throw Error('Open sample overrides from a matching run in Import samples.');
              const result=await MissySampleRoles.edit([],MissySampleRoles.validate(raw));
              if(!result){cancelled=true;return 'Review cancelled';}
              return 'Processed';
            }
          }
          if(!therapyInput || /\.(txt|dat)$/i.test(file.name)){
            const bytes=new Uint8Array(await file.arrayBuffer());
            if(/^MISSY-THERAPY-DATA-[1-5]\r?\n/.test(decoder.decode(bytes.subarray(0,32)))){
              const reviewed=await MissySampleRoles.review([decoder.decode(bytes)]);
              if(!reviewed){cancelled=true;return 'Review cancelled';}
              importReviewed(reviewed[0],null,null,file);
            }else input(bytes,'_native_therapy_file');
            return 'Processed';
          }
          loading('MISSY / READING RESEARCH FILE\n\n'+file.name+'\n\nDecoding and checking source integrity…');
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          if(file.size>67108864)throw Error('Source limit is 64 MiB.');
          if(/\.optical\.csv$/i.test(file.name))input(new Uint8Array(await file.arrayBuffer()),'_native_optical_file');
          else if(/\.json$/i.test(file.name))input(new Uint8Array(await file.arrayBuffer()),'_native_therapy_file');
          else{
            const result=await decodeFile(file);
            const reviewed=await MissySampleRoles.review(result.records);
            if(!reviewed){cancelled=true;return 'Review cancelled';}
            loading('MISSY / FORTRAN IMPORT\n\nPreserving readings and source provenance…');
            await paintProgress();
            requireHistorySpace(reviewed.length);
            reviewed.forEach((record,i)=>{
              const profile=record.profile || (i===0?result.profile:null);
              importReviewed({...record,profile},result.telemetry?.[i],result.originals?.[i],file);
            });
          }
          return 'Processed';
      }
      try{
        for(const file of files){
          const before=retained();let status;
          if(cancelled)status='Skipped after cancellation';
          else try{
            status=await processOne(file);
            const added=retained()-before;
            if(added>0)status=added+' run(s) filed';
          }catch(err){
            failed=true;refused++;
            const added=retained()-before;
            status=(added>0?'Partial import, '+added+' run(s) filed. ':'Refused. ')+String(err.message||err);
          }
          items.push({name:file.name,status});
        }
        paintFrame();await paintProgress();
      }finally{
        overlay.style.display='none';overlay.onclick=null;requests();
        if(items.length&&(!cancelled||failed)){
          const snapshot=items.map(({name,status})=>({name,status})),count=retained();
          const skipped=items.filter(i=>i.status==='Skipped after cancellation').length;
          const stopped=items.filter(i=>i.status==='Review cancelled').length;
          reportImport(snapshot,{submitted:items.length,accepted:items.length-refused-skipped-stopped,
            refused,retained:count,skipped,cancelled:stopped});
        }
        if(items.length>1||failed||cancelled)MissyBrowser.importReceipt(items,retained());
      }
    });
    status.hidden=true;MissyAlerts.ready();
    if(inConsole)parent.postMessage({type:'shell-prepared'},'*');
    requestAnimationFrame(frame);
  }catch(e){if(parent!==self)parent.postMessage({type:'shell-failed',message:String(e.message||e)},'*');MissyAlerts.fail();status.hidden=false;status.textContent='The native module could not start: '+e.message;console.error(e);}
})();
