'use strict';
(()=>{
const byId=id=>document.getElementById(id);
const labs={A:null,B:null};
let refreshVersion=0;
const fitted=()=>byId('richards-method').checked;
const versions={A:0,B:0,manifest:0};
const importing=new Set();
const problems=new Map();
let engine, manifest, displayedRows=[], comparison=null;
const number=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:false});
const signed=value=>Number.isFinite(value)?(value>0?'+':'')+number.format(value):'—';
const format=value=>Number.isFinite(value)?number.format(value):'—';
const stateNames={'paired':'Both detected','a-only':'A only','b-only':'B only','neither':'Neither detected','incomplete':'Incomplete'};
const empty=el=>el.replaceChildren();
const status=(text,error=false)=>{const el=byId('status');el.textContent=text;el.dataset.error=String(error);};

function parseTable(text,delimiter){
  const records=[];
  let row=[],value='',quoted=false,closed=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c!=='"'){value+=c;continue;}
      if(text[i+1]==='"'){value+='"';i++;continue;}
      quoted=false;closed=true;continue;
    }
    if(!closed && c==='"' && !value.length){quoted=true;continue;}
    if(c===delimiter){row.push(value.trim());value='';closed=false;continue;}
    if(c==='\r'||c==='\n'){
      if(c==='\r'&&text[i+1]==='\n')i++;
      row.push(value.trim());
      if(row.some(Boolean))records.push(row);
      row=[];value='';closed=false;continue;
    }
    if(c==='"' || (closed&&c.trim()))throw Error('Malformed quoted field in the call table.');
    value+=c;
  }
  if(quoted)throw Error('Unclosed quoted field in the call table.');
  row.push(value.trim());if(row.some(Boolean))records.push(row);
  return records;
}
function csvRows(text,lab,fileName){
  text=text.replace(/^\uFEFF/,'');
  const records=parseTable(text,/\.tsv$/i.test(fileName)||text.split(/[\r\n]/,1)[0].includes('\t')?'\t':',');
  const columns=(records.shift()||[]).map(h=>h.toLowerCase());
  if(new Set(columns).size!==columns.length)throw Error('The call table contains duplicate column names.');
  const required=['material','target','run','reaction','status','cq'];
  for(const name of required)if(!columns.includes(name))throw Error('Missing column '+name+'.');
  if(!records.length)throw Error('The file has no reaction records.');
  return records.map((fields,index)=>{
    const rowNo=index+2;
    if(fields.length!==columns.length)throw Error('Incorrect number of fields in row '+rowNo+'.');
    const row=Object.fromEntries(columns.map((name,i)=>[name,fields[i]]));
    for(const name of required.slice(0,5))if(!row[name])throw Error('Missing '+name+' in row '+rowNo+'.');
    const rawStatus=row.status.toLowerCase();
    const status=rawStatus==='unavailable'?'missing':rawStatus;
    if(!['detected','undetected','missing','invalid'].includes(status))throw Error('Unrecognized call state in row '+rowNo+'.');
    const numeric=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
    let cq=null;
    if(status==='detected'){
      if(!numeric.test(row.cq)||!Number.isFinite(Number(row.cq)))throw Error('Detected call needs a finite Cq in row '+rowNo+'.');
      cq=Number(row.cq);
      if(cq<0)throw Error(fileName+': negative Cq cannot be a detected call in row '+rowNo+'.');
    }else if(row.cq)throw Error('Unexpected Cq for '+status+' in row '+rowNo+'.');
    return {lab,material:row.material,target:row.target,run:row.run,reaction:row.reaction,status,cq,channel:row.channel||'',
      reason:row.reason||'',method:row.method||'',instrument:row.instrument||'',commonStatus:'missing',commonCq:null};
  });
}
function cell(tr,value,field){
  const td=tr.insertCell();td.textContent=value;
  if(field)td.dataset.field=field;
  return td;
}
function selectTargets(targets){
  const menu=byId('target'),saved=menu.value;
  empty(menu);
  menu.add(new Option('All targets',''));
  for(const t of targets)menu.add(new Option(t.target,t.target));
  if(targets.some(t=>t.target===saved))menu.value=saved;
}
function renderSummary(){
  const body=byId('summary-body');empty(body);
  for(const t of comparison.targets){
    const tr=body.insertRow();tr.dataset.target=t.target;
    cell(tr,t.target,'target');cell(tr,t.paired,'paired');cell(tr,signed(t.bias),'bias');
    cell(tr,t.aOnly,'aOnly');cell(tr,t.bOnly,'bOnly');cell(tr,t.neither,'neither');cell(tr,t.incomplete,'unavailable');
  }
}
function renderMaterials(){
  if(!comparison)return;
  const target=byId('target').value;
  const groups=comparison.groups.filter(g=>!target||g.target===target);
  const body=byId('results-body');empty(body);
  for(const g of groups){
    const tr=body.insertRow();tr.dataset.material=g.material;tr.dataset.target=g.target;tr.dataset.state=g.classification;
    cell(tr,g.material,'material');cell(tr,g.target,'target');cell(tr,stateNames[g.classification],'state');
    cell(tr,format(g.a.mean),'meanA');cell(tr,format(g.b.mean),'meanB');cell(tr,signed(g.delta),'delta');
    cell(tr,format(g.a.sd),'sdA');cell(tr,format(g.b.sd),'sdB');
    for(const [label,arm] of [['A',g.a],['B',g.b]]){
      const counts=cell(tr,arm.detected+' / '+arm.attempted,'counts'+label);
      counts.title=arm.undetected+' undetected, '+arm.missing+' unavailable, '+arm.invalid+' invalid';
    }
  }
  drawPlot(groups,target);
  if(byId('records-detail').open)renderRecords();
}
function crossingEvidenceLabel(row){
  const ev=row.commonEvidence;
  if(!ev)return 'No raw trace supplied';
  if(ev.reason==='excluded')return 'Excluded by source';
  if(ev.reason==='invalid')return 'Invalid raw trace';
  const point=p=>'cycle '+p.cycle+' = '+p.value;
  const threshold='Threshold '+row.commonThreshold;
  if(ev.reason==='crossing')return threshold+' bracketed by '+point(ev.left)+' and '+point(ev.right);
  if(ev.reason==='gap')return 'Gap between '+point(ev.left)+' and '+point(ev.right)+' across threshold '+row.commonThreshold;
  if(ev.reason==='first-at-or-above')return 'First acquisition at or above threshold '+row.commonThreshold+' at '+point(ev.right);
  if(ev.reason==='below')return 'Observed readings below threshold '+row.commonThreshold+'. Last reading at '+point(ev.left);
  return ev.left?'Only one usable reading at '+point(ev.left):'No usable acquisitions';
}
function renderRecords(){
  const body=byId('record-body');empty(body);
  const target=byId('target').value;
  for(const row of displayedRows){
    if(target&&row.target!==target)continue;
    const tr=body.insertRow();
    for(const value of [row.lab,row.run,row.reaction,row.originalMaterial||row.material,row.originalTarget||row.target,
      row.material,row.target,row.status+' / '+format(row.cq),(row.commonStatus||'missing')+' / '+format(row.commonCq),crossingEvidenceLabel(row),
      row.instrument||'—',row.method||'—',[row.reason,row.commonReason].filter(Boolean).join(' · ')||'—',row.richards?row.richards.reason+' / '+format(row.richards.cq):'—'])cell(tr,value);
  }
}
function drawPlot(groups,target){
  const points=groups.filter(g=>g.classification==='paired');
  const wrap=byId('plot-wrap'),svg=byId('plot');empty(svg);
  wrap.hidden=!points.length;
  if(wrap.hidden)return;
  byId('plot-caption').textContent='Difference versus mean '+(fitted()?'Cy0':'Cq')+' · '+(target||'all targets');
  let low=Infinity,high=-Infinity,limit=0;
  for(const g of points){low=Math.min(low,g.midpoint);high=Math.max(high,g.midpoint);limit=Math.max(limit,Math.abs(g.delta));}
  if(low===high){low-=.5;high+=.5;}limit=Math.max(limit,.1)*1.12;
  const x=v=>90+(v-low)/(high-low)*620,y=v=>113-v/limit*80;
  function shape(tag,attrs,content){
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
    if(content!==undefined)el.textContent=content;svg.append(el);return el;
  }
  shape('path',{d:'M90 33 V193 H710',fill:'none',stroke:'#9d95ac'});
  shape('path',{d:'M90 113 H710',fill:'none',stroke:'#a49aaa','stroke-dasharray':'4 4'});
  for(const v of [-limit,0,limit])shape('text',{x:80,y:y(v)+4,'text-anchor':'end'},signed(v));
  for(const v of [low,(low+high)/2,high])shape('text',{x:x(v),y:214,'text-anchor':'middle'},format(v));
  shape('text',{x:400,y:242,'text-anchor':'middle'},'Mean of Lab A and Lab B '+(fitted()?'Cy0':'Cq')+' (cycles)');
  shape('text',{x:15,y:114,transform:'rotate(-90 15 114)','text-anchor':'middle'},'B − A (cycles)');
  for(const g of points){
    const p=shape('circle',{cx:x(g.midpoint),cy:y(g.delta),r:5,fill:'#c28cdb'});
    const title=document.createElementNS('http://www.w3.org/2000/svg','title');title.textContent=g.material+' · '+g.target+' · '+signed(g.delta)+' cycles';p.append(title);
  }
}
async function refresh(){
  const version=++refreshVersion;
  comparison=null;displayedRows=[];byId('report').hidden=true;
  for(const id of ['record-body','summary-body','results-body'])empty(byId(id));
  if(problems.size){status(Array.from(problems.values()).join(' '),true);return;}
  if(importing.size){status('Reading local files…');return;}
  if(!engine){status('Loading the Fortran comparison engine…');return;}
  if(!labs.A||!labs.B){status('Choose a file for each laboratory.');return;}
  if(!manifest&&!byId('shared-ids').checked){status('Confirm shared identifiers or load a study manifest to compare the files.');return;}
  try{
    const rows=[...labs.A.rows,...labs.B.rows];

    const common=byId('common-method');
    const hasSeries=lab=>lab.rows.some(row=>row.cycles?.length>=2 &&
      row.cycles.length===row.fluorescence?.length &&
      row.cycles.every(Number.isFinite)&&row.fluorescence.every(Number.isFinite));
    common.disabled=![labs.A,labs.B].every(hasSeries);
    byId('richards-method').disabled=common.disabled;
    if(common.disabled)byId('reported-method').checked=true;
    if(fitted()){
      let lastPaint=performance.now();
      for(const row of rows){
        if(!row.richards){
          row.richards=row.commonEvidence?.reason==='excluded'?{status:'invalid',cq:null,reason:'Excluded by source'}:
            engine.richards(row.cycles||[],row.fluorescence||[]);
        }
        if(performance.now()-lastPaint>35){
          status('Fitting acquired fluorescence…');
          await new Promise(resolve=>setTimeout(resolve,0));
          if(version!==refreshVersion)return;
          lastPaint=performance.now();
        }
      }
    }
    displayedRows=manifest?MissyLabRdml.map(rows,manifest):rows;
    for(const th of document.querySelectorAll('[data-cycle-label]'))th.textContent=fitted()?th.dataset.cycleLabel.replace('Cq','Cy0'):th.dataset.cycleLabel;
    const analysisRows=fitted()?displayedRows.map(r=>({...r,status:r.richards.status,cq:r.richards.cq})):common.checked?displayedRows.map(r=>({...r,status:r.commonStatus||'missing',cq:r.commonCq??null})):displayedRows;
    comparison=engine.compare(analysisRows);
    byId('method-note').textContent=fitted()?
      'Richards v1 · The tangent at maximum fitted slope intersects the fitted background. Values are in cycles. A fit requires measured support for both shoulders and the rising region.':
      common.checked?
      'Shared method v1 · Raw fluorescence crossing at 1 native unit, linear interpolation, no baseline subtraction or smoothing. Use only with comparable fluorescence units.':
      'Reported Cq uses the calling procedure recorded by each site. Common reanalysis requires raw fluorescence in both files.';
    selectTargets(comparison.targets);renderSummary();renderMaterials();
    byId('hashes').textContent=['A','B'].map(k=>'Lab '+k+' · '+labs[k].name+' · SHA-256 '+labs[k].hash).join(' | ');
    byId('report').hidden=false;
    status('Compared '+comparison.groups.length+' material–target combinations.');
  }catch(error){status('Comparison unavailable. '+error.message,true);}
}
async function readFile(lab,file){
  const token=++versions[lab];labs[lab]=null;problems.delete(lab);
  byId('shared-ids').checked=false;
  if(manifest||importing.has('manifest')||problems.has('manifest')){
    byId('manifest-file').value='';
    readManifest(null);
  }
  const label=byId('lab-'+lab.toLowerCase()+'-status');
  if(!file){importing.delete(lab);label.textContent='No file selected';refresh();return;}
  importing.add(lab);label.textContent='Reading '+file.name;refresh();
  try{
    await ready;
    const raw=!/\.(?:csv|tsv)$/i.test(file.name);
    const rows=raw?await MissyLabRdml.read(file,lab,engine):csvRows(await file.text(),lab,file.name);
    if(!rows.length)throw Error('The file contains no usable reaction records.');
    const hash=(raw&&rows[0].source)||Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
    if(token!==versions[lab])return;
    labs[lab]={rows:rows.map(r=>({...r,fileName:file.name,source:hash})),name:file.name,hash,raw};
    label.textContent=file.name+' · '+rows.length+' reaction records';
  }catch(error){
    if(token!==versions[lab])return;
    label.textContent='Import failed';
    problems.set(lab,'Lab '+lab+' · '+error.message);
  }finally{if(token===versions[lab]){importing.delete(lab);refresh();}}
}
async function readManifest(file){
  const token=++versions.manifest;manifest=null;problems.delete('manifest');
  byId('shared-ids').checked=false;
  byId('clear-manifest').hidden=!file;byId('shared-ids').disabled=Boolean(file);
  byId('manifest-status').textContent=file?file.name:'';
  if(!file){importing.delete('manifest');refresh();return;}
  importing.add('manifest');refresh();
  try{
    const parsed=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
    if(parsed?.version!==1||!Array.isArray(parsed.mappings)||!parsed.mappings.length)throw Error('Expect version 1 and a nonempty mappings list.');
    if(token===versions.manifest)manifest=parsed;
  }catch(error){if(token===versions.manifest)problems.set('manifest','Manifest · '+error.message);}
  finally{if(token===versions.manifest){importing.delete('manifest');refresh();}}
}
const ready=Promise.resolve().then(()=>MissyLabComparison()).then(value=>{engine=value;refresh();});
ready.catch(error=>{problems.set('engine','Fortran engine unavailable. '+error.message);refresh();});
for(const lab of ['A','B'])byId('lab-'+lab.toLowerCase()+'-file').onchange=e=>readFile(lab,e.target.files[0]);
byId('manifest-file').onchange=e=>readManifest(e.target.files[0]);
byId('clear-manifest').onclick=()=>{byId('manifest-file').value='';readManifest(null);};
for(const id of ['shared-ids','common-method','reported-method','richards-method'])byId(id).onchange=refresh;
byId('target').onchange=renderMaterials;
byId('records-detail').ontoggle=()=>{if(byId('records-detail').open&&comparison)renderRecords();};
})();
