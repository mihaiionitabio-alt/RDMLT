'use strict';
(()=>{
  const ids=new Set(['load','sop','results','panel','graphs','review','export','integrity']);
  const modes=new Map([
    ['command',{panel:'cmdm',button:'sb-command',close:'cmd-close'}],
    ['console',{panel:'mg',button:'sb-console',close:'sb-console'}],
    ['assisted',{panel:'astm',button:'sb-assist',close:'ast-close'}]
  ]);
  const frame=document.getElementById('analysis'),status=document.getElementById('status');
  let desired=null,request=null,ready=false,lastReported=null;
  const progress=message=>parent.postMessage({type:'shell-nav-progress',id:desired,request,message},'*');
  function activeSection(){
    const doc=frame.contentDocument;
    for(const [id,mode] of modes)if(doc.getElementById(mode.panel)?.classList.contains('on'))return id;
    return doc.querySelector('body > nav button[data-tab].on')?.dataset.tab;
  }
  let importing=false,desiredVisit=null;
  window.addEventListener('message',e=>{
    if(e.source!==parent||!ready)return;
    const w=frame.contentWindow;
    if(e.data?.type==='shell-preview-rule' && activeSection()==='sop' && !importing){
      const panel=frame.contentDocument.getElementById('sop-preview');
      if(!panel)return;
      panel.open=true;
      w.requestAnimationFrame(()=>{
        if(!panel.isConnected||activeSection()!=='sop')return;
        panel.querySelector('summary')?.focus({preventScroll:true});
        panel.scrollIntoView({block:'start'});
      });
      return;
    }
    if(e.data?.type==='shell-save-view')w.qcSaveVisit(e.data.visit,e.data.discard);
    if(e.data?.type==='shell-view-visit'&&e.data.id===activeSection())w.qcEnterVisit(e.data.visit,e.data.id);
  });
  function report(){
    if(importing)return;
    const id=activeSection();
    if(request!==null || !ready)return;
    if((ids.has(id)||modes.has(id)) && id!==lastReported){
      lastReported=id;
      parent.postMessage({type:'shell-location',id},'*');
    }
  }
  function jump(){
    if(!ready || !desired)return;
    const doc=frame.contentDocument;
    // Use the same buttons as the native command menu so focus, mode state, and
    // pending input are managed by the embedded application.
    for(const [id,mode] of modes){
      if(id!==desired && doc.getElementById(mode.panel)?.classList.contains('on'))
        doc.getElementById(mode.close)?.click();
    }
    const mode=modes.get(desired);
    if(mode){
      if(!doc.getElementById(mode.panel)?.classList.contains('on'))doc.getElementById(mode.button)?.click();
      painted();
      return;
    }
    const options=doc.querySelectorAll('nav button[data-tab="'+desired+'"]');
    const visible=Array.from(options).find(b=>b.getClientRects().length && !b.disabled);
    if(visible){
      visible.click();
      frame.contentWindow.qcEnterVisit(desiredVisit,desired,true);
    }
    painted();
  }
  function painted(){
    const target=desired,token=request;
    requestAnimationFrame(()=>{
      if(token!==request || target!==desired)return;
      if(activeSection()!==target){
        parent.postMessage({type:'shell-navigation-error',request:token,id:target,message:'The requested analysis section did not activate.'},'*');return;
      }
      lastReported=target; request=null;
      parent.postMessage({type:'shell-location',id:target,request:token,painted:true},'*');
    });
  }
  window.addEventListener('message',e=>{
    if(e.source!==parent||e.data?.type!=='shell-destination'||(!ids.has(e.data.id)&&!modes.has(e.data.id)))return;
    desiredVisit=e.data.visit;desired=e.data.id;request=e.data.request??null;jump();
  });
  async function button(selector){
    const limit=performance.now()+60000;
    do{
      const b=frame.contentDocument?.querySelector(selector);
      if(b&&!b.disabled&&b.getClientRects().length)return b;
      await new Promise(resolve=>setTimeout(resolve,60));
    }while(performance.now()<limit);
    throw Error('Could not open '+selector+' in the local analysis workspace.');
  }
  window.addEventListener('message',async e=>{
    if(e.source!==parent||!ready||e.data?.type!=='shell-qc-job')return;
    const notify=(step,text)=>parent.postMessage({type:'qc-stage',step,text,request:e.data.request},'*');
    const {id,request,xml,sop,batch}=e.data,doc=frame.contentDocument,w=frame.contentWindow;
    function put(key,name,data){
      const f=doc.getElementById(key),t=new w.DataTransfer();
      if(Array.isArray(data))data.forEach((v,i)=>t.items.add(new w.File([v],id+'-'+(i+1)+'.rdml')));else t.items.add(new w.File([data],name));f.files=t.files;f.dispatchEvent(new w.Event('change',{bubbles:true}));
    }
    async function waitFor(test,label){
      const end=performance.now()+60000;
      while(!test()){if(performance.now()>end)throw Error(label);await new Promise(r=>setTimeout(r,80));}
    }
    let count=0,rejected=[];
    if(importing){
      parent.postMessage({type:'shell-runs-imported',request,count:0,rejected:[{reason:'A transfer is already in progress.'}]},'*');
      return;
    }
    importing=true;
    try{
      if(w.qcPendingSelection())throw Error('Files are waiting in Load files. Finish reading your selection before opening another set. Your selection is unchanged.');
      if(doc.querySelector('#ss-enable')?.checked)throw Error('Review samples is enabled. Finish review and clear the option before automatic handoff.');
      if(e.data.archives){
        const list=e.data.archives;
        count=await w.qcAddArchives(list,(i,name)=>notify(3,'Reading '+i+' / '+list.length+' - '+name));
      }else{
      const profile=JSON.parse(sop),title=profile.name;
      if(e.data.generated&&profile.reviewOnly!==true)throw Error('Generated transfer requires a review-only profile.');
      const files=batch||[xml],expected=[],owners=[];
      let analysed=false;
      for(const file of files){
       const source=new DOMParser().parseFromString(new TextDecoder().decode(file),'application/xml');
       const run=source.querySelector('run')?.getAttribute('id');
       if(!run?.trim()||source.querySelectorAll('run').length!==1)throw Error('Require one identified run per source for this handoff.');
       const hash=w.sha256Hex(new TextEncoder().encode(new TextDecoder().decode(file)));
       if(owners.some(entry=>entry.hash===hash))throw Error('Repeated run source. Review each archive separately.');
       owners.push({run:run.trim(),hash});
       expected.push(run);analysed ||= !!source.querySelector('cq');
      }
      notify(3,'Decoded '+files.length+' RDML file(s) / '+files.reduce((n,f)=>n+f.byteLength,0).toLocaleString()+' bytes');
      const digest=w.sopHash(w.sopNormalise(profile));
      if(profile.sha256&&profile.sha256!==digest)throw Error('QC profile checksum mismatch. Existing analysis retained.');
      // A generated set can be chosen from Results, where Read is hidden.
      // Keep checks before navigation and recheck pending input after the await.
      if(!doc.getElementById('read').getClientRects().length){
        const loadTab=await button('body>nav [data-tab=load]');
        if(w.qcPendingSelection()||doc.querySelector('#ss-enable')?.checked)
          throw Error('A selection is pending. Finish reviewing it before importing.');
        loadTab.click();
      }
      doc.querySelector('#loadmsg').textContent='';
      doc.querySelector('#readmsg').textContent='';
      put('file',id+'.rdml',batch||xml);
      await waitFor(()=>doc.querySelector('#loadmsg').textContent.includes(batch?id+'-1.rdml':id+'.rdml'),'Staging the project RDML failed.');
      const selection=w.qcTransferSelection();
      notify(4,'Reading measurements for '+expected.join(', '));
      const read=await button('#read');
      if(w.qcTransferSelection()!==selection)throw Error('The staged file selection changed. Transfer stopped.');
      read.click();
      await waitFor(()=>doc.querySelector('#readmsg').textContent.includes('Read '+files.length+' run'),'QC could not read the RDML.');
      if(e.data.generated){
        if(profile.reviewOnly!==true||w.bindGeneratedQC(owners,digest,request)!==files.length)
          throw Error('Generated transfer requires a matching review-only profile.');
      }
      (await button('body>nav [data-tab=sop]')).click();
      doc.querySelector('#sop-head').textContent='';
      notify(5,'Applying '+title+' / SHA-256 '+digest.slice(0,12));
      put('sop-file',id+'.sop.json',sop);
      await waitFor(()=>doc.querySelector('#sop-head').textContent.includes(title),'QC did not accept the project SOP.');
      (await button('body>nav [data-tab=results]')).click();
      const view=doc.querySelector('#sop-view');
      view.value=analysed&&profile.name!=='CATRINA run analysis'?'targets':'runs';view.dispatchEvent(new w.Event('change',{bubbles:true}));
      await waitFor(()=>expected.every(run=>Array.from(doc.querySelector('#sop-run').options).some(o=>o.textContent.split(' / ').includes(run))),'QC run identity mismatch.');
      if(!doc.querySelector('#sop-head').textContent.includes(digest))throw Error('QC profile checksum mismatch.');
      w.qcBindHistory(e.data.telemetry||[],id,owners);
      w.qcFinishTransfer(selection);
      count=files.length;
      }
    }catch(error){rejected=[{reason:error.message}];}
    finally{importing=false;report();}
    w.MissyAlerts?.set('AN-110',!count&&!e.data.archives,{refused:rejected.length,accepted:count});
    parent.postMessage({type:'shell-runs-imported',request,count,rejected},'*');
  });
  async function boot(){
    await CaseConsole.mount(frame);
    progress('Verified the bundled analysis document SHA-256');
    for(const selector of ['#missy-startup-enter','#setup-enter','[data-workspace=analysis]']){
      const control=await button(selector);
      if(selector==='#missy-startup-enter'){
        const report=frame.contentDocument.getElementById('missy-startup-log')?.textContent;
        if(report)parent.postMessage({type:'shell-analysis-boot-report',report},'*');
      }
      control.click();
      progress({'#missy-startup-enter':'Completed analysis engine checks','#setup-enter':'Applied local workspace settings','[data-workspace=analysis]':'Opened the analysis workspace'}[selector]);
    }
    await button('body > nav button[data-tab=load]');
    const doc=frame.contentDocument;
    const obs=new MutationObserver(report);
    obs.observe(doc.querySelector('body > nav'),{subtree:true,attributes:true,attributeFilter:['class']});
    for(const mode of modes.values())obs.observe(doc.getElementById(mode.panel),{attributes:true,attributeFilter:['class']});
    ready=true;status.hidden=true;jump();
    parent.postMessage({type:'shell-analysis-ready'},'*');
  }
  let started=false;
  function activate(){
    if(started)return;
    started=true;
    boot().catch(failed);
  }
  function failed(err){
    status.textContent=err.message;
    parent.postMessage({type:'shell-analysis-failed',message:err.message},'*');
  }
  if(new URLSearchParams(location.search).has('prepare')){
    addEventListener('message',e=>{if(e.source===parent && e.data?.type==='shell-activate')activate();});
    CaseConsole.loadDocument().then(()=>parent.postMessage({type:'shell-prepared',...CaseConsole.verification},'*'),failed);
  }else activate();
})();
