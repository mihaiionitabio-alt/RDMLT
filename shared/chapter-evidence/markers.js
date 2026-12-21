'use strict';
const names = ['Absolute threshold · 30 RFU','Relative threshold · 60%','Peak slope · inflection','Peak acceleration · SDM','Tangent intercept · Cy0'];
const colors = ['#ffc78d','#eb9dce','#88c9fa','#b7df88','#c8aeff'];
const byId = id => document.getElementById(id);
function draw(f) {
  const values = f.fitted;
  const min = Math.floor(Math.min(...values))-3, max = Math.ceil(Math.max(...values))+3;
  const X = v => 62+(v-min)*630/(max-min), Y = v => 348-2.32*v;
  const parts=[];
  for(let v=0;v<=125;v+=25)parts.push('<path d="M62 '+Y(v)+'h630" stroke="#424b5e"/><text x="52" y="'+(Y(v)+5)+'" text-anchor="end">'+v+'</text>');
  for(let v=min;v<=max;v+=2)parts.push('<text x="'+X(v)+'" y="376" text-anchor="middle">'+v+'</text>');
  parts.push('<text x="62" y="25">Fluorescence (RFU)</text><text x="385" y="402" text-anchor="middle">Cycle</text>');
  let previousLabel = -Infinity, row=0;
  const level=[];
  values.map((v,i)=>({x:X(v),i})).sort((a,b)=>a.x-b.x).forEach(({x,i})=>{
    row = x-previousLabel<28 ? row+1 : 0; level[i]=row; previousLabel=x;
  });
  values.forEach((v,i)=>{
    const x=X(v), y=49+level[i]*23;
    parts.push('<path d="M'+x+' '+(y+3)+'V348" stroke="'+colors[i]+'" stroke-width="1.8" stroke-dasharray="'+(i+2)+' 4"/><text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+colors[i]+'" font-weight="bold">'+(i+1)+'</text>');
  });
  f.x.forEach((x,i)=>{if(x>=min && x<=max)parts.push('<circle cx="'+X(x)+'" cy="'+Y(f.y[i])+'" r="3.7" fill="#ffffff"/>')});
  byId('chart').innerHTML='<g font-family="system-ui,sans-serif" font-size="16" fill="#cad4e8">'+parts.join('')+'</g>';
  byId('results').innerHTML=names.map((n,i)=>'<tr><td><span style="color:'+colors[i]+'">'+(i+1)+'</span> · '+n+'</td><td>'+values[i].toFixed(4)+'</td><td>'+f.truth[i].toFixed(4)+'</td></tr>').join('');
  byId('metrics').innerHTML='<strong>Five-marker spread · '+(Math.max(...values)-Math.min(...values)).toFixed(4)+' cycles</strong><p>Peak slope minus Cy0 · '+(values[2]-values[4]).toFixed(4)+' cycles<br>Peak acceleration minus Cy0 · '+(values[3]-values[4]).toFixed(4)+' cycles</p>';
}
(async()=>{
  const engine=await MissyLabComparison();
  const select=byId('fixture');
  function update(){
    try{draw(engine.markerFixture(Number(select.value)));byId('status').hidden=true;}
    catch(e){byId('status').hidden=false;byId('status').textContent=e.message;byId('results').replaceChildren();byId('chart').replaceChildren();byId('metrics').replaceChildren();}
  }
  select.addEventListener('change',update);update();
})().catch(e=>{byId('status').textContent='Offline engine unavailable · '+e.message;});
