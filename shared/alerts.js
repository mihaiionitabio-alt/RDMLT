/* SPDX-License-Identifier: GPL-3.0-only */
(()=>{
'use strict';
const src=document.currentScript, owner=src.dataset.owner, base=new URL('.',src.src);
const build=Object.freeze({oi:'OI15.46-P10ak',vi:'4.45'});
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
// Explain the producer's decision, never re-evaluate a measurement in the panel.
// A count threshold describes the alert trigger, not a laboratory limit. Some
// sources signal state only. The optional fourth field describes a count/flag.
const alertRules={
 'AN-101':['SOP applicability','A configured profile does not apply to a run.','incompatible','Incompatible runs'],
 'AN-110':['Run transfer','No runs accepted in a direct handoff without archives.','accepted','Accepted runs','= 0'],
 'AN-111':['Archive intake','The batch contains a refused archive.','refused','Refused items'],
 'AN-112':['File decoder','A staged file failed to decode.','refused','Refused files'],
 'AN-113':['File staging','The selection exceeds the file limit or staging reports errors.'],
 'AN-114':['SOP evaluation','A run has status “Not evaluated”.','unavailable','Unevaluated runs'],
 'AN-115':['SOP import','The selected profile could not be applied.','refused','Refused profiles'],
 'AN-116':['Monitoring','A monitoring step could not produce evidence.','checks','Incomplete checks'],
 'AN-120':['Run assessment','A rejected run has no individual failed criterion.','affected','Affected runs'],
 'AN-121':['SOP evaluation','A rule reports failure.','occurrences','Failed observations'],
 'AN-122':['SOP evaluation','Usable controls fall below the count required by a rule.','occurrences','Count shortfalls'],
 'AN-130':['Control charts','The latest point has an alarm signal. A spread signal uses the spread chart.','series','Signalling series'],
 'AN-131':['File review','An error remains after findings with their own alerts are excluded.','findings','Errors'],
 'AN-132':['IXO integrity','The stored IXO checksum differs from the calculated value.','mismatches','Mismatches'],
 'AN-133':['Curve comparison','Traces match at seven significant digits in the same channel.','pairs','Matching pairs'],
 'AN-134':['Archive integrity','An EDS archive integrity check reports a mismatch.','mismatches','Mismatches'],
 'AN-210':['Run assessment','A run accepted with review has no individual review criterion.','affected','Affected runs'],
 'AN-211':['SOP evaluation','A rule reports review.','occurrences','Review observations'],
 'AN-212':['SOP evaluation','A source control or standard has no matching rule.','occurrences','Unmatched observations'],
 'AN-213':['SOP evaluation','The source marks a check unavailable.','occurrences','Unavailable observations'],
 'AN-230':['Control charts','The latest point has a warning pattern. A pattern can occur within the limits.','series','Signalling series'],
 'AN-231':['Chart coverage','A series cannot cover its expected records.','series','Incomplete series'],
 'AN-232':['Curve linkage','A rising curve has no matching result in its channel.','curves','Unlinked curves'],
 'AN-233':['Curve linkage','A run with curve data has a result row without a trace.','runs','Affected runs'],
 'AN-234':['File review','A review finding remains after separately reported findings are excluded.','findings','Findings'],
 'AN-235':['Cq comparison','A stored Cq repeats at different positions for the same target.','groups','Repeated groups'],
 'AN-301':['Session library','More than one SOP set is retained.','sets','Retained sets','> 1'],
 'AN-330':['Chart history','The selected history contains a signal, including any latest signal.','points','Flagged points'],
 'AN-331':['Traceability','An operator is absent or an EDS file lacks reagent lot information.','records','Affected records'],
 'IQ-210':['Qualification review','A qualification record has no overall decision.','review','Undecided records'],
 'IQ-303':['File staging','A file is excluded or is not an IXO file.','refused','Refused files'],
 'IQ-304':['Archive reader','An archive read produced an error message.','errors','Errors'],
 'R2-110':['Instrument intake','An item was neither filed as a run nor applied as a profile.','refused','Refused items'],
 'R2-212':['Settings storage','A read, validation or write failure blocked settings persistence.','blocked','Blocked flag','= 1'],
 'R2-215':['Simulation transfer','The local export reported an error. The pending count alone does not trigger this alert.'],
 'R2-302':['Simulated sensor','The simulation profile selects sensor bias.','bias','Sensor fault flag','= 1'],
 'CA-110':['Workbench intake','An item was refused or only partially imported.','refused','Incomplete items'],
 'CA-212':['Simulation history','The requested batch exceeded the available history slots. Capacity is eight runs.'],
 'CA-215':['Simulation transfer','A completed run has no automatic transfer archive.','missing','Missing archives'],
 'CA-220':['Workbench settings','The workbench returned an invalid entry signal.']
};
for(const id of Object.keys(names))alertRules[id+'-001']=['Workspace startup','The workspace reported a startup failure.'];

// Keep profile context with the live event only. Revision tokens can be private
// messages, symbols or source-local counters. They are never profile versions.
const profileRules=new Set(['AN-101','AN-114','AN-120','AN-121','AN-122','AN-130','AN-132','AN-210','AN-211','AN-212','AN-213','AN-230','AN-231','AN-330']);
function profileAtSignal(d){
 try{
  const meta=d.defaultView.sopMeta?.();
  const v=String(meta?.sop_version??'').trim();
  const hash=meta?.sop_sha256;
  return [v?'version '+v.slice(0,60):'',typeof hash==='string'&&/^[a-f0-9]{64}$/i.test(hash)?'SHA-256 '+hash.slice(0,12)+'…':''].filter(Boolean).join(' · ');
 }catch{return ''}
}
// A same-origin child gets a capability bound to its live Document, never a postMessage receiver.
if(owner!=='shell'){
 // A preview can wrap the console. Stop at the first origin boundary.
 try{
  for(let w=parent;w!==self;w=w.parent){
   if(w.MissyAlerts?.connect){
    window.MissyAlerts=w.MissyAlerts.connect(document,owner);return;
   }
   if(w===w.parent)break;
  }
 }catch{}
}
const sources=new Map(),records=[],active=new Map(),rank='EWCA';
let detailRefresh=()=>{},serial=0,paint=()=>{},refresh=()=>{},view='',picked=null,filter='',category='',history=false,query='',sort='priority',timer=0,onlyNew=false,onlySeen=false;
const severities=new Set(),severityShown=r=>!severities.size||severities.has(r.level);
// Alarm settings decide what announces itself, never what is recorded or counted.
// Emergency ignores both. Session only, so no later session starts muted.
// Three scopes: everything, a category, one monitored series (the id suffix, such
// as B-H9). An alert announces only if every scope that covers it allows it.
const categoriesOff=new Set(),categoryFloor=new Map(),seriesOff=new Set(),seriesFloor=new Map(),series=new Map();let floor='A';
const seriesOf=r=>r.id.split('/')[1]||'';
// Chart catalogue, when a workspace sends one. Optional: without it the series
// seen this session are all there is.
const catalogue=new Map();let catalogueRevision=0;
function takeCatalogue(list){
 if(!Array.isArray(list))return;
 const next=new Map(),known=Object.values(categories),word=/^[a-z]{1,20}$/;
 for(const e of list.slice(0,200)){
  if(!e||typeof e.code!=='string'||!/^[A-Za-z0-9-]{1,14}$/.test(e.code)||typeof e.title!=='string'||!e.title.trim()||typeof e.group!=='string'||!word.test(e.group)||!known.includes(e.category))continue;
  next.set(e.code,{code:e.code,title:e.title.trim().slice(0,160),group:e.group,category:e.category,inst:Array.isArray(e.inst)?e.inst.filter(x=>typeof x==='string'&&/^[A-Z]{1,4}$/.test(x)).slice(0,8):[]});
 }
 if(!next.size||JSON.stringify([...next])===JSON.stringify([...catalogue]))return;
 // A dropped chart keeps its setting, and so keeps a row.
 for(const [code,e] of catalogue)if(!next.has(code)&&(seriesOff.has(code)||seriesFloor.has(code)))series.set(code,{category:e.category,name:e.title});
 catalogue.clear();for(const [code,e] of next)catalogue.set(code,e);
 catalogueRevision++;
}
const chartsOf=c=>{
 const listed=[...catalogue.values()].filter(e=>e.category===c);
 const extra=[...series].filter(([code,v])=>v.category===c&&!catalogue.has(code)).sort((a,b)=>a[0].localeCompare(b[0])).map(([code,v])=>({code,title:v.name,group:listed.length?'other':''}));
 return [...listed,...extra];
};
const titled=w=>w[0].toUpperCase()+w.slice(1);
// Moved chart rules and the instruments of the loaded runs, asked of the live
// analysis document. A moved rule is not a muted alarm: it changes what is flagged.
let movedRules=new Map(),rulesKnown=false,loaded=new Set();
function readProducer(){
 const rules=new Map(),on=new Set();let gotRules=false,gotRuns=false;
 for(const source of sources.values()){
  if(source.mod!=='AN'||!live(source.d))continue;
  try{const list=source.d.defaultView.ccNonDefault?.();
   if(Array.isArray(list)){gotRules=true;for(const e of list.slice(0,200))
    if(e&&typeof e.code==='string'&&/^[A-Za-z0-9-]{1,14}$/.test(e.code)&&Array.isArray(e.changes)&&e.changes.length)
     rules.set(e.code,e.changes.slice(0,12).map(x=>String(x).slice(0,200)))}
  }catch{}
  try{const list=source.d.defaultView.ccInstruments?.();
   if(Array.isArray(list)){gotRuns=true;for(const e of list)if(/^[A-Z]{1,4}$/.test(e?.platform))on.add(e.platform)}
  }catch{}
 }
 // With no live producer the last answer stands.
 if(gotRules){movedRules=rules;rulesKnown=true}
 if(gotRuns)loaded=on;
}
const quiet=r=>{
 if(r.level==='E')return '';
 const key=seriesOf(r);
 if(categoriesOff.has(r.category)||seriesOff.has(key))return 'off';
 return [floor,categoryFloor.get(r.category),seriesFloor.get(key)].some(f=>f&&rank.indexOf(r.level)>rank.indexOf(f))?'quiet':'';
};
// Every change to an alarm setting, so a log can place a record before or after it.
const settingChanges=[];
const logSetting=(scope,from,to)=>{if(from!==to)settingChanges.push({at:Date.now(),scope,from,to})};
const changedAt=scope=>settingChanges.findLast(c=>c.scope===scope)?.at;
// MISSY suppresses annunciation only; nothing here stops monitoring or recording.
function suppressedBy(r){
 if(r.level==='E')return '';
 const key=seriesOf(r),under=f=>f&&rank.indexOf(r.level)>rank.indexOf(f);
 return [categoriesOff.has(r.category)&&'category:'+r.category,seriesOff.has(key)&&'chart:'+key,under(floor)&&'sensitivity:everything',
  under(categoryFloor.get(r.category))&&'sensitivity:category:'+r.category,under(seriesFloor.get(key))&&'sensitivity:chart:'+key].filter(Boolean).join(', ');
}
function audit(){
 const many=(n,one,more)=>n&&n+' '+(n===1?one:more);
 const off=[many(categoriesOff.size,'category','categories'),many(seriesOff.size,'chart','charts')].filter(Boolean).join(', ');
 const floors=many((floor==='A'?0:1)+categoryFloor.size+seriesFloor.size,'sensitivity floor','sensitivity floors');
 return [off&&'Suppressed: '+off,floors&&floors+(off?'':' raised')].filter(Boolean).join(' · ');
}
let enabled=false,playing=null,mutedUntil=0,blocked=false,rearm=0;
try{enabled=localStorage.getItem('missy.alert.audio')==='on'}catch{}
function stop(){if(playing){playing.pause();playing=null}}
function audio(on){
 enabled=on;stop();cancelRepeat();blocked=false;
 try{localStorage.setItem('missy.alert.audio',on?'on':'off')}catch{}
 window.dispatchEvent(new CustomEvent('missy-audio',{detail:on}));paint();
}
// Repeat until acknowledged: Warning and Emergency without limit, Caution three
// times (a recorded deviation, see ALERTS.md). Advisory is silent. Only the
// highest level still owed is replayed, GAP after the previous clip ended.
const GAP=4000,CAUTION_REPEATS=3;
const owed=()=>[...active.values()].filter(r=>!r.ack&&!quiet(r)&&r.source.state!=='Offline'&&live(r.source.d)&&
  (r.level==='E'||r.level==='W'||r.level==='C'&&(r.repeats||0)<CAUTION_REPEATS)).sort((a,b)=>rank.indexOf(a.level)-rank.indexOf(b.level));
function cancelRepeat(){clearTimeout(rearm);rearm=0}
function repeatLater(){
 if(rearm||playing||!enabled||Date.now()<mutedUntil||!owed().length)return;
 rearm=setTimeout(()=>{rearm=0;const next=owed()[0];if(next)tone(next.level,false,true)},GAP);
}
function tone(level,preview=false,repeat=false){
 if(level==='A'||(!preview&&!enabled)||Date.now()<mutedUntil)return;
 if(playing&&!playing.ended&&playing.dataset.preview!=='yes'&&
    (preview||rank.indexOf(playing.dataset.level)<=rank.indexOf(level)))return;
 // A clip for the highest level owed replaces any wait that is running.
 if(!preview&&rank.indexOf(level)<=rank.indexOf(owed()[0]?.level||level))cancelRepeat();
 stop();const clip=playing=new Audio(new URL('MISSY-'+levels[level]+'.wav',base));
 const covered=repeat&&level==='C'?owed().filter(r=>r.level==='C'):[];
 clip.dataset.level=level;clip.dataset.preview=preview?'yes':'no';clip.onended=()=>{if(playing===clip){playing=null;for(const r of covered)r.repeats=(r.repeats||0)+1;repeatLater();refresh()}};clip.onerror=()=>{if(playing===clip){playing=null;blocked=true;refresh()}};
 clip.volume=.28;
 clip.missyPlayResult=clip.play().then(()=>{blocked=false;refresh();return true}).catch(()=>{
   if(playing===clip){playing=null;blocked=true;refresh()}
   return false;
 });
 return clip;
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
  for(const record of records)if(record.source===old){if(!record.end){record.end=Date.now();record.endedBy='source-disconnected';active.delete(old.id+'/'+record.id)}record.inspect=record.check=null;record.lines=[];delete record.profileAtSignal;record.source={state:'Offline',d:{}}}
 }
 // Repeated registration by the same live document must not strand a feed.
 const existing=sources.get(d);
 if(existing?.mod===mod&&existing.api)return existing.api;
 let nextEvidence=0;
 // Count a recurrence only after a source-reported clear, never after a
 // recheck, changed count, replaced revision or disconnected workspace.
 const occurrences=new Map();
 const source={d,mod,state:'Starting',id:++serial};sources.set(d,source);
 function set(id,condition,data={},inspect=null,check=null,revision=0,evidence=[]){
  const family=mod==='AN'&&/^AN-(130|230)\/[A-Za-z0-9-]{1,14}$/.test(id)?id.split('/')[1]:'';
  const baseId=family?id.split('/')[0]:id;
  if(!live(d)||sources.get(d)!==source||!definitions[baseId]||!id.startsWith(mod+'-')||typeof condition!=='boolean')return;
  const facts=Object.entries(data).filter(([k,v])=>/^[a-z]{1,18}$/.test(k)&&Number.isSafeInteger(v)&&v>=0).sort(([a],[b])=>a.localeCompare(b));
  // Detail stays in this live document. History and JSON keep counts only.
  const lines=Array.isArray(evidence)?evidence.map(e=>({
    label:String(e.label??'').slice(0,200),detail:String(e.detail??'').slice(0,550),
    signature:JSON.stringify([String(e.label??''),String(e.detail??''),e.evidenceKey??null,typeof e.chart==='function']),
    chart:typeof e.chart==='function'?e.chart:null,open:typeof e.open==='function'?e.open:null
  })):[];
  const key=source.id+'/'+id,prior=active.get(key),stamp=Date.now();
  // Keep the original line number for export, but bind decisions to a
  // session ID. Never reuse IDs across changed, removed or ambiguous lines.
  if(lines.some(l=>l.chart)){
    const old=new Map(),seen=new Set();
    if(prior?.revision===revision)for(const e of prior.lines)if(e.chart)
      old.set(e.identity,old.has(e.identity)?null:e.evidenceId);
    for(const e of lines)if(e.chart){
      e.identity=e.signature;
      if(seen.has(e.identity))old.delete(e.identity);
      seen.add(e.identity);
    }
    for(const e of lines)if(e.chart)e.evidenceId=old.get(e.identity)??++nextEvidence;
  }
  const finish=by=>{prior.end=stamp;prior.endedBy=by;prior.inspect=prior.check=null;prior.lines=[];delete prior.profileAtSignal;active.delete(key)};
  if(!condition){
   if(prior){finish('condition-cleared');if(!active.size)stop();paint()}
   return;
  }
  // Acknowledgment covers the observed evidence, not just its aggregate count.
  // Match a multiset so order changes and callback replacement stay idempotent.
  const sameEvidence=()=>{
   if(lines.length!==prior.lines.length)return false;
   if(lines.every((e,i)=>e.signature===prior.lines[i].signature))return true;
   const pending=new Map();
   for(const e of prior.lines)pending.set(e.signature,(pending.get(e.signature)||0)+1);
   for(const e of lines){
    const count=pending.get(e.signature);
    if(!count)return false;
    pending.set(e.signature,count-1);
   }
   return true;
  };
  const change=!prior?null:prior.revision!==revision?'revision':
    JSON.stringify(facts)!==JSON.stringify(prior.facts)?'counts':!sameEvidence()?'evidence':null;
  if(prior&&!change){
   const changed=prior.lines.length!==lines.length||lines.some((e,i)=>e.label!==prior.lines[i].label||e.detail!==prior.lines[i].detail||!!e.open!==!!prior.lines[i].open||e.evidenceId!==prior.lines[i].evidenceId);
   if(family){readProducer();prior.rules=movedRules.get(family)}
   prior.seen=stamp;prior.lines=lines;prior.inspect=inspect;prior.check=check;
   if(changed){detailRefresh();paint()}else refresh();
   return;
  }
  if(prior)finish('superseded');
  const [level,baseTitle,impact,...steps]=definitions[baseId];
  const title=family?family+' · '+baseTitle:baseTitle;
  const tier=baseId.endsWith('-001')||baseId==='AN-116'?'Check incomplete':'Alert only';
  const previous=occurrences.get(id);
  const event=prior?previous:{first:previous?.first??stamp,recurrences:previous?previous.recurrences+1:0};
  occurrences.set(id,event);
  const row={n:++serial,id,source,mod,revision,level,event,title,tier,
    sourceSession:source.id,evidenceLines:lines.length,change,supersedes:prior?.n??null,category:categories[baseId]||"Workspace health",impact,steps,facts,lines,start:stamp,seen:stamp,done:new Set(),inspect,check};
  // Series are learnt from the alerts themselves, so a new chart needs no table.
  if(profileRules.has(baseId))row.profileAtSignal=profileAtSignal(d);
  if(family){readProducer();row.rules=movedRules.get(family)}
  if(family)series.set(family,{category:row.category,name:lines[0]?.label.split(' · ')[1]||baseTitle});
  active.set(key,row);records.unshift(row);
  if(records.length>250){const index=records.findLastIndex(r=>r.end);if(index>=0)records.splice(index,1)}
  if(!quiet(row))tone(level);paint();
 }
 const ready=()=>{if(source.state!=='Ready'){source.state='Ready';set(mod+'-001',false);paint()}};
 const fail=()=>{source.state='Unavailable';set(mod+'-001',true);paint()};
 d.defaultView.addEventListener('pagehide',event=>{
  readProducer();
  source.state='Offline';
  if(!event.persisted){
   sources.delete(d);
   for(const record of records)if(record.source===source){
    if(!record.end){record.end=Date.now();record.endedBy='source-disconnected';active.delete(source.id+'/'+record.id)}
    record.lines=[];delete record.profileAtSignal;record.check=record.inspect=null;record.source={state:'Offline',d:{}};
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
 function charts(list){
  if(mod!=='AN'||!live(d)||sources.get(d)!==source)return;
  const before=catalogueRevision;takeCatalogue(list);
  if(catalogueRevision!==before)paint();
 }
 source.api=Object.freeze({set,ready,fail,coverage,charts});refresh();return source.api;
}
window.MissyAlerts=Object.freeze({connect,audio,refreshFeed:()=>refresh(),view:k=>{if(view!==k){view=k;filter='';category='';query='';history=false;picked=null;severities.clear();onlyNew=false;onlySeen=false}},...(owner==='shell'?{}:connect(document,owner))});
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
   stop();cancelRepeat();mutedUntil=Date.now()<mutedUntil?0:Date.now()+120000;clearTimeout(timer);timer=setTimeout(refresh,120010);refresh();
 }),sound=btn('',()=>audio(!enabled));
 const contrast=btn('Display',()=>{host.dataset.mode=dlg.dataset.mode=({normal:'glare',glare:'dim',dim:'normal'})[dlg.dataset.mode];refresh()});
 host.dataset.mode=dlg.dataset.mode='normal';
 const backWheel=btn('‹ Back to wheel',()=>returnToWheel(),'primary back');
 header.append(backWheel,heading,summary,close);
 const auditButton=btn('',()=>openSettings(),'audit');auditButton.hidden=true;header.insertBefore(auditButton,close);
 const tabs=node('div',null,'tabs');
 const tabsList=[['','All'],...Object.entries(names)].map(([key,title])=>{
  const b=btn(title,()=>{filter=key;paint()});tabs.append(b);return [key,b];
 });
 const find=node('input');find.type='search';find.placeholder='Search by category, rule, chart or ID';find.setAttribute('aria-label','Search alerts');find.oninput=()=>{query=find.value;paint()};
 const order=node('select');order.setAttribute('aria-label','Order alerts');
 for(const [v,t] of [['priority','Severity & category'],['time','Newest'],['module','Workspace']])order.add(new Option(t,v));
 order.onchange=()=>{sort=order.value;paint()};
 // Provenance for the log: only what differs from "everything announces".
 const alarmSettings=()=>Object.fromEntries(Object.entries({floor:floor==='A'?null:floor,categoriesOff:[...categoriesOff],categoryFloors:Object.fromEntries(categoryFloor),seriesOff:[...seriesOff],seriesFloors:Object.fromEntries(seriesFloor)}).filter(([,v])=>v&&Object.keys(v).length));
 const download=btn('Save log',()=>{
  readProducer();
  const data=records.map(r=>({sequence:r.n,sourceSession:r.sourceSession,evidenceLines:r.evidenceLines,supersedes:r.supersedes,change:r.change,code:r.id,state:r.end?'ended':'active',tier:r.tier,level:r.level,workspace:names[r.mod],category:r.category,title:r.title,counts:Object.fromEntries(r.facts),first:r.start,last:r.seen,firstInSource:r.event.first,recurrences:r.event.recurrences,acknowledged:r.ack||null,ended:r.end||null,checked:[...r.done].map(i=>i+1),endedBy:r.endedBy||null,...(r.end&&!r.ack&&'WE'.includes(r.level)?{unacknowledgedAtEnd:true}:{}),...(quiet(r)?{annunciation:{state:'suppressed',scope:suppressedBy(r)}}:{}),...(r.rules?{chartRule:r.rules}:{}),...(r.assessments?{assessments:r.assessments.map(({line,evidenceId,decision,at})=>({line,evidenceId,decision,at}))}:{})}));
  const link=node('a');link.download='MISSY-alerts.json';link.href=URL.createObjectURL(new Blob([JSON.stringify({version:2,oi:build.oi,writer:'Shared alerts',vi:build.vi,timeUnit:'Unix milliseconds',alarmSettings:alarmSettings(),alarmSettingChanges:settingChanges,chartRules:rulesKnown?[...movedRules].map(([code,changes])=>({code,changes})):null,records:data},null,2)],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 });
 const log=btn('',()=>{history=!history;picked=null;paint()});
 const testSound=node('select');testSound.setAttribute('aria-label','Preview alert sound');
 testSound.add(new Option('Test sound',''));
 for(const k of ['C','W','E'])testSound.add(new Option(levels[k]+' tone',k));
 testSound.onchange=()=>{if(testSound.value)tone(testSound.value,true);testSound.value=''};
 const unseen=btn('Unseen only',()=>{onlyNew=!onlyNew;onlySeen=false;paint()});
 const seenOnly=btn('Acknowledged',()=>{onlySeen=!onlySeen;onlyNew=false;paint()});
 const reset=btn('Reset filters',()=>{filter=category=find.value=query='';severities.clear();onlyNew=false;onlySeen=false;sort=order.value='priority';history=false;paint()});
 controls.append(log,find,unseen,seenOnly,order,reset,sound,testSound,mute,contrast,download);
 const grid=node('div',null,'grid'),list=node('div',null,'list'),detail=node('section'),footer=node('div',null,'foot');
 detailRefresh=()=>{detail.dataset.record=''};
 list.setAttribute('aria-label','Alert queue');list.setAttribute('role','group');
 const ackFeedback=node('span',null,'ack-feedback');
 ackFeedback.setAttribute('role','status');
 header.append(ackFeedback);
 grid.append(list,detail);dlg.append(header,tabs,controls,grid,footer);
 const viewer=node('section',null,'chart-review');
 viewer.hidden=true;viewer.setAttribute('aria-label','Chart evidence');
 dlg.append(viewer);
 let chartSession=null;

 // Opening view: a three-ring wheel in the language of the navigation menu.
 // Workspace, then category, then alert. Pages: wheel, category (one list),
 // alert (the detail card alone), list (every alert, with the control bar) and
 // hub (advanced settings: alarm categories and sensitivity).
 let page='wheel',ws='AN',cat='',drawn='',since=0,group=null,chartPage=0;
 const svgNode=(type,attrs={})=>{const el=document.createElementNS('http://www.w3.org/2000/svg',type);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el};
 const wheel=node('div',null,'alert-wheel'),dial=svgNode('svg',{viewBox:'-180 -180 360 360','aria-label':'Three-ring alert wheel'});
 const rings={module:svgNode('g',{role:'group','aria-label':'Workspaces'}),topic:svgNode('g',{role:'group','aria-label':'Alert categories'}),destination:svgNode('g',{role:'group','aria-label':'Alerts in category'})};
 const hub=svgNode('g',{class:'wheel-hub',tabindex:'0',role:'button','aria-label':'Advanced settings: alarm on or off and sensitivity, per category and per chart'});
 const hubText=svgNode('text',{class:'hub','text-anchor':'middle','aria-hidden':'true'});
 for(const [i,word] of ['Advanced','settings'].entries()){const t=svgNode('tspan',{x:0,y:i?9:-1});t.textContent=word;hubText.append(t)}
 hub.append(svgNode('circle',{r:38}),hubText);
 const guide='Workspace, category, alert. Arrow keys move within a ring; Tab changes ring; Enter selects.',hint=node('p',guide,'wheel-hint');
 hint.setAttribute('role','status');
 const ruleNote=node('p',null,'rule-note');ruleNote.setAttribute('role','status');
 dial.append(rings.module,rings.topic,rings.destination,hub);wheel.append(dial,ruleNote,hint);
 const radii={module:[42,79],topic:[82,125],destination:[128,176]},MAX_OUTER=24;
 const categoryOrder=[...new Set(Object.values(categories)),'Workspace health'];
 header.after(wheel);
 const settings=node('section',null,'alarm-settings');settings.hidden=true;settings.setAttribute('aria-label','Advanced settings');
 const choices=(title,cls)=>{const g=node('div',null,cls);g.setAttribute('role','group');g.setAttribute('aria-label',title);settings.append(node('h3',title),g);return g};
 settings.append(node('p','These settings choose what announces itself: the sound, the header alarm border and the "new" jump. Alerts that are off or quiet are still recorded, counted, kept in History and written by Save log. This session only.','note'));
 const changed=()=>{
  if(playing?.dataset.preview==='no'&&![...active.values()].some(e=>!e.ack&&e.level===playing.dataset.level&&!quiet(e)))stop();
  paint();
 };
 const standing=node('div',null,'suppressed-now');settings.append(standing);
 function drawStanding(){
  const chart=code=>code+(catalogue.get(code)||series.get(code)?' · '+(catalogue.get(code)?.title||series.get(code).name):'');
  const floorName=f=>sensitivity.find(x=>x[0]===f)[1];
  const found=[...(floor==='A'?[]:[['Everything, '+floorName(floor),'sensitivity:everything']]),
   ...[...categoriesOff].map(c=>[c,'category:'+c]),...[...categoryFloor].map(([c,f])=>[c+', '+floorName(f),'sensitivity:category:'+c]),
   ...[...seriesOff].map(c=>[chart(c),'chart:'+c]),...[...seriesFloor].map(([c,f])=>[chart(c)+', '+floorName(f),'sensitivity:chart:'+c])];
  standing.hidden=!found.length;standing.replaceChildren();
  if(!found.length)return;
  const items=node('ul');
  for(const [label,scope] of found)items.append(node('li',label+' · since '+time(changedAt(scope))));
  standing.append(node('h3','Suppressed now'),items);
 }
 const floorGroup=choices('Alarm sensitivity, everything','floor-choices');
 const sensitivity=[['A','All levels'],['C','Caution and above'],['W','Warning and above']];
 const floorButtons=sensitivity.map(([k,t])=>{const b=btn(t,()=>{logSetting('sensitivity:everything',floor,k);floor=k;changed()});floorGroup.append(b);return [k,b]});
 settings.append(node('p','Warning and above is the highest setting. An Emergency always announces and cannot be switched off here. Where settings overlap, the stricter one applies.','note'));
 // One row per category, with a row under it for each monitored series seen this
 // session. A setting is kept, and its row stays, while the series raises nothing.
 const categoryGroup=choices('Alarm categories and charts','category-choices'),settingRows=new Map();
 function settingRow(label,off,floors,key,cls){
  const scope=(off===categoriesOff?'category:':'chart:')+key;
  const line=node('div',null,cls),name=node('strong',label),count=node('span',null,'setting-count');
  const toggle=btn('',()=>{const was=off.has(key);was?off.delete(key):off.add(key);logSetting(scope,was?'suppressed':'on',was?'on':'suppressed');changed()});
  const select=node('select');select.setAttribute('aria-label',label+', alarm sensitivity');
  for(const [k,t] of sensitivity)select.add(new Option(t,k));
  select.onchange=()=>{logSetting('sensitivity:'+scope,floors.get(key)||'A',select.value);select.value==='A'?floors.delete(key):floors.set(key,select.value);changed()};
  const rule=node('span',null,'rule-text');
  line.append(name,count,toggle,select,rule);
  return {line,update(rows,changes){
   rule.hidden=!changes;rule.textContent=changes?'Changed rule: '+changes.join('; '):'';
   const on=!off.has(key);
   toggle.textContent=on?'Alarm on':'Alarm off';toggle.setAttribute('aria-pressed',String(on));toggle.setAttribute('aria-label',label+', alarm '+(on?'on':'off'));
   select.value=floors.get(key)||'A';
   count.textContent=rows.length+' active'+(rows.some(quiet)?' · '+rows.filter(quiet).length+' not announcing':'');
  }};
 }
 const categoryBlocks=new Map(categoryOrder.map(c=>{
  const block=node('div',null,'category-block'),row=settingRow(c,categoriesOff,categoryFloor,c,'setting-row');
  block.append(row.line);categoryGroup.append(block);return [c,{block,row}];
 }));
 const groupBoxes=new Map(),openGroups=new Map();let built='';
 function groupBox(c,bucket,rows){
  const id=c+'/'+bucket.key,codes=bucket.entries.map(e=>e.code);let box=groupBoxes.get(id);
  if(!box){
   const element=node('details',null,bucket.secondary?'chart-group secondary':'chart-group'),summary=node('summary');element.append(summary);
   element.open=openGroups.get(id)??(rows.some(r=>codes.includes(seriesOf(r)))||codes.some(x=>seriesOff.has(x)||seriesFloor.has(x)||movedRules.has(x)));
   element.ontoggle=()=>openGroups.set(id,element.open);
   categoryBlocks.get(c).block.append(element);box={element,summary};groupBoxes.set(id,box);
  }
  const firing=rows.filter(r=>codes.includes(seriesOf(r))).length,off=codes.filter(x=>seriesOff.has(x)).length,changed=codes.filter(x=>movedRules.has(x)).length;
  box.summary.textContent=bucket.title+' · '+codes.length+' chart'+(codes.length===1?'':'s')+(bucket.secondary?' · cannot fire on the loaded data':' · '+firing+' active')+(off?' · '+off+' suppressed':'')+(changed?' · '+changed+' rule changed':'');
  return box.element;
 }
 function drawSettings(){
  drawStanding();
  for(const [k,b] of floorButtons)b.setAttribute('aria-pressed',String(k===floor));
  const rows=ordered(),plan=categoryOrder.map(c=>[c,bucketsOf(c),chartsOf(c).filter(e=>!e.group)]);
  const shape=catalogueRevision+JSON.stringify(plan.map(([c,b])=>[c,b.map(x=>[x.key,x.entries.map(e=>e.code)])]));
  if(built!==shape){
   for(const {line} of settingRows.values())line.remove();
   for(const {element} of groupBoxes.values())element.remove();
   settingRows.clear();groupBoxes.clear();built=shape;
  }
  for(const [c,buckets,loose] of plan){
   const {row,block}=categoryBlocks.get(c);
   row.update(rows.filter(r=>r.category===c));
   const changed=chartsOf(c).filter(e=>movedRules.has(e.code)).length;
   if(changed)row.line.querySelector('.setting-count').textContent+=' · '+changed+' rule changed';
   for(const [box,entries] of [[block,loose],...buckets.map(b=>[groupBox(c,b,rows),b.entries])])for(const e of entries){
    let chart=settingRows.get(e.code);
    if(!chart){chart=settingRow(e.code+' · '+e.title,seriesOff,seriesFloor,e.code,'setting-row series-row');settingRows.set(e.code,chart);box.append(chart.line)}
    const mine=rows.filter(r=>seriesOf(r)===e.code),moved=movedRules.get(e.code);
    chart.line.classList.toggle('firing',!!mine.length);chart.line.classList.toggle('changed',!!moved);chart.update(mine,moved);
   }
  }
 }
 wheel.after(settings);
 const allAlerts=btn('All alerts',()=>{},'all');header.insertBefore(allAlerts,close);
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
 const arcRoom=(count,[inner,outer])=>2*Math.min(1.16,Math.PI/count-.043)*((inner+outer)/2-6)*.94;
 // The severity in words when it fits the arc at full number size, else its letter.
 function spell(prefix,level,count){
  const full=prefix+levels[level];measure.font='600 100px monospace';
  return measure.measureText(full).width/100*5.4+.5*full.length<=arcRoom(count,radii.destination)?full:prefix+level;
 }
 // The list badge's shapes, upright, near the inner edge: A circle, C square,
 // W octagon, E double-bordered square.
 function glyph(level,i,count,inner){
  const a=(i+.5)*2*Math.PI/count-Math.PI/2,s=3.2,x=(inner+3.6)*Math.cos(a)-s/2,y=(inner+3.6)*Math.sin(a)-s/2;
  const box=(inset,cls)=>svgNode('rect',{class:cls,x:x+inset,y:y+inset,width:s-2*inset,height:s-2*inset});
  let shape;
  if(level==='A')shape=svgNode('circle',{class:'glyph',cx:x+s/2,cy:y+s/2,r:s/2});
  else if(level==='C'){shape=box(0,'glyph');shape.setAttribute('rx',s*.09)}
  else if(level==='W')shape=svgNode('polygon',{class:'glyph',points:[[.25,0],[.75,0],[1,.25],[1,.75],[.75,1],[.25,1],[0,.75],[0,.25]].map(([u,v])=>(x+u*s)+','+(y+v*s)).join(' ')});
  else{shape=svgNode('g');shape.append(box(.25,'glyph-line'),box(1.1,'glyph-line'))}
  shape.setAttribute('data-glyph',level);return shape;
 }
 // Curved sector lettering; long names wrap to two lines, then shrink.
 function arcText(g,key,i,count,[inner,outer],label,number,size){
  const a=(i+.5)*2*Math.PI/count-Math.PI/2,dir=Math.sin(a)>1e-6?-1:1,half=Math.min(1.16,Math.PI/count-.043);
  const radius=(inner+outer)/2,available=arcRoom(count,[inner,outer]);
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
   const text=svgNode('text',{'aria-hidden':'true','text-anchor':'middle',style:'font-size:'+(counting?Math.min(5.4,(available/v.length-.5)/.6):font)+'px'});
   if(counting)text.setAttribute('class','number');
   const path=svgNode('textPath',{href:'#'+id,startOffset:'50%'});path.textContent=v;text.append(path);g.append(text);
  });
 }
 function ring(role,items){
  const group=rings[role],tabStop=Math.max(0,items.findIndex(it=>it.selected));
  group.replaceChildren(...items.map((it,i)=>{
   const g=svgNode('g',{class:'sector '+role,role:'button',tabindex:i===tabStop?'0':'-1','aria-label':it.name});
   g.dataset.key=it.key;g.dataset.level=it.level;
   if(it.state)g.dataset.state=it.state;
   if(it.nav)g.dataset.nav='';
   if(it.secondary)g.dataset.secondary='';
   if(it.inert)g.setAttribute('aria-disabled','true');
   if(role!=='destination'&&!it.nav)g.setAttribute('aria-pressed',String(!!it.selected));
   g.append(svgNode('path',{class:'face',d:annulus(i,items.length,...radii[role])}));
   if(it.rule){g.dataset.rule='';g.append(svgNode('path',{class:'rule-band',d:annulus(i,items.length,radii[role][1]-5,radii[role][1]-2.4)}))}
   if(it.level)g.append(glyph(it.level,i,items.length,radii[role][0]));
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
 const grouped=c=>ws==='AN'&&[...catalogue.values()].some(e=>e.category===c);
 const shownRows=()=>ordered().filter(severityShown);
 const chartOff=(c,code)=>categoriesOff.has(c)||seriesOff.has(code);
 const stateOf=(mine,allOff)=>mine.some(r=>r.level==='E')?'':allOff||mine.length&&mine.every(r=>quiet(r)==='off')?'off':mine.length&&mine.every(quiet)?'quiet':'';
 const stateWords=s=>s==='off'?', annunciation suppressed':s?', below alarm sensitivity':'';
 const canFire=(e,firing)=>!loaded.size||!e.inst?.length||firing.has(e.code)||e.inst.some(x=>loaded.has(x));
 function bucketsOf(c){
  const list=chartsOf(c),firing=new Set(ordered().map(seriesOf)),sign=e=>(e.inst||[]).join('+'),out=[];
  const by=(items,f)=>items.reduce((m,e)=>m.set(f(e),[...(m.get(f(e))||[]),e]),new Map());
  for(const [g,all] of by(list.filter(e=>e.group),e=>e.group)){
   const mine=all.filter(e=>canFire(e,firing)),parts=by(mine,sign);
   if(mine.length>MAX_OUTER&&parts.size>1)for(const [sig,entries] of parts)out.push({key:g+'|'+sig,title:titled(g)+' '+sig,entries});
   else if(mine.length)out.push({key:g,title:titled(g),entries:mine});
  }
  for(const [sig,entries] of by(list.filter(e=>e.group&&!canFire(e,firing)),sign))out.push({key:'!'+sig,title:sig+' only',entries,secondary:true});
  return out;
 }
 function enterGroups(c){selectCategory(c,shownRows());group='@active';chartPage=0;drawn='';drawWheel();sector('topic','@active')?.focus({preventScroll:true})}
 function leaveGroups(){group=null;drawn='';drawWheel();sector('topic',cat)?.focus({preventScroll:true})}
 function selectGroup(key){
  if(group===key)return;
  group=key;chartPage=0;
  for(const g of rings.topic.children)g.setAttribute('aria-pressed',String(g.dataset.key===key));
  drawOuter(shownRows());
 }
 function drawGroups(rows){
  const inCat=rows.filter(r=>r.mod===ws&&r.category===cat);
  const items=[{key:'@back',level:'',nav:true,size:6.2,label:'Categories',number:'‹ back',name:'Back to alert categories',action:leaveGroups},
   {key:'@active',level:highest(inCat),state:stateOf(inCat,categoriesOff.has(cat)),size:6.6,label:'Active',number:printed(inCat),selected:group==='@active',inert:!inCat.length,
    name:'All active '+cat+' alerts, '+spoken(inCat)+(inCat.length?'. Open the list':''),preview:()=>selectGroup('@active'),action:()=>openCategory(cat)}];
  for(const bucket of bucketsOf(cat)){
   const {key:g,title,secondary}=bucket,codes=bucket.entries.map(e=>e.code),mine=inCat.filter(r=>codes.includes(seriesOf(r)));
   const state=stateOf(mine,codes.every(code=>chartOff(cat,code))),changed=codes.filter(code=>movedRules.has(code)).length;
   items.push({key:g,level:highest(mine),state,secondary,rule:!!changed,size:6.6,label:title,number:(changed?'RULE · ':'')+(state?state.toUpperCase()+' · ':'')+(secondary?codes.length+' charts':printed(mine)),selected:group===g,
    name:title+', '+codes.length+' charts'+(secondary?', cannot fire on the loaded data':', '+spoken(mine))+stateWords(state)+(changed?', '+changed+' with a changed rule':''),preview:()=>selectGroup(g),
    action:()=>{selectGroup(g);rings.destination.querySelector('[tabindex="0"]')?.focus({preventScroll:true})}});
  }
  ring('topic',items);
 }
 // A chart with nothing active: present, never mistaken for a clean default one.
 function idleChart(e,rows,size,order,secondary){
  const hidden=ordered().some(r=>r.mod===ws&&seriesOf(r)===e.code),state=chartOff(cat,e.code)?'off':'',moved=movedRules.get(e.code);
  return {key:'chart:'+e.code,order,level:'',state,size,secondary,rule:!!moved,inert:true,label:e.code,number:(moved?'RULE · ':'')+(state?'OFF · ':'')+(hidden?'hidden':'0'),
   name:e.code+', '+e.title+(hidden?', alert hidden by the severity filter':', no active alert')+stateWords(state)+(secondary?', cannot fire on the loaded data':'')+(moved?', changed rule: '+moved.join('; '):'')};
 }
 // Every chart of one bucket: firing first, then changed rules, then catalogue order.
 function drawCharts(rows){
  const bucket=bucketsOf(cat).find(b=>b.key===group),items=[];
  if(!bucket)return;
  for(const e of bucket.entries){
   const mine=rows.filter(r=>r.mod===ws&&seriesOf(r)===e.code),moved=movedRules.has(e.code);
   for(const r of mine){const state=quiet(r);items.push({key:String(r.n),order:rank.indexOf(r.level),level:r.level,state,rule:moved,label:e.code,prefix:(moved?'RULE · ':'')+(state?state.toUpperCase()+' · ':''),
     name:e.code+', '+e.title+', '+levels[r.level]+', '+r.id+(r.ack?', acknowledged':', new')+stateWords(state)+(moved?', changed rule: '+movedRules.get(e.code).join('; '):''),action:()=>reveal(r)})}
   if(!mine.length)items.push(idleChart(e,rows,0,rank.length+(moved?0:1),bucket.secondary));
  }
  items.sort((a,b)=>a.order-b.order);
  const size=items.length>12?5:6.4,per=items.length>MAX_OUTER?MAX_OUTER-1:MAX_OUTER,pages=Math.max(1,Math.ceil(items.length/per));
  chartPage%=pages;
  const shown=items.slice(chartPage*per,(chartPage+1)*per).map(it=>({...it,size}));
  if(pages>1){
   const rest=items.length-(chartPage+1)*per,hidden=items.slice((chartPage+1)*per),top=highest(hidden);
   shown.push({key:'more',level:'',nav:true,size,label:rest>0?'+'+rest:'First',number:top?hidden.filter(x=>x.level===top).length+' '+top:rest>0?'more':'page',name:rest>0?rest+' more '+bucket.title+' charts of '+items.length+(top?', with '+spoken(hidden.filter(x=>x.level)):'')+'. Show them':'Back to the first '+bucket.title+' charts',
    action:()=>{chartPage++;drawOuter(shownRows());sector('destination','more')?.focus({preventScroll:true})}});
  }
  for(const it of shown)if(it.prefix!==undefined)it.number=spell(it.prefix,it.level,shown.length);
  ring('destination',shown);
 }
 function openCategory(key){
  showPage('category');history=false;filter=ws;category=key;query=find.value='';picked=null;paint();
  list.scrollTop=0;(list.querySelector('[aria-pressed=true]')||backWheel).focus();
 }
 function drawOuter(rows){
  if(group&&group!=='@active'){drawCharts(rows);return}
  const inCat=rows.filter(r=>r.mod===ws&&r.category===cat);
  const shown=inCat.length>MAX_OUTER?inCat.slice(0,MAX_OUTER-1):inCat;
  const size=shown.length>12?5:6.4;
  const items=shown.map(r=>{
   const series=r.id.split('/')[1];
   const state=quiet(r);
   const moved=series&&movedRules.has(series);
   return {key:String(r.n),level:r.level,state,rule:!!moved,size,label:series||r.id,prefix:(moved?'RULE · ':'')+(state?state.toUpperCase()+' · ':''),
    name:(moved?'Changed rule. ':'')+r.title+', '+levels[r.level]+', '+r.id+(r.ack?', acknowledged':', new')+stateWords(state),
    action:()=>reveal(r)};
  });
  if(shown.length<inCat.length){
   const rest=inCat.slice(shown.length),top=highest(rest);
   items.push({key:'more',level:top,size,label:'+'+rest.length,number:rest.filter(r=>r.level===top).length+' '+top,name:rest.length+' more alerts in '+cat+' of '+inCat.length+', '+spoken(rest)+'. Open the list',action:()=>openCategory(cat)});
  }
  if(ws==='AN')for(const e of chartsOf(cat))
   if(movedRules.has(e.code)&&items.length<MAX_OUTER&&!ordered().some(r=>r.category===cat&&seriesOf(r)===e.code&&severityShown(r)))items.push(idleChart(e,rows,size,0,false));
  if(!items.length)items.push({key:'none',level:'',size:6.4,label:'No alerts',number:'0',inert:true,name:(cat||'Category')+', no alerts'});
  for(const it of items)if(it.prefix!==undefined)it.number=spell(it.prefix,it.level,items.length);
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
  cat=top?.category||ws==='AN'&&movedRules.size&&'Control charts'||categoriesOf(ws)[0];
 }
 function drawWheel(){
  const all=ordered(),rows=all.filter(severityShown),hidden=all.length-rows.length;
  hint.textContent=severities.size?'Showing '+[...rank].filter(l=>severities.has(l)).map(l=>levels[l]).join(' and ')+' only. '+hidden+' other active '+(hidden===1?'alert is':'alerts are')+' hidden.':guide;
  if(group)hint.textContent=(severities.size?hint.textContent+' ':'')+cat+' by group. Escape returns to the categories.';
  const moved=[...movedRules];ruleNote.hidden=!moved.length;
  ruleNote.textContent=moved.length?'Changed chart rule on '+moved.length+' chart'+(moved.length>1?'s':'')+': '+moved.slice(0,3).map(([code,changes])=>code+' ('+changes.join('; ')+')').join(', ')+(moved.length>3?' and '+(moved.length-3)+' more':'')+'. Flags are computed with it, even where nothing is raised.':'';
  const signature=ws+'|'+JSON.stringify([moved,[...loaded]])+[...severities].sort().join('')+'|'+JSON.stringify([group,chartPage,catalogueRevision,floor,...[categoriesOff,categoryFloor,seriesOff,seriesFloor].map(x=>[...x])])+'|'+rows.map(r=>[r.n,r.level,r.ack?1:0,r.mod,r.category,r.title].join(':')).join(';');
  if(signature===drawn)return;
  drawn=signature;
  const at=wheel.contains(root.activeElement)&&root.activeElement.closest('.sector');
  const held=at&&[at.classList[1],at.dataset.key];
  // A severity filter must not leave the outer ring on a category it has emptied.
  if(group&&!grouped(cat))group=null;
  if(group&&group!=='@active'&&!bucketsOf(cat).some(b=>b.key===group))group='@active';
  const emptied=!group&&severities.size&&!rows.some(r=>r.mod===ws&&r.category===cat)&&rows.some(r=>r.mod===ws);
  if(!categoriesOf(ws).includes(cat)||emptied)chooseDefault(rows);
  ring('module',Object.entries(names).map(([m,title])=>{
   const mine=rows.filter(r=>r.mod===m);
   const changed=m==='AN'&&movedRules.size;
   return {key:m,rule:!!changed,level:highest(mine),size:6.5,label:title,number:(changed?'RULE · ':'')+printed(mine),selected:m===ws,name:title+', '+spoken(mine)+(changed?', '+movedRules.size+' charts with a changed rule':''),
    action:()=>{ws=m;group=null;chooseDefault(ordered().filter(severityShown));drawn='';drawWheel();sector('module',m)?.focus()}};
  }));
  rings.topic.setAttribute('aria-label',group?'Chart groups':'Alert categories');
  if(group)drawGroups(rows);
  else ring('topic',categoriesOf(ws).map(c=>{
   const mine=rows.filter(r=>r.mod===ws&&r.category===c);
   // Off (or wholly below the floor) still shows its count; it must not look empty.
   const state=stateOf(mine,categoriesOff.has(c)),opens=grouped(c);
   const changed=ws==='AN'?chartsOf(c).filter(e=>movedRules.has(e.code)).length:0;
   return {key:c,level:highest(mine),state,size:6.6,label:c,number:(changed?'RULE · ':'')+(state?state.toUpperCase()+' · ':'')+printed(mine),rule:!!changed,selected:c===cat,inert:!mine.length&&!opens,name:c+', '+spoken(mine)+stateWords(state)+(changed?', '+changed+' with a changed rule':'')+(opens?'. Open chart groups':''),
    preview:()=>selectCategory(c,ordered().filter(severityShown)),action:()=>{if(opens)enterGroups(c);else{selectCategory(c,shownRows());openCategory(c)}}};
  }));
  drawOuter(rows);
  if(held)(sector(held[0],held[1])||rings[held[0]].querySelector('[tabindex="0"]'))?.focus({preventScroll:true});
 }
 function focusWheel(){const c=sector('topic',group||cat);(c&&!c.hasAttribute('aria-disabled')?c:sector('module',ws))?.focus({preventScroll:true})}
 function showPage(next){
  page=next;
  dlg.classList.toggle('wheeling',page==='wheel');dlg.dataset.page=page;
  wheel.hidden=page!=='wheel';backWheel.hidden=page==='wheel';settings.hidden=page!=='hub';allAlerts.hidden=page!=='wheel';
  if(page==='wheel'){history=false;filter=category=query=find.value='';severities.clear();onlyNew=false;onlySeen=false;drawn=''}
 }
 function returnToWheel(){
  const from=page,shown=page==='alert'&&picked;
  showPage('wheel');paint();
  const at=shown&&sector('destination',String(shown.n));
  if(at)at.focus({preventScroll:true});
  else if(from==='hub')hub.focus();
  else if(from==='list')allAlerts.focus();
  else focusWheel();
 }
 const openSettings=()=>{showPage('hub');paint();floorButtons[0][1].focus()};
 allAlerts.onclick=()=>{showPage('list');history=false;filter=category='';picked=null;paint();log.focus()};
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
   const profile=model.profile?model.profile+(model.profileVersion?' v'+model.profileVersion:''):'';
   const meta=node('p',[instrument,protocol||'All protocols',profile,line.detail].filter(Boolean).join('  ·  '),'chart-meta');
   const tools=node('div',null,'chart-tools'),select=node('select');
   select.setAttribute('aria-label','Compare with chart');
   select.add(new Option('Single chart',''));
   for(let i=1;i<library.length;i++){
     const a=library[i];select.add(new Option((a.alarm?'Flagged  ·  ':'')+a.label,String(i)));
   }
   const subtitle=node('div',null,'chart-caption'),stage=node('div',null,'chart-stage');
   const inspector=node('div',null,'linked-inspector'),results=node('div',null,'chart-pairs'),status=node('div',null,'chart-status');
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
   viewer.append(meta,decision,status,node('div','Accept confirms the alert is relevant. Reject disputes it. Neither changes the signal, acknowledgment or SOP result. Notes stay in this session.','chart-caption'),tools,subtitle,inspector,stage,results);
   const fmt=v=>Number.isFinite(v)?String(+v.toPrecision(6)):'—';
   // Time and labels are presentation fields. Link only an unambiguous run
   // identity with a known, matching protocol, even for coincident dates.
   function compatible(p,q){
     const protocol=String(p.protocol||'').trim();
     return protocol&&protocol!=='(protocol not decoded)'&&p.protocol===q.protocol;
   }
   // The cursor belongs to this evidence viewer only. Never carry a selection
   // across events or infer identity from array order, labels or timestamps.
   let anchor=null,pinned=false;
   function inspectRuns(charts,linked){
     const entries=[],lookup=new Map();
     charts.forEach((chart,axis)=>{
       for(const point of chart.series){
         if(lookup.has(point))continue;
         const pair=[];
         pair[axis]=point;
         const peer=linked.get(point);
         if(peer){pair[1-axis]=peer;lookup.set(peer,entries.length)}
         lookup.set(point,entries.length);
         entries.push({name:point.name,pair,axis});
       }
     });
     if(!entries.length){anchor=null;pinned=false;return;}
     const pick=node('select'),prev=btn('‹ Previous',()=>choose(pick.selectedIndex-1)),next=btn('Next ›',()=>choose(pick.selectedIndex+1));
     pick.setAttribute('aria-label','Inspect run');
     for(const [i,{name,pair,axis}] of entries.entries()){
       const suffix=charts.length===2&&!pair[1-axis]?' · '+charts[axis].item.code+' only':'';
       pick.add(new Option((i+1)+' · '+name+suffix,String(i)));
     }
     pick.onchange=()=>choose(pick.selectedIndex);
     const lock=btn('Pin run',()=>{pinned=!pinned;reflectPin()});
     const hint=node('span',null,'chart-caption');
     function reflectPin(){
       lock.textContent=pinned?'Unpin run':'Pin run';
       lock.setAttribute('aria-pressed',String(pinned));
       hint.textContent=pinned?'Pinned · click or use arrows to move':'Hover to inspect · click to pin';
     }
     inspector.append(node('strong','Inspect run'),prev,pick,next,lock,hint);
     reflectPin();
     const views=charts.map(chart=>{
       const reading=node('div',null,'run-reading');
       reading.setAttribute('aria-live','polite');
       chart.card.querySelector('h3').after(reading);
       const follow=(p,click)=>{
         if(click){pinned=true;reflectPin()}
         if(click||!pinned)choose(lookup.get(p),!click);
       };
       const step=key=>{
         const i=pick.selectedIndex;
         if(key==='Enter'||key===' '){lock.click();return}
         choose(key==='Home'?0:key==='End'?entries.length-1:i+(['ArrowRight','ArrowUp'].includes(key)?1:-1));
       };
       const markers=[cursor(chart,follow,step,false)];
       if(chart.spread)markers.push(cursor(chart,follow,step,true));
       return (p,hover)=>{
         reading.setAttribute('aria-live',hover?'off':'polite');
         reading.replaceChildren();
         for(const mark of markers)mark(p);
         if(!p){reading.append(node('span','No matching reading · check run ID, protocol and coverage.'));return}
         const two=chart.type==='cusum'&&Number.isFinite(p.other);
         const unit=two?'σ':chart.item.unit||'';
         const plotted=two?fmt(p.value)+' / '+fmt(p.other):fmt(p.value);
         reading.append(node('strong',p.name+' · '+plotted+' '+unit));
         const limits=[];
         if(Number.isFinite(p.lcl))limits.push('Lower '+fmt(p.lcl));
         if(Number.isFinite(p.ucl))limits.push('Upper '+fmt(p.ucl));
         const side=Number.isFinite(p.lcl)&&(two?p.other:p.value)<p.lcl?'Below lower limit':
           Number.isFinite(p.ucl)&&p.value>p.ucl?'Above upper limit':'';
         const parts=[limits.length?limits.join(' · ')+' '+unit:'Control limits unavailable',side];
         if(Number.isFinite(p.raw)&&p.raw!==p.value)parts.push('Observation '+fmt(p.raw)+' '+(chart.item.unit||''));
         if(chart.spread)parts.push(Number.isFinite(p.spread)?'Spread '+fmt(p.spread)+' '+unit+
           (Number.isFinite(p.sUcl)?' · S upper '+fmt(p.sUcl)+' '+unit:''):'Spread unavailable');
         if(p.flags?.length)parts.push(p.flags.join(', '));
         reading.append(node('span',parts.filter(Boolean).join(' · ')));
       };
     });
     let current=-1;
     function choose(i,hover=false){
       if(!entries[i]||i===current)return;
       current=i;
       const {axis,pair}=entries[i];
       anchor={item:charts[axis].item,point:pair[axis]};
       pick.selectedIndex=i;
       prev.disabled=i===0;next.disabled=i===entries.length-1;
       views.forEach((write,k)=>write(pair[k],hover));
     }
     // Restore the exact plotted sample from the same immutable primary series.
     const retained=anchor&&entries.findIndex(({pair,axis})=>{
       const p=pair[axis],old=anchor.point;
       return charts[axis].item===anchor.item&&p.key===old.key&&p.protocol===old.protocol&&
         p.pointIndex===old.pointIndex&&Number.isInteger(p.pointIndex);
     });
     if(anchor&&retained<0&&pinned){
       pinned=false;reflectPin();hint.textContent='Pin unavailable · showing latest run';
     }
     choose(retained>=0&&retained!==null?retained:Math.max(0,charts[0].series.length-1));
     return point=>{choose(lookup.get(point));pinned=true;reflectPin();pick.focus();};
   }
   function cursor(chart,selectPoint,step,spread){
     // Read coordinates only. Keep the original SVG as an image for export
     // and never insert a source document into the live DOM.
     const noop=()=>{},img=chart.card.querySelectorAll('img')[spread?1:0];
     const count=spread?chart.spreadCount:chart.pointCount;
     if(!img||!count)return noop;
     const svg=new DOMParser().parseFromString(spread?chart.spread:chart.svg,'image/svg+xml').documentElement;
     const [,,width,height]=(svg.getAttribute('viewBox')||'').split(/\s+/).map(Number);
     const dots=[...svg.querySelectorAll('g[clip-path] > circle')];
     if(!(width>0&&height>0)||!(dots.length===count||chart.type==='cusum'&&dots.length===2*count))return noop;
     const marks=[];
     for(const point of chart.series){
       const i=spread?point.spreadIndex:point.pointIndex;
       if(spread&&!Number.isFinite(point.spread))continue;
       if(!Number.isInteger(i)||i<0||i>=count)return noop;
       for(let j=i;j<dots.length;j+=count){
         const x=Number(dots[j].getAttribute('cx'))/width,y=Number(dots[j].getAttribute('cy'))/height;
         if(Number.isFinite(x)&&Number.isFinite(y))marks.push({point,x,y});
       }
     }
     const frame=node('div',null,'plot-cursor'),guide=node('span',null,'cursor-guide');
     const halos=[node('span',null,'cursor-halo'),node('span',null,'cursor-halo')];
     frame.style.maxWidth=(58*width/height)+'dvh';
     img.replaceWith(frame);frame.append(img,guide,...halos);
     frame.tabIndex=0;
     frame.setAttribute('role','group');
     frame.setAttribute('aria-label',img.alt+' · Arrow keys inspect runs. Home and End jump. Enter pins or releases.');
     frame.onkeydown=ev=>{
       if(ev.altKey||ev.ctrlKey||ev.metaKey||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','Enter',' '].includes(ev.key))return;
       ev.preventDefault();ev.stopPropagation();
       if(!ev.repeat||ev.key.startsWith('Arrow'))step(ev.key);
     };
     frame.onpointermove=ev=>{
       if(!pinned&&!ev.buttons&&ev.pointerType!=='touch')pointAt(ev,false);
     };
     frame.onclick=ev=>pointAt(ev,true);
     function pointAt(ev,click){
       const rect=img.getBoundingClientRect();
       let nearest=null,best=Math.max(22,rect.width/70);
       for(const {point,x,y} of marks){
         const d=Math.hypot(rect.left+rect.width*x-ev.clientX,rect.top+rect.height*y-ev.clientY);
         if(d<best){nearest=point;best=d}
       }
       if(nearest)selectPoint(nearest,click);
     };
     return point=>{
       const matches=marks.filter(m=>m.point===point);
       guide.hidden=!matches.length;
       if(matches.length)guide.style.left=matches[0].x*100+'%';
       halos.forEach((halo,i)=>{
         const m=matches[i];halo.hidden=!m;
         if(m){halo.style.left=m.x*100+'%';halo.style.top=m.y*100+'%'}
       });
     };
   }

   function plot(item){
     const card=node('article'),data=item.read();
     card.append(node('h3',item.label));
     for(const svg of [data.svg,data.spread].filter(Boolean)){
       const img=node('img');img.alt=svg===data.svg?item.label:'Within-run spread';
       img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
       img.onerror=()=>img.replaceWith(node('p','Chart image unavailable.'));
       card.append(img);
       if(window.MissyPageExports){
         const spread=svg!==data.svg;
         const rows=data.series.flatMap((p,i)=>spread&&!Number.isFinite(p.spread)?[]:[[i+1,spread?p.spread:p.value,p.flags?.join(' / ')||'']]);
         window.MissyPageExports.bind(img,rows,['Observation',spread?'Within-run spread · '+item.label:item.label,'Flags']);
       }
     }
     if(data.type==='xbars')card.append(node('p','Correlation uses the mean. Flags include both mean and spread signals.','chart-caption'));
     if(!data.series.length)card.append(node('p','No eligible observations.'));
     stage.append(card);
     return {...data,item,card};
   }
   // Use the same pairs as the inspector, not another lookup by date or
   // display name. Run numbers refer to the current view only. Keep file
   // names, private labels, protocol text, notes and raw identity keys local.
   function savePairs(a,b,pairs,positions){
     if(!valid()){status.textContent='Source changed. Reopen this comparison before exporting.';return}
     const fields=['chart','channel','origin','observation','unit','value','secondary','lower','upper','spread','spread_upper','flags_count'];
     const rows=[['inspect_run','protocol_group',...fields.map(k=>'left_'+k),...fields.map(k=>'right_'+k)]];
     const groups=new Map();
     const number=x=>Number.isFinite(x)?x:'';
     // Origin may come from an imported history. Export only known categories.
     const origin=p=>['synthetic training','simulation','imported'].includes(p.origin)?p.origin:'unspecified';
     const side=(chart,p,index)=>[
       chart.item.code,chart.item.channel||'unspecified',origin(p),index,chart.type==='cusum'?'σ':chart.item.unit||'',
       number(p.value),number(p.other),number(p.lcl),number(p.ucl),
       chart.spread?number(p.spread):'',chart.spread?number(p.sUcl):'',p.flags.length
     ];
     for(const [p,q] of pairs){
       if(!groups.has(p.protocol))groups.set(p.protocol,groups.size+1);
       const i=positions[0].get(p),j=positions[1].get(q);
       rows.push([i,groups.get(p.protocol),...side(a,p,i),...side(b,q,j)]);
     }
     function cell(value){
       if(typeof value==='number')return String(value);
       const text=String(value).replace(/[\r\n\t]/g,' ');
       return '"'+(/^\s*[=+@-]/.test(text)?"'":'')+text.replace(/"/g,'""')+'"';
     }
     try{
       const csv=rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
       const link=node('a');
       link.download='MISSY-matched-runs.csv';
       link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
       setTimeout(()=>URL.revokeObjectURL(link.href),30000);
       link.click();
     }catch{status.textContent='CSV unavailable. Reopen the comparison and try again.'}
   }
   function compare(a,b,second){
     const indexOf=series=>{
       const map=new Map();
       // Count identities before filtering readings. A duplicate with no
       // usable value still makes a key ambiguous.
       for(const p of series)if(p.key)map.set(p.key,map.has(p.key)?null:p);
       return map;
     };
     const x=indexOf(a.series),y=indexOf(b.series),pairs=[];
     for(const [key,p] of x){
       const q=y.get(key);
       if(p&&q&&Number.isFinite(p.value)&&Number.isFinite(q.value)&&compatible(p,q))pairs.push([p,q]);
     }
     const linked=new Map();
     for(const [p,q] of pairs){linked.set(p,q);linked.set(q,p)}
     const locate=inspectRuns([a,b],linked);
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
     const positions=[a,b].map(chart=>new Map(chart.series.map((p,i)=>[p,i+1])));
     const save=btn('Matched runs (CSV)',()=>savePairs(a,b,pairs,positions));
     save.title='Run, protocol and variant numbers apply to this view only. Private names are omitted.';
     results.firstChild.after(save);
     const more=node('details'),table=node('table'),head=node('tr');
     more.append(node('summary','Inspect matched runs'));
     for(const s of ['Run',first.label,second.label])head.append(node('th',s));table.append(head);
     for(const [p,q] of pairs){
       const tr=node('tr'),cell=node('td');
       const show=btn(positions[0].get(p)+' · '+p.name,()=>locate(p));show.title='Pin this run on both charts';
       cell.append(show);tr.append(cell);
       for(const v of [p,q])tr.append(node('td',fmt(v.value)+(Number.isFinite(v.spread)?' · S '+fmt(v.spread):'')+(Number.isFinite(v.other)?' / '+fmt(v.other):'')+(v.flags.length?' · '+v.flags.join(', '):'')));
       table.append(tr);
     }
     more.append(table);results.append(more);
   }
   function draw(){
     inspector.replaceChildren();stage.replaceChildren();results.replaceChildren();
     const choice=library[select.value];
     stage.classList.toggle('paired',!!choice);
     subtitle.textContent=choice?.related||'';
     try{const a=plot(first);if(choice)compare(a,plot(choice),choice);else inspectRuns([a],new Map())}
     catch{inspector.replaceChildren();stage.replaceChildren(node('p','Chart unavailable. Return to Alerts and recheck the source.'))}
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
 const headerStyle=document.createElement('style');if(owner==='shell'){
  // Reserve the live width, including any muted and unacknowledged counts.
  headerStyle.textContent='body #evidence{padding-right:var(--alerts-space,185px)!important;min-height:max(48px,2.1vw)}@media(max-width:680px){body #evidence{padding-right:8px!important;padding-top:var(--alerts-height,50px)!important}}';
  document.head.append(headerStyle);
  if(window.ResizeObserver)new ResizeObserver(()=>{
   const box=chip.getBoundingClientRect();
   if(!box.width)return;
   const style=document.documentElement.style;
   style.setProperty('--alerts-space',Math.ceil(box.width+20)+'px');
   style.setProperty('--alerts-height',Math.ceil(box.height+6)+'px');
  }).observe(chip);
 }
 function openPanel(){
  if(dlg.open)return;
  const top=ordered()[0];
  ws=top?.mod||(names[owner]?owner:'AN');cat='';group=null;severities.clear();
  dlg.showModal();notifyVisibility();showPage('wheel');find.value=query;paint();focusWheel();
 }
 let restoring=true;
 dlg.onclose=()=>{if(playing?.dataset.preview==='yes')stop();notifyVisibility();mount();if(restoring)chip.focus({preventScroll:true});restoring=true};
 dlg.addEventListener('keydown',e=>{e.stopPropagation();if(e.key!=='Escape')return;e.preventDefault();
   if(page!=='wheel')returnToWheel();else if(group)leaveGroups();else dlg.close()});
 const badge=l=>node('span',l,'badge '+l);
// Preview uses the real badge and tone renderers without entering the findings store.
 const signalTest=node('dialog',null,'signal-test');
 // Cycle at keyboard boundaries, including the Alerts launcher inside Status.
 document.addEventListener('keydown',e=>{
  if(e.key!=='Tab'||e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey)return;
  const path=e.composedPath(),modal=path.find(el=>el instanceof HTMLDialogElement&&el.open);
  if(!modal||!(modal===dlg||modal===signalTest||modal.id==='system-status'))return;
  const targets=Array.from(modal.querySelectorAll('button,input,textarea,select,summary,a[href],[tabindex],#missy-alerts'),
    el=>el===host?root.querySelector('button.chip'):el)
   .filter(el=>el&&el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[inert]')&&
     el.getClientRects().length&&getComputedStyle(el).visibility==='visible');
  if(!targets.length)return;
  const at=targets.indexOf(path[0]);
  if(at<0||(e.shiftKey?at===0:at===targets.length-1)){
   e.preventDefault();targets[e.shiftKey?targets.length-1:0].focus();
  }
 },true);
 signalTest.setAttribute('aria-label','Test alert signals');
 const signalRows=node('div',null,'signal-list');
 const checkSignals=btn('Test signals',()=>{
   signalRows.replaceChildren();
   for(const level of rank)signalRows.append(signalRow(level));
   signalTest.showModal();
   inspectSignals();
 });
 const exitTest=btn('Back to alerts',()=>signalTest.close(),'primary');
 signalTest.append(node('h2','Test alert signals'),node('p','Preview only. No finding is created. Check each symbol and play the tones you want to hear.'),signalRows,
   node('p','Playback confirms browser output only. If you hear nothing, check your device volume and audio output.','note'),btn('Check display',inspectSignals),exitTest);
 root.append(signalTest);
 header.insertBefore(checkSignals,close);
 signalTest.addEventListener('close',()=>{
   if(playing?.dataset.preview==='yes')stop();
   repeatLater();
   if(dlg.open)checkSignals.focus();
 });
 function signalRow(level){
   const row=node('section',null,'signal-row');
   row.dataset.level=level;
   const mark=badge(level),status=node('span','Checking…','lamp-result');
   const title=node('strong',levels[level]),feedback=node('output','Not played');
   row.append(mark,title,status);
   if(level==='A')row.append(node('span','Silent by design'));
   else row.append(btn('Play '+levels[level].toLowerCase(),()=>testClip(level,feedback)),feedback);
   return row;
 }
 function inspectSignals(){
   for(const row of signalRows.children){
     const level=row.dataset.level,mark=row.querySelector('.badge');
     const ok=mark?.textContent===level && mark.getClientRects().length &&
       mark.clientWidth>0 && mark.clientHeight>0 && getComputedStyle(mark).visibility==='visible' &&
       getComputedStyle(mark).opacity!=='0' && getComputedStyle(mark).backgroundColor!=='rgba(0, 0, 0, 0)';
     row.querySelector('.lamp-result').textContent=ok?'Displayed':'Display failed';
   }
 }
 function testClip(level,out){
   if(Date.now()<mutedUntil){out.textContent='Silenced';return}
   if(playing&&!playing.ended){out.textContent='Audio busy';return}
   out.textContent='Starting…';
   const clip=tone(level,true);
   if(!clip){out.textContent='Unavailable';return}
   clip.addEventListener('playing',()=>out.textContent='Playing',{once:true});
   clip.addEventListener('ended',()=>out.textContent='Playback complete',{once:true});
   clip.addEventListener('pause',()=>{if(!clip.ended)out.textContent='Interrupted'},{once:true});
   clip.addEventListener('error',()=>out.textContent='Playback failed',{once:true});
   clip.missyPlayResult.then(ok=>{if(!ok)out.textContent='Playback failed'});
 }
 // Header counts are the severity filter. All off means every severity.
 // The numbers stay unfiltered so hidden alerts remain visible.
 const severityToggles=[...rank].map(l=>{
  const b=btn('',()=>{severities.has(l)?severities.delete(l):severities.add(l);paint()},'count'),n=node('b','0');
  b.dataset.level=l;b.title='Show '+levels[l]+' alerts';b.append(badge(l),n);summary.append(b);return [l,b,n];
 });

 const time=t=>new Date(t).toLocaleTimeString('en-GB');
 const endedText=r=>(r.endedBy==='condition-cleared'?'Cleared ':r.endedBy==='superseded'?'Updated ':'Disconnected ')+time(r.end);
 const priority=(a,b)=>rank.indexOf(a.level)-rank.indexOf(b.level)||a.category.localeCompare(b.category)||b.n-a.n;
 const ordered=()=>[...active.values()].filter(r=>r.source.state!=='Offline'&&live(r.source.d)).sort(priority);
 function reveal(row){
  leaveChart(false);
  history=false;filter=category='';query=find.value='';picked=row;since=serial;ws=row.mod;cat=row.category;
  if(group)group=!grouped(cat)?null:bucketsOf(cat).some(b=>b.key===group&&b.entries.some(e=>e.code===seriesOf(row)))?group:'@active';
  showPage('alert');detail.dataset.record='';paint();dlg.scrollTop=0;backWheel.focus({preventScroll:true});
 }
 refresh=()=>{
  const rows=ordered(),fresh=rows.filter(x=>!x.ack),topRow=rows[0];
  const online=[...sources.values()].filter(s=>live(s.d)&&s.state==='Ready');
  const current=online.some(s=>visible(s.d));
  const muted=Date.now()<mutedUntil;
  chip.classList.toggle('muted',muted);
  const calling=fresh.filter(r=>!quiet(r)),held=rows.filter(quiet).length;
  const msg=rows.length?rows.length+' · '+calling.length+' new'+(held?' · '+held+' quiet':''):current?'0 active':'No feed';
  // Urgent for as long as a tone can still be heard, so a sound has a visible cause.
  repeatLater();
  const severe=!!calling[0]&&'WE'.includes(calling[0].level),audible=enabled&&!muted&&owed().length>0||playing?.dataset.preview==='no';
  chip.classList.toggle('urgent',severe||audible);chip.dataset.tone=severe?calling[0].level:audible?'C':'';
  chip.replaceChildren(topRow?badge(topRow.level):node('i',null,current?'online':''),node('strong','Alerts'),node('span',msg+(muted?' · M':'')));
  const inhibited=audit();
  chip.setAttribute('aria-label','Alerts · '+msg+(topRow?' · '+topRow.title:'')+(inhibited?' · '+inhibited:''));
  chip.title=(topRow?names[topRow.mod]+' · '+topRow.title:'Open alert queue and check monitoring coverage')+(inhibited?' · '+inhibited:'');
  auditButton.hidden=!inhibited;auditButton.textContent=inhibited;
  if(!dlg.open)return;
  if(picked&&!picked.end&&detail.dataset.record===String(picked.n)){
   const when=detail.querySelector('.when');
   if(when)when.textContent=when.textContent.replace(/Last check .+$/,'Last check '+time(picked.seen));
  }
  const jump=summary.querySelector('.new');
  const restoreNew=jump&&root.activeElement===jump;
  for(const [l,b,n] of severityToggles){
   const count=rows.filter(r=>r.level===l).length;n.textContent=count;
   b.setAttribute('aria-pressed',String(severities.has(l)));
   b.setAttribute('aria-label',levels[l]+', '+count+' active, severity filter');
  }
  // A single open alert stays undisturbed; only a later arrival offers a jump.
  const waiting=page==='alert'?calling.filter(r=>r.n>since&&r!==picked):calling,urgent=waiting[0];
  if(urgent){
   if(jump && jump.dataset.record!==String(urgent.n))jump.remove();
   const action=(jump?.isConnected && jump)||btn('',()=>reveal(urgent),'new');
   action.dataset.record=String(urgent.n);
   action.onclick=()=>reveal(urgent);
   action.textContent=waiting.length+' new · '+urgent.id+' · '+Math.floor((Date.now()-urgent.start)/1000)+'s ↗';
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
 // Event objects, unlike a code or timestamp, never repeat across source revisions.
 // Keep text outside the log, producer messages, saved settings and backups.
 const ackNotes=new WeakMap(),openDrafts=new WeakSet();
 function acknowledgmentEditor(r){
  const box=node('details',null,'ack-editor'),summary=node('summary','Add acknowledgment note (optional)');
  const field=node('textarea'),help=node('div','This session only. Excluded from Save log.','ack-help');
  field.rows=2;field.maxLength=280;field.spellcheck=false;field.autocomplete='off';
  field.setAttribute('aria-label','Acknowledgment note');
  help.id='ack-help';field.setAttribute('aria-describedby',help.id);
  field.value=ackNotes.get(r)||'';
  const size=node('span');
  const count=()=>{size.textContent=field.value.length+' / '+field.maxLength};
  help.append(size);count();
  field.oninput=()=>{
   if(!r.end&&!r.ack)ackNotes.set(r,field.value);
   count();
  };
  field.onkeydown=e=>{
   if(e.key!=='Escape'||e.isComposing)return;
   e.stopPropagation();e.preventDefault();box.open=false;summary.focus();
  };
  box.open=openDrafts.has(r);
  box.ontoggle=()=>{
   if(!box.isConnected)return;
   if(box.open)openDrafts.add(r);else openDrafts.delete(r);
  };
  box.append(summary,field,help);
  return box;
 }
 function acknowledge(r){
  if(r.end||r.ack||!live(r.source.d)||r.source.state==='Offline'){paint();return}
  const note=ackNotes.get(r)?.trim();
  if(note)ackNotes.set(r,note);else ackNotes.delete(r);
  openDrafts.delete(r);
  r.ack=Date.now();cancelRepeat();
  if(playing?.dataset.level===r.level&&!ordered().some(e=>!e.ack&&e.level===r.level&&!quiet(e)))stop();
  paint();
  // Stay at the event after acknowledgment. An active filter may have removed it.
  const target=picked===r?detail.querySelector('.when'):list.querySelector('[aria-pressed=true]');
  (target||close).focus();
  ackFeedback.textContent='Event '+r.n+' acknowledged'+(note?' with note':'')+'.';
 }
 let revealLine=()=>{};
 function ruleDetail(r,facts){
  const key=r.id.split('/')[0];
  const [origin,condition,field,unit,operator='> 0']=alertRules[key]||[r.category,'Condition unavailable.'];
  const box=node('details',null,'rule-detail');
  box.append(node('summary','Rule · '+origin));
  const row=(label,text)=>{
   const line=node('p');
   line.append(node('strong',label),node('span',text));box.append(line);
  };
  row('Source',names[r.mod]+' · '+r.id+' · '+build.oi+' · Alerts VI '+build.vi);
  row('Condition',condition);
  if(field)row('Trigger',unit+' '+operator+' · Reported '+(facts[field]??'value unavailable'));
  else row('Trigger','Source status only');
  if(profileRules.has(key))row('SOP at signal',r.end?'Not retained in history':r.profileAtSignal||'Version unavailable');
  if(r.end)row('Evidence','History keeps counts only.');
  else if(!r.lines.some(e=>e.label||e.detail))row('Evidence','The source supplied no detail lines.');
  box.open=detail.dataset.ruleFor===String(r.n);
  box.ontoggle=()=>{if(box.isConnected)detail.dataset.ruleFor=box.open?String(r.n):''};
  return box;
 }
 function show(r){
  const hadFocus=detail.contains(root.activeElement);
  revealLine=()=>{};
  // Evidence can be reordered while typing. Reuse the live draft only for
  // this exact event. Its code alone can also identify a replacement.
  const editing=r&&!r.end&&!r.ack&&detail.dataset.shown===String(r.n)
    &&detail.querySelector('.ack-editor textarea:focus');
  const caret=editing&&[editing.selectionStart,editing.selectionEnd,editing.selectionDirection];
  if(detail.dataset.shown!==String(r?.n)){detail.scrollTop=0;detail.dataset.shown=String(r?.n)}
  detail.replaceChildren();
  if(!r){
   detail.append(node('h2',history?'No matching history':'No matching alerts'),node('p','Only connected workspaces report events. An empty queue does not certify a run or qualify equipment.'));
   if(hadFocus)close.focus();
   return;
  }
  const heading=node('div',null,'meta');heading.append(badge(r.level),node('strong',levels[r.level]+'  /  '+r.id),node('span',names[r.mod]));heading.append(node('b',r.tier,'tier'));
  if(r.rules)heading.append(node('b','Chart rule changed','tier'));
  if(quiet(r))heading.append(node('b','Annunciation suppressed - still recorded and counted'+(quiet(r)==='quiet'?' (below sensitivity)':''),'tier'));
  const state=r.end?endedText(r):!live(r.source.d)?'Source offline':r.ack?'Acknowledged '+time(r.ack):'Needs acknowledgment';
  detail.append(heading,node('h2',r.title),node('p',r.impact,'impact'),node('div',state+'   ·   First seen '+time(r.start)+'   ·   Last check '+time(r.seen),'when'));
  const timeline=node('div',null,'event-trace');
  timeline.append(node('span','First in source '+time(r.event.first)),
    node('span','Recurrences '+r.event.recurrences),node('span','Event '+r.n));
  if(r.end&&r.ack)timeline.append(node('span','Acknowledged '+time(r.ack)));
  if(r.rules?.length)timeline.append(node('span',r.rules.join(' · ')));
  if(r.endedBy==='source-disconnected')timeline.append(node('span','No clear received from source'));
  timeline.title='Recurrences count this code in the same workspace after a reported clear.';
  if(r.change)timeline.append(node('span',({revision:'New source revision',counts:'Counts changed',evidence:'Evidence changed'})[r.change]));
  detail.querySelector('.when').tabIndex=-1;
  detail.append(timeline);
  if(r.ack&&ackNotes.has(r)){
   const saved=node('div',null,'ack-saved');
   saved.append(node('strong','Acknowledgment note'),node('div',ackNotes.get(r)));
   detail.append(saved);
  }
  const related=records.filter(e=>e.sourceSession===r.sourceSession&&e.id===r.id);
  if(related.length>1){
   const trail=node('details',null,'event-history');
   const summary=node('summary','Code history · '+related.length);
   const entries=node('ol');
   for(const event of related){
    const line=node('li');
    if(event===r)line.setAttribute('aria-current','true');
    const status=event.end?endedText(event):'Active';
    const ack=event.ack?'Acknowledged '+time(event.ack):'Unacknowledged';
    line.append(node('strong','#'+event.n+' · '+time(event.start)),node('span',status),node('span',ack),
      node('span',event.evidenceLines+' evidence '+(event.evidenceLines===1?'line':'lines')));
    if(event.ack&&ackNotes.has(event))line.append(node('span',ackNotes.get(event),'ack-saved'));
    entries.append(line);
   }
   trail.append(summary,entries);
   trail.open=detail.dataset.historyFor===r.sourceSession+'/'+r.id;
   trail.ontoggle=()=>{if(trail.isConnected)detail.dataset.historyFor=trail.open?r.sourceSession+'/'+r.id:''};
   detail.append(trail);
  }
  const facts=node('div',null,'facts');
  for(const [name,v] of r.facts){if(['flaggedruns','chartedruns'].includes(name))continue;const box=node('div');box.append(node('b',v),node('span',({flaggedruns:'Flagged runs',chartedruns:'Observed runs',affected:'Affected runs',sopfail:'Failed SOP check',sopreview:'SOP review',unchecked:'No SOP decision',mismatches:'Mismatches',tested:'Checks performed',missing:'Missing points',timing:'Time checks',repeats:'Repeat rows',metadata:'Metadata checks'})[name]||name));facts.append(box)}
  const x=Object.fromEntries(r.facts);
  if(x.chartedruns&&x.flaggedruns!=null&&x.flaggedruns<=x.chartedruns){
   const ratio=node('div',null,'run-rate');
   ratio.append(node('b',x.flaggedruns+'/'+x.chartedruns),node('span','Flagged / observed'));
   facts.append(ratio);
  }
  detail.append(facts,ruleDetail(r,x));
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
   if(!r.ack){
    detail.append(editing?editing.closest('.ack-editor'):acknowledgmentEditor(r));
    actions.append(btn('Acknowledge',()=>acknowledge(r),'primary'));
   }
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
   if(editing){
    editing.focus({preventScroll:true});
    editing.setSelectionRange(...caret);
   }
  }
  if(hadFocus&&!detail.contains(root.activeElement))detail.querySelector('.when').focus();
 }
 paint=()=>{
  if(dlg.open)readProducer();
  // Follow the open alert when its source replaces the record (recheck, new counts).
  if(page==='alert'&&picked?.endedBy==='superseded'){const next=active.get(picked.source.id+'/'+picked.id);if(next){picked=next;since=Math.max(since,next.n)}}
  refresh();if(!dlg.open)return;
  if(chartSession&&(chartSession.r.end||!live(chartSession.r.source.d)||chartSession.r.lines[chartSession.index]?.evidenceId!==chartSession.line.evidenceId))leaveChart(false);
  if(page==='wheel')drawWheel();
  if(page==='hub'){heading.textContent='Alerts · Advanced settings';drawSettings();return}
  if(page==='alert'){
   if(!picked){returnToWheel();return}
   // An ended alert stays on screen as ended; another one never takes its place.
   const shown=picked.n+(picked.end?' ended':'');
   const keep=detail.contains(root.activeElement)&&detail.dataset.record===shown&&!(picked.ack&&detail.querySelector('.primary'));
   if(!keep){detail.dataset.record=shown;show(picked)}
   return;
  }
  heading.textContent=page==='category'?'Alerts · '+category:'Alerts';
  for(const [k,b] of tabsList)b.setAttribute('aria-pressed',String(k===filter));
  log.textContent=history?'Show active':'History';log.setAttribute('aria-pressed',String(history));
  unseen.setAttribute('aria-pressed',String(onlyNew));
  seenOnly.setAttribute('aria-pressed',String(onlySeen));
  const rows=(history?records:ordered()).filter(r=>severityShown(r)&&(!onlyNew||!r.ack)&&(!onlySeen||r.ack)&&(!filter||r.mod===filter)&&(!category||r.category===category)&&[r.title,r.id,r.category,names[r.mod],levels[r.level],...r.lines.flatMap(e=>[e.label,e.detail])].join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  if(history&&sort==='priority')rows.sort(priority);
  if(sort==='time')rows.sort((a,b)=>b.n-a.n);
  if(sort==='module')rows.sort((a,b)=>a.mod.localeCompare(b.mod));
  if(!history&&picked?.endedBy==='superseded')picked=active.get(picked.source.id+'/'+picked.id);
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
   const b=btn('',()=>{picked=row;paint();if(innerWidth<850){const title=detail.querySelector('h2');title.tabIndex=-1;title.focus();detail.scrollIntoView({block:'start'})}else list.querySelector('[aria-pressed=true]')?.focus()},'row');
   b.dataset.record=row.n;b.dataset.code=row.id;b.dataset.category=row.category;b.dataset.level=row.level;b.setAttribute('aria-pressed',String(picked===row));
   const line=node('span',null,'identity');
   line.append(node('span',row.id+'  ·  '+(row.end?endedText(row):row.ack?'Seen':'New')+'  ·  '+time(row.start)+(quiet(row)==='off'?'  ·  Suppressed':quiet(row)?'  ·  Quiet':'')));
   const chart=row.id.includes('/')?row.lines[0]?.label.split(' · ')[1]:'';
   b.append(badge(row.level),line,node('strong',chart||row.title));list.append(b);
  }
  list.scrollTop=last;if(focused)(list.querySelector('[data-record="'+focused+'"]')||list.querySelector('[aria-pressed=true]')||close).focus({preventScroll:true});
  if(!keep){detail.dataset.record=String(picked?.n);show(picked)}

 };
 list.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const rows=[...list.querySelectorAll('button.row')],next=rows[rows.indexOf(root.activeElement)+(e.key==='ArrowDown'?1:-1)];next?.click()}};
 refresh();setInterval(()=>{if(dlg.open||active.size||sources.size)refresh()},2000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

