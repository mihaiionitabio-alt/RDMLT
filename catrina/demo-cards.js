(()=>{
'use strict';
const d=document.getElementById('demo-files'),list=d.querySelector('#demo-list'),back=d.querySelector('#demo-close'),box=d.querySelector('#experiment'),heading=d.querySelector('h2');
const palette=['#76e4e6','#ffab79','#df9fd8','#a6afff','#fce88e','#8eebbc','#ffa2b0'];
const data=window.demoData=Object.create(null),waiting=new Map();
let card,origin,scroll,zoomed;
const find=s=>box.querySelector(s);
const notify=()=>{if(parent!==self)parent.postMessage({type:'demo-screen',open:d.open},'*')};
new MutationObserver(notify).observe(d,{attributes:true,attributeFilter:['open']});
// The generated scripts populate demoData. Keep only the last few parsed
// previews, so browsing the full catalogue does not retain every trace.
const recent=new Set();
function remember(i){
 recent.delete(i);recent.add(i);
 if(recent.size>3){
  const oldest=recent.values().next().value;
  recent.delete(oldest);delete data[oldest];
 }
 return data[i];
}
function load(i){
 if(data[i])return Promise.resolve(remember(i));
 if(!waiting.has(i))waiting.set(i,new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='previews/'+i+'.js';
  s.onload=()=>{s.remove();data[i]?resolve(remember(i)):reject(Error());};
  s.onerror=()=>{s.remove();reject(Error());};document.head.append(s);
 }).finally(()=>waiting.delete(i)));
 return waiting.get(i);
}
const fmt=v=>Number(v.toPrecision(5)).toLocaleString('en-US',{maximumSignificantDigits:5});
function plot(w,h,content,description){
 return '<svg role="img" aria-label="'+description+'" viewBox="0 0 '+w+' '+h+'">'+content+'</svg>';
}
function text(x,y,value,anchor='middle',color='#d8cadf',size=16){
 return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+anchor+'">'+value+'</text>';
}
function pane(title,accent,body){
 return '<section class="pane" style="--accent:'+accent+'"><button class="enlarge" aria-expanded="false">'+title+'<span>Expand &#x2922;</span></button>'+body+'</section>';
}
function zoom(section){
 const old=zoomed;
 if(old){old.classList.remove('large');old.querySelector('button').setAttribute('aria-expanded','false');old.querySelector('button span').textContent='Expand \u2922'}
 zoomed=section;box.toggleAttribute('data-zoom',!!section);
 if(section){section.classList.add('large');section.querySelector('button').setAttribute('aria-expanded','true');section.querySelector('button span').textContent='Overview \u2921'}
 (section||old)?.querySelector('button').focus({preventScroll:true});box.scrollTop=0;
}
function render({samples,targets,rows}){
 const wells=[...new Set(rows.map(r=>r[0]))],cycles=[...new Set(rows.flatMap(r=>r[3].map(p=>p[0])))].sort((a,b)=>a-b);
 const vals=rows.flatMap(r=>r[3].map(p=>p[1])),lo=Math.min(0,...vals),hi=Math.max(1,...vals);
 const x=v=>84+740*(v-cycles[0])/Math.max(1,cycles.at(-1)-cycles[0]),y=v=>293-(v-lo)*269/(hi-lo);
 const color=r=>palette[r[2]%palette.length];
 const line=(r,spark=false)=>{
  let prev=-Infinity;
  return r[3].map(([cx,fy])=>{
   const op=cx-prev>1?'M':'L';prev=cx;
   return op+(spark?(x(cx)-84)/3:x(cx)).toFixed(2)+' '+(spark?(y(fy)-22)/5:y(fy)).toFixed(2);
  }).join('');
 };
 const paths=rows.map(r=>line(r));
 box.innerHTML='<div class="brief"><p></p></div><div class="readouts"></div><div class="panes">'+
 pane('01 &nbsp; Target coverage',palette[1],'<div class="coverage"></div>')+
 pane('02 &nbsp; Fluorescence',palette[0],'<div class="stage graph"></div><label class="caption signal"><span></span><input aria-label="Cycle" type="range" min="1" max="'+cycles.length+'"><output></output></label>')+
 pane('03 &nbsp; Reactions per sample and target',palette[2],'<div class="matrix"></div>')+'</div>';
 find('.brief p').textContent=card.querySelector('p').textContent;
 find('.brief').append(card.querySelector('.actions').cloneNode(true));
 for(const [num,label] of [[samples.length,'Sample IDs'],[wells.length,'Reactions'],[rows.length,'Traces'],[cycles.length,'Cycles'],[vals.length,'Readings']]){
  const el=document.createElement('span');el.innerHTML='<b>'+num.toLocaleString('en-US')+'</b>'+label;find('.readouts').append(el);
 }
 const coverage=find('.coverage'),matrix=find('.matrix'),range=find('input'),graph=find('.graph');
 const sets=wells.map(w=>new Set(rows.filter(r=>r[0]===w).map(r=>r[2])));
 const multi=sets.filter(s=>s.size>1).length;
 const put=(el,tag,str)=>{const a=document.createElement(tag);a.textContent=str;el.append(a);return a};
 put(coverage,'p',(sets.length-multi)+' single-target  /  '+multi+' multi-target reactions');
 put(coverage,'small','Sample IDs represented per target');
 targets.forEach((t,j)=>{
   const ids=new Set(rows.filter(r=>r[2]===j).map(r=>r[1])).size;
   const a=put(coverage,'div',t);a.style.color=palette[j%palette.length];
   put(a,'b',ids+' / '+samples.length);
   const bar=put(coverage,'div','');bar.className='bar';
   bar.style.setProperty('--extent',(100*ids/samples.length)+'%');bar.style.color=a.style.color;
 });
 const table=put(matrix,'table',''),head=table.createTHead().insertRow();
 put(head,'th','Sample ID');targets.forEach((t,j)=>put(head,'th',t).style.color=palette[j%palette.length]);
 put(head,'th','Reactions');
 const body=table.createTBody();
 samples.forEach((sample,i)=>{
   const row=body.insertRow(),group=rows.filter(r=>r[1]===i);
   put(row,'th',sample);
   targets.forEach((t,j)=>put(row,'td',new Set(group.filter(r=>r[2]===j).map(r=>r[0])).size||'\u2014'));
   put(row,'td',new Set(group.map(r=>r[0])).size);
 });
 let axes='';
 for(let i=0;i<=4;i++){
  const yy=24+269*i/4;
  axes+='<path d="M84 '+yy+'H824" stroke="#51415d"/>'+text(75,yy+5,fmt(hi-(hi-lo)*i/4),'end');
 }
 for(const v of new Set(Array.from({length:6},(_,i)=>cycles[Math.round((cycles.length-1)*i/5)])))axes+=text(x(v),316,v);
 graph.innerHTML=plot(860,350,axes+text(455,340,'Cycle')+'<g fill="none">'+paths.map((path,j)=>'<path d="'+path+'" stroke="'+color(rows[j])+'" opacity="'+(rows.length>14?.48:.93)+'" stroke-width="2.4"/>').join('')+'</g><path class="cursor" d="M0 24V293" stroke="#f8d3ad" stroke-width="1.6" stroke-dasharray="6 5"/>','Fluorescence by cycle');
 range.value=1+Math.floor(cycles.length*.6);
 range.oninput=()=>{
   const cycle=cycles[range.valueAsNumber-1];range.setAttribute('aria-valuetext','Cycle '+cycle);
   find('.signal span').textContent='Cycle '+cycle;
   find('output').textContent=rows.filter(r=>r[3].some(pt=>pt[0]===cycle)).length+' readings';
   graph.querySelector('.cursor').setAttribute('transform','translate('+x(cycle)+',0)');
 };range.oninput();

 box.querySelectorAll('.enlarge,.stage').forEach(el=>el.onclick=()=>zoom(zoomed?null:el.closest('.pane')));
 box.scrollTop=0;
}
list.addEventListener('click',async e=>{
 const target=e.target.closest('article');
 if(!target||e.target.closest('a,[data-direct],.demo-qc')||window.getSelection()?.toString())return;
 card=target;origin=e.target.closest('button')||target.querySelector('.expand');scroll=list.scrollTop;
 heading.textContent=card.querySelector('h3 span').textContent+'  /  '+card.querySelector('h3').lastChild.textContent+'  \u00b7  Simulated / SOP v'+card.dataset.version;
 list.hidden=true;box.hidden=false;box.textContent='Opening readings\u2026';d.setAttribute('data-open','');back.focus();
 try{const info=await load(Number(card.dataset.card));if(card===target)render(info)}
 catch(err){if(card===target){box.textContent='Preview unavailable. ';box.append(card.querySelector('.actions').cloneNode(true))}}
});
function leave(e){
 if(!card)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(zoomed){zoom(null);return}
 box.hidden=true;box.replaceChildren();list.hidden=false;d.removeAttribute('data-open');heading.textContent='Synthetic demos';
 list.scrollTop=scroll;origin.focus({preventScroll:true});card=null;
}
d.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&card&&zoomed){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)leave(e)}
},true);
back.addEventListener('click',leave,true);d.addEventListener('cancel',leave);
})();
