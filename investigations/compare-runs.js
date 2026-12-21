'use strict';

const runFiles = {healthy:'healthy',cooling:'slow-cooling',led:'dim-led',noise:'detector-noise'};
const byId = id => document.getElementById(id);
const run = byId('reading-run'), well = byId('reading-well'), cycle = byId('reading-cycle');
const chart = byId('reading-chart');

let consoleChart;
let thresholdOffset = 150;

function selection() {
  return {run:run.value,well:Number(well.value),cycle:Number(cycle.value)};
}

// Intervention parameters are declared in the four bundled RDML experiment descriptions.
const mechanisms = {
  healthy:'Both simulated wells use the healthy model and the same PRAME input.',
  cooling:'The test tube responds more slowly to temperature changes (time constant 0.90 s versus 0.30 s). The CATRINA fluorescence model runs independently of the R2 thermal model.',
  led:'The simulated test LED applies gain 0.50 to fluorescence above a 50-unit background. Both wells have the same PRAME input.',
  noise:'The simulated test detector adds seeded noise within ±30 detector units (seed 42). Both wells have the same PRAME input.'
};

function showInstrumentEvidence(reading) {
  const {run:key,well:number,cycle:step}=reading;
  const {arms,thermal}=window.exportedReads[key];
  const name='A0'+number;
  const reference=arms[0].y[step-1],test=arms[1].y[step-1];
  const signed=n=>(n>0?'+':'')+(n!==0&&Math.abs(n)<.0005?n.toExponential(3):n.toFixed(3));
  byId('fault-evidence').hidden=false;
  byId('evidence-selection').textContent=run.selectedOptions[0].textContent+' · '+name+' · cycle '+step+' · simulated';
  byId('evidence-mechanism').textContent=mechanisms[key];
  const fmt=(v,places=3)=>Number.isFinite(v)?v.toFixed(places):'unavailable';
  const difference=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?signed(a-b):'unavailable';
  const tube=number===1?thermal?.reference_tube_C:thermal?.test_tube_C;
  byId('evidence-thermal').textContent=thermal
    ? 'At '+fmt(thermal.time_s,1)+' s: block '+fmt(thermal.block_C)+' °C, '+name+' tube '+fmt(tube)+
      ' °C. Test − reference tube '+difference(thermal.test_tube_C,thermal.reference_tube_C)+
      ' °C. Segment duration '+fmt(thermal.duration_s,1)+' s. This segment repeats each cycle. The marker is the largest test-tube excess during block cooling in the cooling-lag run.'
    : 'Thermal segment unavailable.';
  const thermalSource=byId('evidence-thermal-source');
  thermalSource.hidden=!thermal?.source;
  if(thermal?.source)thermalSource.href=thermal.source;
  else thermalSource.removeAttribute('href');
  let optical='Cycle '+step+': A01 '+fmt(reference)+', A02 '+fmt(test)+
    ' detector units. Test − reference '+difference(test,reference)+'. ';
  if(key==='led'){
    const end=MissyLinkedCurve.cycleCount(key)-1;
    const a=arms[0].y[end],b=arms[1].y[end];
    const ratio=Number.isFinite(a)&&Number.isFinite(b)&&a!==50?(b-50)/(a-50):NaN;
    optical+='At cycle '+(end+1)+', the test/reference signal ratio above background is '+fmt(ratio)+'.';
  } else if(key==='noise'){
    let low=Infinity,high=-Infinity;
    for(let i=0;i<MissyLinkedCurve.cycleCount(key);i++){
      const delta=arms[1].y[i]-arms[0].y[i];
      if(Number.isFinite(arms[0].y[i])&&Number.isFinite(arms[1].y[i])){
        low=Math.min(low,delta);high=Math.max(high,delta);
      }
    }
    optical+=Number.isFinite(low)?'Across paired readings the difference ranges from '+signed(low)+' to '+signed(high)+' detector units.':'No finite paired readings for a residual range.';
  } else {
    const identical=arms[0].y.length===arms[1].y.length&&Array.from(arms[0].y).every((v,i)=>Number.isFinite(v)&&v===arms[1].y[i]);
    if(identical)optical+='Both wells have identical readings throughout all '+arms[0].y.length+' cycles.';
  }
  byId('evidence-optical').textContent=optical;
  const selected=arms[number-1],crossing=MissyLinkedCurve.crossings(key,thresholdOffset)[number-1];
  const recalculated=crossing.cq===null?crossing.reason:crossing.cq.toFixed(3)+' cycles';
  byId('evidence-cq').textContent=name+' stored Cq '+fmt(selected.cq)+' cycles. Stored ΔCq (A02 − A01) '+
    difference(arms[1].cq,arms[0].cq)+' cycles. '+name+' recalculated at baseline + '+thresholdOffset+': '+recalculated+'.';
  byId('evidence-rdml-source').href='exports/catrina-'+runFiles[key]+'.rdml';
}

// Keep both methods on the same search interval. The legacy playback marker
// may cross even inside its baseline window when the user selects a low offset.
function compareCrossings(y,offset) {
  const absent=reason=>({cq:null,threshold:null,reason});
  if(!Array.isArray(y)||y.length<7)return {fixed:absent('Insufficient cycles'),relative:absent('Insufficient cycles')};
  const baseline=Array.from(y.slice(1,6));
  if(!baseline.every(Number.isFinite))return {fixed:absent('Baseline incomplete'),relative:absent('Baseline incomplete')};
  const base=baseline.reduce((sum,v)=>sum+v,0)/5;
  const post=Array.from(y.slice(6));
  const fixed=MissyLinkedCurve.thresholdComparison(y,base+offset,6);
  if(!post.every(Number.isFinite))return {fixed,relative:absent('Post-baseline peak incomplete')};
  const peak=Math.max(...post);
  return {fixed,relative:peak>base?MissyLinkedCurve.thresholdComparison(y,base+.10*(peak-base),6):absent('No positive rise')};
}

function drawMethodComparison() {
  const arms=window.exportedReads[run.value]?.arms??[];
  const result=[0,1].map(i=>compareCrossings(arms[i]?.y,thresholdOffset));
  const display=(cell,text)=>{
    if(cell.textContent!==text)cell.textContent=text;
  };
  display(byId('fixed-method-label'),'Fixed offset +'+thresholdOffset);
  for(const method of ['fixed','relative']){
    result.forEach((well,index)=>{
      const r=well[method],cell=byId('crossing-methods').querySelector('[data-method="'+method+'"][data-well="'+(index+1)+'"]');
      cell.dataset.cq=r.cq??'';cell.dataset.threshold=r.threshold??'';
      display(cell,(r.cq===null?r.reason:r.cq.toFixed(3)+' cycles')+
        (r.threshold===null?'':' / threshold '+r.threshold.toFixed(2))+
        (r.cq===null?'':' / bracket cycles '+(r.cycle-1)+'–'+r.cycle+
          ' / Local 0.1-unit sensitivity '+r.localShift.toPrecision(3)+' cycles'+
          (r.localShift>=1?' / Shallow rise: a 0.1-unit shift spans at least one acquired cycle.':'')+' / '+MissyLinkedCurve.shiftedSummary(r)));
    });
    const [a,b]=result.map(v=>v[method].cq),cell=byId('crossing-methods').querySelector('[data-method="'+method+'"][data-well="delta"]');
    const delta=a!==null&&b!==null?b-a:null;
    cell.dataset.cq=delta??'';
    display(cell,delta===null?'Unavailable':(Math.abs(delta)<.0005?'0.000':(delta>0?'+':'')+delta.toFixed(3))+' cycles');
  }
  const note=byId('method-interpretation');
  display(note,run.value==='led'?'Dim LED: reducing gain scales the rise and its 10% threshold together. The fixed offset stays the same in detector units.':'');
}

function drawReading() {
  drawMethodComparison();
  const pair=window.exportedReads[run.value]?.arms;
  const arrays=Array.isArray(pair)&&pair.length===2&&pair.every(arm=>Array.isArray(arm?.y));
  const count=arrays?MissyLinkedCurve.cycleCount(run.value):0;
  cycle.max = String(Math.max(1,count));
  chart.setAttribute('aria-valuemax',String(count));
  cycle.disabled = !count;
  byId('pair-play').disabled = count < 2;
  if (count) cycle.value = Math.min(Number(cycle.value),count);
  for (const target of ['r2']) {
    const link = byId('follow-'+target);
    link.disabled = !count || Number(cycle.value)>45;
    link.title = Number(cycle.value)>45 ? 'Native teaching replay covers cycles 1 through 45.' : '';
  }
  chart.hidden=!arrays;
  if (!count) {
    byId('fault-evidence').hidden=true;
    if(arrays)MissyLinkedCurve.render(chart,selection());
    byId('reading-value').textContent = 'No paired readings available.';
    byId('reading-cycle-label').value = '';
    return;
  }
  const reading = selection();
  showInstrumentEvidence(reading);
  const arm = window.exportedReads[reading.run].arms[reading.well-1];
  MissyLinkedCurve.render(chart,{...reading,thresholdOffset});
  // The trace is complete even at cursor cycle 1. Only the right endpoint
  // establishes an upward crossing. Rounding the interpolated Cq can be early.
  const cursorStates=MissyLinkedCurve.crossings(reading.run,thresholdOffset).map((crossing,index)=>{
    const anchor=chart.querySelector('[data-crossing-evidence="'+(index+1)+'"]');
    let note=anchor.previousElementSibling;
    if(!note.hasAttribute('data-cursor-state')){
      note=document.createElement('small');
      note.style.cssText='display:block;font-weight:600;line-height:1.45';
      anchor.before(note);
    }
    const end=crossing.cycle;
    const state=end===null?'unavailable':reading.cycle<end?'before':'reached';
    const text=end===null?'Stored trace: '+crossing.reason:
      state==='before'?'Cursor before crossing (cycle '+end+')':'Cursor reached crossing at cycle '+end;
    note.dataset.cursorState=state;
    note.style.color=state==='reached'?'#92ecd7':'#f3edfa';
    note.textContent=text;
    return 'A0'+(index+1)+' '+text;
  });
  const value = arm.y[reading.cycle-1];
  for (const point of consoleChart?.querySelectorAll('[data-reading-run]') || []) {
    const active = point.dataset.readingRun === reading.run && Number(point.dataset.readingWell) === reading.well;
    point.setAttribute('aria-pressed',String(active));
    point.style.stroke = active ? '#17171d' : '';
    point.style.strokeWidth = active ? '2' : '';
  }
  byId('reading-cycle-label').value = reading.cycle;
  const fluorescence=Number.isFinite(value)?value.toFixed(3)+' detector units':'unavailable';
  byId('reading-value').textContent = 'Simulated fluorescence '+fluorescence+' / Original Cq (RDML) '+(Number.isFinite(arm.cq)?arm.cq.toFixed(3):'unavailable');
  chart.setAttribute('aria-valuenow',reading.cycle);
  chart.setAttribute('aria-valuetext','Cycle '+reading.cycle+', '+fluorescence+'. '+cursorStates.join('. '));
}

function selectCycle(value) {
  cycle.value = Math.max(1,Math.min(MissyLinkedCurve.cycleCount(run.value),value));
  drawReading();
}

function chooseReading() {
  drawReading();
  parent.postMessage({type:'missy-choose-reading',...selection()},'*');
}
for(const input of [run,well,cycle]) input.addEventListener('input',chooseReading);
function command(action, fields={}) {
  parent.postMessage({type:'missy-playback-command',action,...selection(),...fields},'*');
}
byId('pair-play').onclick=()=>command(byId('pair-play').dataset.playing==='true'?'pause':'play');
byId('pair-speed').onchange=()=>command('speed',{speed:Number(byId('pair-speed').value)});
byId('pair-threshold').oninput=event=>command('set-offset',{offset:event.target.valueAsNumber});
byId('pair-reset').onclick=()=>command('set-offset',{offset:150});
byId('pair-stop').onchange=()=>command('threshold',{enabled:byId('pair-stop').checked});
chart.addEventListener('click',event=>{
  const plot = event.target.closest('svg[data-well]');
  if (!plot) return;
  well.value = plot.dataset.well;
  const length = Number(plot.dataset.cycleDomain);
  const bounds = plot.getBoundingClientRect();
  const svgX = (event.clientX-bounds.left)/bounds.width*450;
  selectCycle(1+Math.round((svgX-5)*(length-1)/440));
  chooseReading();
});
chart.addEventListener('keydown',event=>{
  const current = Number(cycle.value);
  const values = {ArrowLeft:current-1,ArrowDown:current-1,ArrowRight:current+1,ArrowUp:current+1,Home:1,End:MissyLinkedCurve.cycleCount(run.value)};
  if(Object.hasOwn(values,event.key)) {
    event.preventDefault();
    selectCycle(values[event.key]);
    chooseReading();
  }
});

for(const target of ['r2']) byId('follow-'+target).onclick=()=>{
  parent.postMessage({type:'missy-follow-cycle',target,...selection()},'*');
};
window.addEventListener('message',event=>{
  const data = event.data;
  if(event.source!==parent) return;
  if(data?.type==='missy-native-reading') {
    if (MissyLinkedCurve.recordNative(data) && data.run===run.value) drawReading();
    return;
  }
  if(data?.type==='missy-playback-state') {
    if (!Number.isInteger(data.thresholdOffset) || data.thresholdOffset<1 || data.thresholdOffset>5000 ||
        typeof data.playing!=='boolean' || ![0.5,1,2,4].includes(data.speed) ||
        typeof data.stopAtCrossing!=='boolean' || typeof data.reason!=='string') return;
    byId('pair-threshold').value=data.thresholdOffset;
    byId('pair-offset').value=data.thresholdOffset;
    if (thresholdOffset!==data.thresholdOffset) {
      thresholdOffset=data.thresholdOffset;
      drawReading();
    }
    byId('pair-play').dataset.playing=String(data.playing);
    byId('pair-play').textContent=data.playing?'Pause':Number(cycle.value)===MissyLinkedCurve.cycleCount(run.value)?'Replay':data.reason?'Resume':'Play';
    byId('pair-speed').value=String(data.speed);
    byId('pair-stop').checked=data.stopAtCrossing;
    byId('pair-reason').textContent=data.reason;
    return;
  }
  if(data?.type!=='missy-select-reading') return;
  if(!Object.hasOwn(runFiles,data.run) || ![1,2].includes(data.well) ||
     !Number.isInteger(data.cycle) || data.cycle<1 || data.cycle>MissyLinkedCurve.cycleCount(data.run)) return;
  run.value=data.run;
  well.value=data.well;
  selectCycle(data.cycle);
  parent.postMessage({type:"missy-cycle-rendered",...selection()},"*");
});

function bindConsoleChart() {
  const doc = byId('console-frame').contentDocument;
  consoleChart = doc.getElementById('mg-chart');
  const lookup = new Map(Object.entries(runFiles).map(([key,slug])=>['catrina-'+slug+'.rdml',key]));
  function identifyWells() {
    for(const point of consoleChart.querySelectorAll('circle')) {
      const title = point.querySelector('title')?.textContent;
      const [filename,position] = (title || '').split(' | ');
      const runKey = lookup.get(filename);
      if(!runKey || !['A01','A02'].includes(position)) continue;
      point.dataset.readingRun = runKey;
      point.dataset.readingWell = Number(position.slice(1));
      point.setAttribute('tabindex','0');
      point.setAttribute('role','button');
      point.setAttribute('aria-label',title);
      point.style.cursor = 'pointer';
    }
    drawReading();
  }
  function pick(event) {
    const point = event.target.closest('[data-reading-run]');
    if(!point) return;
    run.value = point.dataset.readingRun;
    well.value = point.dataset.readingWell;
    chooseReading();
  }
  consoleChart.addEventListener('click',pick);
  consoleChart.addEventListener('keydown',event=>{
    if((event.key==='Enter'||event.key===' ') && event.target.matches('[data-reading-run]')) {
      event.preventDefault();
      pick(event);
    }
  });
  new MutationObserver(identifyWells).observe(consoleChart,{childList:true,subtree:true});
  identifyWells();
}

if(parent===window) {
  location.replace('../index.html#variations');
} else {
  chooseReading();
  const files = Object.entries(runFiles).map(([key,slug])=>({
    name:'catrina-'+slug+'.rdml',
    content:Uint8Array.from(atob(moduleRuns[key]),c=>c.charCodeAt(0))
  }));
  CaseConsole.startRuns(byId('console'),files)
    .then(()=>{bindConsoleChart();byId('status').remove();})
    .catch(error=>{byId('status').textContent=error.message;});
}
