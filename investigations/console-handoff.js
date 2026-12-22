"use strict";
const CaseConsole=(()=>{
 let resource, verification;
 const digest='41f54a164d2750df346c12fd4083f4fd511dd60699abe7feb6f9cf1b40d2930f';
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
   return window.missyConsoleDocument.replace('src="../../shared/alerts.js"', 'src="'+new URL('../shared/alerts.js',location.href).href+'"');
  })().catch(e=>{resource=null;throw e;});
  return resource;
 }
 function start(host,id,bytes){
  return startRuns(host,[{name:'MISSY-case-'+id+'.rdml',content:bytes}]);
 }
 async function startRuns(host,runs){
  if(!runs.length)throw Error('Select at least one RDML run.');
  const frame=document.createElement('iframe');frame.id='console-frame';frame.title='MISSY analysis console';
  frame.style.opacity='0';frame.inert=true;host.setAttribute('aria-busy','true');host.replaceChildren(frame);
  const html=await loadDocument();if(!frame.isConnected)return;
  frame.allow='microphone; autoplay';
  frame.srcdoc=html.replace('src="../../shared/voice.js?gate=2"', 'src="'+new URL('../shared/voice.js?gate=2',location.href).href+'"');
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
 return {start,startRuns,loadDocument,get verification(){return verification;}};
})();
