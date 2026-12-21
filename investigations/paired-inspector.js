"use strict";
function pairedInspector(host, rows, axis, unit, storedCq){
 // The chart compares paired observations. Each well's Cq uses its own acquired readings.
 const acquired=new Map();
 let finalCycle=0;
 if(storedCq)for(const row of rows){
  if(!Array.isArray(row)||!Number.isSafeInteger(row[0])||row[0]<1)continue;
  const cycle=row[0];
  acquired.set(cycle,acquired.has(cycle)?null:row);
  finalCycle=Math.max(finalCycle,cycle);
 }
 rows=rows.filter(row=>Array.isArray(row)&&row.length>=3&&row.slice(0,3).every(Number.isFinite));
 if(!rows.length){host.textContent=storedCq?'Inconclusive. No paired fluorescence readings are available.':'No paired readings available.';return;}
 host.innerHTML='<label>Plot <select><option>Both traces</option><option>Test minus reference</option></select></label> <label><input type="checkbox"> Zoom around cursor</label><svg viewBox="0 0 960 240" style="width:100%;display:block;background:#0b2028;touch-action:pan-y" role="img"></svg><label>Reading <input type="range" min="0" step="1"></label> <button type="button" class="peak">Largest gap</button> <button type="button" class="pin">Pin reading</button> <button type="button" class="clear" disabled>Clear pin</button><p class="values"></p><p class="comparison"></p>';
 const svg=host.querySelector('svg'),slider=host.querySelector('input[type=range]'),zoom=host.querySelector('[type=checkbox]'),mode=host.querySelector('select');
 const fmt=n=>Number(n.toFixed(3)).toString(),gap=r=>r[2]-r[1];
 let pin=null,first=0,last=rows.length-1,previousZoom=null;
 slider.max=last;slider.value=0;
 let threshold,updateFeedback=()=>{};
 if(storedCq){
  const panel=document.createElement('fieldset');
  panel.dataset.groupBy='function';
  panel.innerHTML='<legend>Baseline and threshold · simulated fluorescence</legend><label>First baseline cycle <select class="base-start"></select></label> <label>Last baseline cycle <select class="base-end"></select></label> <label>Detector units above baseline <input class="threshold" type="range" min="1" step="1" value="150"></label> <output class="offset"></output> <button type="button" class="reset-cut">Reset to 150</button><p class="baseline-method"></p><p>The shaded cycles set each well’s mean baseline. Add the selected offset to that mean, then interpolate the first upward crossing across the full trace. The local shift divides 0.1 detector unit by the bracketing slope and assumes the same pair of cycles. It does not estimate measurement uncertainty.</p><table style="text-align:left;border-spacing:1em .2em"><thead><tr><th>Well</th><th>Threshold (raw units)</th><th>Original Cq (RDML)</th><th>Recalculated Cq</th><th>Mean baseline</th><th>ΔCq vs original</th><th>Local shift for 0.1 detector unit (cycles)</th></tr></thead><tbody></tbody></table><details><summary>Guided experiments</summary><p>Choose an experiment, change its settings, and keep a reading to compare trials.</p><button type="button" class="window-study">Shift the baseline</button> <button type="button" class="cut-study">Raise the threshold</button> <button type="button" class="joint-study">Change both</button><p class="task"></p><label class="answer-label" hidden>Your answer <select class="experiment-answer"></select></label><p class="experiment-feedback" role="status"></p><button type="button" class="keep">Keep this trial</button><ol class="trials"></ol></details><button type="button" class="restore-original">Restore original analysis settings</button>';
  host.append(panel);
  const control=panel.querySelector('.threshold');
  const start=panel.querySelector('.base-start'),end=panel.querySelector('.base-end');
  for(let cycle=1;cycle<=finalCycle;cycle++){start.add(new Option(cycle,cycle));end.add(new Option(cycle,cycle));}
  const clampCycle=n=>Math.min(finalCycle,Math.max(1,n));
  function settings(low,high,offset){start.value=clampCycle(low);end.value=clampCycle(high);control.value=offset;draw();}
  const all=rows.flatMap(r=>r.slice(1));
  control.max=Math.max(250,Math.ceil((Math.max(...all)-Math.min(...all))/100)*100+100);
  start.value=clampCycle(2);end.value=clampCycle(6);control.value=150;threshold={panel,control,start,end};
  start.onchange=()=>{if(+end.value<+start.value)end.value=start.value;draw();};
  end.onchange=()=>{if(+start.value>+end.value)start.value=end.value;draw();};
  const task=panel.querySelector('.task'),answer=panel.querySelector('.experiment-answer');
  const feedback=panel.querySelector('.experiment-feedback'),answerLabel=panel.querySelector('.answer-label');
  const shifts=[['a01','A01 shifts more'],['a02','A02 shifts more'],['tie','The shifts are tied']];
  const wellSets=[['both','Both wells'],['a01','A01 only'],['a02','A02 only'],['neither','Neither well']];
  const studies={
   window:{title:'Shift the baseline',low:2,high:6,offset:150,choices:shifts,
    prompt:'Keep the first cycle at 2 and the offset at 150. Extend the baseline beyond cycle 6 until at least one Cq moves by more than 0.05 cycles. Which well has the larger absolute shift from its cycles 2–6 result? Differences within 0.05 cycles count as a tie.'},
   cut:{title:'Raise the threshold',low:2,high:6,offset:250,choices:wellSets,
    prompt:'Keep cycles 2–6 fixed. Raise the offset above 150 until at least one original crossing disappears. Which wells still cross in the available readings? A reading exactly at the threshold counts if the preceding reading was below it.'},
   joint:{title:'Change both',low:10,high:20,offset:250,choices:wellSets,
    prompt:'Change both the original baseline window (2–6) and offset (150). Bring at least one well back within ±0.10 cycles of its stored RDML Cq. Which wells are within that tolerance?'}
  };
  const original=analyse(2,6,150);
  // Allow for round-off when subtracting two Cq values at a tolerance boundary.
  const withinTolerance=(delta,limit)=>Math.abs(delta)<=limit+1e-12;
  const wellSet=(a,b)=>a?(b?'both':'a01'):(b?'a02':'neither');
  let active='',assessment='';
  function assess(current){
   const low=+start.value,high=+end.value,offset=+control.value;
   const relevant=active==='joint'?current:[...original,...current];
   const unresolved=relevant.find(v=>v.reason);
   if(unresolved)return {reason:unresolved.reason};
   if(active==='window'){
    if(original.some(v=>v.cq===null)||current.some(v=>v.cq===null))
     return {reason:'Both wells need a crossing at the original and selected settings to compare their shifts.'};
    const delta=current.map((v,i)=>v.cq-original[i].cq),m=delta.map(Math.abs);
    const expected=withinTolerance(m[0]-m[1],.05)?'tie':(m[0]>m[1]?'a01':'a02');
    return {expected,met:low===2&&high>6&&offset===150&&!withinTolerance(Math.max(...m),.05),
     detail:'Shift from cycles 2–6 at offset 150: A01 '+delta[0].toFixed(3)+', A02 '+delta[1].toFixed(3)+' cycles.'};
   }
   if(active==='cut'){
    if(original.some(v=>v.cq===null))return {reason:'A comparison crossing at offset 150 is missing for at least one well.'};
    const crossed=current.map(v=>v.cq!==null);
    const headroom=current.map(v=>(v.peak-v.base).toFixed(1));
    return {expected:wellSet(...crossed),met:low===2&&high===6&&offset>150&&!crossed.every(Boolean),
     detail:'At offset '+offset+', '+crossed.filter(Boolean).length+' of 2 wells cross. Highest recorded signals above the selected baselines: A01 '+headroom[0]+', A02 '+headroom[1]+' detector units.'};
   }
   if(!Number.isFinite(storedCq[0])||!Number.isFinite(storedCq[1])||current.some(v=>v.cq===null))
    return {reason:'Both stored RDML Cq values and both recalculated crossings are needed to compare numeric errors.'};
   const delta=current.map((v,i)=>v.cq-storedCq[i]),within=delta.map(d=>withinTolerance(d,.10));
   return {expected:wellSet(...within),met:(low!==2||high!==6)&&offset!==150&&within.some(Boolean),
    detail:'Difference from stored RDML Cq: A01 '+delta[0].toFixed(3)+', A02 '+delta[1].toFixed(3)+' cycles. Return tolerance: ±0.10 cycles.'};
  }
  updateFeedback=current=>{
   if(!active)return;
   const result=assess(current);
   let state,text;
   if(result.reason){state='inconclusive';text='Inconclusive. '+result.reason;}
   else{
    const target=studies[active].choices.find(([key])=>key===result.expected)[1];
    if(answer.value){
     const correct=answer.value===result.expected;
     state=correct?'correct':'incorrect';
     text=(correct?'Correct. ':'Incorrect. ')+target+'. ';
    }else{
     state=result.met?'unanswered':'adjust';
     text=result.met?'Choose your answer to check it. ':'';
    }
    text+=(result.met?'Experiment criterion met. ':'Experiment criterion not yet met. ')+result.detail;
   }
   feedback.dataset.status=state;
   if(feedback.textContent!==text)feedback.textContent=text;
   assessment=text;
  };
  function choose(key,choice=''){
   active=key;assessment='';feedback.textContent='';delete feedback.dataset.status;
   answerLabel.hidden=!key;answer.replaceChildren();task.textContent=key?studies[key].prompt:'';
   if(!key)return;
   answer.add(new Option('Choose an answer',''));
   for(const [value,name] of studies[key].choices)answer.add(new Option(name,value));
   answer.value=choice;
  }
  answer.onchange=draw;
  for(const [key,study] of Object.entries(studies)){
   panel.querySelector('.'+key+'-study').onclick=()=>{choose(key);settings(study.low,study.high,study.offset);};
  }
  panel.querySelector('.restore-original').onclick=()=>{choose('');settings(2,6,150);task.textContent='Original settings restored.';};
  panel.querySelector('.keep').onclick=()=>{
   const low=+start.value,high=+end.value,offset=+control.value,key=active,choice=answer.value;
   const values=Array.from(panel.querySelectorAll('tbody tr'),tr=>tr.cells[3].textContent);
   const item=document.createElement('li'),restore=document.createElement('button');restore.type='button';restore.textContent='Reopen trial';
   restore.onclick=()=>{choose(key,choice);settings(low,high,offset);};
   const label=key?studies[key].title+' · ':'';
   item.append(label+'Cycles '+low+'–'+high+' · offset '+offset+' · recalculated Cq A01 '+values[0]+', A02 '+values[1]+'. ');
   if(key){
    item.dataset.status=feedback.dataset.status;
    item.append('Answer: '+(choice?answer.selectedOptions[0].textContent:'unanswered')+'. '+assessment+' ');
   }
   item.append(restore);panel.querySelector('.trials').append(item);
  };
  control.oninput=draw;panel.querySelector('.reset-cut').onclick=()=>{control.value=150;draw();};
 }
 function analyse(low,high,offset){
  return [1,2].map(col=>{
   let sum=0;
   for(let cycle=low;cycle<=high;cycle++){
    const value=acquired.get(cycle)?.[col];
    if(!Number.isFinite(value))return {base:null,cut:null,cq:null,reason:'Missing reading in the selected baseline window.'};
    sum+=value;
   }
   const base=sum/(high-low+1),cut=base+offset;
   let previous,peak=-Infinity,cq=null,slope=null,reason='';
   for(let cycle=1;cycle<=finalCycle;cycle++){
    const value=acquired.get(cycle)?.[col];
    if(!Number.isFinite(value)){
     if(cq===null)reason='A missing reading could hide the first crossing.';
     previous=undefined;
     continue;
    }
    peak=Math.max(peak,value);
    if(cycle===1&&value>=cut)reason='The first observed reading is already at or above threshold.';
    if(!reason&&cq===null&&previous<cut&&value>=cut){
     slope=value-previous;
     cq=(cycle-1)+(cut-previous)/slope;
    }
    previous=value;
   }
   return {base,cut,cq,peak,slope,reason};
  });
 }
 function crossings(){
  if(!threshold)return [];
  const {panel,control,start,end}=threshold,body=panel.querySelector('tbody');
  const setText=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  setText(panel.querySelector('.offset'),control.value);
  setText(panel.querySelector('.baseline-method'),'Adjustable analysis baseline: cycles '+start.value+'–'+end.value+' in this view. The paired playback comparison uses fixed cycles 2–6.');
  const current=analyse(+start.value,+end.value,+control.value);
  current.forEach(({base,cut,cq,slope,reason},well)=>{
   const tr=body.rows[well]||body.insertRow(),original=storedCq[well];
   const values=[well?'A02 · Test':'A01 · Reference',cut===null?'Unavailable':fmt(cut),Number.isFinite(original)?original.toFixed(3):'Unavailable',reason?'Indeterminate':cq===null?'No crossing':cq.toFixed(3),base===null?'Unavailable':fmt(base),cq===null||!Number.isFinite(original)?'—':(cq-original).toFixed(3)];
   values.push(slope>0?(0.1/slope).toPrecision(3):'Unavailable');
   values.forEach((value,i)=>setText(tr.cells[i]||tr.insertCell(),value));
   tr.cells[3].title=reason||'';
  });
  updateFeedback(current);
  return current;
 }
 function shape(tag,attrs,label){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
  if(label!==undefined)node.textContent=label;svg.append(node);
 }
 function draw(){
  const i=+slider.value,r=rows[i],diff=mode.selectedIndex===1;
  if(!zoom.checked){first=0;last=rows.length-1;}
  else if(previousZoom!==true||i<first||i>last){
   const count=Math.min(rows.length,Math.max(5,Math.round(rows.length/4)));
   first=Math.max(0,Math.min(rows.length-count,i-Math.floor(count/2)));last=first+count-1;
  }
  previousZoom=zoom.checked;
  const visible=rows.slice(first,last+1),series=diff?[visible.map(gap)]:[visible.map(a=>a[1]),visible.map(a=>a[2])];
  const cuts=crossings();
  const vals=series.flat(),min=Math.min(...vals),max=Math.max(...vals),margin=(max-min)*.09||.5;
  const lo=min-margin,hi=max+margin,y=v=>188-(v-lo)*146/(hi-lo);
  const xCycle=cycle=>92+(cycle-rows[first][0])*840/Math.max(1,rows[last][0]-rows[first][0]);
  const x=j=>threshold?xCycle(rows[j][0]):92+(j-first)*840/Math.max(1,last-first);
  svg.replaceChildren();svg.setAttribute('aria-label',(diff?'Test minus reference':'Reference and test')+' by '+axis);
  const text=(x,y,label,color='#dce8eb')=>shape('text',{x,y,fill:color,'font-size':14},label);
  if(threshold){
   const left=Math.max(rows[first][0],+threshold.start.value-.45),right=Math.min(rows[last][0],+threshold.end.value+.45);
   if(right>left)shape('rect',{x:xCycle(left),y:36,width:xCycle(right)-xCycle(left),height:156,fill:'#9382ce',opacity:.23});
  }
  for(const v of [hi,(hi+lo)/2,lo]){shape('line',{x1:90,x2:933,y1:y(v),y2:y(v),stroke:'#35505c'});text(4,y(v)+4,fmt(v));}
  text(92,23,diff?'Test − reference ('+unit+')':'Reference ('+unit+')','#76dfc7');if(!diff)text(370,23,'Test (dashed)','#ffc27a');
  text(91,220,axis+' '+fmt(rows[first][0]));text(875,220,fmt(rows[last][0]));
  series.forEach((ys,n)=>{
   const stroke=n?'#ffc27a':'#76dfc7';
   let points=[];
   function paintSegment(){
    if(points.length===1)shape('circle',{cx:points[0][0],cy:points[0][1],r:3,fill:stroke});
    if(points.length>1)shape('polyline',{fill:'none',stroke,'stroke-width':n?2.5:3.5,'stroke-dasharray':n?'7 5':'none',points:points.join(' ')});
    points=[];
   }
   ys.forEach((v,k)=>{
    if(threshold && k && visible[k][0]!==visible[k-1][0]+1)paintSegment();
    points.push([x(k+first),y(v)]);
   });
   paintSegment();
  });
  if(!diff)cuts.forEach(({cut,cq},well)=>{
   const color=well?'#ffc27a':'#76dfc7';
   if(!Number.isFinite(cut)||cut<lo||cut>hi)return;
   shape('line',{x1:92,x2:932,y1:y(cut),y2:y(cut),stroke:color,'stroke-dasharray':well?'9 5':'2 4'});
   if(cq!==null&&cq>=rows[first][0]&&cq<=rows[last][0])shape('circle',{cx:xCycle(cq),cy:y(cut),r:well?4:7,fill:'none',stroke:color,'stroke-width':2});
  });
  for(const [j,color] of [[pin,'#b89ff0'],[i,'#fff']])if(j!==null&&j>=first&&j<=last)shape('line',{x1:x(j),x2:x(j),y1:35,y2:194,stroke:color,'stroke-dasharray':j===pin?'4 5':'none'});
  host.querySelector('.values').textContent=axis+' '+fmt(r[0])+' · Reference '+fmt(r[1])+' · Test '+fmt(r[2])+' · Test − reference '+fmt(gap(r))+' '+unit;
  host.querySelector('.comparison').textContent=pin===null?'Select a reading on the plot or use the arrow keys on the slider.':('Pinned '+axis.toLowerCase()+' '+fmt(rows[pin][0])+' → '+fmt(r[0])+' · Change in reference '+fmt(r[1]-rows[pin][1])+' · Change in test '+fmt(r[2]-rows[pin][2])+' '+unit);
  host.querySelector('.clear').disabled=pin===null;
 }
 slider.oninput=zoom.onchange=mode.onchange=draw;
 svg.onpointerdown=e=>{
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  if(threshold){
   let nearest=first;
   for(let j=first+1;j<=last;j++)if(Math.abs(xDistance(j))<Math.abs(xDistance(nearest)))nearest=j;
   function xDistance(j){return 92+(rows[j][0]-rows[first][0])*840/Math.max(1,rows[last][0]-rows[first][0])-pt.x;}
   slider.value=nearest;
  }else slider.value=Math.max(first,Math.min(last,Math.round(first+(pt.x-92)*(last-first)/840)));
  draw();
 };
 host.querySelector('.peak').onclick=()=>{let peak=0;rows.forEach((r,j)=>{if(Math.abs(gap(r))>Math.abs(gap(rows[peak])))peak=j;});slider.value=peak;draw();};
 host.querySelector('.pin').onclick=()=>{pin=+slider.value;draw();};host.querySelector('.clear').onclick=()=>{pin=null;draw();};
 draw();
}
