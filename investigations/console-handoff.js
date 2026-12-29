"use strict";
const CaseConsole=(()=>{
 let resource, verification;
 const digest='6a1f821e17f9e8cc463b9bb1a79afae5182939ad7f89051e45d66ebd80f4175d';
 function loadDocument(){
  if(!resource)resource=(async()=>{
   if(!window.missyConsoleDocument)await new Promise((ok,fail)=>{
    const script=document.createElement('script');script.onload=ok;script.onerror=()=>{script.remove();fail(Error('The bundled MISSY document could not be loaded.'));};
    script.src='blind-assets/console-document.js?v='+digest;document.head.append(script);
   });
   const bytes=new TextEncoder().encode(window.missyConsoleDocument);
   const hash=await crypto.subtle.digest('SHA-256',bytes);
   const computed=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
   if(computed!==digest)throw Error('The bundled MISSY document failed its checksum.');
   verification={digest:computed,bytes:bytes.byteLength};
   // srcdoc inherits the wrapper URL, one directory above the source document.
   const shared=new URL('../shared/',location.href).href;
   return window.missyConsoleDocument.replace(/(src|href)="\.\.\/\.\.\/shared\//g, (_,attr)=>attr+'="'+shared);
  })().catch(e=>{resource=null;throw e;});
  return resource;
 }
 async function mount(frame){
  const html=await loadDocument();
  if(!frame.isConnected)return;
  // Keep the original verified srcdoc for local files and online-only use.
  // Installed pages also verify the cached HTML on the navigation response.
  if(navigator.serviceWorker?.controller && 'caches' in window){
   const root=new URL('../',location.href);
   const names=await caches.keys();
   for(const kind of ['control','rescue']){
    const name='missy-'+kind+'-v162-p10ai:'+root.pathname;
    if(!names.includes(name) || !await (await caches.open(name)).match(new URL('recovery/manifest.json',root)))continue;
    await new Promise((ok,fail)=>{
     function loaded(){
      const doc=frame.contentDocument;
      if(doc?.URL==='about:blank')return;
      frame.removeEventListener('load',loaded);
      if(!doc?.querySelector('#missy-startup-enter') || !frame.contentWindow.MissyAlerts)
       fail(Error('The saved analysis workspace is incomplete. Open Status and repair the offline copy.'));
      else ok();
     }
     frame.addEventListener('load',loaded);
     frame.src='missy/index.html?verified='+digest;
    });
    return;
   }
  }
  frame.srcdoc=html;
 }
 function start(host,id,bytes){
  return startRuns(host,[{name:'MISSY-case-'+id+'.rdml',content:bytes}]);
 }
 async function startRuns(host,runs){
  if(!runs.length)throw Error('Select at least one RDML run.');
  const frame=document.createElement('iframe');frame.id='console-frame';frame.title='MISSY analysis console';
  frame.style.opacity='0';frame.inert=true;host.setAttribute('aria-busy','true');host.replaceChildren(frame);
  frame.allow='microphone; autoplay';
  await mount(frame);
  async function until(find,label){
   const start=performance.now();
   while(performance.now()-start<60000){
    if(!frame.isConnected)throw Error('Case closed.');
    const result=find(frame.contentDocument);if(result)return result;
    await new Promise(resolve=>setTimeout(resolve,70));
   }
   throw Error('MISSY did not finish '+label+'.');
  }
  const enabled=selector=>until(d=>{const el=d?.querySelector(selector);return el&&!el.disabled&&el.getClientRects().length&&el;},selector);
  for(const selector of ['#missy-startup-enter','#setup-enter','[data-workspace=analysis]'])(await enabled(selector)).click();
  const doc=frame.contentDocument,w=frame.contentWindow;
  function put(selector,entries,type){
   const input=doc.querySelector(selector),files=new w.DataTransfer();
   for(const {name,content} of entries)files.items.add(new w.File([content],name,{type}));input.files=files.files;input.dispatchEvent(new w.Event('change',{bubbles:true}));
  }
  put('#file',runs,'application/octet-stream');
  (await enabled('#read')).click();
  await until(d=>(d.querySelector('#readmsg')?.textContent||'').includes('Read '+runs.length+' run'),'reading the case RDML');
  (await enabled('body>nav [data-tab=sop]')).click();put('#sop-file',[{name:'fault-review-sop.json',content:window.missyTeachingSop}],'application/json');
  await until(d=>d.querySelector('#sop-head')?.textContent.includes('Simulated fault investigation'),'opening the teaching SOP');
  (await enabled('#missy-command-menu-toggle')).click();
  (await enabled('#sb-console')).click();
  (await enabled('#mg [data-tab=graphs]')).click();
  const menu=await enabled('#mg [data-console-field=measurement]');
  const curves=Array.from(menu.options).find(o=>runs.length===1 ? o.textContent.trim()==='Amplification curves coloured by SOP outcome' : /across.run Cq comparison/i.test(o.textContent));
  if(!curves)throw Error('The amplification-curve view is unavailable.');
  menu.value=curves.value;menu.dispatchEvent(new w.Event('change',{bubbles:true}));
  await until(d=>d.querySelector('#mg-chart svg, #mg-chart canvas'),'drawing the graph');
  await new Promise(resolve=>requestAnimationFrame(resolve));
  frame.style.opacity='1';frame.inert=false;host.setAttribute('aria-busy','false');
 }
 return {start,startRuns,loadDocument,mount,get verification(){return verification;}};
})();
