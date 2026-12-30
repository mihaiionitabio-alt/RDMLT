/* One console footer. Read only the foreground frame, including after a
   suspended workspace is restored. Never clone the simulation state. */
'use strict';
window.createConsoleFooter = function({current,show,sound,toggleSound}) {
 const $=id=>document.getElementById(id);
 const details=$('footer-details'), audio=$('footer-audio'), reader=$('page-reader');
 const view=$('footer-view'),center=$('footer-center'),options=$('native-options');
 const dialog=$('footer-options'),choices=$('footer-choices');
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
 const nativeKey=k=>k==='r2'||k==='catrina-home';
 let route='',lastFocus=null,viewListeners=null;
 function bridge(){
  const {key,frame}=current();
  const win=frame?.contentWindow;
  if(!win||frame.hidden)return;
  if(key==='analysis')return win.document.getElementById('analysis')?.contentWindow?.MISSY_ANALYSIS_FOOTER;
  if(key==='lc480')return win.MISSY_IQ_FOOTER;
  return win.MissyFooter;
 }
 function data(api){
  const {frame,key}=current(),s=api?.snapshot()||{};
  // Auxiliary HTML views have no frame-render metric. Use their own
  // Navigation Timing entry, never the previous workspace's draw time.
  if(!api && frame?.dataset.ready && !['analysis','lc480','catrina','catrina-home','r2'].includes(key)){
   const perf=frame.contentWindow.performance;
   const end=perf.getEntriesByType('navigation')[0]?.loadEventEnd;
   const heap=perf.memory?.usedJSHeapSize;
   if(end>0)s.timing='Load '+Math.round(end)+' ms';
   if(heap>0)s.memory='~'+Math.round(heap/1048576)+' MiB';
  }
  const runs=Number.isInteger(s.runs)?' · '+s.runs+(s.runs===1?' run':' runs'):'';
  const status=(s.status||(frame?.dataset.ready?'Ready':'Opening…'))+runs;
  const memory=s.memory||(Number.isFinite(s.memoryMiB)?s.memoryMiB+' MiB':'');
  const draw=s.timing||(Number.isFinite(s.drawMs)?'Draw '+s.drawMs+' ms':'');
  return {...s,status,metrics:[memory,draw].filter(Boolean).join(' · ')};
 }
 function presentation(v){
  options.hidden=!v;
  if(!nativeKey(current().key))return;
  reader.hidden=!v;
  if(!v)return;
  const fit=$('page-fit');
  const label=v.options.find(o=>o.value===v.scale)?.label||'Fit';
  set(fit,label);
  fit.setAttribute('aria-label','Fit page, currently '+label);
  for(const button of reader.querySelectorAll('button')){
   const id=button.dataset.move||({'page-plus':'read-more','page-minus':'read-less'})[button.id];
   button.disabled=v.disabled.includes(id);
  }
  set(options,v.expanded?'Restore':'View options');
 }
 function refresh(){
  const {key,id}=current();
  if(!key)return;
  if(route!==key+'/'+id){
   route=key+'/'+id;
   if(dialog.open)dialog.close();
   collapse();
   details.removeAttribute('aria-expanded');
  }
  const api=bridge(),s=data(api);
  set($('footer-status'),s.status);
  set($('footer-metrics'),s.metrics);
  details.classList.toggle('warn',!!s.warning);
  const title=[s.title||s.status,s.metrics,'Details and tools'].filter(Boolean).join(' · ');
  if(details.title!==title)details.title=title;
  set(audio,s.alerting?'Stop alert':'Audio');
  audio.classList.toggle('warn',!!s.alerting);
  presentation(nativeKey(key)?api?.view():null);
  view.hidden=$('transport').hidden&&reader.hidden;
  if(view.hidden&&viewListeners)collapse();
 }
 function collapse(){
  viewListeners?.abort();viewListeners=null;
  center.classList.remove('show');view.setAttribute('aria-expanded','false');
 }
 view.onclick=()=>{
  if(center.classList.contains('show'))return collapse();
  center.classList.add('show');
  view.setAttribute('aria-expanded','true');
  // Pointer events in child browsing contexts do not bubble up to the
  // console. Watch the foreground page and its nested documents only.
  viewListeners=new AbortController();
  const config={capture:true,signal:viewListeners.signal};
  // The keyboard may leave View without a pointer event, including when a
  // shortcut focuses a dialog. Keep Tab inside the controls uninterrupted.
  document.addEventListener('focusin',e=>{
   if(!center.contains(e.target)&&!view.contains(e.target))collapse();
  },config);
  function watch(frame){
   const doc=frame?.contentDocument;
   if(!doc)return;
   doc.addEventListener('pointerdown',collapse,config);
   doc.addEventListener('focusin',collapse,config);
   for(const child of doc.querySelectorAll('iframe'))watch(child);
  }
  watch(current().frame);
 };
 matchMedia('(max-width:1699px)').addEventListener('change',collapse);
 document.addEventListener('pointerdown',e=>{if(viewListeners&&!center.contains(e.target)&&!view.contains(e.target))collapse()},true);
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&center.classList.contains('show')){
   e.stopImmediatePropagation();e.preventDefault();collapse();view.focus();
  }
 },true);
 reader.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||!nativeKey(current().key))return;
  e.stopPropagation();
  const api=bridge();
  if(b.id==='page-fit')api?.scale('1');
  else api?.open(b.dataset.move||(b.id==='page-plus'?'read-more':'read-less'));
  refresh();
 },true);
 function panel(title,button){
  collapse();
  lastFocus=button;
  set($('footer-heading'),title);
  choices.replaceChildren();
  show(dialog.id);
 }
 function item(label,fn){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.onclick=()=>{dialog.close();fn();refresh()};
  choices.append(b);
 }
 function toggle(label,checked,change){
  const line=document.createElement('label'),check=document.createElement('input');
  check.type='checkbox';check.checked=checked;
  line.append(check,' '+label);choices.append(line);
  check.onchange=()=>{if(change(check.checked)===false)check.checked=!check.checked};
 }
 dialog.addEventListener('close',()=>{
  // The compact View popover is already closed when the modal returns focus.
  if(dialog.open||!lastFocus?.isConnected)return;
  // Some browsers still expose the dialog's last child during the close event.
  if(document.activeElement!==document.body&&!dialog.contains(document.activeElement))return;
  const target=lastFocus===options&&!options.getClientRects().length?view:lastFocus;
  target.focus({preventScroll:true});
 });
 details.onclick=()=>{
  const api=bridge();
  if(api?.details)return api.details();
  const s=data(api);
  panel('Workspace details',details);
  const info=document.createElement('p');
  info.textContent=[$('view-id').textContent,s.status,s.metrics].filter(Boolean).join(' · ');
  choices.append(info);
  for (const action of api?.actions() || []) {
  item(action.label, () => {
    const {frame} = current();
    if (!api.open(action.id)) {
      details.focus();
      return;
    }
    const doc=frame?.contentDocument;
    const modal = doc?.querySelector('dialog[open]');
    if (!modal) return;
    modal.addEventListener('close', () => {
      if (current().frame !== frame || dialog.open || !details.isConnected) return;
      if(frame.contentDocument!==doc)return;
      if (doc?.querySelector('dialog[open]')) return;
      details.focus({preventScroll:true});
    }, {once:true});
  });
}
  item('Workspace status',()=>$('system-open').click());
 };
 audio.onclick=()=>{
  const api=bridge();
  if(api?.audio){api.audio();refresh();return}
  const s=data(api);
  panel('Audio',audio);
  const tones=document.querySelector('#voice-guide .voice-tones input');
  if(tones)toggle('Command tones',tones.checked,on=>{if(tones.checked!==on)tones.click()});
  toggle('Alert sounds',sound(),on=>{if(sound()!==on)toggleSound()});
  if(typeof s.sound==='boolean')toggle('Simulation sounds',s.sound,on=>api.setAudio('sound',on));
  if(typeof s.voice==='boolean')toggle(current().key==='catrina'?'Story narration':'Voice replies',s.voice,on=>api.setAudio('voice',on));
 };
 options.onclick=()=>{
  const api=bridge(),v=api?.view();
  if(!v)return;
  if(v.expanded){api.open('read-expand');refresh();return}
  panel('View options',options);
  const scale=document.createElement('select');
  scale.setAttribute('aria-label','Page scale');
  for(const x of v.options)scale.add(new Option(x.label,x.value));
  scale.value=v.scale;
  scale.onchange=()=>{dialog.close();api.scale(scale.value);refresh()};
  choices.append(scale);
  for(const [id,title,on] of [['read-pan','Drag to pan',v.pan],['read-lens','Magnifier',v.lens],['read-expand','Expand view',v.expanded]]){
   if(!v.disabled.includes(id))item(title+(on?' · On':''),()=>{
    if(!api.open(id)||id!=='read-pan'||on)return;
    const {frame}=current();
    const doc=frame?.contentDocument;
    if(!doc)return;
    const pan=doc.getElementById('read-pan');
    if(!pan||!api.view()?.pan)return;
    const watch=new MutationObserver(()=>{
     if(pan.getAttribute('aria-pressed')==='true')return;
     cancel();
     requestAnimationFrame(()=>{
      if(current().frame!==frame||doc!==frame.contentDocument||dialog.open)return;
      if(doc.querySelector('dialog[open]')||api.view()?.pan)return;
      if(document.activeElement!==frame)return;
      (options.getClientRects().length?options:view).focus({preventScroll:true});
     });
    });
    function cancel(){
     watch.disconnect();
     doc.removeEventListener('focusout',cancel,true);
    }
    watch.observe(pan,{attributes:true,attributeFilter:['aria-pressed']});
    doc.addEventListener('focusout',cancel,true);
   });
  }
 };
 // Coalesce render updates instead of reflowing the footer on every frame.
 setInterval(()=>{if(!document.hidden)refresh()},500);
 return {sync:refresh};
};
