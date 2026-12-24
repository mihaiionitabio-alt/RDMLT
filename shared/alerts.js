/* SPDX-License-Identifier: GPL-3.0-only */
(()=>{
'use strict';
const src=document.currentScript, owner=src.dataset.owner, base=new URL('.',src.src);
const build=Object.freeze({oi:'OI15.09',vi:'4.08'});
const isFileAlert=r=>['File evidence','Files and transfers'].includes(r.category)||['IQ-303','IQ-304'].includes(r.id.split('/')[0]);
const names={AN:'MISSY',IQ:'MISSY IXO IQ',R2:'MISSY R2 F90',CA:'MISSY CATRINA'};
const levels={E:'Emergency',W:'Warning',C:'Caution',A:'Advisory'};
const categories={
 "AN-101": "SOP rules",
 "AN-114": "SOP rules",
 "AN-115": "SOP rules",
 "AN-121": "SOP rules",
 "AN-122": "SOP rules",
 "AN-211": "SOP rules",
 "AN-212": "SOP rules",
 "AN-213": "SOP rules",
 "AN-120": "Run decisions",
 "AN-210": "Run decisions",
 "AN-130": "Control charts",
 "AN-230": "Control charts",
 "AN-330": "Control charts",
 "AN-231": "Data coverage",
 "AN-232": "Data coverage",
 "AN-233": "Data coverage",
 "AN-132": "File evidence",
 "AN-131": "File evidence",
 "AN-234": "File evidence",
 "AN-133": "File evidence",
 "AN-331": "File evidence",
 "AN-134": "File evidence",
 "AN-235": "File evidence",
 "IQ-210": "Equipment qualification",
 "IQ-303": "Equipment qualification",
 "IQ-304": "Equipment qualification",
 "AN-110": "Files and transfers",
 "AN-111": "Files and transfers",
 "AN-112": "Files and transfers",
 "AN-113": "Files and transfers",
 "AN-301": "Files and transfers",
 "R2-110": "Files and transfers",
 "R2-215": "Files and transfers",
 "CA-110": "Files and transfers",
 "CA-212": "Files and transfers",
 "CA-215": "Files and transfers",
 "R2-212": "Simulation and settings",
 "R2-302": "Simulation and settings",
 "CA-220": "Simulation and settings"
};
const definitions={
 "AN-115":["W", "SOP import refused", "The selected JSON could not replace the active profile. Results still use the previous settings.", "Check the JSON structure and supported profile settings in the SOP tab.", "Open the intact profile for this set."],
 "AN-121":["W", "SOP rules failed", "The active profile found failed checks. Each listed rule links to its evidence.", "Review the affected run and the decision for each rule.", "Compare the original record with the active profile and document the discrepancy."],
 "AN-122":["W", "Control count below requirement", "At least one control has fewer usable records than its rule requires.", "Check control roles, omissions and target assignments.", "Verify the rule and required count in the source profile."],
 "AN-211":["C", "SOP rules need review", "These rules require review under the current profile.", "Open each affected criterion or result.", "Compare the recorded evidence with the rule before interpreting the result."],
 "AN-212":["C", "Source controls without a matching rule", "A control or standard has no corresponding rule in this profile.", "Compare the Source role and Rule columns in Results by target.", "Check that the intended profile and control mapping are active."],
 "AN-213":["C", "SOP evidence unavailable", "One or more checks cannot be evaluated from the available records.", "Inspect the reason shown for each unavailable check.", "Review the original file and profile together."],
 "AN-130":["W", "Latest run outside chart limits", "One or more monitored series signalled on the latest run. A chart signal alone does not reject the run under the SOP.", "Open the chart and compare the point with its baseline and limits.", "Check the instrument, protocol, series and direction of change."],
 "AN-230":["C", "Latest run shows a chart pattern", "A monitored series has a warning on the latest run.", "Check which chart rule produced the warning.", "Inspect recent points and confirm the comparison group."],
 "AN-330":["A", "Control chart history", "The count covers flagged observations across the selected chart history, including any flagged latest points. Several series can signal on one run.", "Inspect the dates and series that contributed the signals.", "Compare historical signals with the latest point in each chart."],
 "AN-231":["C", "Incomplete chart coverage", "Some series cannot cover all expected records. Missing measurements are not zero values.", "Check the available observations and the measurement required by each chart.", "Inspect the original records before interpreting an empty chart."],
 "AN-232":["C", "Curves without a linked result", "A rising curve has no matching result in its own channel.", "Inspect the flagged wells and channels in Quality & forensic review.", "Compare the curve with the stored call for that channel."],
 "AN-233":["C", "Results without a linked curve", "Some result rows in runs containing curves lack usable linked traces.", "Compare stored results with their well and channel in the source.", "Check if the file format includes all acquisition data."],
 "AN-132":["W","IXO checksum mismatch","The stored checksum differs from the calculation for the loaded XML. The cause is unknown. This check cannot establish who changed a file or whether measurements changed.","Compare the source SHA-256 with an independently retained copy.","Check the native export with the source system. Review the active SOP action separately."],
 "AN-131":["W", "File evidence needs investigation", "The source review found errors. This does not establish a cause.", "Inspect the source evidence and the affected runs.", "Compare the original files and their import receipts."],
 "AN-234":["C", "File evidence needs review", "These are findings from the quality review. Missing documentation alone does not establish a device fault.", "Review each finding in Quality & forensic review.", "Check source records before drawing conclusions."],
 "AN-133":["W", "Identical fluorescence curves across records", "Two or more stored traces match to seven significant digits in the same channel. Matching traces do not establish copying, and this check cannot establish who created a file.", "Compare the flagged positions and their source files in Quality & forensic review.", "Check whether one acquisition was imported more than once under different names.", "Compare the source SHA-256 of each record before interpreting the match."],
 "AN-331":["A", "Traceability not recorded in the file", "One or more loaded records carry no operator, or no reagent lot in supported formats. Missing documentation alone does not establish a device fault or an analytical error.", "Check the run and source records for the operator and reagent entries.", "Compare the file with the laboratory's own run record."],
 "AN-134":["W", "Archive checksum mismatch", "A stored archive value differs from the calculation for the loaded container. The cause is unknown. This check cannot establish who changed a file or whether measurements changed.", "Open File integrity and compare the stored and recalculated values.", "Compare the source SHA-256 with an independently retained copy.", "Review the active SOP action for container integrity separately."],
 "AN-235":["C", "Repeated Cq values at different positions", "The same recorded Cq appears at more than one position for one target. Replicates are expected to agree closely; identical recorded digits are a review signal only and do not establish copying.", "Inspect the flagged positions and their recorded precision in Quality & forensic review.", "Compare the stored values with the amplification curves for those positions.", "Check whether one sample was reported at more than one position."],
 "AN-116":["W", "Monitoring check unavailable", "Some monitoring evidence could not be calculated. The alert list may be incomplete.", "Review the original data and current settings.", "Recheck and verify the corresponding source view."],

 'AN-114':['W','Evaluation unavailable','One or more runs could not be evaluated.','Check Results for missing or invalid evidence.','Verify the inputs and SOP, then repeat the evaluation.'],
 'R2-302':['A','Simulated sensor bias selected','The R2 profile includes an injected sensor fault. This describes the simulation only.','Check Sensor fault in Protocol and profile.','For a normal simulation, set it to 0 before starting a new run.'],
 'CA-212':['C','Run history capacity reached','CATRINA could not start the requested batch.','Save the existing runs to disk and verify the downloads.','Choose a batch that fits the remaining history or start a fresh session after saving.'],
 'CA-215':['W','Transfer archive unavailable','The automatic simulation handoff is incomplete.','Inspect the completed run in CATRINA.','Save the archive manually and verify the matching profile before analysis.'],
 'AN-101':['W','Profile does not apply','Withhold interpretation for the affected runs.','Compare the selected run and profile in Results.','Select the matching SOP and check applicability again.'],
 'AN-120':['W','Run failed active SOP criteria','Review the run scope. Check the assessment scope before reporting.','Review the run decision and its control evidence.','Check the source and SOP before reassessing.'],
 'AN-210':['C','Results need review','Inspect flagged rows before reporting.','Check Results for control, reference and sample outcomes.','Compare the findings with the active SOP. A review is not a pass.'],
 'AN-110':['W','Transfer did not complete','Check the transfer receipt before retrying.','Verify the original file and its matching SOP.','Retry the handoff and check the run count.'],
 'AN-111':['W','Archive batch refused','Check the file outcomes in Load files.','Identify the refused source. Other files in this batch were not imported.','Correct the source and submit the batch again.'],
 'AN-113':['C','Selection needs attention','Review the staging summary before reading files.','Check refused files and format limits in Load files.','Reselect the intact sources and verify the submitted count.'],
 'AN-112':['C','Some files could not be decoded','Check the read summary for affected files.','Compare the received and decoded counts.','Retry using intact exports in a supported format.'],
 'AN-301':['A','Multiple SOP sets retained','Results use the currently selected set.','Choose the intended set before comparing runs.','Verify the profile shown in Results.'],
 'IQ-210':['C','Qualification needs review','Check the evidence for each instrument record.','Open Why Review? and inspect the reason on each record.','Verify the profile, certificate and report links inside IXO IQ.','Reassess the records. Missing evidence cannot establish qualification.'],
 'IQ-303':['C','File refused at staging','Use equipment qualification archives only.','Read the named staging receipt inside IXO IQ.','Select the original .ixo files and check the staged count.'],
 'IQ-304':['W','Qualification archive unreadable','Do not use a partial set for qualification.','Inspect the local import receipt.','Retry with intact equipment archives.'],
 'R2-110':['C','Instrument import refused','Check the named import receipt.','Use a JSON profile for configuration or a native run archive for history.','Retry with the correct file and verify the outcome.'],
 'R2-212':['C','Settings unavailable','Changes may only last for this session.','Save a separate copy of the current profile.','Check browser storage and reload only after saving.'],
 'R2-215':['W','Simulation transfer incomplete','Check run history before starting analysis.','Export the completed run manually.','Verify that the archive has both measurements and the matching SOP.'],
 'CA-220':['C','Setting rejected','The previous value was retained. Editing has ended.','Select the field again and enter a valid value.','Confirm that the workbench accepted the change.'],
 'CA-110':['C','Workbench import incomplete','Read the named receipt before retrying.','Check for partially imported files in run history.','Retry only the outstanding files and verify their roles.']
};
for(const id of Object.keys(names))definitions[id+'-001']=['W','Workspace unavailable','This workspace could not start.','Check the local package and server.','Retry the workspace. Save other work before reloading.'];
// A same-origin child gets a capability bound to its live Document, never a postMessage receiver.
try{if(top!==self&&top.MissyAlerts?.connect){
 window.MissyAlerts=top.MissyAlerts.connect(document,owner);return;
}}catch{}
const sources=new Map(),records=[],active=new Map(),rank='EWCA';
let detailRefresh=()=>{},serial=0,paint=()=>{},refresh=()=>{},view='',picked=null,filter='',category='',history=false,query='',sort='priority',timer=0;
let enabled=false,playing=null,mutedUntil=0,blocked=false;
try{enabled=localStorage.getItem('missy.alert.audio')==='on'}catch{}
function stop(){if(playing){playing.pause();playing=null}}
function audio(on){
 enabled=on;stop();blocked=false;
 try{localStorage.setItem('missy.alert.audio',on?'on':'off')}catch{}
 window.dispatchEvent(new CustomEvent('missy-audio',{detail:on}));paint();
}
function tone(level,preview=false){
 if(level==='A'||(!preview&&!enabled)||Date.now()<mutedUntil)return;
 if(playing&&!playing.ended&&playing.dataset.preview!=='yes'&&
    (preview||rank.indexOf(playing.dataset.level)<=rank.indexOf(level)))return;
 stop();const clip=playing=new Audio(new URL('MISSY-'+levels[level]+'.wav',base));
 clip.dataset.level=level;clip.dataset.preview=preview?'yes':'no';clip.onended=()=>{if(playing===clip){playing=null;refresh()}};clip.onerror=()=>{if(playing===clip){playing=null;blocked=true;refresh()}};
 clip.volume=.28;clip.play().then(()=>{blocked=false;refresh()}).catch(()=>{if(playing===clip){playing=null;blocked=true;refresh()}});
}
function live(d){try{return d.defaultView?.document===d&&d.defaultView.top===top}catch{return false}}
function visible(d){
 if(!live(d))return false;
 for(let w=d.defaultView;w!==window;w=w.parent){const f=w.frameElement;if(!f||!f.getClientRects().length||f.inert||f.hidden)return false}
 return true;
}
function connect(d,mod){
 if(!names[mod]||!live(d)||d.querySelector('script[data-owner]')?.dataset.owner!==mod)throw Error('Unknown alert producer');
 for(const [doc,old] of sources)if(!live(doc)){
  sources.delete(doc);
  for(const record of records)if(record.source===old){if(!record.end){record.end=Date.now();active.delete(old.id+'/'+record.id)}record.inspect=record.check=null;record.lines=[];record.source={state:'Offline',d:{}}}
 }
 let nextEvidence=0;
 const source={d,mod,state:'Starting',id:++serial};sources.set(d,source);
 function set(id,condition,data={},inspect=null,check=null,revision=0,evidence=[]){
  const family=mod==='AN'&&/^AN-(130|230)\/[A-Za-z0-9-]{1,14}$/.test(id)?id.split('/')[1]:'';
  const baseId=family?id.split('/')[0]:id;
  if(!live(d)||sources.get(d)!==source||!definitions[baseId]||!id.startsWith(mod+'-')||typeof condition!=='boolean')return;
  const facts=Object.entries(data).filter(([k,v])=>/^[a-z]{1,18}$/.test(k)&&Number.isSafeInteger(v)&&v>=0);
  // Detail stays in this live document. History and JSON keep counts only.
  const lines=Array.isArray(evidence)?evidence.map(e=>({
    label:String(e.label??'').slice(0,200),detail:String(e.detail??'').slice(0,550),
    chart:typeof e.chart==='function'?e.chart:null,open:typeof e.open==='function'?e.open:null
  })):[];
  const key=source.id+'/'+id,prior=active.get(key),stamp=Date.now();
  // Keep the original line number for export, but bind decisions to a
  // session ID. Never reuse IDs across changed, removed or ambiguous lines.
  if(lines.some(l=>l.chart)){
    const old=new Map(),seen=new Set();
    if(prior?.revision===revision)for(const e of prior.lines)if(e.chart)
      old.set(e.identity,old.has(e.identity)?null:e.evidenceId);
    for(const [i,e] of lines.entries())if(e.chart){
      const o=evidence[i];
      e.identity=JSON.stringify([o.label,o.detail,o.evidenceKey??null]);
      if(seen.has(e.identity))old.delete(e.identity);
      seen.add(e.identity);
    }
    for(const e of lines)if(e.chart)e.evidenceId=old.get(e.identity)??++nextEvidence;
  }
  const finish=()=>{prior.end=stamp;prior.inspect=prior.check=null;prior.lines=[];active.delete(key)};
  if(!condition){
   if(prior){finish();if(!active.size)stop();paint()}
   return;
  }
  if(prior&&prior.revision===revision&&JSON.stringify(facts)===JSON.stringify(prior.facts)){
   const changed=prior.lines.length!==lines.length||lines.some((e,i)=>e.label!==prior.lines[i].label||e.detail!==prior.lines[i].detail||!!e.open!==!!prior.lines[i].open||e.evidenceId!==prior.lines[i].evidenceId);
   prior.seen=stamp;prior.lines=lines;prior.inspect=inspect;prior.check=check;
   if(changed){detailRefresh();paint()}else refresh();
   return;
  }
  if(prior)finish();
  const [level,baseTitle,impact,...steps]=definitions[baseId];
  const title=family?family+' · '+baseTitle:baseTitle;
  const tier=baseId.endsWith('-001')||baseId==='AN-116'?'Check incomplete':'Alert only';
  const row={n:++serial,id,source,mod,revision,level,title,tier,category:categories[baseId]||"Workspace health",impact,steps,facts,lines,start:stamp,seen:stamp,done:new Set(),inspect,check};
  active.set(key,row);records.unshift(row);
  if(records.length>250){const index=records.findLastIndex(r=>r.end);if(index>=0)records.splice(index,1)}
  tone(level);paint();
 }
 const ready=()=>{if(source.state!=='Ready'){source.state='Ready';set(mod+'-001',false);paint()}};
 const fail=()=>{source.state='Unavailable';set(mod+'-001',true);paint()};
 d.defaultView.addEventListener('pagehide',event=>{
  source.state='Offline';
  if(!event.persisted){
   sources.delete(d);
   for(const record of records)if(record.source===source){
    if(!record.end){record.end=Date.now();active.delete(source.id+'/'+record.id)}
    record.lines=[];record.check=record.inspect=null;record.source={state:'Offline',d:{}};
   }
   if(playing?.dataset.preview==='no'&&![...active.values()].some(e=>!e.ack&&e.level===playing.dataset.level))stop();
  }
  paint();
 });
 d.defaultView.addEventListener('pageshow',e=>{if(e.persisted)ready()});
 function coverage(flagged,total){
  if(mod!=='AN'||!live(d)||sources.get(d)!==source)return;
  source.coverage=Number.isSafeInteger(flagged)&&Number.isSafeInteger(total)&&flagged>=0&&flagged<=total&&total>0?{flaggedruns:flagged,chartedruns:total}:null;
  paint();
 }
 refresh();return Object.freeze({set,ready,fail,coverage});
}
window.MissyAlerts=Object.freeze({connect,audio,view:k=>{if(view!==k){view=k;filter='';category='';query='';history=false;picked=null}},...(owner==='shell'?{}:connect(document,owner))});
function init(){
 const host=document.createElement('div');host.id='missy-alerts';host.style.cssText='display:block!important;visibility:visible!important;position:fixed!important;z-index:2147483647!important;pointer-events:auto!important';
 const root=host.attachShadow({mode:'open'});
 const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL('alerts.css',base);
 root.append(sheet);
 const node=(type,t,cls)=>{const el=document.createElement(type);if(t!=null)el.textContent=t;if(cls)el.className=cls;return el};
 const btn=(t,fn,cls)=>{const b=node('button',t,cls);b.type='button';b.onclick=fn;return b};
 const chip=btn('',openPanel,'chip');chip.setAttribute('aria-haspopup','dialog');chip.id='missy-alert-button';
 const dlg=node('dialog');dlg.setAttribute('aria-label','MISSY alerts');
 if(owner==='shell')dlg.classList.add('shell-alerts');
 const notifyVisibility=()=>{if(owner==='shell')window.dispatchEvent(new Event('missy-alert-visibility'));};
 root.append(chip,dlg);
 const header=node('div',null,'top'),heading=node('h1','Alerts'),summary=node('div',null,'summary'),controls=node('div',null,'tools');
 const close=btn('Close',()=>dlg.close(),'close'),mute=btn('Silence 2 min',()=>{
   stop();mutedUntil=Date.now()<mutedUntil?0:Date.now()+120000;clearTimeout(timer);timer=setTimeout(refresh,120010);refresh();
 }),sound=btn('',()=>audio(!enabled));
 const contrast=btn('Display',()=>{host.dataset.mode=dlg.dataset.mode=({normal:'glare',glare:'dim',dim:'normal'})[dlg.dataset.mode];refresh()});
 host.dataset.mode=dlg.dataset.mode='normal';
 const backWheel=btn('‹ Back to wheel',()=>{showPage('wheel');paint();focusWheel()},'primary back');
 header.append(backWheel,heading,summary,close);
 const tabs=node('div',null,'tabs');
 const tabsList=[['','All'],...Object.entries(names)].map(([key,title])=>{
  const b=btn(title,()=>{filter=key;paint()});tabs.append(b);return [key,b];
 });
 const find=node('input');find.type='search';find.placeholder='Search by category, rule, chart or ID';find.setAttribute('aria-label','Search alerts');find.oninput=()=>{query=find.value;paint()};
 const order=node('select');order.setAttribute('aria-label','Order alerts');
 for(const [v,t] of [['priority','Severity & category'],['time','Newest'],['module','Workspace']])order.add(new Option(t,v));
 order.onchange=()=>{sort=order.value;paint()};
 const download=btn('Save log',()=>{
  const data=records.map(r=>({sequence:r.n,code:r.id,state:r.end?'ended':'active',tier:r.tier,level:r.level,workspace:names[r.mod],category:r.category,title:r.title,counts:Object.fromEntries(r.facts),first:r.start,last:r.seen,acknowledged:r.ack||null,ended:r.end||null,checked:[...r.done].map(i=>i+1),...(r.assessments?{assessments:r.assessments.map(({line,evidenceId,decision,at})=>({line,evidenceId,decision,at}))}:{})}));
  const link=node('a');link.download='MISSY-alerts.json';link.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,oi:build.oi,writer:'Shared alerts',vi:build.vi,timeUnit:'Unix milliseconds',records:data},null,2)],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 });
 const log=btn('',()=>{history=!history;picked=null;paint()});
 const testSound=node('select');testSound.setAttribute('aria-label','Preview alert sound');
 testSound.add(new Option('Test sound',''));
 for(const k of ['C','W','E'])testSound.add(new Option(levels[k]+' tone',k));
 testSound.onchange=()=>{if(testSound.value)tone(testSound.value,true);testSound.value=''};
 const level=node('select');level.setAttribute('aria-label','Filter by severity');
 for(const k of ['',...rank,'new'])level.add(new Option(k==='new'?'Unseen':k?levels[k]:'All severities',k));
 level.onchange=()=>paint();
 const reset=btn('Reset filters',()=>{level.value=filter=category=find.value=query='';sort=order.value='priority';history=false;paint()});
 controls.append(log,find,level,order,reset,sound,testSound,mute,contrast,download);
 const grid=node('div',null,'grid'),list=node('div',null,'list'),detail=node('section'),footer=node('div',null,'foot');
 detailRefresh=()=>{detail.dataset.record=''};
 list.setAttribute('aria-label','Alert queue');list.setAttribute('role','group');
 grid.append(list,detail);dlg.append(header,tabs,controls,grid,footer);
 const viewer=node('section',null,'chart-review');
 viewer.hidden=true;viewer.setAttribute('aria-label','Chart evidence');
 dlg.append(viewer);
 let chartSession=null;

 // Opening view: a three-ring wheel in the language of the navigation menu.
 // Workspace, then category, then alert. The list above stays the only list.
 let page='wheel',ws='AN',cat='',drawn='';
 const svgNode=(type,attrs={})=>{const el=document.createElementNS('http://www.w3.org/2000/svg',type);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el};
 const wheel=node('div',null,'alert-wheel'),dial=svgNode('svg',{viewBox:'-180 -180 360 360','aria-label':'Three-ring alert wheel'});
 const rings={module:svgNode('g',{role:'group','aria-label':'Workspaces'}),topic:svgNode('g',{role:'group','aria-label':'Alert categories'}),destination:svgNode('g',{role:'group','aria-label':'Alerts in category'})};
 const hub=svgNode('g',{class:'wheel-hub',tabindex:'0',role:'button','aria-label':'Advanced settings: all alerts, order, filters, history, search, audio and Save log'});
 const hubText=svgNode('text',{class:'hub','text-anchor':'middle','aria-hidden':'true'});
 for(const [i,word] of ['Advanced','settings'].entries()){const t=svgNode('tspan',{x:0,y:i?9:-1});t.textContent=word;hubText.append(t)}
 hub.append(svgNode('circle',{r:38}),hubText);
 const hint=node('p','Workspace, category, alert. Arrow keys move within a ring; Tab changes ring; Enter selects.','wheel-hint');
 dial.append(rings.module,rings.topic,rings.destination,hub);wheel.append(dial,hint);
 header.after(wheel);
 const radii={module:[42,79],topic:[82,125],destination:[128,176]},MAX_OUTER=24;
 const categoryOrder=[...new Set(Object.values(categories)),'Workspace health'];
 const categoriesOf=m=>{const own=new Set(Object.keys(definitions).filter(id=>id.startsWith(m+'-')).map(id=>categories[id]||'Workspace health'));return categoryOrder.filter(c=>own.has(c))};
 const highest=rows=>[...rank].find(l=>rows.some(r=>r.level===l))||'';
 const tally=rows=>[...rank].map(l=>[l,rows.filter(r=>r.level===l).length]).filter(([,n])=>n);
 const spoken=rows=>rows.length?tally(rows).map(([l,n])=>n+' '+(l==='A'?(n>1?'advisories':'advisory'):l==='E'&&n>1?'emergencies':levels[l].toLowerCase()+(n>1&&l!=='E'?'s':''))).join(', '):'no alerts';
 const printed=rows=>tally(rows).map(([l,n])=>n+' '+l).join(' · ')||'0';
 function annulus(i,count,inner,outer){
  const step=2*Math.PI/count,from=i*step-Math.PI/2,to=from+step,gap=Math.min(2.8,step*inner*.12);
  const at=(r,a)=>(r*Math.cos(a)).toFixed(3)+','+(r*Math.sin(a)).toFixed(3);
  const o=Math.asin(gap/outer),n=Math.asin(gap/inner),big=r=>step-2*r>Math.PI?1:0;
  return 'M'+at(outer,from+o)+' A'+outer+' '+outer+' 0 '+big(o)+' 1 '+at(outer,to-o)+' L'+at(inner,to-n)+' A'+inner+' '+inner+' 0 '+big(n)+' 0 '+at(inner,from+n)+' Z';
 }
 const measure=document.createElement('canvas').getContext('2d');
 // Curved sector lettering; long names wrap to two lines, then shrink.
 function arcText(g,key,i,count,[inner,outer],label,number,size){
  const a=(i+.5)*2*Math.PI/count-Math.PI/2,dir=Math.sin(a)>1e-6?-1:1,half=Math.min(1.16,Math.PI/count-.043);
  const radius=(inner+outer)/2,available=2*half*(radius-6)*.94;
  measure.font='600 100px system-ui';
  const width=t=>measure.measureText(t).width/100,words=label.split(/\s+/);
  let rows=[label];
  if(width(label)*size>available&&words.length>1){
   let best=Infinity;
   for(let w=1;w<words.length;w++){const pair=[words.slice(0,w).join(' '),words.slice(w).join(' ')],wide=Math.max(...pair.map(width));if(wide<best){best=wide;rows=pair}}
  }
  const font=Math.min(size,available/Math.max(...rows.map(width)));
  const lines=[...rows,number];
  lines.forEach((v,line)=>{
   const counting=line===lines.length-1,r=radius-dir*((line-(lines.length-1)/2)*(size+1.8)+.33*size);
   const id='alert-arc-'+key+'-'+i+'-'+line,pt=t=>r*Math.cos(t)+' '+r*Math.sin(t);
   g.append(svgNode('path',{id,d:'M'+pt(a-dir*half)+' A'+r+' '+r+' 0 0 '+(dir>0?1:0)+' '+pt(a+dir*half),fill:'none',stroke:'none'}));
   const text=svgNode('text',{'aria-hidden':'true','text-anchor':'middle',style:'font-size:'+(counting?5.4:font)+'px'});
   if(counting)text.setAttribute('class','number');
   const path=svgNode('textPath',{href:'#'+id,startOffset:'50%'});path.textContent=v;text.append(path);g.append(text);
  });
 }
 function ring(role,items){
  const group=rings[role],tabStop=Math.max(0,items.findIndex(it=>it.selected));
  group.replaceChildren(...items.map((it,i)=>{
   const g=svgNode('g',{class:'sector '+role,role:'button',tabindex:i===tabStop?'0':'-1','aria-label':it.name});
   g.dataset.key=it.key;g.dataset.level=it.level;
   if(it.inert)g.setAttribute('aria-disabled','true');
   if(role!=='destination')g.setAttribute('aria-pressed',String(!!it.selected));
   g.append(svgNode('path',{class:'face',d:annulus(i,items.length,...radii[role])}));
   const title=svgNode('title');title.textContent=it.name;g.append(title);
   arcText(g,role,i,items.length,radii[role],it.label,it.number,it.size);
   const act=()=>{if(!it.inert)it.action()};
   g.onclick=act;
   g.onfocus=()=>{for(const s of group.children)s.setAttribute('tabindex',s===g?'0':'-1');it.preview?.()};
   if(it.preview)g.onpointerenter=it.preview;
   g.onkeydown=e=>{
    const move={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
    if(['Enter',' '].includes(e.key)){e.preventDefault();act()}
    else if(move){e.preventDefault();group.children[(i+move+items.length)%items.length].focus()}
   };
   return g;
  }));
 }
 const sector=(role,key)=>[...rings[role].children].find(g=>g.dataset.key===key);
 function openCategory(key){
  showPage('list');history=false;filter=ws;category=key;level.value=query=find.value='';picked=null;paint();
  list.scrollTop=0;(list.querySelector('[aria-pressed=true]')||backWheel).focus();
 }
 function drawOuter(rows){
  const inCat=rows.filter(r=>r.mod===ws&&r.category===cat);
  const shown=inCat.length>MAX_OUTER?inCat.slice(0,MAX_OUTER-1):inCat;
  const size=shown.length>12?5:6.4;
  const items=shown.map(r=>{
   const series=r.id.split('/')[1];
   return {key:String(r.n),level:r.level,size,label:series||r.id,number:shown.length>10?r.level:levels[r.level],
    name:r.title+', '+levels[r.level]+', '+r.id+(r.ack?', acknowledged':', new'),
    action:()=>{reveal(r);if(innerWidth<850)detail.scrollIntoView({block:'start'})}};
  });
  if(shown.length<inCat.length){
   const rest=inCat.slice(shown.length);
   items.push({key:'more',level:highest(rest),size,label:'+'+rest.length,number:'more',name:rest.length+' more alerts in '+cat+', '+spoken(rest)+'. Open the list',action:()=>openCategory(cat)});
  }
  if(!items.length)items.push({key:'none',level:'',size:6.4,label:'No alerts',number:'0',inert:true,name:(cat||'Category')+', no alerts'});
  ring('destination',items);
 }
 function selectCategory(key,rows){
  if(cat===key)return;
  cat=key;
  for(const g of rings.topic.children)g.setAttribute('aria-pressed',String(g.dataset.key===key));
  drawOuter(rows);
 }
 function chooseDefault(rows){
  const top=rows.find(r=>r.mod===ws);
  cat=top?.category||categoriesOf(ws)[0];
 }
 function drawWheel(){
  const rows=ordered();
  const signature=ws+'|'+rows.map(r=>[r.n,r.level,r.ack?1:0,r.mod,r.category,r.title].join(':')).join(';');
  if(signature===drawn)return;
  drawn=signature;
  const at=wheel.contains(root.activeElement)&&root.activeElement.closest('.sector');
  const held=at&&[at.classList[1],at.dataset.key];
  if(!categoriesOf(ws).includes(cat))chooseDefault(rows);
  ring('module',Object.entries(names).map(([m,title])=>{
   const mine=rows.filter(r=>r.mod===m);
   return {key:m,level:highest(mine),size:6.5,label:title,number:printed(mine),selected:m===ws,name:title+', '+spoken(mine),
    action:()=>{ws=m;chooseDefault(ordered());drawn='';drawWheel();sector('module',m)?.focus()}};
  }));
  ring('topic',categoriesOf(ws).map(c=>{
   const mine=rows.filter(r=>r.mod===ws&&r.category===c);
   return {key:c,level:highest(mine),size:6.6,label:c,number:printed(mine),selected:c===cat,inert:!mine.length,name:c+', '+spoken(mine),
    preview:()=>selectCategory(c,ordered()),action:()=>{selectCategory(c,ordered());openCategory(c)}};
  }));
  drawOuter(rows);
  if(held)(sector(held[0],held[1])||rings[held[0]].querySelector('[tabindex="0"]'))?.focus({preventScroll:true});
 }
 function focusWheel(){const c=sector('topic',cat);(c&&!c.hasAttribute('aria-disabled')?c:sector('module',ws))?.focus({preventScroll:true})}
 function showPage(next){
  page=next;
  dlg.classList.toggle('wheeling',page==='wheel');
  wheel.hidden=page!=='wheel';backWheel.hidden=page==='wheel';
  if(page==='wheel'){history=false;filter=category='';drawn=''}
 }
 const openSettings=()=>{showPage('list');filter=category='';paint();log.focus()};
 hub.onclick=openSettings;
 hub.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();openSettings()}};
 function leaveChart(focus=true){
   const session=chartSession;
   if(!session)return;
   chartSession=null;viewer.hidden=true;viewer.replaceChildren();dlg.classList.remove('charting');
   if(focus){
     const y=detail.scrollTop;
     if(session.r===picked)show(picked);
     detail.scrollTop=session.y??y;list.scrollTop=session.listY;
     const back=session.r===picked&&detail.querySelectorAll('.finding')[session.index];
     (back||close).focus({preventScroll:true});
   }
 }
 dlg.addEventListener('keydown',e=>{
   if(chartSession&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();leaveChart()}
 },true);
 dlg.addEventListener('close',()=>leaveChart(false));
 function viewEvidence(r,index){
   const line=r.lines[index];
   if(!line?.chart)return false;
   let model;
   try{model=line.chart()}catch{model=null}
   const session=chartSession={r,index,y:detail.scrollTop,listY:list.scrollTop,line};
   viewer.hidden=false;dlg.classList.add('charting');viewer.replaceChildren();
   const top=node('div',null,'chart-top'),back=btn('‹ Back to alerts',()=>leaveChart(),'primary');
   top.append(back,node('strong',r.id+'  /  '+line.label));
   viewer.append(top);viewer.scrollTop=0;back.focus();
   if(!model){viewer.append(node('p','Chart unavailable. Return to Alerts and recheck the source.'));return true}
   const {library,instrument,protocol}=model,first=library[0];
   const meta=node('p',instrument+'  ·  '+(protocol||'All protocols')+'  ·  '+line.detail,'chart-meta');
   const tools=node('div',null,'chart-tools'),select=node('select');
   select.setAttribute('aria-label','Compare with chart');
   select.add(new Option('Single chart',''));
   for(let i=1;i<library.length;i++){
     const a=library[i];select.add(new Option((a.alarm?'Flagged  ·  ':'')+a.label,String(i)));
   }
   const subtitle=node('div',null,'chart-caption'),stage=node('div',null,'chart-stage');
   const results=node('div',null,'chart-pairs'),status=node('div',null,'chart-status');
   status.setAttribute('role','status');
   const decision=node('div',null,'chart-choice');
   const assess=(v)=>{
     if(!valid()){status.textContent='Source changed. Return to alerts to review the current event.';return}
     if(v==='Rejected'&&!reason.value.trim()){status.textContent='Enter a reason to reject the alarm.';reason.focus();return}
     (r.assessments??=[]).push({line:index+1,evidenceId:line.evidenceId,decision:v,at:Date.now(),reason:reason.value.trim()});
     reflect();
   };
   const valid=()=>!r.end&&live(r.source.d)&&r.lines[index]?.evidenceId===line.evidenceId;
   const reason=node('input');reason.type='text';reason.placeholder='Review note · required for rejection';reason.maxLength=280;reason.setAttribute('aria-label','Review note');
   const accept=btn('Accept alarm',()=>assess('Accepted')),reject=btn('Reject alarm',()=>assess('Rejected')),resetReview=btn('Undo decision',()=>{reason.value='';assess('Unreviewed')});
   const last=()=>r.assessments?.findLast(a=>a.evidenceId===line.evidenceId);
   reason.value=last()?.reason||'';
   function reflect(){
     const state=last(),v=state?.decision||'Unreviewed';
     accept.setAttribute('aria-pressed',String(v==='Accepted'));reject.setAttribute('aria-pressed',String(v==='Rejected'));
     resetReview.disabled=v==='Unreviewed';
     status.textContent=first.code+'  ·  '+v+(state?' at '+time(state.at):'')+(state?.reason?'  ·  '+state.reason:'');
   }
   decision.append(node('strong','Review '+first.code),accept,reject,reason,resetReview);
   tools.append(node('strong','Compare with'),select);
   if(library[1]?.related||library[1]?.alarm)tools.append(btn('Compare '+library[1].code,()=>{select.value='1';draw()}));
   if(window.MissyPageExports)tools.append(btn('Downloads',()=>window.MissyPageExports.open(viewer,r.source.d)));
   viewer.append(meta,decision,status,node('div','Accept confirms the alert is relevant. Reject disputes it. Neither changes the signal, acknowledgment or SOP result. Notes stay in this session.','chart-caption'),tools,subtitle,stage,results);
   const fmt=v=>Number.isFinite(v)?String(+v.toPrecision(6)):'—';
   function plot(item){
     const card=node('article'),data=item.read();
     card.append(node('h3',item.label));
     for(const svg of [data.svg,data.spread].filter(Boolean)){
       const img=node('img');img.alt=svg===data.svg?item.label:'Within-run spread';
       img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
       img.onerror=()=>img.replaceWith(node('p','Chart image unavailable.'));
       card.append(img);
       if(window.MissyPageExports)window.MissyPageExports.bind(img,svg===data.svg?data.series.map((p,i)=>[i+1,p.value,p.flags?.join(' / ')||'']):[],['Observation',item.label,'Flags']);
     }
     if(data.type==='xbars')card.append(node('p','Correlation uses the mean. Flags include both mean and spread signals.','chart-caption'));
     if(!data.series.length)card.append(node('p','No eligible observations.'));
     stage.append(card);return data;
   }
   function compare(a,b,second){
     const indexOf=series=>{
       const map=new Map();
       for(const p of series)if(p.key&&Number.isFinite(p.value))map.set(p.key,map.has(p.key)?null:p);
       return map;
     };
     const x=indexOf(a.series),y=indexOf(b.series),pairs=[];
     for(const [key,p] of x){const q=y.get(key);if(p&&q&&p.protocol===q.protocol)pairs.push([p,q])}
     const n=pairs.length,shared=pairs.filter(([p,q])=>p.flags.length&&q.flags.length).length;
     let stat='Pearson r unavailable';
     if(n<3)stat+=' · fewer than 3 matched runs';
     else if(pairs.some(([p])=>!String(p.protocol||'').trim()||p.protocol==='(protocol not decoded)'))stat+=' · unknown protocol';
     else if(new Set(pairs.map(([p])=>p.protocol)).size>1)stat+=' · mixed protocols';
     else if([a,b].some(s=>s.type==='cusum'))stat+=' · two-sided series';
     else{
       // Center differences at the first observation. Scale the differences
       // independently before multiplication to avoid overflow and underflow.
       const scaled=k=>{
         let values=pairs.map(pair=>pair[k].value);
         let shifted=values.map(v=>v-values[0]);
         if(!shifted.every(Number.isFinite)){
           const max=values.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
           shifted=values.map(v=>v/max-values[0]/max);
         }
         const scale=shifted.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
         if(!scale)return null;
         const mean=shifted.reduce((s,v)=>s+v/scale,0)/n;
         return shifted.map(v=>v/scale-mean);
       };
       const u=scaled(0),v=scaled(1);
       if(u&&v){
         let xx=0,yy=0,xy=0;
         for(let i=0;i<n;i++){xx+=u[i]*u[i];yy+=v[i]*v[i];xy+=u[i]*v[i]}
         const r=Math.max(-1,Math.min(1,xy/Math.sqrt(xx*yy)));
         stat='Pearson r = '+r.toFixed(3);
       }else stat+=' · no usable variation';
     }
     results.append(node('strong',n+' matched runs  ·  '+shared+' flagged on both  ·  '+stat),
       node('p','Plotted values on separate scales. Only unique run IDs with matching protocol and finite values after baseline reset are paired. Association alone cannot establish cause.'));
     if(!n)return;
     const more=node('details'),table=node('table'),head=node('tr');
     more.append(node('summary','Inspect matched runs'));
     for(const s of ['Run',first.label,second.label])head.append(node('th',s));table.append(head);
     for(const [p,q] of pairs){
       const tr=node('tr');tr.append(node('td',p.name));
       for(const v of [p,q])tr.append(node('td',fmt(v.value)+(Number.isFinite(v.spread)?' · S '+fmt(v.spread):'')+(Number.isFinite(v.other)?' / '+fmt(v.other):'')+(v.flags.length?' · '+v.flags.join(', '):'')));
       table.append(tr);
     }
     more.append(table);results.append(more);
   }
   function draw(){
     stage.replaceChildren();results.replaceChildren();
     const choice=library[select.value];
     stage.classList.toggle('paired',!!choice);
     subtitle.textContent=choice?.related||'';
     try{const a=plot(first);if(choice)compare(a,plot(choice),choice)}
     catch{stage.replaceChildren(node('p','Chart unavailable. Return to Alerts and recheck the source.'))}
   }
   select.onchange=draw;reflect();draw();return true;
 }


 host.addEventListener('keydown',e=>e.stopPropagation());
 function mount(){
  const target=[...document.querySelectorAll('dialog[open]')].reverse().find(x=>x.matches(':modal'))||document.fullscreenElement||document.body;
  if(host.parentNode!==target){
    // A transient loader may disappear while the user is reviewing alerts.
    if(!dlg.open)target.append(host);
    else if(host.parentNode?.localName==='dialog'&&!host.parentNode.open){
      if(target.moveBefore)target.moveBefore(host,null);
      else{target.append(host);if(!dlg.open)dlg.showModal()}
    }
  }
 }
 mount();
 const mo=new MutationObserver(mount);mo.observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']});
 document.addEventListener('fullscreenchange',mount);
 const headerStyle=document.createElement('style');headerStyle.textContent='body #evidence{padding-right:clamp(185px,12vw,325px)!important;min-height:clamp(44px,2.1vw,64px)}';if(owner==='shell')document.head.append(headerStyle);
 function openPanel(){
  if(dlg.open)return;
  const top=ordered()[0];
  ws=top?.mod||(names[owner]?owner:'AN');cat='';
  dlg.showModal();notifyVisibility();showPage('wheel');find.value=query;paint();focusWheel();
 }
 let restoring=true;
 dlg.onclose=()=>{if(playing?.dataset.preview==='yes')stop();notifyVisibility();mount();if(restoring)chip.focus({preventScroll:true});restoring=true};
 dlg.addEventListener('keydown',e=>{e.stopPropagation();if(e.key!=='Escape')return;e.preventDefault();
   if(page==='list'){showPage('wheel');paint();focusWheel()}else dlg.close()});
 const badge=l=>node('span',l,'badge '+l);

 const time=t=>new Date(t).toLocaleTimeString('en-GB');
 const priority=(a,b)=>rank.indexOf(a.level)-rank.indexOf(b.level)||a.category.localeCompare(b.category)||b.n-a.n;
 const ordered=()=>[...active.values()].filter(r=>r.source.state!=='Offline'&&live(r.source.d)).sort(priority);
 function reveal(row){showPage('list');history=false;filter=category=level.value='';query=find.value='';picked=row;paint();list.querySelector('[aria-pressed=true]')?.focus()}
 refresh=()=>{
  const rows=ordered(),fresh=rows.filter(x=>!x.ack),urgent=fresh[0],topRow=rows[0];
  const online=[...sources.values()].filter(s=>live(s.d)&&s.state==='Ready');
  const current=online.some(s=>visible(s.d));
  const muted=Date.now()<mutedUntil;
  chip.classList.toggle('muted',muted);
  const msg=rows.length?rows.length+' · '+fresh.length+' new':current?'0 active':'No feed';
  chip.classList.toggle('urgent',!!urgent&&'WE'.includes(urgent.level));
  chip.replaceChildren(topRow?badge(topRow.level):node('i',null,current?'online':''),node('strong','Alerts'),node('span',msg+(muted?' · M':'')));
  chip.setAttribute('aria-label','Alerts · '+msg+(topRow?' · '+topRow.title:''));
  chip.title=topRow?names[topRow.mod]+' · '+topRow.title:'Open alert queue and check monitoring coverage';
  if(!dlg.open)return;
  if(picked&&!picked.end&&detail.dataset.record===String(picked.n)){
   const when=detail.querySelector('.when');
   if(when)when.textContent=when.textContent.replace(/Last check .+$/,'Last check '+time(picked.seen));
  }
  const jump=summary.querySelector('.new');
  const restoreNew=jump&&root.activeElement===jump;
  for(const child of [...summary.children])if(child!==jump)child.remove();
  for(const l of rank){const x=node('span',null,'count');x.append(badge(l),node('b',rows.filter(r=>r.level===l).length));x.title=levels[l];summary.insertBefore(x,jump)}
  if(urgent){
   if(jump && jump.dataset.record!==String(urgent.n))jump.remove();
   const action=(jump?.isConnected && jump)||btn('',()=>reveal(urgent),'new');
   action.dataset.record=String(urgent.n);
   action.onclick=()=>reveal(urgent);
   action.textContent=fresh.length+' new · '+urgent.id+' · '+Math.floor((Date.now()-urgent.start)/1000)+'s ↗';
   if(!action.isConnected)summary.append(action);
  }else jump?.remove();
  if(restoreNew)summary.querySelector('.new')?.focus({preventScroll:true});
  const left=Math.ceil((mutedUntil-Date.now())/1000);
  mute.textContent=left>0?'Muted '+left+'s · Resume':'Silence 2 min';mute.disabled=!enabled&&left<=0;
  testSound.disabled=muted;
  sound.textContent='Audio '+(enabled?'on':'off');sound.setAttribute('aria-pressed',String(enabled));
  contrast.textContent='Display · '+dlg.dataset.mode;
  footer.textContent=(blocked?'Sound unavailable · ':'')+(left>0?'Silenced · ':'')+
   Object.entries(names).map(([m,t])=>t+' / '+(online.some(s=>s.mod===m)?'Connected':[...sources.values()].find(s=>s.mod===m&&live(s.d))?.state||'Not connected')).join('     ·     ')+'     |     This session only';
 };
 let revealLine=()=>{};
 function show(r){
  revealLine=()=>{};
  if(detail.dataset.shown!==String(r?.n)){detail.scrollTop=0;detail.dataset.shown=String(r?.n)}
  detail.replaceChildren();
  if(!r){
   detail.append(node('h2',history?'No matching history':'No matching alerts'),node('p','Only connected workspaces report events. An empty queue does not certify a run or qualify equipment.'));
   return;
  }
  const heading=node('div',null,'meta');heading.append(badge(r.level),node('strong',levels[r.level]+'  /  '+r.id),node('span',names[r.mod]));heading.append(node('b',r.tier,'tier'));
  const state=r.end?'Ended '+time(r.end):!live(r.source.d)?'Source offline':r.ack?'Acknowledged '+time(r.ack):'Needs acknowledgment';
  detail.append(heading,node('h2',r.title),node('p',r.impact,'impact'),node('div',state+'   ·   First seen '+time(r.start)+'   ·   Last check '+time(r.seen),'when'));
  const facts=node('div',null,'facts');
  for(const [name,v] of r.facts){if(['flaggedruns','chartedruns'].includes(name))continue;const box=node('div');box.append(node('b',v),node('span',({flaggedruns:'Flagged runs',chartedruns:'Observed runs',affected:'Affected runs',sopfail:'Failed SOP check',sopreview:'SOP review',unchecked:'No SOP decision',mismatches:'Mismatches',tested:'Checks performed',missing:'Missing points',timing:'Time checks',repeats:'Repeat rows',metadata:'Metadata checks'})[name]||name));facts.append(box)}
  const x=Object.fromEntries(r.facts);
  if(x.chartedruns){
   const ratio=node('div',null,'run-rate');
   ratio.append(node('b',x.flaggedruns+'/'+x.chartedruns),node('span','Flagged / observed'));
   facts.append(ratio);
  }
  detail.append(facts);
  if(r.lines?.length){
   const jumpable=r.source.state!=='Offline'&&visible(r.source.d)&&!host.closest('dialog[open]');
   detail.append(node('h3','Evidence · '+r.lines.length));
   const cards=node('div',null,'evidence');
   let rendered=0;
   const more=btn('',()=>revealLine(rendered),'deferred');
   revealLine=i=>{
    const cap=Math.min(r.lines.length,24*(1+Math.floor(i/24)));
    while(rendered<cap){
     const i=rendered++,e=r.lines[i];
    const row=(e.open||e.chart)&&jumpable?btn('',()=>{if(viewEvidence(r,i))return;restoring=false;dlg.close();r.lines[i]?.open?.()},'finding'):node('div',null,'finding');
    row.append(node('strong',e.label),node('span',e.detail));
    if(e.chart){
      const assessment=r.assessments?.findLast(a=>a.evidenceId===e.evidenceId);
      if(assessment)row.append(node('strong','Operator · '+assessment.decision));
    }
    if((e.open||e.chart)&&jumpable)row.append(node('span',e.chart?'Chart ↗':'Open ↗','go'));
     cards.append(row);
    }
    more.hidden=rendered===r.lines.length;
    more.textContent='10601 · '+(r.lines.length-rendered)+' more evidence lines · Show next '+Math.min(24,r.lines.length-rendered);
   };
   revealLine(0);
   detail.append(cards,more);
  }
  detail.append(node('h3','Troubleshooting'));
  r.steps.forEach((s,i)=>{
   const label=node('label'),check=node('input');check.type='checkbox';check.checked=r.done.has(i);check.disabled=!!r.end;
   check.onchange=()=>{check.checked?r.done.add(i):r.done.delete(i);paint()};
   label.append(check,node('span',s));detail.append(label);
  });
  const actions=node('div',null,'actions');
  if(!r.end&&r.source.state!=='Offline'){
   if(!r.ack)actions.append(btn('Acknowledge',()=>{r.ack=Date.now();if(playing?.dataset.level===r.level&&!ordered().some(e=>!e.ack&&e.level===r.level))stop();paint();close.focus()},'primary'));
   if((r.inspect||r.lines[0]?.chart)&&visible(r.source.d))actions.append(btn(r.id==='IQ-210'?'Open Why Review?':'Show evidence',()=>{
     if(host.closest('dialog[open]')){
       const notice=detail.querySelector('.note');
       if(notice)notice.textContent='Close Alerts and the underlying dialog before opening this evidence.';
       return;
     }
     if(viewEvidence(r,0))return;
     restoring=false;dlg.close();r.inspect?.()
   }));
   if(r.check&&live(r.source.d))actions.append(btn('Recheck',()=>{r.check();paint();close.focus()}));
   detail.append(actions,node('p',(r.inspect&&!visible(r.source.d)?'Return to '+names[r.mod]+' to inspect the source. ':'')+'Acknowledgment records that you saw this alert. Only a source update can end it.','note'));
  }
 }
 paint=()=>{
  refresh();if(!dlg.open)return;
  if(chartSession&&(chartSession.r.end||!live(chartSession.r.source.d)||chartSession.r.lines[chartSession.index]?.evidenceId!==chartSession.line.evidenceId))leaveChart(false);
  if(page==='wheel')drawWheel();
  heading.textContent=page==='list'&&category?'Alerts · '+category:'Alerts';
  for(const [k,b] of tabsList)b.setAttribute('aria-pressed',String(k===filter));
  log.textContent=history?'Show active':'History';log.setAttribute('aria-pressed',String(history));
  const rows=(history?records:ordered()).filter(r=>(!level.value||(level.value==='new'?!r.ack:r.level===level.value))&&(!filter||r.mod===filter)&&(!category||r.category===category)&&[r.title,r.id,r.category,names[r.mod],levels[r.level],...r.lines.flatMap(e=>[e.label,e.detail])].join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  if(history&&sort==='priority')rows.sort(priority);
  if(sort==='time')rows.sort((a,b)=>b.n-a.n);
  if(sort==='module')rows.sort((a,b)=>a.mod.localeCompare(b.mod));
  if(!rows.includes(picked))picked=rows[0];
  const last=list.scrollTop,focused=root.activeElement?.dataset.record;
  const keep=detail.contains(root.activeElement)&&detail.dataset.record===String(picked?.n)&&!picked?.end&&!(picked?.ack&&detail.querySelector('.primary'));
  list.replaceChildren();
  let group='';
  const counts=new Map();
  for(const row of rows){const key=row.level+row.category;counts.set(key,(counts.get(key)||0)+1)}
  for(const row of rows){
   const key=row.level+row.category;
   if(sort==='priority'&&group!==key){
    const h=node('h3',null,'group');
    h.dataset.level=row.level;
    h.append(node('span',levels[row.level]),node('span',row.category),node('span',counts.get(key)));
    list.append(h);group=key;
   }
   const b=btn('',()=>{picked=row;paint();if(innerWidth<850)detail.scrollIntoView({block:'start'});else list.querySelector('[aria-pressed=true]')?.focus()},'row');
   b.dataset.record=row.n;b.dataset.code=row.id;b.dataset.category=row.category;b.dataset.level=row.level;b.setAttribute('aria-pressed',String(picked===row));
   const line=node('span',null,'identity');
   line.append(node('span',row.id+'  ·  '+(row.end?'Ended':row.ack?'Seen':'New')+'  ·  '+time(row.start)));
   const chart=row.id.includes('/')?row.lines[0]?.label.split(' · ')[1]:'';
   b.append(badge(row.level),line,node('strong',chart||row.title));list.append(b);
  }
  list.scrollTop=last;if(focused)list.querySelector('[data-record="'+focused+'"]')?.focus({preventScroll:true});
  if(!keep){detail.dataset.record=String(picked?.n);show(picked)}

 };
 list.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const rows=[...list.querySelectorAll('button.row')],next=rows[rows.indexOf(root.activeElement)+(e.key==='ArrowDown'?1:-1)];next?.click()}};
 refresh();setInterval(()=>{if(dlg.open||active.size||sources.size)refresh()},2000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

