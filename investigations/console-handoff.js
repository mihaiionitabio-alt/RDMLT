"use strict";
const CaseConsole=(()=>{
 let resource, verification;
 const digest='f4ac828b82b1bbf11312b98f54ffac79fa42bf8653f466500b4bbc8c637381cd';
 async function verify(bytes){
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  const computed=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
  if(computed!==digest)throw Error('The bundled MISSY document failed its checksum.');
  verification={digest:computed,bytes:bytes.byteLength};
 }
 function resolveShared(text){
  const shared=new URL('../shared/',location.href).href;
  return text.replace(/(src|href)="\.\.\/\.\.\/shared\//g, (_,attr)=>attr+'="'+shared);
 }
 async function prepare(){
  if(!/^https?:$/.test(location.protocol)){
   // file: browsers generally block fetch of a sibling. Keep the offline script.
   if(!window.missyConsoleDocument)await new Promise((ok,fail)=>{
    const script=document.createElement('script');script.onload=()=>{script.remove();ok();};script.onerror=()=>{script.remove();fail(Error('The bundled MISSY document could not be loaded.'));};
    script.src='blind-assets/console-document.js?v='+digest;document.head.append(script);
   });
   const html=window.missyConsoleDocument;
   delete window.missyConsoleDocument;
   await verify(new TextEncoder().encode(html));
   return resolveShared(html);
  }
  // Hash exactly the bytes to be parsed. Avoid compiling a second copy of the
  // entire document as JavaScript and retaining two large UTF-16 strings.
  const response=await fetch('missy/index.html?v='+digest,{mode:'same-origin'});
  if(!response.ok)throw Error('The bundled MISSY document could not be loaded.');
  const source=await response.blob();
  await verify(await source.arrayBuffer());
  // Blob URLs do not resolve relative paths. All three shared assets are in
  // the header; split at a newline so a UTF-8 character is never cut in two.
  const head=new Uint8Array(await source.slice(0,4096).arrayBuffer());
  const end=head.lastIndexOf(10)+1;
  const header=resolveShared(new TextDecoder().decode(head.subarray(0,end)));
  return new Blob([header,source.slice(end)],{type:'text/html;charset=utf-8'});
 }
 function loadDocument(){
  if(!resource)resource=prepare().catch(e=>{resource=null;throw e;});
  return resource;
 }
 async function installed(){
  if(navigator.serviceWorker?.controller && 'caches' in window){
   const root=new URL('../',location.href);
   const names=await caches.keys();
   for(const kind of ['control','rescue']){
    const name='missy-'+kind+'-v162-p10ar:'+root.pathname;
    if(!names.includes(name) || !await (await caches.open(name)).match(new URL('recovery/manifest.json',root)))continue;
    return true;
   }
  }
  return false;
 }
 async function mount(frame){
  const pending=loadDocument();
  const [html,saved]=await Promise.all([pending,installed()]);
  if(resource===pending)resource=null;
  if(!frame.isConnected)return;
  if(typeof html==='string'){frame.srcdoc=html;return;}
  // Stay within the worker scope on installed copies. The service worker
  // verifies the actual navigation response against the same pinned digest.
  const url=saved?'missy/index.html?verified='+digest:URL.createObjectURL(html);
  let closed,loaded;
  try{
   await new Promise((ok,fail)=>{
    loaded=()=>{
     const doc=frame.contentDocument;
     if(doc?.URL==='about:blank')return;
     if(!doc?.querySelector('#missy-startup-enter') || !frame.contentWindow.MissyAlerts)
      fail(Error(saved?'The saved analysis workspace is incomplete. Open Status and repair the offline copy.':'The analysis workspace did not finish loading.'));
     else ok();
    };
    // Choosing another case can remove the frame before its load event fires.
    closed=new MutationObserver(()=>{if(!frame.isConnected)fail(Error('Case closed.'));});
    closed.observe(frame.parentNode,{childList:true});
    frame.addEventListener('load',loaded);
    frame.src=url;
   });
  }finally{
   closed.disconnect();
   frame.removeEventListener('load',loaded);
   if(!saved)URL.revokeObjectURL(url);
  }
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
