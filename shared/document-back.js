(()=>{
 const home=new URL('../index.html',document.currentScript.src).href;
 if(parent!==self){
   if(location.pathname.endsWith('/curve-review/protocol.html')){
     parent.postMessage({type:'review-protocol',open:true},'*');
     addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='review-back')history.back()});
   }else if(location.pathname.endsWith('/curve-review/index.html'))parent.postMessage({type:'review-protocol',open:false},'*');
   return;
 }
 const bar=document.createElement('div'),b=document.createElement('button');
 bar.style.cssText='position:sticky;top:0;z-index:10000;display:flex;align-items:center;padding:5px 12px;background:#120d16;border-bottom:1px solid #aa81ac';
 b.style.cssText='all:unset;cursor:pointer;background:#ffbc90;color:#190f1f;border-radius:32px;padding:8px 22px;font:600 clamp(16px,1vw,30px) system-ui';
 b.textContent='Back';b.onfocus=()=>b.style.outline='2px solid white';b.onblur=()=>b.style.outline='';
 const siteRoot=new URL('./',home).href;
 const fromThisSite=document.referrer.startsWith(siteRoot);
 b.onclick=()=>{if(fromThisSite&&history.length>1)history.back();else if(window.opener)window.close();else location.href=home};
 bar.append(b);document.body.prepend(bar);
})();

// A local file iframe is opaque to the console. Identify only an actual workspace.
if(location.protocol==='file:' && parent!==self){
 addEventListener('load',()=>{
   const id=['lab-a-file','review','session-guide'].find(key=>document.getElementById(key));
   if(id)parent.postMessage({type:'shell-local-marker',id},'*');
 },{once:true});
}
