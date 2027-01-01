/* SPDX-License-Identifier: GPL-3.0-only */
'use strict';
(() => {
  const button = document.getElementById('qc-open');
  const dialog = document.getElementById('qc-dialog');
  const frame = dialog.querySelector('iframe');
  const notice = dialog.querySelector('[role=status]');
  const target=location.protocol==='file:'?'*':location.origin;
  let ready=false, pending=false, request=0, deadline;
  function settle(message){
    clearTimeout(deadline);
    pending=false;
    frame.style.visibility='';
    frame.setAttribute('aria-busy','false');
    notice.textContent=message;
  }
  function waitForReply(message,ms){
    clearTimeout(deadline);
    pending=true;
    notice.textContent=message;
    frame.setAttribute('aria-busy','true');
    deadline=setTimeout(()=>{
      if(ready)frame.contentWindow.postMessage({type:'missy-qc-cancel',request},target);
      request++;
      settle('Run history timed out. Close and reopen this panel to retry.');
    },ms);
  }
  function collect(token){
    if(token!==request||!dialog.open||!pending)return;
    try{
      const engine=window.NativeTransport?.engine;
      const snapshot=engine?._native_history_archive??engine?._native_history_export;
      if(!snapshot?.()){
        settle('Load RDMLt files below or finish a run in the workbench.');
        return;
      }
      const bytes=MissyBrowser.bytes(engine).buffer;
      frame.contentWindow.postMessage({type:'missy-qc-archive',request:token,name:'MISSY-history.zip',bytes},target,[bytes]);
      waitForReply('Reading run history…',120000);
    }catch(error){settle('Could not collect run history. '+String(error.message||error));}
  }
  function refresh(){
    if(!ready||!dialog.open||pending)return;
    const token=++request;
    frame.style.visibility='hidden';
    waitForReply('Collecting run history…',120000);
    // Let the browser paint the status before the native snapshot.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(!dialog.open&&token===request)settle('');
      else collect(token);
    }));
  }
  window.addEventListener('message',event=>{
    if(event.source!==frame.contentWindow || (target!=='*'&&event.origin!==target))return;
    const data=event.data;
    if(data?.type==='missy-qc-ready'&&!ready){
      ready=true;
      settle('');
      refresh();
    }
    if(data?.type==='missy-qc-close'&&dialog.open)dialog.close();
    if(!pending||data?.request!==request)return;
    if(data.type==='missy-qc-read')settle(data.count+' run(s) read from the workbench.');
    if(data.type==='missy-qc-failed')settle('Could not read run history. '+String(data.message));
  });
  button.addEventListener('click',()=>{
    dialog.showModal();
    if(pending)return;
    if(ready){refresh();return;}
    frame.style.visibility='hidden';
    waitForReply('Opening the control panel…',30000);
    frame.src=frame.dataset.src;
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    // close is asynchronous. Do not steal focus from the next operator action.
    if (!dialog.open && document.activeElement === document.body) button.focus();
  });
})();

/* The viewport changes only the presentation of the native pixel surface.
   Native control hit tests continue to use the canvas client rectangle. */
(() => {
  const view=document.getElementById('display'), bar=document.getElementById('review-tools');
  if(!view||!bar||new URLSearchParams(location.search).has('cycle-inspector'))return;
  const port=document.createElement('div');
  port.id='native-viewport';
  view.before(port);port.append(view);
  const controls=document.createElement('div');
  controls.id='native-reader';
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','View size and reading tools');
  controls.innerHTML=`
    <button type="button" id="read-less" aria-label="Zoom out" title="Zoom out">−</button>
    <select id="read-scale" aria-label="View size" title="Zoom relative to the fitted view">
      <option value="1">Fit</option><option value="width">Fit width</option>
      <option value="1.25">125%</option><option value="1.5">150%</option>
      <option value="1.75">175%</option><option value="2">200%</option>
      <option value="2.5">250%</option><option value="3">300%</option>
    </select>
    <button type="button" id="read-more" aria-label="Zoom in" title="Zoom in">+</button>
    <button type="button" data-move="left" aria-label="Move left" title="Move left">←</button><button type="button" data-move="right" aria-label="Move right" title="Move right">→</button><button type="button" data-move="up" aria-label="Move up" title="Move up">↑</button><button type="button" data-move="down" aria-label="Move down" title="Move down">↓</button>
    <button type="button" id="read-pan" aria-pressed="false" title="Drag to move the enlarged view or use arrow keys. Escape returns to the instrument.">Pan</button>
    <button type="button" id="read-lens" aria-pressed="false" title="Enlarge the area under the pointer in a separate reading strip">Text lens</button>
    <button type="button" id="read-expand" aria-pressed="false" title="Hide navigation bars. Escape restores them.">Expand</button>`;
  bar.append(controls);
  const find=id=>controls.querySelector('#read-'+id);
  const scale=find('scale'),less=find('less'),more=find('more'),pan=find('pan'),lens=find('lens'),expand=find('expand');
  const steps=Array.from(scale.options,o=>Number(o.value)).filter(Number.isFinite);
  const strip=document.createElement('canvas');
  strip.id='native-lens';strip.hidden=true;strip.setAttribute('aria-hidden','true');
  bar.before(strip);
  const embedded=window.parent!==window;
  const pref='missy-view-size:'+location.pathname+':'+(location.search.includes('console-story')?'chapter':'instrument');
  try{const saved=localStorage.getItem(pref);if([...scale.options].some(o=>o.value===saved))scale.value=saved;}catch{}
  let drag=null,zoom=1,reading=false,expanded=false,position=[.5,.5],panOn=false,enabled=false;
  let point=[.5,.5],draw=0;
  function paintLens(){
    draw=0;
    if(!reading||!enabled||!strip.clientWidth||!view.width||!view.height)return;
    const w=strip.clientWidth,h=strip.clientHeight;
    if(strip.width!==w||strip.height!==h){strip.width=w;strip.height=h;}
    const g=strip.getContext('2d');
    const ratio=Math.max(1.3,view.clientWidth/view.width*1.65);
    const sw=Math.min(view.width,w/ratio),sh=Math.min(view.height,h/ratio);
    const origin=(v,f,s)=>Math.max(0,Math.min(v-s,v*f-s/2));
    g.clearRect(0,0,w,h);
    g.drawImage(view,origin(view.width,point[0],sw),origin(view.height,point[1],sh),sw,sh,
      (w-sw*ratio)/2,(h-sh*ratio)/2,sw*ratio,sh*ratio);
  }
  function queueLens(){if(reading&&!draw)draw=requestAnimationFrame(paintLens);}
  view.addEventListener('pointermove',e=>{
    if(!reading)return;
    const b=view.getBoundingClientRect();
    point=[(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height];queueLens();
  },true);
  view.addEventListener('missy-frame',queueLens);
  function togglePan(on){
    panOn=on;pan.setAttribute('aria-pressed',String(on));
    port.classList.toggle('is-panning',on);
    if(!on)drag=null;
  }
  function changeExpansion(on){
    expanded=on;
    expand.textContent=on?'Restore':'Expand';
    expand.setAttribute('aria-pressed',String(on));
    document.body.classList.toggle('reader-expanded',on);
    if(embedded)parent.postMessage({type:'native-expand',on},location.protocol==='file:'?'*':location.origin);
  }
  const moves=Array.from(controls.querySelectorAll('[data-move]'));
  function updateMoves(){
    const x=port.scrollLeft,y=port.scrollTop;
    const edge={left:x<1,right:x+port.clientWidth>=port.scrollWidth-1,
                up:y<1,down:y+port.clientHeight>=port.scrollHeight-1};
    for(const b of moves)b.disabled=edge[b.dataset.move];
  }
  for(const b of moves)b.onclick=()=>{
    const x=Math.round(port.clientWidth*.22),y=Math.round(port.clientHeight*.25);
    port.scrollBy(...{left:[-x,0],right:[x,0],up:[0,-y],down:[0,y]}[b.dataset.move]);
    updateMoves();
  };
  function layout(){
    const active=!document.body.classList.contains('projecting')&&!bar.hidden;
    if(!active){
      if(expanded)changeExpansion(false);
      if(enabled){togglePan(false);port.classList.remove('is-reading');view.style.removeProperty('--reader-w');view.style.removeProperty('--reader-h');}
      enabled=false;strip.hidden=true;return;
    }
    enabled=true;port.classList.add('is-reading');
    strip.hidden=!reading;
    const top=document.querySelector('.workspace-title')?.offsetHeight||0;
    port.style.top=top+'px';
    port.style.bottom=(bar.offsetHeight+(reading?strip.offsetHeight:0))+'px';
    strip.style.bottom=bar.offsetHeight+'px';
    const w=port.offsetWidth,h=port.offsetHeight;
    if(!w||!h||view.width<1||view.height<1)return;
    const fit=Math.min(w/view.width,h/view.height);
    let factor=scale.value==='width'?w/view.width/fit:Number(scale.value);
    zoom=Math.max(1,factor);
    port.dataset.scale=String(zoom);
    const size=s=>{
      view.style.setProperty('--reader-w',Math.floor(view.width*s)+'px');
      view.style.setProperty('--reader-h',Math.floor(view.height*s)+'px');
    };
    size(fit*zoom);
    // Classical scrollbars consume space on Windows. Fit width must not
    // require horizontal scrolling just to see the last few pixels.
    if(scale.value==='width'&&port.clientWidth<w)size(port.clientWidth/view.width);
    less.disabled=zoom<=1.001;more.disabled=zoom>=2.999;
    pan.disabled=port.scrollWidth<=port.clientWidth&&port.scrollHeight<=port.clientHeight;
    if(pan.disabled)togglePan(false);
    port.scrollLeft=position[0]*view.offsetWidth-port.clientWidth/2;
    port.scrollTop=position[1]*view.offsetHeight-port.clientHeight/2;
    updateMoves();
    view.dispatchEvent(new Event('missy-viewport'));
    queueLens();
  }
  function setSize(value){
    scale.value=value;
    try{localStorage.setItem(pref,value);}catch{}
    layout();
  }
  scale.onchange=()=>setSize(scale.value);
  less.onclick=()=>setSize(String(steps.filter(s=>s<zoom-.001).at(-1)||1));
  more.onclick=()=>setSize(String(steps.find(s=>s>zoom+.001)||3));
  lens.onclick=()=>{reading=!reading;view.toggleAttribute("data-read-lens",reading);lens.setAttribute('aria-pressed',String(reading));layout();};
  expand.onclick=()=>{changeExpansion(!expanded);layout();};
  pan.onclick=()=>togglePan(!panOn);
  port.addEventListener('scroll',()=>{
    if(!enabled)return;
    position=[port.scrollWidth>port.clientWidth?(port.scrollLeft+port.clientWidth/2)/view.offsetWidth:.5,
              port.scrollHeight>port.clientHeight?(port.scrollTop+port.clientHeight/2)/view.offsetHeight:.5];
    updateMoves();view.dispatchEvent(new Event('missy-viewport'));
  });
  // Capture before the instrument. Dragging must never activate a setting.
  for(const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
    port.addEventListener(name,e=>{
      if(!panOn)return;
      e.stopImmediatePropagation();
      if(name==='pointerdown'){
        e.preventDefault();port.setPointerCapture(e.pointerId);
        drag={id:e.pointerId,x:e.clientX+port.scrollLeft,y:e.clientY+port.scrollTop};
      }else if(drag?.id===e.pointerId){
        if(name==='pointermove'){port.scrollLeft=drag.x-e.clientX;port.scrollTop=drag.y-e.clientY;}
        else drag=null;
      }
    },true);
  }
  port.addEventListener('wheel',e=>{
    if(panOn||(!pan.disabled&&e.shiftKey))e.stopImmediatePropagation();
  },{capture:true,passive:true});
  addEventListener('keydown',e=>{
    if(!enabled||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='Escape'&&(panOn||expanded)){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat){if(panOn)togglePan(false);else changeExpansion(false);}
    }else if(panOn&&e.key.startsWith('Arrow')&&e.target.tagName!=='SELECT'){
      e.preventDefault();e.stopImmediatePropagation();
      const delta={ArrowUp:[0,-90],ArrowDown:[0,90],ArrowLeft:[-90,0],ArrowRight:[90,0]};
      port.scrollBy(...delta[e.key]);
    }
  },true);
  addEventListener('message',e=>{
    if(!embedded||e.source!==parent)return;
    // An open shell dialog pauses the foreground simulation as well. A
    // pending pause must not undo the operator's new Expand selection.
    // Explicit navigation also sends native-restore, including same-frame moves.
    if(e.data?.type==='shell-run'&&!e.data.visible&&expanded&&window.frameElement?.hidden)changeExpansion(false);
    if(e.data?.type==='native-restore'&&expanded)changeExpansion(false);
    if(e.data?.type==='shell-destination'){togglePan(false);position=[.5,.5];layout();}
  });
  // The reader fits the viewport and canvas when the toolbar changes height.
  // Batch those writes outside ResizeObserver delivery to avoid feedback with
  // the instrument's own viewport and canvas observers.
  let resizeFrame=null;
  const dimensions=new ResizeObserver(()=>{
    if(resizeFrame!==null)return;
    resizeFrame=requestAnimationFrame(()=>{
      resizeFrame=null;
      layout();
    });
  });
  dimensions.observe(document.documentElement);dimensions.observe(bar);
  const observer=new MutationObserver(layout);
  observer.observe(view,{attributes:true,attributeFilter:['width','height']});
  observer.observe(bar,{attributes:true,attributeFilter:['hidden']});
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  layout();
})();
