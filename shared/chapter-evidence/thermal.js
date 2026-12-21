'use strict';
const byId=id=>document.getElementById(id);
const phases=['','Activation','Cooling','Denaturation','Heating','Reverse transcription'];
const arm=byId('arm'),time=byId('time');
const samples=100, fields=16, traces=new Map();
let engine, rows;
function read(armIndex){
  if(!traces.has(armIndex)){
    const ptr=engine._native_chapter_thermal(armIndex);
    if(!ptr)throw Error('The circuit did not return samples.');
    const data=engine.HEAPF64.slice(ptr/8,ptr/8+samples*fields);
    const trace=Array.from({length:samples},(_,i)=>data.slice(i*fields,(i+1)*fields));
    if(trace.some(r=>r[12]!==1||r[13]!==1||!r.every(Number.isFinite)))throw Error('A circuit solve failed.');
    traces.set(armIndex,trace);
  }
  return traces.get(armIndex);
}
function rates(trace){
  const slopes=trace.slice(1).map((r,i)=>(r[3]-trace[i][3])/(r[0]-trace[i][0]));
  return [Math.max(0,...slopes),Math.max(0,...slopes.map(v=>-v))];
}
function graph(id,lines,range,unit,index){
  const canvas=byId(id),rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
  canvas.width=Math.max(1,Math.round(rect.width*dpr));canvas.height=Math.max(1,Math.round(rect.height*dpr));
  const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
  const w=rect.width,h=rect.height,em=parseFloat(getComputedStyle(canvas).fontSize),left=3.4*em,right=w-.7*em,top=.75*em,bottom=h-1.6*em;
  const x=i=>left+(right-left)*i/(samples-1),y=v=>bottom-(bottom-top)*(v-range[0])/(range[1]-range[0]);
  ctx.font=(.76*em)+'px system-ui';ctx.fillStyle='#d5d9e1';ctx.strokeStyle='#495060';ctx.lineWidth=1;
  for(const a of [0,.5,1]){
    const v=range[0]+(range[1]-range[0])*a;
    ctx.fillText(Math.round(v)+unit,2,y(v)+em*.25);
    ctx.beginPath();ctx.moveTo(left,y(v));ctx.lineTo(right,y(v));ctx.stroke();
  }
  ctx.fillText('0.1 s',left,h-.32*em);ctx.textAlign='right';ctx.fillText('10.0 s',right,h-.32*em);ctx.textAlign='left';
  for(const [col,scale,color,dash] of lines){
    ctx.strokeStyle=color;ctx.lineWidth=.14*em;ctx.setLineDash(dash.map(v=>v*em));ctx.beginPath();
    rows.forEach((r,i)=>i?ctx.lineTo(x(i),y(r[col]*scale)):ctx.moveTo(x(i),y(r[col]*scale)));ctx.stroke();
  }
  ctx.setLineDash([]);
  if(id==='power'){
    ctx.strokeStyle='#f2e7ff';ctx.lineWidth=.09*em;
    rows.forEach((r,i)=>{
      if(Math.abs(r[5]-r[6])<=1e-8)return;
      ctx.beginPath();ctx.arc(x(i),y(100*r[6]),.21*em,0,2*Math.PI);ctx.stroke();
    });
  }
  ctx.strokeStyle='#ffc781';ctx.lineWidth=.09*em;ctx.beginPath();ctx.moveTo(x(index),top);ctx.lineTo(x(index),bottom);ctx.stroke();
}
function render(){
  const index=Number(time.value),r=rows[index],n=(v,d=1)=>v.toFixed(d),pct=v=>n(v*100,1)+'%';
  byId('clock').value=n(r[0])+' s';
  byId('status').textContent=phases[r[1]]+' · '+(r[11]?'interlock active':Math.abs(r[5]-r[6])>1e-8?'command saturated':'within phase limits');
  byId('thermalout').textContent='Block '+n(r[3])+' °C · tube '+n(r[4])+' °C · setpoint '+n(r[2])+' °C · feedback error '+n(r[2]-r[14])+' °C.';
  byId('powerout').textContent='Requested '+pct(r[5])+' · limited command '+pct(r[6])+' · filtered drive '+pct(r[15])+'. Phase limits '+pct(r[8])+' to +'+pct(r[7])+'. Feedback continues while the command is limited.';
  const clear=read(0)[index],bubble=read(1)[index];
  if(clear[0]!==bubble[0]||clear[1]!==bubble[1])throw Error('The optical readings differ in model time or controller phase.');
  byId('pairtime').textContent=n(clear[0])+' s';
  byId('cleartrans').textContent=pct(clear[9]);
  byId('bubbletrans').textContent=pct(bubble[9]);
  byId('clearadc').textContent=String(clear[10]);
  byId('bubbleadc').textContent=String(bubble[10]);
  const difference=bubble[10]-clear[10];
  byId('delta').textContent='Bubble − clear: '+(difference>0?'+':'')+difference+' ADC counts (includes read noise).';
  const blockMatches=clear[3]===bubble[3],tubeMatches=clear[4]===bubble[4];
  byId('tempcompare').textContent=blockMatches&&tubeMatches?'Block and tube temperatures match.':
    'Block temperatures '+(blockMatches?'match':'differ')+'; tube temperatures '+(tubeMatches?'match':'differ')+'.';
  const [heat,cool]=rates(rows);
  byId('rate').textContent='Peak modelled block slopes over consecutive 0.1 s readings are heating '+n(heat,2)+' °C/s and cooling '+n(cool,2)+' °C/s.';
  byId('interpret').textContent='Against those maxima, the simulated heating peak is '+(heat>5.5?'above':'within')+' the reference heating maximum and the cooling peak is '+(cool>4?'above':'within')+' the reference cooling maximum. Physical ramp performance requires a measured block trace.';
  const lilac='#b177cb',green='#4ba964',dash=[.45,.27];
  graph('thermal',[[3,1,lilac,[]],[4,1,green,dash],[2,1,'#e7e7e7',[.12,.24]]],[40,100],'°',index);
  const extremes=rows.map(v=>Math.abs(v[5])*100);const bound=Math.ceil(Math.max(100,...extremes)/100)*100;
  graph('power',[[5,100,lilac,[]],[6,100,green,dash]],[-bound,bound],'%',index);
  graph('optical',[[9,100,lilac,[]]],[60,102],'%',index);
}
async function select(){
  arm.disabled=true;time.disabled=true;
  try {rows=read(Number(arm.value));render();arm.disabled=false;time.disabled=false;}
  catch(error){byId('status').textContent=error.message;}
}
arm.addEventListener('change',select);time.addEventListener('input',render);
window.addEventListener('resize',()=>{if(rows)render();});
R2FortranModule({noInitialRun:true}).then(m=>{engine=m;return select();}).catch(error=>{byId('status').textContent=error.message;});
