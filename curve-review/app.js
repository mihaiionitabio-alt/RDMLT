'use strict';

(async function () {
  const el=id=>document.getElementById(id);
  const study=window.CurveStudy, pilot=window.CurvePilot;
  const notice=message=>{el('notice').textContent=message;};
  if (!study||!pilot) {notice('The offline pilot files could not be opened. Keep this page with its bundled scripts.');return;}
  const pack=pilot.pack, hash=await study.packHash(pack);
  const items=new Map(pack.items.map(item=>[item.id,item]));
  const prefix='missy.curve-review.'+hash+'.';
  const contributions=new Map();
  let order=[],position=0,draft={},history=[],rater='',submitted=null,corpus=null,busy=false;
  const empty=()=>({valid:null,artifact:'',cq:null,chosen:false});
  function stored(name,fallback) {
    try{return JSON.parse(localStorage.getItem(prefix+name))??fallback;}catch{return fallback;}
  }
  function save(name,value) {
    try{localStorage.setItem(prefix+name,JSON.stringify(value));}
    catch{notice('This browser could not save the session locally. Keep this tab open and download the completed submission.');}
  }
  function shuffle() {
    const ids=[...items.keys()],random=new Uint32Array(1);
    for(let i=ids.length-1;i>0;i--){
      crypto.getRandomValues(random);
      const j=Math.floor(random[0]/4294967296*(i+1));
      [ids[i],ids[j]]=[ids[j],ids[i]];
    }
    return ids;
  }
  const sample=()=>items.get(order[position]);
  function entry(){return draft[sample().id]??=empty();}
  function complete(id) {
    const d=draft[id],item=items.get(id);
    return d&&typeof d.valid==='boolean'&&['clean','drift','hook','dropout','atypical'].includes(d.artifact)&&d.chosen===true&&
      (d.cq===null||(Number.isFinite(d.cq)&&d.cq>=6&&d.cq<=item.y.length-2));
  }
  function remember(){if(rater)save('draft.'+rater,{order,position,draft,history});}
  function startDraft() {
    const previous=stored('draft.'+rater,{});
    order=Array.isArray(previous.order)&&previous.order.length===items.size&&new Set(previous.order).size===items.size&&
      previous.order.every(id=>items.has(id))?previous.order:shuffle();
    position=Number.isInteger(previous.position)&&previous.position>=0&&previous.position<order.length?previous.position:0;
    draft=previous.draft&&typeof previous.draft==='object'?previous.draft:{};
    history=Array.isArray(previous.history)?previous.history:Object.entries(draft)
      .filter(([id])=>items.has(id)).map(([id,d])=>({action:'draft-restored',id,...d,at:Date.now()}));
    submitted=contributions.get(rater)??null;
    if(submitted)for(const {id,valid,artifact,cq} of submitted.payload.ratings)draft[id]={valid,artifact,cq,chosen:true};
    remember();render();
  }
  function download(name,data) {
    const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));
    link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  function svgNode(tag,attrs,value) {
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
    if(value!==undefined)node.textContent=value;
    return node;
  }
  const left=65,top=18,bottom=305;
  let svg=el('plot'),view=null;
  const resizePlot=new ResizeObserver(()=>{
    const width=Math.min(760,Math.max(1,svg.clientWidth || 760));
    if(view && svg.viewBox.baseVal.width!==width)plot();
  });
  let right=735;
  function plot() {
    const width=Math.min(760,Math.max(1,svg.clientWidth || 760));
    svg.setAttribute('viewBox','0 0 '+width+' 365');
    right=Math.max(left+1,width-25);
    const {y}=sample(),d=entry(),level=y.slice(1,6).reduce((a,b)=>a+b)/5+150;
    const min=Math.min(...y,level),max=Math.max(...y,level),margin=(max-min)*.09||1;
    const x=n=>left+(n-1)*(right-left)/(y.length-1);
    const yAt=v=>bottom-(v-min+margin)*(bottom-top)/(max-min+2*margin);
    const group=document.createDocumentFragment(),add=(tag,attrs,value)=>group.append(svgNode(tag,attrs,value));
    add('rect',{x:x(2),y:top,width:x(6)-x(2),height:bottom-top,fill:'#443754'});
    for(let i=0;i<5;i++){
      const v=min-margin+(max-min+2*margin)*i/4,pos=yAt(v);
      add('line',{x1:left,x2:right,y1:pos,y2:pos,stroke:'#38525f'});
      add('text',{x:left-8,y:pos+4,'text-anchor':'end',fill:'#b9c9d0','font-size':16},Number(v.toPrecision(3)).toString());
    }
    const ticks=[1,...Array.from({length:Math.floor(y.length/10)},(_,i)=>(i+1)*10)];
    if(y.length-ticks.at(-1)>3)ticks.push(y.length);
    for(const n of ticks)add('text',{x:x(n),y:bottom+21,'text-anchor':'middle',fill:'#b9c9d0','font-size':16},n);
    add('text',{x:(left+right)/2,y:bottom+47,'text-anchor':'middle',fill:'#dae7eb','font-size':16},'Cycle');
    add('line',{x1:left,x2:right,y1:yAt(level),y2:yAt(level),stroke:'#ffbe72','stroke-width':2,'stroke-dasharray':'7 5'});
    add('polyline',{points:y.map((v,i)=>x(i+1)+','+yAt(v)).join(' '),fill:'none',stroke:'#88dfca','stroke-width':2.4});
    for(let i=0;i<y.length;i++)add('circle',{cx:x(i+1),cy:yAt(y[i]),r:2,fill:'#88dfca'});
    if(Number.isFinite(d.cq)){
      add('line',{x1:x(d.cq),x2:x(d.cq),y1:top,y2:bottom,stroke:'#e9d8fa','stroke-dasharray':'3 4'});
      add('circle',{cx:x(d.cq),cy:yAt(level),r:5,fill:'#e9d8fa',stroke:'#101a22'});
    }
    svg.replaceChildren(group);
    svg.setAttribute('aria-valuemin','6');svg.setAttribute('aria-valuemax',String(y.length-2));
    svg.setAttribute('aria-valuenow',String(d.cq??6));
    svg.setAttribute('aria-valuetext',d.cq===null?(d.chosen?'No sustained crossing':'No cycle selected'):String(d.cq));
    svg.setAttribute('aria-disabled',String(Boolean(submitted)));
    el('threshold').textContent='Baseline mean, cycles 2–6: '+(level-150).toFixed(2)+' · threshold: '+level.toFixed(2)+' fluorescence units.';
  }
  function signingReadiness(done) {
    const current=entry(),missing=[];
    if(typeof current.valid!=='boolean')missing.push('validity');
    if(!current.artifact)missing.push('trace appearance');
    if(!current.chosen || (current.cq!==null && !(current.cq>=6 && current.cq<=sample().y.length-2)))missing.push('cycle or no crossing');
    el('rating-progress').textContent=(3-missing.length)+'/3 complete. '+(missing.length?'Still needed: '+missing.join(', ')+'.':'Rating complete.');
    el('unfinished').hidden=Boolean(submitted)||busy||done===order.length||!complete(order[position]);
    el('sign-ready').textContent=submitted?'This reviewer’s answers are signed. The same file is available to download.':
      !rater?'Signing requires an available local reviewer key.':
      done===order.length?'All '+done+' ratings are ready for review.':
      (order.length-done)+' of '+order.length+' ratings still need a decision.';
  }
  function render() {
    const item=sample(),d=entry(),done=order.filter(complete).length;
    if(view?.id!==item.id || view.rater!==rater)bindRatingView(item);
    el('curve-id').textContent='Curve '+item.id;
    el('progress').textContent='Curve '+(position+1)+' of '+order.length+' · '+done+' rated';
    for(const input of document.querySelectorAll('[name=valid]'))input.checked=String(d.valid)===input.value;
    el('artifact').value=d.artifact;
    el('cq').max=item.y.length-2;el('cq').value=d.cq??'';
    el('no-crossing').checked=d.chosen&&d.cq===null;
    el('rating-fields').disabled=Boolean(submitted)||busy;
    el('prev').disabled=busy||position===0;el('next').disabled=busy||position===order.length-1;
    el('sign').disabled=busy||!rater||done!==order.length;
    el('sign').textContent=submitted?'Download signed ratings':'Review and sign ratings';
    signingReadiness(done);
    el('key-info').textContent=rater?'Local reviewer fingerprint: '+rater:'A persistent reviewer key is unavailable in this browser.';
    plot();
  }
  function bindRatingView(item) {
    // Replace editable nodes when leaving a curve. A late event from the previous
    // pointer, keyboard or IME interaction still belongs to that earlier view.
    const fields=el('rating-fields').cloneNode(true);
    el('rating-fields').replaceWith(fields);
    resizePlot.disconnect();
    const nextPlot=svg.cloneNode(false);
    svg.replaceWith(nextPlot);svg=nextPlot;resizePlot.observe(svg);
    const binding={id:item.id,rater};
    view=binding;
    const active=()=>view===binding && sample().id===binding.id && rater===binding.rater &&
      !submitted && !busy && !el('sign-review').open;
    const apply=fn=>{
      if(!active())return;
      const d=draft[binding.id]??=empty(), before=JSON.stringify(d);
      fn(d);if(before!==JSON.stringify(d))history.push({action:'rating',id:binding.id,...d,at:Date.now()});
      remember();render();
    };
    function chooseCq(value){
      if(Number.isFinite(value))apply(d=>{
        d.cq=Math.round(Math.min(item.y.length-2,Math.max(6,value))*100)/100;d.chosen=true;
      });
    }
    svg.onpointerdown=event=>{
      if(event.button!==0||!active())return;
      const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
      if(p.x<left||p.x>right||p.y<top||p.y>bottom)return;
      svg.focus();chooseCq(1+(p.x-left)*(item.y.length-1)/(right-left));
    };
    svg.onkeydown=event=>{
      if(!active()||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();
      const step=event.shiftKey?1:.1;
      chooseCq(event.key==='Home'?6:event.key==='End'?item.y.length-2:(entry().cq??6)+(event.key==='ArrowRight'?step:-step));
    };
    for(const input of fields.querySelectorAll('[name=valid]')){
      input.onchange=()=>apply(d=>{d.valid=input.value==='true';});
    }
    const artifact=el('artifact'),cq=el('cq'),noCrossing=el('no-crossing');
    artifact.onchange=()=>apply(d=>{d.artifact=artifact.value;});
    noCrossing.onchange=()=>apply(d=>{d.cq=null;d.chosen=noCrossing.checked;});
    cq.oninput=()=>{
      if(!active())return;
      const v=cq.valueAsNumber,ok=cq.validity.valid&&Number.isFinite(v);
      const d=draft[binding.id]??=empty(),changed=d.cq!==(ok?v:null)||d.chosen!==ok;
      d.cq=ok?v:null;d.chosen=ok;
      if(changed)history.push({action:'rating',id:binding.id,...d,at:Date.now()});remember();
      // Retain the typed string and caret while entering a fraction.
      noCrossing.checked=false;plot();
      const done=order.filter(complete).length;
      el('progress').textContent='Curve '+(position+1)+' of '+order.length+' · '+done+' rated';
      el('sign').disabled=!rater||done!==order.length;signingReadiness(done);
    };
  }
  el('rating').onsubmit=e=>e.preventDefault();
  el('unfinished').onclick=()=>{
    if(busy||submitted||el('sign-review').open)return;
    const i=order.findIndex(id=>!complete(id));
    if(i>=0){position=i;remember();render();el('rating-fields').querySelector('input').focus();}
  };
  for(const [id,n] of [['prev',-1],['next',1]])el(id).onclick=()=>{if(busy||el('sign-review').open)return;position=Math.max(0,Math.min(order.length-1,position+n));remember();render();};
  el('pack-info').textContent=pack.id+' · '+pack.items.length+' blinded curves · SHA-256 '+hash;
  el('download-pack').onclick=()=>download('curve-pilot-pack.json',pack);
  async function read(file){
    if(file.size>8*1024*1024)throw Error('Pilot JSON exceeds the 8 MiB limit.');
    return JSON.parse(await file.text());
  }
  el('import-pack').onchange=async event=>{
    try{
      const file=event.target.files[0];if(!file)return;
      if(await study.packHash(await read(file))!==hash)throw Error('The imported file does not match the bundled pilot pack.');
      notice('Pack hash matches. Your current curve order and ratings are preserved.');
    }catch(error){notice(error.message);}finally{event.target.value='';}
  };
  const review=el('sign-review');
  function downloadSigned(){
    download('curve-pilot-ratings-'+rater.slice(0,12)+'.json',submitted);
  }
  el('sign').onclick=()=>{
    if(busy||review.open)return;
    if(submitted){downloadSigned();notice('A copy of the signed ratings was requested.');return;}
    if(!rater||!pack.items.every(item=>complete(item.id)))return;
    const numerical=pack.items.filter(item=>Number.isFinite(draft[item.id].cq)).length;
    el('sign-summary').textContent=pack.items.length+' completed ratings: '+numerical+' numeric Cq calls and '+(pack.items.length-numerical)+' no sustained crossing calls.';
    el('sign-reviewer').textContent='Reviewer fingerprint: '+rater;
    el('sign-pack').textContent='Pack: '+pack.id+' · SHA-256 '+hash;
    review.showModal();
  };
  el('sign-cancel').onclick=()=>review.close();
  el('sign-confirm').onclick=async()=>{
    if(busy||!review.open||submitted)return;
    busy=true;el('sign-confirm').disabled=true;review.close();render();
    try{
      const ratings=pack.items.map(({id})=>{if(!complete(id))throw Error('Rate every curve before signing.');const {valid,artifact,cq}=draft[id];return {id,valid,artifact,cq};});
      if(await study.currentRater()!==rater)throw Error('The reviewer key changed in another tab. Reload and review the active session before signing.');
      const envelope=await study.sign(pack,ratings,history);
      if(envelope.payload.rater!==rater)throw Error('The reviewer key changed during signing. Reload and review the active session.');
      await study.verify(envelope,pack);
      submitted=await study.commitSubmission(envelope);
      await study.verify(submitted,pack);
      contributions.set(rater,submitted);
      save('results',[...contributions.values()]);
      downloadSigned();
      notice(submitted.signature===envelope.signature?'Ratings signed. Check your downloads for the JSON to send to the coordinator.':'Another tab already signed this session. Its original signed ratings were downloaded.');
    }catch(error){notice(error.message);}finally{busy=false;el('sign-confirm').disabled=false;render();el('sign').focus();}
  };
  el('new-rater').onclick=async()=>{
    if(busy)return;busy=true;el('new-rater').disabled=true;
    try{remember();rater=await study.newRater();startDraft();notice('Separate reviewer session started.');}
    catch(error){notice(error.message);}finally{busy=false;el('new-rater').disabled=false;render();}
  };
  try{rater=await study.currentRater();}catch{notice('Persistent signing is unavailable. You can practise rating curves or use another browser to sign.');}
  let bad=0;
  const savedResults=stored('results',[]);
  for(const envelope of Array.isArray(savedResults)?savedResults:[])try{const p=await study.verify(envelope,pack);contributions.set(p.rater,envelope);}catch{bad++;}
  if(bad)notice(bad+' saved submission(s) failed verification and were excluded.');
  if(rater){const committed=await study.committedSubmission(hash,rater);if(committed){await study.verify(committed,pack);contributions.set(rater,committed);}}
  startDraft();

})().catch(error=>{document.getElementById('notice').textContent=error.message;});
