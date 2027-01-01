/* Browser transport for the native board examination state and canvas annotations. */
window.bindR2Examination=function(engine,canvas,redraw) {
  const pointer=engine._malloc(12*8),layout=engine._malloc(16*8),marks=engine._malloc(76*8);
  const capabilities=['distance','angle','pin','plane','offset','explode','visibility','restore','snapshot','clear','undo','delete'];
  const planes=['off','x','y','z','view'];
  const viewport=document.createElement('canvas');
  Object.assign(viewport.style,{position:'fixed',pointerEvents:'none',zIndex:3,display:'none'});
  viewport.setAttribute('aria-hidden','true');
  document.body.append(viewport);
  let current=0,state=null,history=[],hover=0,down=null,overlayKey='',beforePause=false,emptyDown=null,trail=[],restoring=false;
  function native(op,id=0,values=[]) {
    const p=pointer/8,heap=engine.HEAPF64;
    heap.fill(0,p,p+12); heap.set(values,p);
    const ok=engine._native_board_examine(op,id,pointer);
    return {ok,values:Array.from(engine.HEAPF64.subarray(p,p+12))};
  }
  function geometry() {
    const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/canvas.width,r.height/canvas.height);
    return {left:r.left+(r.width-canvas.width*scale)/2,top:r.top+(r.height-canvas.height*scale)/2,scale};
  }
  function hit(event) {
    const g=geometry();const r=native(1,0,[Math.floor((event.clientX-g.left)/g.scale),Math.floor((event.clientY-g.top)/g.scale)]);
    return r.ok?{id:r.ok,xyz:r.values.slice(0,3)}:null;
  }
  function boardPoint(event) {
    const g=geometry(),logical=g.scale*canvas.width/engine._native_width();
    const x=(event.clientX-g.left)/logical,y=(event.clientY-g.top)/logical;
    engine._native_detail_layout(layout);
    const [left,top,w,h]=engine.HEAPF64.subarray(layout/8,layout/8+4);
    if(x<left||x>=left+w||y<top+30||y>=top+h-36)return false;
    return {x,y};
  }
  function isMark({x,y}){
    engine._native_board_marks(marks);
    const v=engine.HEAPF64.subarray(marks/8,marks/8+76);
    for(let i=0;i<76;i+=2)if(v[i]>=0&&Math.hypot(x-v[i],y-v[i+1])<=12)return true;
    return false;
  }
  function camera(){return native(8).values.slice(0,8);}
  function measurementReference(measurement) {
    // The native hit test has already reversed this part's display-only explode offset.
    const angle=measurement.points.length===3;
    const roles=angle?['start','vertex','end']:['start','end'];
    return {
      coordinateFrame:'assembled-board',
      coordinateUnits:'model units',
      valueUnits:angle?'degrees':'model units',
      endpoints:measurement.points.map((point,index)=>({
        ordinal:index+1,
        role:roles[index],
        partId:point.id,
        partName:state.parts.find(part=>part.id===point.id).name,
        xyz:point.xyz
      }))
    };
  }
  function numberPins(){
    state.pins.forEach((pin,i)=>{
      pin.label='Pin '+(i+1)+' \u00b7 '+state.parts.find(part=>part.id===pin.id).name;
    });
  }
  function copy(){
    return structuredClone({...state,camera:camera(),
      boardMeasurementReferences:state.measurements.map(measurementReference)});
  }
  function remember(){if(history.length>=32)history.shift();history.push(copy());}
  // A-B-A tests the proposed first leg against the native angle tolerance.
  // Zero-length distances are still legitimate outside the angle tool.
  function validLeg(a,b){
    return !!native(12,3,[...a.xyz,...b.xyz,...a.xyz]).ok;
  }
  function publish(requestId,retry=''){
    if(state){
      state.camera=camera();state.canUndo=history.length>0;state.pendingLabel='';
      if(state.mode==='angle'&&state.pending.length===1)state.pendingLabel='Select the vertex.';
      if(state.mode==='angle'&&state.pending.length===2){
        const len=native(12,2,state.pending.flatMap(p=>p.xyz));
        if(!validLeg(...state.pending))state.pendingLabel='Choose a different vertex.';
        else if(len.ok)state.pendingLabel='First leg '+len.values[9].toFixed(2)+' assembled model units. Select the endpoint.';
      }
    }
    parent.postMessage({type:'shell-examination',state:state?copy():null,requestId,retry},'*');
  }
  function hideAnnotations(){
    if(viewport.style.display==='none')return;
    viewport.style.display='none';
    viewport.getContext('2d').clearRect(0,0,viewport.width,viewport.height);
  }
  function paint(){
    if(!state){hideAnnotations();return;}
    const g=geometry(), w=canvas.width,h=canvas.height;
    const projected=p=>{const r=native(2,p.id,p.xyz);return r.ok?r.values.slice(3,5):null;};
    const sets=[...state.measurements.map(m=>({pts:m.points.map(projected),label:m.label})),
      ...state.pins.map((p,i)=>({pts:[projected(p)],label:'Pin '+(i+1)})),
      {pts:state.pending.map(projected),label:''}].filter(a=>a.pts.length && a.pts.every(p=>p));
    const port=document.getElementById('native-viewport');
    const clip=port?.classList.contains('is-reading')?port.getBoundingClientRect():null;
    const inset=clip?[Math.max(0,clip.top-g.top),Math.max(0,g.left+w*g.scale-clip.right),
      Math.max(0,g.top+h*g.scale-clip.bottom),Math.max(0,clip.left-g.left)]:[0,0,0,0];
    const key=JSON.stringify([sets,w,h,g.left,g.top,g.scale,inset]);
    if(key===overlayKey)return;overlayKey=key;
    if(!sets.length){hideAnnotations();return;}
    viewport.style.display='block';
    if(viewport.width!==w || viewport.height!==h){viewport.width=w;viewport.height=h;}
    Object.assign(viewport.style,{left:g.left+'px',top:g.top+'px',width:w*g.scale+'px',height:h*g.scale+'px'});
    viewport.style.clipPath='inset('+inset.map(value=>value+'px').join(' ')+')';
    const ctx=viewport.getContext('2d');ctx.clearRect(0,0,w,h);
    ctx.font=Math.max(16,Math.round(h/66))+'px sans-serif';ctx.lineWidth=Math.max(2,h/500);ctx.lineJoin='round';
    for(const {pts,label} of sets){
      ctx.strokeStyle='#ffcb9c';ctx.fillStyle='#ffcb9c';ctx.beginPath();
      pts.forEach(([x,y],i)=>{if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.stroke();
      for(const [x,y] of pts){ctx.beginPath();ctx.arc(x,y,Math.max(3,h/300),0,2*Math.PI);ctx.fill();}
      if(label){const [x,y]=pts.at(-1);ctx.strokeStyle='#15121e';ctx.strokeText(label,x+10,y-9);ctx.fillText(label,x+10,y-9);}
    }
  }
  // The scene query returns only a scalar. Avoid clearing and copying the
  // twelve-value argument buffer on every frame.
  const sceneId=()=>engine._native_board_examine(0,0,pointer);
  function sync(){
    const scene=sceneId();
    if(scene===current){if(state)paint();return;}
    if(scene && state && !restoring){trail.push(structuredClone(state));if(trail.length>32)trail.shift();}
    if(!scene)trail=[];
    current=scene;state=null;history=[];hover=0;down=null;overlayKey='';hideAnnotations();
    if(scene){
      native(10);
      let parts=[];
      for(let id=1;id<=39;id++){
        if(!native(7,id).ok)continue;
        let name='Board and support geometry';
        if(id!==39){
          name=native(13,id).values.slice(0,10).map(word=>String.fromCharCode(...[0,1,2,3].map(i=>Math.floor(word/256**i)%256))).join('').trim();
        }
        parts.push({id,name,parent:id===39?null:39,state:'solid'});
      }
      if(!parts.length){current=0;return;}
      beforePause=!!camera()[6];
      state={schema:1,scene:'r2-board-'+scene,mode:'inspect',units:'model units',plane:'off',offset:0,explode:0,
        parts,capabilities,measurements:[],pins:[],pending:[],selected:scene,canUndo:false};
    }
    publish();
  }
  function apply(saved){
    if(!state || !saved || saved.scene!==state.scene || saved.schema!==1 || !Array.isArray(saved.parts) ||
       !Array.isArray(saved.camera)||saved.camera.length!==8 || !saved.camera.every(Number.isFinite) ||
       !['inspect','pin','distance','angle','section'].includes(saved.mode)||!planes.includes(saved.plane))return false;
    const finite=v=>Number.isFinite(v);
    const point=p=>p && state.parts.some(q=>q.id===p.id) && Array.isArray(p.xyz)&&p.xyz.length===3&&p.xyz.every(finite);
    if(!finite(saved.offset)||Math.abs(saved.offset)>1||!finite(saved.explode)||saved.explode<0||saved.explode>1||
       !Array.isArray(saved.pins)||!saved.pins.every(p=>point(p)&&typeof p.label==='string'&&typeof p.note==='string')||
       !Array.isArray(saved.pending)||saved.pending.length>2||!saved.pending.every(point)||
       !Array.isArray(saved.measurements)||!saved.measurements.every(m=>typeof m.label==='string'&&Array.isArray(m.points)&&[2,3].includes(m.points.length)&&m.points.every(point)))return false;
    if(saved.parts.length!==state.parts.length || state.parts.some(p=>!saved.parts.some(q=>q.id===p.id&&['solid','ghost','hidden'].includes(q.state))))return false;
    if(!native(9,0,saved.camera).ok)return false;
    native(3,planes.indexOf(saved.plane));native(9,0,saved.camera);
    native(4,0,[saved.offset]);native(5,0,[saved.explode]);
    for(const p of state.parts){p.state=saved.parts.find(q=>q.id===p.id).state;native(6,p.id,[['solid','ghost','hidden'].indexOf(p.state)]);}
    for(const k of ['mode','offset','explode','plane','selected','measurements','pins','pending'])state[k]=structuredClone(saved[k]);
    return true;
  }
  function command(action,value,requestId){
    if(action==='enter'){
      const m=/^r2-board-(\d+)$/.exec(String(value));if(m&&native(15,Number(m[1])).ok){restoring=true;redraw();sync();restoring=false;trail=[];publish(requestId);}return;
    }
    sync();if(!state)return;
    if(action==='snapshot'){publish(requestId);return;}
    if(action==='undo'){if(history.length)apply(history.pop());}
    else if(action==='restore'){if(!apply(value))return;history=[];}
    else {
      if(action==='mode'&&['inspect','distance','angle','pin','section'].includes(value)){
        if(state.mode===value)return;
        remember();state.mode=value;state.pending=[];native(14,value==='inspect'?Number(beforePause):1);
      }else if(action==='plane'&&planes.includes(value)){remember();state.plane=value;native(3,planes.indexOf(value));}
      else if(action==='offset'||action==='explode'){
        const min=action==='offset'?-1:0,n=Number(value);if(!Number.isFinite(n))return;
        remember();state[action]=Math.max(min,Math.min(1,n));native(action==='offset'?4:5,0,[state[action]]);
      }else if(action==='visibility'){
        const id=Number(value?.id),next=value?.state;
        if(!state.parts.some(p=>p.id===id)||!['solid','hidden','ghost','solo'].includes(next))return;
        remember();state.selected=id;
        for(const p of state.parts){
          if(next==='solo'){p.state=id===39||p.id===id?'solid':p.id===39?'ghost':'hidden';}
          else if(p.id===id)p.state=next;
          native(6,p.id,[['solid','ghost','hidden'].indexOf(p.state)]);
        }
      }else if(action==='clear'){remember();state.pending=[];state.pins=[];state.measurements=[];}
      else if(action==='delete'&&['measurement','pin'].includes(value?.kind)){
        const arr=value.kind==='pin'?state.pins:state.measurements;
        if(!Number.isInteger(value.index)||value.index<0||value.index>=arr.length)return;
        remember();arr.splice(value.index,1);
        if(value.kind==='pin')numberPins();
      }else if(action==='pin-note'&&state.pins[value?.index]){remember();state.pins[value.index].note=String(value.note??'').slice(0,500);}
      else return;
    }
    redraw();overlayKey='';paint();publish(requestId);
  }
  addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='shell-examine')command(e.data.action,e.data.value,e.data.requestId);});
  function take(point){
    if(!point){if(state.pending.length){remember();state.pending=[];}else command('mode','inspect');publish();paint();return;}
    if(state.mode==='angle'&&state.pending.length){
      const [start,vertex]=state.pending;
      // Preserve a legacy signed draft exactly on load. Replace its invalid
      // vertex only when the viewer supplies a valid new one.
      const needsVertex=!vertex||!validLeg(start,vertex);
      if(!validLeg(needsVertex?start:vertex,point)){
        publish(undefined,needsVertex?'Choose a different vertex.':'Choose a different endpoint.');
        return;
      }
      remember();
      if(needsVertex)state.pending=[start];
    }else remember();
    state.selected=point.id;
    if(state.mode==='pin'){
      state.pins.push({...point,moduleElapsedMs:Math.round(performance.now()),note:''});
      numberPins();
    }else{
      state.pending.push(point);
      const n=state.mode==='angle'?3:2;
      if(state.pending.length===n){
        const r=native(12,n,state.pending.flatMap(p=>p.xyz));
        if(r.ok){const value=r.values[9];state.measurements.push({type:state.mode,value,label:value.toFixed(2)+(n===3?'°':' model units'),points:state.pending});state.pending=[];}
        else state.pending.pop();
      }
    }
    paint();publish();
  }
  function popBoard() {
    if(!trail.length)return false;
    const saved=trail.pop(),id=Number(saved.scene.split('-').at(-1));restoring=true;
    native(15,id);redraw();sync();apply(saved);restoring=false;redraw();paint();publish();return true;
  }
  addEventListener('message',e=>{
    if(e.source===parent&&['shell-r2-part-back','r2-go-back'].includes(e.data?.type)&&state&&popBoard())e.stopImmediatePropagation();
  },true);
  canvas.addEventListener('pointermove',e=>{if(!state)return;const id=hit(e)?.id||0;
    if(id!==hover){hover=id;native(11,id);redraw();}if(id)queueMicrotask(()=>{if(state)canvas.style.cursor=state.mode==='inspect'?'pointer':'crosshair';});});
  canvas.addEventListener('pointerleave',()=>{if(hover){hover=0;native(11);redraw();}});
  const measuring=()=>state&&['distance','angle','pin'].includes(state.mode);
  canvas.addEventListener('pointerdown',e=>{if(!state||e.button!==0)return;
    const pt=boardPoint(e);if(!pt)return;
    state.camera=camera();
    if(!measuring()){
      if(state.mode==='inspect'&&!hit(e)&&!isMark(pt))emptyDown=[e.clientX,e.clientY];
      return;
    }
    down=[e.clientX,e.clientY];e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId);},true);
  canvas.addEventListener('pointerup',e=>{if(emptyDown){
      const emptyClick=Math.hypot(e.clientX-emptyDown[0],e.clientY-emptyDown[1])<7 && !hit(e);
      emptyDown=null;
      if(emptyClick){e.stopImmediatePropagation();if(!popBoard()){native(14,Number(beforePause));engine._native_event(4,0,0,27);redraw();sync();}return;}
    }
    if(!down)return;e.stopImmediatePropagation();
    if(measuring()&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<7)take(hit(e));down=null;},true);
  canvas.addEventListener('pointercancel',()=>{down=null;emptyDown=null;});
  addEventListener('keydown',e=>{if(!state||engine._native_editing?.()||e.ctrlKey||e.altKey||e.metaKey)return;
    if((e.key==='Backspace'||e.key==='Escape')&&state.mode==='inspect'&&popBoard()){e.preventDefault();e.stopImmediatePropagation();return;}
    const mode={m:'distance',p:'pin',s:'section',Escape:'inspect'}[e.key];if(mode && (mode!=='inspect'||state.mode!=='inspect')){e.preventDefault();e.stopImmediatePropagation();command('mode',mode);}},true);
  canvas.addEventListener('missy-viewport',paint);
  new ResizeObserver(paint).observe(canvas);
  sync.scene=sceneId;
  return sync;
};

