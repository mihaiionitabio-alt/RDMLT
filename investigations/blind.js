"use strict";
const byId=id=>document.getElementById(id);
const modes={0:'led',2:'noise',3:'cooling'};
const labels={led:'Dim LED',noise:'Detector noise',cooling:'Cooling lag'};
const reasons={
 led:'The thermal traces agree. The test trace has about half the fluorescence amplitude above background and crosses later. In this case the light source was dimmed.',
 noise:'The thermal traces agree. The test readings scatter on both sides of the smooth comparator. In this seeded case noise also moved the threshold crossing slightly earlier.',
 cooling:'The tube temperature lags the reference on the R2 ramp. Both optical curves have the same Cq. The paired assay simulation has no calibrated temperature-to-fluorescence relationship.'
};
const storeKey='missy.hidden.fault.v1';
function random(max){const buffer=new Uint32Array(1);crypto.getRandomValues(buffer);return Math.floor(buffer[0]/4294967296*max);}
function drawCase(deck){
 const remaining=deck?.length?[...deck]:[0,2,3];
 const [arm]=remaining.splice(random(remaining.length),1);
 return {arm,remaining,id:crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8,'0').toUpperCase()};
}
let state;
try{state=JSON.parse(sessionStorage.getItem(storeKey));}catch{}
if(!state||!Object.hasOwn(modes,state.arm)||!Array.isArray(state.remaining)||!state.remaining.every(x=>Object.hasOwn(modes,x)))state=drawCase();
const save=()=>{try{sessionStorage.setItem(storeKey,JSON.stringify(state));}catch{}};
let blobURL, traceURL, consoleSession, r2Engine, liveTrace, tick=0;
function loadR2(){
 if(!r2Engine)r2Engine=(async()=>{
  if(typeof R2FortranModule==='undefined')await new Promise((ok,fail)=>{
   const script=document.createElement('script');script.onload=ok;script.onerror=()=>{script.remove();fail(Error('The R2 module could not load.'));};
   script.src='../r2/native-engine.js';document.head.append(script);
  });
  return R2FortranModule({print(){},printErr:message=>console.warn(message)});
 })().catch(e=>{r2Engine=null;throw e;});
 return r2Engine;
}
function stopTrace(){
 cancelAnimationFrame(tick);tick=0;byId('trace-play').textContent='Play trace';
}
function ready(){
 byId('submit').disabled=!!state.answer||!(state.opened&&state.inspected&&byId('choice').value&&byId('cq').validity.valid&&byId('cq').value);
}
function thermal(){
 const rows=liveTrace, slider=byId('time');
 const colors=['#d9e3ed','#60d8c0','#ffb96f'];
 const canvas=byId('chart'),ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const xmin=rows[0][0],xmax=rows[rows.length-1][0], lo=Math.floor(Math.min(...rows.map(r=>Math.min(...r.slice(1))))/5)*5,hi=Math.ceil(Math.max(...rows.map(r=>Math.max(...r.slice(1))))/5)*5;
 const x=t=>130+(t-xmin)/(xmax-xmin)*(w-200),y=v=>h-110-(v-lo)/(hi-lo||1)*(h-230);
 ctx.fillStyle='#0a1e26';ctx.fillRect(0,0,w,h);ctx.font='34px system-ui';ctx.lineWidth=2;
 for(let v=lo;v<=hi;v+=5){ctx.strokeStyle='#39515b';ctx.beginPath();ctx.moveTo(x(xmin),y(v));ctx.lineTo(x(xmax),y(v));ctx.stroke();ctx.fillStyle='#c9d8da';ctx.fillText(String(v),28,y(v)+10);}
 ctx.fillText('°C',25,58);ctx.fillText(xmin.toFixed(1)+' s',x(xmin),h-35);ctx.textAlign='right';ctx.fillText(xmax.toFixed(1)+' s',x(xmax),h-35);ctx.textAlign='left';
 const selected=rows[Number(slider.value)];
 ['Block','Reference tube','Test tube'].forEach((label,j)=>{
  ctx.strokeStyle=ctx.fillStyle=colors[j];ctx.lineWidth=8-j;ctx.setLineDash(j===2?[20,15]:[]);
  ctx.beginPath();rows.forEach((r,i)=>i?ctx.lineTo(x(r[0]),y(r[j+1])):ctx.moveTo(x(r[0]),y(r[j+1])));ctx.stroke();ctx.setLineDash([]);ctx.fillText(label,190+j*440,62);
 });
 ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x(selected[0]),105);ctx.lineTo(x(selected[0]),h-105);ctx.stroke();
 byId('reading').textContent=selected[0].toFixed(2)+' s · Block '+selected[1].toFixed(2)+' °C · Reference '+selected[2].toFixed(2)+' °C · Test '+selected[3].toFixed(2)+' °C';
}
function reveal(){
 const truth=modes[state.arm];
 byId('result').textContent='Reconstruction · '+labels[truth];
 byId('reason').textContent=reasons[truth]+' Exported test Cq '+blindEvidence[state.arm].cq.toFixed(3)+'.';
 byId('replay').href='analysis.html?fault='+truth+'&replay=1';
 byId('verdict').hidden=false;byId('choice').disabled=true;byId('cq').disabled=true;byId('status').textContent='Your diagnosis: '+labels[state.answer]+'.';
 ready();
}
function loadCase(){
 byId('console-host').replaceChildren();consoleSession=null;
 byId('optical').hidden=true;byId('thermal').hidden=true;
 for(const id of ['inspect','missy'])byId(id).setAttribute('aria-pressed','false');
 stopTrace();liveTrace=null;byId('chart').hidden=true;byId('reading').textContent='';
 const data=blindEvidence[state.arm];
 pairedInspector(byId('opt-explorer'),data.reads[0].map((v,i)=>[i+1,v,data.reads[1][i]]),'Cycle','detector units',data.storedCq);
 byId('temp-explorer').replaceChildren();
 if(blobURL)URL.revokeObjectURL(blobURL);
 if(traceURL)URL.revokeObjectURL(traceURL);
 byId('csv').hidden=true;
 const bytes=Uint8Array.from(atob(data.rdml),c=>c.charCodeAt(0));
 blobURL=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
 byId('case').textContent='Simulated case '+state.id;byId('download').href=blobURL;byId('download').download='MISSY-case-'+state.id+'.rdml';
 byId('replay').removeAttribute('href');byId('verdict').hidden=true;byId('thermal').hidden=true;

 byId('choice').disabled=byId('cq').disabled=false;
 byId('choice').value=state.answer||'';byId('cq').value=state.observation||'';
 byId('time').max=data.trace.length-1;byId('time').value=Math.floor(data.trace.length/2);
 byId('status').textContent='Inspect the RDML and temperature trace before revealing the case.';
 if(state.answer)reveal();save();ready();
}
function station(optical){
 if(optical)stopTrace();
 byId('optical').hidden=!optical;byId('thermal').hidden=optical;
 byId('missy').setAttribute('aria-pressed',String(optical));byId('inspect').setAttribute('aria-pressed',String(!optical));
}
byId('missy').onclick=()=>{
 station(true);if(consoleSession)return;
 const id=state.id, bytes=Uint8Array.from(atob(blindEvidence[state.arm].rdml),c=>c.charCodeAt(0));
 byId('console-status').textContent='Opening the blinded RDML in MISSY…';
 consoleSession=CaseConsole.start(byId('console-host'),id,bytes).then(()=>{
  if(state.id!==id)return;
  state.opened=true;save();ready();byId('console-status').textContent='';
 }).catch(e=>{
  if(state.id!==id)return;
  byId('console-host').replaceChildren();consoleSession=null;
  byId('console-status').textContent=e.message+' Select Open case in MISSY console to retry.';
 });
};
byId('inspect').onclick=async()=>{
 station(false);const id=state.id;
 try{
  if(!liveTrace){
   byId('time').disabled=byId('trace-play').disabled=true;
   byId('r2-status').textContent='Running the R2 thermal model…';
   const engine=await loadR2();if(state.id!==id)return;
   const ptr=engine._native_blind_thermal(state.arm);
   if(!ptr)throw Error('R2 could not simulate this case.');
   const values=new Float64Array(engine.HEAPU8.buffer,ptr,180*4).slice();
   liveTrace=Array.from({length:180},(_,i)=>Array.from(values.subarray(i*4,i*4+4)));
  }
  byId('time').disabled=byId('trace-play').disabled=false;
  byId('r2-status').textContent='R2 Fortran simulation · 180 samples at 0.1 s intervals';
  if(!byId('temp-explorer').firstElementChild)pairedInspector(byId('temp-explorer'),liveTrace.map(([t,,ref,test])=>[t,ref,test]),'Time (s)','°C');
  if(byId('csv').hidden){
   const csv=['time_s,block_C,reference_tube_C,test_tube_C',...liveTrace.map(row=>row.join(','))].join('\n')+'\n';
   traceURL=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
   byId('csv').href=traceURL;byId('csv').download='MISSY-case-'+id+'-temperature.csv';byId('csv').hidden=false;
  }
  byId('chart').hidden=false;state.inspected=true;thermal();save();ready();
 }catch(err){if(state.id===id)byId('r2-status').textContent=err.message+' Select R2 temperature trace to retry.';}
};
byId('time').oninput=()=>{stopTrace();if(liveTrace)thermal();};
byId('trace-play').onclick=()=>{
 if(tick){stopTrace();return;}
 const slider=byId('time');if(+slider.value>=liveTrace.length-1)slider.value=0;
 const start=performance.now()-liveTrace[+slider.value][0]*1000;
 byId('trace-play').textContent='Pause trace';
 function advance(now){
  slider.value=Math.max(0,Math.min(liveTrace.length-1,Math.floor((now-start)/100)-1));
  thermal();if(+slider.value>=liveTrace.length-1)stopTrace();else tick=requestAnimationFrame(advance);
 }
 tick=requestAnimationFrame(advance);
};
byId('cq').oninput=byId('choice').onchange=ready;
byId('answer').onsubmit=e=>{
 e.preventDefault();if(byId('submit').disabled)return;
 if(Math.abs(Number(byId('cq').value)-blindEvidence[state.arm].cq)>.011){byId('status').textContent='Check the stored Cq for test well A02 in this case. Enter at least two decimal places.';return;}
 state.answer=byId('choice').value;state.observation=byId('cq').value;save();reveal();byId('verdict').scrollIntoView({block:'nearest'});
};
byId('another').onclick=()=>{state=drawCase(state.remaining);loadCase();window.scrollTo(0,0);};
loadCase();
