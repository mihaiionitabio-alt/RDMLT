/* SPDX-License-Identifier: GPL-3.0-only */
'use strict';
const $=s=>document.querySelector(s),historyRows=new Map(),sessionIds=new Set(),storageKey='missy-qc-history-v1';
const fmt=n=>Number.isFinite(n)?Number(n.toPrecision(5)).toString():'—';
const escapeText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const unique=a=>[...new Set(a)];
let active=null,activeTarget='',activeRun='',queue=Promise.resolve();
function status(message){const el=$('#qc-status');el.hidden=!message;el.textContent=message;}
function options(select,values,picked){select.replaceChildren(...values.map(([value,label])=>new Option(label,value)));if(values.some(([v])=>v===picked))select.value=picked;}
function allRows(){return [...historyRows.values()];}
function ordered(rows){return rows.every(r=>Number.isFinite(Date.parse(r.time)))?rows.slice().sort((a,b)=>Date.parse(a.time)-Date.parse(b.time)):rows;}
function saveHistory(){if($('#cc-remember').checked){try{localStorage.setItem(storageKey,JSON.stringify(historyDoc()));}catch{status('Browser storage is full or unavailable. Export history as JSON to keep this session.');}}}
function historyDoc(rows=allRows()){
  const exported=rows.map(r=>r.originalHistory||{key:r.id,run:r.name,file:r.archiveName,platform:r.virtual?'MISSY simulator':'RDMLt',
    instrument:r.instrument,date:r.time?Date.parse(r.time):null,protocol:r.protocol,operator:'(not recorded)',software:'',firmware:'',block_cycles:null,sop:'',
    m:{...(Number.isFinite(r.metrics.heat)?{heat_rate:r.metrics.heat}:{}),...(Number.isFinite(r.metrics.cool)?{cool_rate:r.metrics.cool}:{}),
       ...(Number.isFinite(r.metrics.duration)?{temperature_log_minutes:r.metrics.duration}:{})},
    missyQC:r});
  const sourceSops=unique(rows.map(r=>JSON.stringify(r.originalSop||null)));
  const sop=sourceSops.length===1&&sourceSops[0]!=='null'?JSON.parse(sourceSops[0]):{name:'MISSY RDMLt control panel',version:'1',sha256:''};
  return {schema:'qpcr-instrument-history/1',written:new Date().toISOString(),sop,rows:exported};
}
function registerSeries(row){
  for(const [id,v] of Object.entries(row.rich||{})){
    if(!/^sensor\.[a-z0-9._-]{1,140}$/i.test(id)||definitions.some(d=>d.id===id))continue;
    definitions.push({id,group:v.group==='software'?'software':'hardware',unit:String(v.unit||''),title:String(v.title)+' · '+id.split('.')[1],
      code:'T'+(definitions.filter(d=>d.id.startsWith('sensor.')).length+1),note:'Mean of the available source series. Selected run details show its source member, exact range and sampled time history.'});
  }
}
let hostRequest=null;
async function addArchive(bytes,name,request){
  if(request!==undefined && request!==hostRequest)throw Error('Read cancelled.');
  const counters=$('#qc-counters');
  counters.setAttribute('aria-busy','true');
  status('Reading '+name+'…');
  const previous=Array.from(counters.querySelectorAll('strong'),el=>[el,el.textContent]);
  for(const [el] of previous)el.textContent='…';
  try{return await appendArchive(bytes,name,request);}
  finally{
    counters.setAttribute('aria-busy','false');
    for(const [el,text] of previous)if(el.isConnected)el.textContent=text;
  }
}
async function appendArchive(bytes,name,request){
  const results=await archiveStudies(bytes,String(name||'RDMLt run').slice(0,250));
  if(request!==undefined && request!==hostRequest)throw Error('Read cancelled.');
  if(!results.length)throw Error('No runs in this archive.');
  if(new Set([...historyRows.keys(),...results.map(row=>row.id)]).size>2000)throw Error('History limit of 2,000 runs reached.');
  for(const row of results){registerSeries(row);historyRows.set(row.id,row);sessionIds.add(row.id);}
  saveHistory();render(results[0].instrument);status(name+' · '+results.length+' run(s) read.');return results;
}
function enqueue(bytes,name,request){const result=queue.then(()=>addArchive(bytes,name,request));queue=result.catch(e=>status(e.message));return result;}
function metricValue(row,id,target){return target?row.targets.find(t=>t.label===target)?.metrics[id]:row.metrics[id];}
function analysis(rows,def,target=''){
  // One instrument trace can accompany both its source run and a later reanalysis.
  const seen=new Set(),hardware=def.id.startsWith('sensor.')||['heat','cool','duration','readingTemp','interval','late','invalid'].includes(def.id);
  const observations=ordered(rows).filter(r=>{
    if(!hardware||!r.telemetryIdentity)return true;
    if(seen.has(r.telemetryIdentity))return false;
    seen.add(r.telemetryIdentity);return true;
  }).map(row=>({row,y:metricValue(row,def.id,target)})).filter(o=>Number.isFinite(o.y));
  const ys=observations.map(o=>o.y),cohort=observations.every(o=>o.row.sourceIdentityKnown&&o.row.protocolKey!=='unrecorded')&&unique(observations.map(o=>o.row.protocolKey)).length===1;
  let points=ys.map(y=>({y,flags:[]})),level='none',text=ys.length+' of 20 baseline runs';
  if(!cohort&&ys.length)text='Exploratory · instrument or comparable protocol unresolved';
  if(cohort&&ys.length>=20){
    const base=ys.slice(0,20);
    if(base.every(y=>y===base[0]))text='No observed baseline variation';
    else{
      points=ccI(ys,{phase1:20,rules:{r2:true,r3:true,r4:true,r5:true}}).pts;
      if(ys.length===20)text='Baseline established · next run monitored';
      else{const last=ccSignal(points.at(-1));level=last==='limit'?'bad':last?'warn':'ok';text=last?points.at(-1).flags.join(', '):'Within control limits';}
    }
  }
  return {observations,pts:points,level,text,type:'I'};
}
function drawPlot(a,def){
  const W=840,H=218,L=64,R=18,T=24,B=34,pts=a.pts;
  const ys=pts.flatMap(p=>[p.y,p.ucl,p.lcl]).filter(Number.isFinite),min=ys.length?Math.min(...ys):0,max=ys.length?Math.max(...ys):1,pad=(max-min)*.09||Math.max(Math.abs(min)*.04,1);
  const x=i=>L+(W-L-R)*i/Math.max(1,pts.length-1),y=v=>T+(max+pad-v)/(max-min+2*pad)*(H-T-B);
  const coords=k=>pts.map((p,i)=>x(i).toFixed(1)+','+y(p[k]).toFixed(1)).join(' ');
  let out='<svg xmlns="http://www.w3.org/2000/svg" class="plot" viewBox="0 0 840 218" width="840" height="218" role="img" aria-label="'+escapeText(def.title)+'"><rect width="840" height="218" fill="#100c16"/>';
  for(let n=0;n<4;n++){const v=min+(max-min)*n/3;out+='<path d="M64 '+y(v)+' H822" stroke="#382d40"/><text x="58" y="'+(y(v)+4)+'" fill="#d2c1dc" font-family="sans-serif" font-size="12" text-anchor="end">'+fmt(v)+'</text>';}
  for(const k of ['ucl','lcl','cl'])if(pts.length&&pts.every(p=>Number.isFinite(p[k])))out+='<polyline fill="none" stroke="#b48bba" stroke-dasharray="4 4" points="'+coords(k)+'"/>';
  if(pts.length){out+='<polyline fill="none" stroke="#a9b5ce" stroke-width="2" points="'+coords('y')+'"/>';pts.forEach((p,i)=>{out+='<circle cx="'+x(i)+'" cy="'+y(p.y)+'" r="3" fill="'+(p.flags.length?'#f4b24f':'#e2dce8')+'"><title>'+escapeText(a.observations[i].row.name)+' · '+fmt(p.y)+' '+escapeText(def.unit)+'</title></circle>';});}
  return out+'<text x="64" y="16" fill="#dfd0e7" font-family="sans-serif" font-size="12">'+escapeText(def.unit)+'</text><text x="810" y="210" fill="#dfd0e7" font-size="12" font-family="sans-serif" text-anchor="end">Run order</text></svg>';
}
function currentRows(){const inst=$('#cc-inst').value,protocol=$('#cc-proto').value;return allRows().filter(r=>r.instrument===inst&&(!protocol||r.protocolKey===protocol));}
function render(pick){
  const old=$('#cc-inst').value,rows=allRows(),instruments=unique(rows.map(r=>r.instrument));
  options($('#cc-inst'),instruments.map(k=>[k,k+' ('+rows.filter(r=>r.instrument===k).length+' runs)']),pick||old);
  const group=rows.filter(r=>r.instrument===$('#cc-inst').value),protocols=unique(group.map(r=>r.protocolKey));
  options($('#cc-proto'),[['','All protocols'],...protocols.map(k=>[k,group.find(r=>r.protocolKey===k).protocol+(k==='unrecorded'?'':' · '+k.slice(0,8))])],$('#cc-proto').value);
  const selected=currentRows(),items=definitions.map(d=>({d,a:analysis(selected,d)})),shown=items.filter(v=>v.a.pts.length);
  const stats=[['runs in this instrument’s history',group.length],['charts in control',shown.filter(v=>v.a.level==='ok').length],['charts to watch',shown.filter(v=>v.a.level==='warn').length],['charts alarming on the latest run',shown.filter(v=>v.a.level==='bad').length],['charts collecting a baseline',shown.filter(v=>v.a.level==='none').length],['runs loaded now',group.filter(r=>sessionIds.has(r.id)).length],['runs from imported history',group.filter(r=>!sessionIds.has(r.id)).length]];
  $('#qc-counters').innerHTML=stats.map(([s,n])=>'<div class="counter"><strong>'+n+'</strong>'+s+'</div>').join('');
  $('#qc-notes').innerHTML=rows.length?'<div class="notice warn">'+(selected.length<20?'Control limits require 20 comparable baseline runs. '+selected.length+' run(s) selected.':'Limits use the first 20 observations for the same instrument and protocol.')+'</div><div class="notice '+(stats[2][1]+stats[3][1]?'warn':'ok')+'">'+(stats[2][1]+stats[3][1]?'Review the flagged charts.':shown.some(v=>v.a.level==='ok')?'No control-chart alarm on the latest run.':'Monitoring starts after a comparable baseline has been established.')+'</div>':'<div class="notice">Load an RDMLt archive or import instrument history to inspect control charts.</div>';
  const filter=$('#cc-filter').value;
  $('#qc-groups').innerHTML=rows.length?Object.entries(groups).map(([g,[title,sub]])=>{
    const candidates=items.filter(v=>v.d.group===g),available=candidates.filter(v=>v.a.pts.length&&(filter==='all'||(filter==='attention'?['bad','warn'].includes(v.a.level):v.a.level==='none')));
    const missing=candidates.filter(v=>!v.a.pts.length);
    return '<section><h2>'+title+'<small>'+sub+'</small></h2><div class="grid">'+available.map(({d,a})=>'<button class="tile" data-cc="'+d.id+'"><header><b><i class="dot" style="background:'+CC_COL[a.level]+'"></i>'+d.code+'</b><small>I</small></header><b>'+escapeText(d.title)+'</b>'+ccSpark(a,{level:a.level})+'<small><b>'+fmt(a.pts.at(-1).y)+'</b> '+escapeText(d.unit)+' · '+escapeText(a.text)+'</small></button>').join('')+'</div>'+(missing.length?'<details><summary>'+missing.length+' chart(s) without source data</summary><p class="muted">'+missing.map(v=>escapeText(v.d.title)).join(' · ')+'</p></details>':'')+'</section>';
  }).join(''):'';
  $('#qc-groups').querySelectorAll('[data-cc]').forEach(b=>b.onclick=()=>{active=b.dataset.cc;activeTarget='';activeRun='';detail();$('#cc-detail').scrollIntoView({block:'nearest'});});
  for(const id of ['cc-zip','cc-export','cc-export-csv'])$('#'+id).disabled=!rows.length;
  detail();
}
function detail(){
  const box=$('#cc-detail'),def=definitions.find(d=>d.id===active),rows=currentRows();box.hidden=!def||!rows.length;if(box.hidden)return;
  const selectTargets=['cq','bg','endpoint','reported','points','control'].includes(active);
  const labels=selectTargets?unique(rows.flatMap(r=>r.targets.map(t=>t.label))).sort():[];
  if(!labels.includes(activeTarget))activeTarget='';
  const a=analysis(rows,def,activeTarget);
  if(!a.observations.some(o=>o.row.id===activeRun))activeRun=a.observations.at(-1)?.row.id||'';
  box.innerHTML='<header><h2>'+def.code+' · '+escapeText(def.title)+'</h2><button id="cc-close">Close chart</button></header><p>'+escapeText(def.note)+'</p><div class="bar"><label>Run <select id="cc-run"></select></label>'+(labels.length?'<label>Target <select id="cc-target"></select></label>':'')+'<button id="cc-chart-csv">Download chart CSV</button></div>'+drawPlot(a,def)+'<p class="muted" id="cc-source"></p><div class="scroll"><table><thead><tr><th>Run</th><th>Protocol</th><th>Value ('+escapeText(def.unit)+')</th><th>Signals</th></tr></thead><tbody>'+a.observations.map((o,i)=>'<tr><td>'+escapeText(o.row.name)+'</td><td>'+escapeText(o.row.protocol)+'</td><td>'+o.y+'</td><td>'+escapeText(a.pts[i].flags.join(', '))+'</td></tr>').join('')+'</tbody></table></div>';
  options($('#cc-run'),a.observations.map(o=>[o.row.id,o.row.name]),activeRun);if(labels.length){options($('#cc-target'),[['','All targets'],...labels.map(v=>[v,v])],activeTarget);$('#cc-target').onchange=e=>{activeTarget=e.target.value;detail();};}
  const provenance=()=>{const o=a.observations.find(v=>v.row.id===activeRun);
    box.querySelector('#cc-trace')?.remove();
    const t=o?.row.rich?.[active];
    if(t&&t.trace.length){
      const section=document.createElement('section');section.id='cc-trace';
      const pts=t.trace,first=pts[0][0],last=pts.at(-1)[0],lo=t.min,hi=t.max;
      const coords=pts.map(([x,y])=>[60+740*(x-first)/(last-first||1),156-126*(y-lo)/(hi-lo||1)].join(',')).join(' ');
      section.innerHTML='<h3>Selected run time history</h3><p class="muted">'+escapeText(t.path)+' · '+escapeText(t.column)+' · '+t.count+' values · range '+fmt(lo)+' to '+fmt(hi)+' '+escapeText(t.unit)+'</p><svg class="plot" viewBox="0 0 840 190" role="img" aria-label="Selected source time history"><rect width="840" height="190" fill="#100c16"/><polyline fill="none" stroke="#dcabe4" stroke-width="1.7" points="'+coords+'"/><text x="60" y="180" fill="#dfd0e7">'+fmt(first)+' s</text><text x="800" y="180" text-anchor="end" fill="#dfd0e7">'+fmt(last)+' s</text></svg><p class="muted">'+pts.length+' source points displayed. Range and mean use all '+t.count+' values.</p>';
      box.querySelector('.scroll').before(section);
    }$('#cc-source').textContent=o?[o.row.archiveName,o.row.integrity,'source SHA-256 '+o.row.sourceHash,def.group==='hardware'?o.row.thermalSource:''].filter(Boolean).join(' · '):'No source values for this selection.';};
  $('#cc-close').onclick=()=>{active=null;detail();};$('#cc-run').onchange=e=>{activeRun=e.target.value;provenance();};provenance();
  $('#cc-chart-csv').onclick=()=>download(def.code+'.csv',chartCSV(a,def),'text/csv');
}
function csv(rows){return rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';}
function chartCSV(a,d){return csv([['run','source_sha256','instrument','protocol','metric','unit','value','lower_limit','upper_limit','signal'],...a.observations.map((o,i)=>[o.row.name,o.row.sourceHash,o.row.instrument,o.row.protocol,d.title,d.unit,o.y,a.pts[i].lcl,a.pts[i].ucl,a.pts[i].flags.join(' | ')])]);}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);}
async function png(svg){
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  try{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=840;c.height=218;c.getContext('2d').drawImage(img,0,0);const b=await new Promise(r=>c.toBlob(r,'image/png'));return new Uint8Array(await b.arrayBuffer());}finally{URL.revokeObjectURL(url);}
}
async function zipCharts(withPNG){
  const entries=[],names=unique(allRows().map(r=>r.instrument));
  for(const [i,name] of names.entries()){
    const runs=allRows().filter(r=>r.instrument===name);
    for(const [j,key] of unique(runs.map(r=>r.protocolKey)).entries()){
      const same=runs.filter(r=>r.protocolKey===key);for(const d of definitions){const a=analysis(same,d);if(!a.pts.length)continue;
        // Imported chart variants can share a display code with each other and with a native chart.
        const basename=d.id.startsWith('history.') ? d.code+'-history-'+(definitions.indexOf(d)+1) : d.code;
        const prefix='instrument-'+(i+1)+'/protocol-'+(j+1)+'/'+basename,svg=drawPlot(a,d);entries.push({name:prefix+'.csv',data:chartCSV(a,d)},{name:prefix+'.svg',data:svg});
        if(withPNG)entries.push({name:prefix+'.png',data:await png(svg)});
      }
    }
  }
  entries.push({name:'history.json',data:JSON.stringify(historyDoc(),null,2)});download('control_charts_all_instruments.zip',makeStoredZip(entries),'application/zip');
}
function validateHistory(doc){
  if(doc.schema!=='qpcr-instrument-history/1'||!Array.isArray(doc.rows)||doc.rows.length>2000)throw Error('Unsupported or oversized control-chart history.');
  const cleaned=doc.rows.map((r,index)=>{
    if(!r||typeof r.key!=='string'||!r.key||typeof r.m!=='object'||!r.m||Array.isArray(r.m))throw Error('History row has no run key or measurements.');
    const saved=r.missyQC;
    if(saved){
      if(!/^[a-f0-9]{64}$/i.test(saved.sourceHash)||saved.id!==r.key||!Array.isArray(saved.targets)||saved.targets.length>4096)throw Error('Invalid RDMLt history identity.');
      const rich={};
      for(const [id,v] of Object.entries(saved.rich||{})){
        if(!/^sensor\.[a-z0-9._-]{1,140}$/i.test(id)||!Array.isArray(v.trace)||v.trace.length>200||!v.trace.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)))throw Error('Invalid sensor history trace.');
        rich[id]={...v,title:String(v.title||'').slice(0,200),unit:String(v.unit||'').slice(0,70),count:Number(v.count),min:Number(v.min),max:Number(v.max)};
      }
      const row={...saved,rich,originalHistory:r,integrity:'Imported history summary'};registerSeries(row);return row;
    }
    const metrics={},sensors={},protocol=String(r.protocol||'Protocol unrecorded'),name=String(r.run||r.file||r.key);
    for(const d of historyCatalog){
      const input=r.m[d.id];
      const variants=Number.isFinite(input)?[['',input]]:input&&typeof input==='object'&&!Array.isArray(input)?Object.entries(input).filter(([,v])=>Number.isFinite(v)):[];
      if(!Number.isFinite(input)&&['bad','n','mean','sd','sum'].some(k=>input&&Object.hasOwn(input,k)))continue;
      for(const [label,value] of variants){
        const id='history.'+d.id+'.'+Array.from(label).map(c=>c.codePointAt(0).toString(16)).join('_');
        metrics[id]=value;
        if(!definitions.some(x=>x.id===id))definitions.push({id,group:d.group,title:d.title+(label?' · '+label:''),code:d.code,unit:d.unit||'',note:'Stored historical measurement from the original viewer · '+d.id+(label?' / '+label:'')+'. The panel displays an individuals chart for this series.'});
      }
    }
    return {id:'history:'+r.key,sourceHash:/^[a-f0-9]{64}$/i.test(r.key)?r.key:'',name,archiveName:String(r.file||name),instrument:String(r.instrument||'Unidentified history instrument'),
      protocol,protocolKey:r.protocol?protocol:'unrecorded',sourceIdentityKnown:!!r.instrument,virtual:false,time:Number.isFinite(r.date)&&Number.isFinite(new Date(r.date).getTime())?new Date(r.date).toISOString():null,
      metrics,targets:[],thermalSource:null,rich:sensors,originalHistory:r,integrity:'Imported history summary'};
  });
  for(const row of cleaned)row.originalSop=doc.sop||null;
  return cleaned;
}
function importHistory(doc){const rows=validateHistory(doc);if(unique([...historyRows.keys(),...rows.map(r=>r.id)]).length>2000)throw Error('History limit is 2,000 runs.');for(const r of rows)if(!sessionIds.has(r.id))historyRows.set(r.id,r);return rows.length;}
$('#qc-files').onchange=async e=>{try{for(const f of e.target.files)await enqueue(await f.arrayBuffer(),f.name);}catch(err){status(err.message);}finally{e.target.value='';}};
$('#cc-history').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>16*1024*1024)throw Error('History exceeds 16 MiB.');const n=importHistory(JSON.parse(await f.text()));saveHistory();render();status(n+' history run(s) read.');}catch(err){status(err.message);}finally{e.target.value='';}};
$('#cc-export').onclick=()=>download('instrument_history.json',JSON.stringify(historyDoc(currentRows()),null,2),'application/json');
function historyCSV(rows){
  // Preserve the original count/denominator and subgroup records alongside plotted values.
  const structuredKeys=unique(rows.flatMap(row=>Object.entries(row.originalHistory?.m||{})
    .filter(([,value])=>value!==null&&typeof value==='object').map(([key])=>key))).sort();
  const header=['source_sha256','instrument','protocol','run',...definitions.map(d=>d.title+' ('+d.unit+')'),
    ...structuredKeys.map(key=>'source.m.'+key+' (JSON)')];
  return csv([header,...rows.map(row=>[row.sourceHash,row.instrument,row.protocol,row.name,
    ...definitions.map(d=>row.metrics[d.id]),...structuredKeys.map(key=>JSON.stringify(row.originalHistory?.m?.[key]))])]);
}
$('#cc-export-csv').onclick=()=>download('instrument_history.csv',historyCSV(currentRows()),'text/csv');
$('#cc-zip').onclick=async()=>{const b=$('#cc-zip');b.disabled=true;try{await zipCharts($('#cc-zip-png').checked);status('Chart ZIP ready.');}catch(e){status(e.message);}finally{b.disabled=false;}};
$('#cc-remember').onchange=e=>{if(e.target.checked)saveHistory();else try{localStorage.removeItem(storageKey);}catch{}};
for(const id of ['cc-inst','cc-proto','cc-filter'])$('#'+id).onchange=()=>{active=null;render();};
try{const saved=localStorage.getItem(storageKey);if(saved){importHistory(JSON.parse(saved));$('#cc-remember').checked=true;}}catch(e){status('Saved instrument history could not be restored.');}
window.MissyQC=Object.freeze({addArchive:enqueue});
addEventListener('message',async event=>{
  const target=location.protocol==='file:'?'*':location.origin;
  if(event.source!==parent||parent===window||(target!=='*'&&event.origin!==target))return;
  const {type,request,bytes,name}=event.data||{};
  if(!Number.isSafeInteger(request))return;
  if(type==='missy-qc-cancel'&&hostRequest===request){hostRequest=null;return;}
  if(type!=='missy-qc-archive'||!(bytes instanceof ArrayBuffer))return;
  hostRequest=request;
  try{
    const rows=await enqueue(bytes,name,request);
    if(request===hostRequest)parent.postMessage({type:'missy-qc-read',request,count:rows.length},target);
  }catch(error){
    if(request===hostRequest)parent.postMessage({type:'missy-qc-failed',request,message:String(error.message||error)},target);
  }finally{if(request===hostRequest)hostRequest=null;}
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&parent!==window){e.preventDefault();parent.postMessage({type:'missy-qc-close'},'*');}});
render();if(parent!==window)parent.postMessage({type:'missy-qc-ready'},'*');
