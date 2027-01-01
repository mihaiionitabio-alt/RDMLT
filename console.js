'use strict';
// Story and workbench are separate documents. Share only compiled code,
// never a frame, its Wasm memory, imports, simulation state or pixels.
(()=>{
 if(!/^https?:$/.test(location.protocol)||!('integrity' in Request.prototype))return;
 const source=new URL('catrina/native-web.wasm',document.baseURI).href;
 let pending=null,pin='';
 window.missyCatrinaModule=(url,integrity)=>{
  if(url!==source||typeof integrity!=='string'||!/^sha256-[A-Za-z0-9+/]{43}=$/.test(integrity))return null;
  if(pending)return pin===integrity?pending:null;
  pin=integrity;
  pending=fetch(source,{priority:'high',integrity}).then(response=>{
   if(!response.ok)throw Error('CATRINA module HTTP '+response.status);
   if(WebAssembly.compileStreaming&&response.headers.get('Content-Type')==='application/wasm')
    return WebAssembly.compileStreaming(response);
   return response.arrayBuffer().then(bytes=>WebAssembly.compile(bytes));
  }).catch(()=>{pending=null;return null;});
  return pending;
 };
})();
(()=>{
const $=id=>document.getElementById(id);
const panelKey='missy.console.panel-layout.v1';
// Do not delay the first view for storage. A controlled tab can be online
// without having an installed copy, or an older worker can still own it.
let confirmedWorker=null;
function identifyShell(){
 confirmedWorker=null;
 const controller=navigator.serviceWorker?.controller;
 if(!controller||typeof MessageChannel==='undefined')return;
 const channel=new MessageChannel();
 const finish=()=>channel.port1.close();
 const timer=setTimeout(finish,5000);
 channel.port1.onmessage=event=>{
  clearTimeout(timer);finish();
  if(controller===navigator.serviceWorker.controller&&event.data==='p10as')confirmedWorker=controller;
 };
 try{controller.postMessage('missy-shell-build',[channel.port2])}
 catch{clearTimeout(timer);finish()}
}
if(location.protocol!=='file:'&&navigator.serviceWorker){
 navigator.serviceWorker.addEventListener('controllerchange',identifyShell);
 identifyShell();
}

function applyPanel(layout){
 const rotation=['0','90','180','270'].includes(layout?.turn)?layout.turn:'0';
 const reach=['left','right'].includes(layout?.reach)?layout.reach:'standard';
 document.documentElement.dataset.panelTurn=$('panel-turn').value=rotation;
 document.documentElement.dataset.panelReach=$('panel-reach').value=reach;
}
let savedPanel;
try{savedPanel=JSON.parse(localStorage.getItem(panelKey));}catch{}
applyPanel(savedPanel);
function savePanel(){
 const layout={turn:$('panel-turn').value,reach:$('panel-reach').value};
 applyPanel(layout);
 try{localStorage.setItem(panelKey,JSON.stringify(layout));}catch{}
}
$('panel-turn').onchange=$('panel-reach').onchange=savePanel;
$('panel-reset').onclick=()=>{applyPanel(null);savePanel();};
const chapterEvidence = Object.freeze({
 ch4:{route:'markers',path:'markers.html',title:'Curve markers',claim:'One curve can yield different cycle estimates.',origin:'Synthetic reference curve'},
 ch7:{route:'thermalEvidence',path:'thermal.html',title:'Thermal and optical faults',claim:'Drive limits and optical loss leave different evidence.',origin:'Simulated R2 instrument'},
 ch8:{route:'auditEvidence',path:'audit.html',title:'Rating history',claim:'A signed review records which ratings the coordinator received.',origin:'Synthetic review history'}
});
const routes={lc480:['Equipment qualification','lightcycler/LightCycler480_Instrument_QC_Verification_Improved.html'],catrina:['CATRINA','catrina/index.html?console-story'],r2:['R2 instrument','r2/index.html?console-host'],analysis:['MISSY analysis','investigations/console-sections.html'],labs:['Lab A vs Lab B','shared/lab-comparison/index.html'],pilot:['Curve review','curve-review/index.html'],library:['Workspaces','index.html?library'],'catrina-home':['CATRINA workbench','catrina/index.html?workbench']};
for(const entry of Object.values(chapterEvidence)){
 routes[entry.route]=[entry.title,'shared/chapter-evidence/'+entry.path];
}
function evidenceRoute(key){return Object.values(chapterEvidence).find(entry=>entry.route===key);}

const stack=[],frames=new Map(), locations=new Map();
let nextVisit=0,modeExcursion=false;
let molecularFocus=false,structureView=false,overviewPart=null,r2ComponentOpen=false;
let activeId='',reading=null,browsed='catrina',topic='All';
const modes=new Set(['command','console','assisted']);
let analysisPage='load',idleTimer=0,sceneProvenance=null;
function activateMode(id){
 $('mode-picker').close();
 if(!modeExcursion){
   saveDeparture(false);
   modeExcursion=true;
 }
 visit('analysis',id,false);
}
function revealControls(){
 clearTimeout(idleTimer);document.body.classList.remove('controls-idle');
 if(document.body.classList.contains('cinema') && !document.querySelector('dialog[open]'))
  idleTimer=setTimeout(()=>document.body.classList.add('controls-idle'),2500);
}
function escapeStory(){
 if(active==='lc480'){
   const doc=frames.get(active)?.contentDocument;
   const panel=doc?.querySelector('.qc-panel:not([hidden])');
   if(panel && panel.getClientRects().length){
     const close=panel.querySelector('button');
     if(close){close.click();return;}
   }
 }
 if(!$('camera-tools').hidden){$('camera-close').click();return;}
 if(examination.escape()){syncExamination();return;}
 if(inR2Page()){back();return;}
 if(document.body.classList.contains('controls-idle') && !document.querySelector('footer :focus-visible'))revealControls();
 else if(r2ComponentOpen||overviewPart||structureView||molecularFocus||modeExcursion||stack.length>1)back();
 else revealControls();
}
const modules=['analysis','lc480','catrina','r2'];
const moduleTitles={analysis:'MISSY',lc480:'MISSY IXO IQ',catrina:'MISSY CATRINA',r2:'MISSY R2 F90'};
const settingsHub=$('settings-hub');
settingsHub.onclick=()=>{browsed='settings';topic='All';drawMenu();settingsHub.focus();};
settingsHub.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();settingsHub.onclick();}};

const nick={lc480:'MISSY IXO IQ',catrina:'CATRINA',r2:'R2',analysis:'MISSY',settings:'Settings'};
// The menu freezes the ranking while open, preserving keyboard and pointer targets.
const r2TopicCounts=new Map();
try{
 const saved=JSON.parse(localStorage.getItem('missy.r2.topic.opens')||'{}');
 for(const {category} of window.MissyNativeDestinations.r2){
   if(Number.isSafeInteger(saved?.[category]) && saved[category]>0)r2TopicCounts.set(category,saved[category]);
 }
}catch{}
let menuTopicCounts=new Map();
function recordR2Open(id){
 const destination=window.MissyNativeDestinations.r2.find(item=>item.id===id);
 if(!destination)return;
 const key=destination.category;
 r2TopicCounts.set(key,Math.min(Number.MAX_SAFE_INTEGER,(r2TopicCounts.get(key)||0)+1));
 try{localStorage.setItem('missy.r2.topic.opens',JSON.stringify(Object.fromEntries(r2TopicCounts)));}catch{}
}
const sections=[
 ['load','Load files'],['sop','SOP'],['results','Results'],['panel','Control panel'],
 ['graphs','Graphs'],['review','Quality review'],['export','Open formats'],['integrity','File integrity']
].map(([id,label])=>({id,label}));
let soundEnabled=false,noticeTimer=0;
addEventListener('missy-audio',e=>{
 soundEnabled=e.detail;
 if($('wheel').open && browsed==='settings')drawMenu();
});
try{soundEnabled=localStorage.getItem('missy.alert.audio')==='on';}catch{}
const messageArea=$('footer-messages'), messageSlot=$('message-content'), messageButton=$('message-more');
function placeShellNotice(){
 const notice=$('shell-notice');
 // Modal content is the only accessible surface while a native dialog is open.
 const container=document.querySelector('dialog:modal') || messageSlot;
 if(notice.parentElement!==container)container.append(notice);
}
function expandMessage(expanded){
 messageButton.setAttribute('aria-expanded',String(expanded));
 const label=expanded?'Collapse message':'Read full message';
 messageButton.title=label;
 messageButton.setAttribute('aria-label',label);
 messageSlot.scrollTop=0;
 if(expanded)messageSlot.tabIndex=0;
 else messageSlot.removeAttribute('tabindex');
}
function syncMessages(){
 const notice=messageSlot.querySelector('#shell-notice:not([hidden])');
 const downloading=messageSlot.querySelector('.voice-download:not([hidden])');
 const voice=messageSlot.querySelector('.line.open');
 // Give microphone feedback its own turn, then restore the last workspace message.
 const source=downloading?'download':voice?'voice':notice?'notice':'idle';
 if(source!==messageArea.dataset.source){
  expandMessage(false);
  messageArea.dataset.source=source;
 }
 messageArea.dataset.level=source==='notice'?notice.dataset.level:source;
 messageButton.disabled=source==='idle';
}
messageButton.addEventListener('click',()=>expandMessage(messageButton.getAttribute('aria-expanded')!=='true'));
messageArea.addEventListener('keydown',e=>{
 if(e.key==='Escape' && messageButton.getAttribute('aria-expanded')==='true'){
  e.preventDefault();e.stopPropagation();expandMessage(false);messageButton.focus();
 }
},true);
new MutationObserver(syncMessages).observe(messageSlot,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','data-level']});
document.addEventListener('close',placeShellNotice,true);
function announce(level,message,action='',cause='',dismissOn=''){
 placeShellNotice();
 const notice=$('shell-notice');
 const prefix=level==='warning'?'Warning':level==='caution'?'Caution':'Advisory';
 notice.dataset.level=level;
 notice.dataset.dismissOn=dismissOn;
 notice.replaceChildren();
 for(const [part,value] of [['condition',prefix+' · '+message],['action',action],['cause',cause]]){
   if(!value)continue;
   const span=document.createElement('span');span.dataset.part=part;
   span.textContent=part==='cause'?' ('+value+')':(part==='action'?' ':'')+value;
   notice.append(span);
 }
 notice.hidden=false;
 notice.dataset.fresh='true';
 expandMessage(false);
 clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>{
   delete notice.dataset.fresh;
   if(notice.parentElement!==messageSlot)notice.hidden=true;
 },8000);
}
function toggleAlertAudio(){
 soundEnabled=!soundEnabled;try{localStorage.setItem('missy.alert.audio',soundEnabled?'on':'off');}catch{}
 window.MissyAlerts.audio(soundEnabled);drawMenu();
 if($('wheel').open)$('destinations').querySelector('[data-destination-id="alerts"]')?.focus();
 announce('advisory','Alert audio '+(soundEnabled?'enabled':'muted')+'.');
}
function openModal(id){
 const next=$(id);
 const notice=$('shell-notice');
 if(notice.dataset.dismissOn===id){clearTimeout(noticeTimer);notice.hidden=true;}
 for(const d of document.querySelectorAll('dialog[open]'))if(d!==next)d.close();
 if(!next.open)next.showModal();
 if(id!=='loading')sync();
}
document.addEventListener('close',e=>{
 if(e.target.matches('dialog:not(#loading):not(#wheel)')&&!document.querySelector('dialog[open]'))sync();
},true);
function entries(k){
 if(k==='lc480')return [{id:'lc480',label:'Equipment qualification'},
   {id:'lc-demo',label:'Load 4 IXO demos',action:()=>visit('lc480','lc-demo')}];
 if(k==='analysis')return sections.concat([...Array.from(modes,id=>({id,label:id[0].toUpperCase()+id.slice(1)+' mode',action:()=>activateMode(id)})),{id:'pilot',label:'Curve review'},{id:'labs',label:'Lab A vs Lab B'}]);
 if(k==='settings')return [{id:'source',label:'Data source',action:()=>openModal('source-picker')},{id:'alerts',label:'Alert audio '+(soundEnabled?'on':'off'),action:toggleAlertAudio},{id:'download-speed',label:'Download speed',action:downloadSettings},{id:'panel-layout',label:'Panel layout',action:()=>openModal('panel-layout')},{id:'full',label:'Fullscreen',action:full},{id:'startup-log',label:'Startup log',action:()=>openStartupLog()},{id:'run-bucket',label:'Run bucket ('+runPool.length+')',action:()=>{drawPool();openModal('run-bucket');}},{id:'library',label:'All workspaces'}];
 if(k==='catrina')return window.MissyNativeDestinations.catrina.concat([{id:'catrina-home',label:'CATRINA workbench',category:'Workbench',code:0}]);
 return window.MissyNativeDestinations[k];
}
function category(k,entry,index){
 if(k==='lc480')return 'Qualification';
 if(native(k))return entry.category;
 if(k==='analysis')return index<2?'Prepare':index<6?'Analyse':index<8?'Exchange':index<11?'Modes':'Study';
 return 'Display';
}
function groupOf(k){if(k==='catrina-home')return 'catrina';if(evidenceRoute(k))return 'catrina';return ['pilot','labs'].includes(k)?'analysis':k==='library'?'settings':k;}
function destinationName(k,id){return entries(groupOf(k))?.find(v=>v.id===id)?.label || routes[k]?.[0] || '';}
let detail=false,storyActivity=0;
function setDetail(on){detail=!!on;}
let delayPanel=0;
const bootDone=new Set(), bootRecords=[];
const warmOrder=['catrina-home','r2','analysis'];
const lowMemory=(navigator.deviceMemory||8)<=4;
// On a constrained link, preparing three documents nobody asked for costs far
// more than it saves: each is several MB and competes for bandwidth with the
// destination the visitor actually chose. Line ~736 loads a frame on demand,
// so deferring the warm-up delays nothing except work that may never be needed.
let linkVerdict=null;              // 'slow' | 'fast' | null when nothing is known yet
// Called with a rate measured from a document that really streamed over the
// wire. This is the only wholly trustworthy reading we ever get, so it wins.
function noteRate(kbps){ if(kbps>0) linkVerdict = kbps<60 ? 'slow' : 'fast'; }
function slowLink(){
 if(navigator.connection?.saveData)return true;
 if(linkVerdict) return linkVerdict==='slow';
 const c=navigator.connection||{};
 if(c.saveData===true||/^(slow-2g|2g)$/.test(c.effectiveType||'')) { linkVerdict='slow'; return true; }
 // Only bytes that actually crossed the wire say anything about the link.
 // Once a copy is installed, the shell comes from the HTTP cache and from the
 // worker's Cache Storage, so the page can finish in 1.4 s on a link carrying
 // 45 KB/s. Measuring the page load called that fast and then queued 40 MB of
 // modules over it, which is precisely backwards. deliveryType tells the two
 // apart: '' is the network, 'cache' and 'cache-storage' are not.
 const net=x=>!x.deliveryType && x.transferSize>0;
 const rs=performance.getEntriesByType('resource').filter(net);
 const n=performance.getEntriesByType('navigation')[0];
 let bytes=rs.reduce((a,x)=>a+(x.transferSize||x.encodedBodySize||0),0);
 let end=Math.max(0,...rs.map(x=>x.responseEnd));
 if(n&&net(n)){ bytes+=(n.transferSize||n.encodedBodySize||0); end=Math.max(end,n.responseEnd); }
 const starts=rs.map(x=>x.startTime); if(n&&net(n))starts.push(0);
 const ms=end-(starts.length?Math.min(...starts):0);
 // Enough real bytes to judge by. A short span is not a reason to withhold a
 // verdict: 120 KB arriving in under a tenth of a second IS the fast case.
 if(bytes>120000&&ms>20){
  linkVerdict=((bytes/1024)/(ms/1000))<60?'slow':'fast';
  return linkVerdict==='slow';
 }
 // Nothing has crossed the wire yet, so the link is unmeasured. Treat it as
 // slow and do not cache that: pre-warming 40 MB over a slow link costs far
 // more than loading one module on demand over a fast one, and the verdict is
 // revisited as soon as there is something real to measure.
 return true;
}
const deferred=()=>true; // Unselected workspaces remain on demand.
function refreshStartupBadges(){
 for(const k of warmOrder){
  const b=document.querySelector('[data-startup="'+k+'"]');
  const small=b&&b.querySelector('small');
  if(small&&!bootDone.has(k)&&small.textContent!=='Loading'&&small.textContent!=='Preparing')
    small.textContent=pauseWarmup?'Paused':deferred(k)?'On demand':'Queued';
 }
}
// This session's startup observations contain no imported names or measurements.
const workspaceNames = new Map([
 ['analysis','MISSY'],['lc480','MISSY IXO IQ'],['r2','MISSY R2 F90'],
 ['catrina','MISSY CATRINA · Story'],['catrina-home','MISSY CATRINA · Workbench']
]);
const startupEvents=[], lastShown=new Map();
const linkPreference='missy-limit-background:'+new URL('./',location.href).pathname;
let pauseWarmup=false;
try{pauseWarmup=localStorage.getItem(linkPreference)==='1'}catch{}
addEventListener('storage',e=>{
 if(e.key!==linkPreference)return;
 pauseWarmup=e.newValue==='1';if(pauseWarmup)endR2Stage();
 scheduleWarmup();if($('system-status').open)drawStatus();
});
function updateWorkspaceState(){
 const current=workspaceNames.get(active)||routes[active]?.[0];
 const state=current?workspaceStatus([active,current]).state:'';
 const button=$('system-open');
 if(button.dataset.state!==state){
   button.dataset.state=state;
   textIfChanged('workspace-state',state);
 }
}
function observed(k,stage) {
 queueMicrotask(updateWorkspaceState);
 if(!workspaceNames.has(k))return;
 const prev=startupEvents.at(-1);
 if(prev?.key===k && prev.stage===stage)return;
 if(stage==='View displayed')lastShown.set(k,new Date().toISOString());
 startupEvents.push({key:k,stage,at:new Date().toISOString()});
 if(startupEvents.length>30)startupEvents.shift();
 if($('system-status').open)queueMicrotask(drawStatus);
}
function workspaceStatus([key,name]){
 const f=frames.get(key),d=f?.dataset;
 let state='Not opened';
 if(d?.failure || (key==='lc480' && admission?.demoError))state='Failed';
 else if(f&&f===stagedR2)state='Preparing';
 else if(d?.ready)state=active===key && admission?'Opening view':'Ready';
 else if(d?.document)state=key==='analysis' && bootDone.has(key)?'Prepared':'Starting';
 else if(f)state='Loading';
 const confirmed=d?.ready?'Runtime ready':d?.document?'Document received':'No document';
 return {key,name,state,current:key===active,confirmed,lastDisplay:lastShown.get(key)||null};
}
// Count only this deployment's committed URLs. This is a presence check,
 // not a hash check. Do not copy filenames or imported data into status logs.
let storageState={state:'unchecked'}, storageRead=0;
async function readStorage(){
 const id=++storageRead;
 const field=$('system-storage');
 function show(state,message,counts={}){
   if(id!==storageRead)return;
   storageState={state,...counts};
   field.textContent=message;
   $('storage-card').dataset.storage=state;
 }
 if(location.protocol==='file:'){show('files','Running from extracted files.');return}
 if(!window.isSecureContext || !('caches' in window)){show('unavailable','Offline storage unavailable in this browser context.');return}
 try{
   const root=new URL('./',location.href);
   const names=await caches.keys();
   const key=part=>'missy-'+part+'-v162-p10as:'+root.pathname;
   let marker,pending=false;
   for(const kind of ['control','rescue']){
     if(!names.includes(key(kind)))continue;
     const store=await caches.open(key(kind));
     marker=await store.match(new URL('recovery/manifest.json',root));
     if(marker)break;
     pending=pending||!!await store.match(new URL('recovery/.pending',root));
   }
   if(!marker){
     const retained=names.includes(key('site'));
     show(pending?'pending':retained?'missing':'none',pending?'Incomplete offline copy':
       retained?'Check saved files':'Not installed');
     return;
   }
   const profile=marker.headers.get('X-Missy-Profile'), man=await marker.json();
   if(man.version!==statusSnapshot().build||!['runtime','complete'].includes(profile))throw Error();
   const paths=man.profiles[profile];
   const stored=names.includes(key('site'))?await (await caches.open(key('site'))).keys():[];
   const urls=new Set(stored.map(req=>req.url));
   const present=paths.filter(path=>urls.has(new URL(path,root).href)).length;
   const missing=paths.length-present;
   const count=profile==='complete'?'Complete':'Runtime';
   show(missing?'missing':'present',count+' · '+present+' / '+paths.length+' files present'+
     (missing?' · '+missing+' missing. Open Repair.':''),{profile,present,total:paths.length,missing});
 }catch{show('unavailable','Storage check unavailable. Open Install and repair.')}
}
function statusSnapshot(){
 return {build:'OI15.54-P10as',captured:new Date().toISOString(),browserOnline:navigator.onLine,
  storage:storageState,background:copyField.textContent,downloadKiBs:speeds,progress:$('transfer-detail').hidden?'':$('transfer-summary').textContent,preparationPaused:pauseWarmup,workspaces:Array.from(workspaceNames,workspaceStatus),
  recent:startupEvents.slice()};
}
function drawStatus(){
 const snapshot=statusSnapshot();
 $('system-view').textContent=$('view-id').textContent;

 const offline=location.protocol==='file:';
 $('open-recovery').hidden=offline;
 const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 $('copy-source').textContent=offline?'Open via the local launcher for offline installation.':
   (local?'This PC':'Website')+' · '+location.host+' → Browser storage';
 $('system-copy').textContent=snapshot.build;
 $('system-link').textContent=offline?'Local files':snapshot.browserOnline?'Browser online':'Browser offline';
 $('system-prepare').textContent=pauseWarmup?'Resume background loading':'Pause background loading';
 const rows=snapshot.workspaces.map(w=>{
  const row=document.createElement('li');
  row.dataset.workspace=w.key;row.dataset.state=w.state;
  if(w.current)row.setAttribute('aria-current','true');
  for(const [tag,text] of [['strong',w.name],['b',w.state],
    ['span',w.lastDisplay?new Date(w.lastDisplay).toLocaleTimeString():'']]){
   const el=document.createElement(tag);el.textContent=text;row.append(el);
  }
  return row;
 });
 $('system-list').replaceChildren(...rows);

}
$('system-status').addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  e.preventDefault();e.stopPropagation();
  if(!e.repeat)$('system-status').close();
 }
});
$('system-status').addEventListener('close',()=>{
 if(!document.querySelector('dialog[open]'))$('system-open').focus({preventScroll:true});
});
// Keep checkpoint bodies out of the system log and the status download.
const restoredHere=new Set();
function backupResult(text){
 const note=$('backup-result');note.hidden=false;note.textContent=text;
}
async function saveSimulation(key,label){
 try{
  const record=await MissyCheckpoint.exportRecord(key);
  const blob=new Blob([JSON.stringify(record)],{type:'application/json'});
  if(blob.size>32*1024*1024)throw Error('Backup exceeds the 32 MiB limit.');
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);
  link.download='MISSY-'+label+'-'+record.saved+'.json';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  backupResult(label+' download requested');
 }catch(e){backupResult('Could not export. '+e.message)}
}
$('restore-run').onclick=()=>$('restore-file').click();
$('restore-file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 $('restore-run').disabled=true;
 try{
  if(!file.size||file.size>32*1024*1024)throw Error('Choose a nonempty backup up to 32 MiB.');
  let data;
  try{data=JSON.parse(await file.text())}catch{throw Error('Cannot read this JSON backup.')}
  const key=data?.workspace;
  if(!['r2','catrina'].includes(key))throw Error('Choose an R2 or CATRINA simulation backup.');
  const label=key==='r2'?'R2':'CATRINA';
  if(!confirm('Restore your '+label+' backup in this browser? An existing simulation cannot be replaced.'))return;
  const engine=window.R2_FORTRAN_BUILD_INFO?.replaySha256 ?? window.R2_FORTRAN_BUILD_INFO?.generatedSha256;
  if(key==='r2'&&!engine)throw Error('R2 version unavailable. Check your installation.');
  await MissyCheckpoint.importRecord(key,data,engine);
  restoredHere.add(key);
  await showSavedSimulations();
  backupResult(label+' backup stored · reload to resume');
 }catch(err){backupResult('Restore failed. '+err.message)}
 finally{$('restore-run').disabled=false}
};
async function storageProtection(ask=false){
 const btn=$('protect-saves'),note=$('protection');
 btn.disabled=true;
 try{
  const store=navigator.storage;
  if(!store?.persisted)throw Error();
  const yes=ask?await store.persist():await store.persisted();
  btn.hidden=yes||!store.persist;
  note.textContent=yes?'Persistent storage':
   ask?'Request declined':'Standard storage';
 }catch{btn.hidden=true;note.textContent='Protection unknown'}
 finally{btn.disabled=false}
}
$('protect-saves').onclick=()=>storageProtection(true);
$('backup-tools').ontoggle=()=>{if($('backup-tools').open)storageProtection()};
let saveListRequest=0,refreshSaves;
async function showSavedSimulations(){
 const request=++saveListRequest,host=$('resume-panel'),choices=$('resume-choices');
 try{
  const saved=await MissyCheckpoint.list();
  if(request!==saveListRequest)return;
  host.hidden=!saved.length;
  const old=choices.querySelector('button:focus')?.dataset;
  const buttons=[];
  for(const entry of saved){
   const key=entry.workspace==='r2'?'r2':'catrina-home';
   const label=key==='r2'?'R2':'CATRINA';
   const button=document.createElement('button');button.type='button';
   button.dataset.openRun=key;
    const save=document.createElement('button');save.type='button';
    save.dataset.saveRun=entry.workspace;save.textContent='Save '+label+' backup';
    save.onclick=()=>saveSimulation(entry.workspace,label);
   const when=entry.unavailable?'Unavailable':new Date(entry.saved).toLocaleTimeString();
   button.textContent='Open '+label+' · '+when+(entry.recoveredPrevious?' · Previous save':'');
   save.disabled=!!entry.unavailable;
   button.onclick=()=>{
    $('system-status').close();
    if(active!==key)visit(key,locations.get(key)||(key==='r2'?'home':'catrina-home'));
    else frames.get(key)?.contentDocument?.querySelector('#simulation-resume button')?.focus();
   };
   if(restoredHere.has(entry.workspace)){
     button.textContent='Reload to use '+label+' backup';
     button.onclick=()=>{if(confirm('Reload the console? Unsaved work in this tab will close. Open Status after reloading to resume.'))location.reload()};
    }
    buttons.push(button,save);
  }
  choices.replaceChildren(...buttons);
  if(old)buttons.find(b=>b.dataset.openRun===old.openRun&&b.dataset.saveRun===old.saveRun)?.focus({preventScroll:true});
  $('resume-note').textContent='';
 }catch{
  if(request!==saveListRequest)return;
  host.hidden=false;choices.replaceChildren();
  $('resume-note').textContent='Storage unavailable';
 }
}
addEventListener('message',e=>{
 if(e.origin!==location.origin||e.data?.type!=='simulation-checkpoint'||!$('system-status').open)return;
 if(!refreshSaves)refreshSaves=setTimeout(()=>{refreshSaves=null;if($('system-status').open)showSavedSimulations()},2500);
});
$('system-open').onclick=()=>{
 showSavedSimulations();
 drawStatus();$('system-status').showModal();sync();readStorage();
};
for(const name of ['online','offline','focus'])addEventListener(name,()=>{
 if($('system-status').open){drawStatus();readStorage()}
});
$('system-prepare').onclick=()=>{
 pauseWarmup=!pauseWarmup;if(pauseWarmup)endR2Stage();
 try{localStorage.setItem(linkPreference,pauseWarmup?'1':'0')}catch{}
 scheduleWarmup();drawStatus();
};
$('system-save').onclick=()=>{
 const link=document.createElement('a');
 link.download='MISSY-workspace-status.json';
 link.href=URL.createObjectURL(new Blob([JSON.stringify(statusSnapshot(),null,2)],{type:'application/json'}));
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};

// Opening a view never depends on the offline copy. Only a visible, ready
// console may run one low-priority transfer, shared across tabs by Web Locks.
// The site copy has a different lifetime from a foreground module request.
// Count each payload once. Runtime is a subset of Complete, not a second total.
function copyMeter(task){
 const strip=$('offline-transfer'),status=$('transfer-detail');
 const samples=[[performance.now(),0]];
 let total=0,base=0,lastPaint=0,lastByte=0,lastReceived=0,priorBytes=0,stage=task.profile;
 function paint(force=false){
  if(task!==copying||task._stop)return;
  if(stage!==task.profile){priorBytes=lastReceived;stage=task.profile}
  const now=performance.now(),x=task.state,received=priorBytes+(task._received||0);
  if(!force && now-lastPaint<300)return;
  lastPaint=now;
  if(received>lastReceived){lastByte=now;lastReceived=received}
  samples.push([now,received]);
  while(samples.length>2 && samples[1][0]<=now-6000)samples.shift();
  const elapsed=(now-samples[0][0])/1000;
  const stalled=now-lastByte>4000;
  const speed=elapsed>=1&&!stalled?(received-samples[0][1])/elapsed:0;
  const rate=speed>0?(speed/1024).toFixed(speed<10240?1:0)+' KiB/s':
    x.phase==='checking'?'Checking':x.phase==='done'?'Verifying':lastByte?'Waiting':'Measuring…';
  const man=task.inventory;
  if(!total && man)total=man.profiles.complete.reduce((n,k)=>n+man.files[k][0],0);
  const completed=x.phase==='done'&&task.profile==='complete';
  if(x.phase==='done')base=x.bytesDone;
  if(task.profile==='runtime' && !completed && storageState.state==='pending'){
   const label=$('system-storage');
   if(label.textContent!=='Saving offline copy · Keep this tab open.')label.textContent='Saving offline copy · Keep this tab open.';
  }
  const partial=x.phase==='downloading'&&x.fragmentSize===man?.files[x.current]?.[0]?x.fragment||0:0;
  const bytes=Math.min(total,Math.max(base,(x.bytesDone||0)+partial));
  // Do not round an uncommitted installation up to 100%.
  const pct=completed?100:total?Math.min(99.9,Math.floor(bytes*1000/total)/10):0;
  const label=total?pct.toFixed(1)+'%':'Preparing';
  const mib=n=>(n/1048576).toFixed(1);
  const size=total?mib(bytes)+' / '+mib(total)+' MiB':'Reading file list';
  const eta=speed>0 && x.phase==='downloading' && total ? timeLeft((total-bytes)/speed):null;
  const age=lastByte?Math.floor((now-lastByte)/1000):0;
  const activity=x.phase!=='downloading'?'':!navigator.onLine?'Offline':
    task.next>now?'Pacing to selected rate':
    x.retryAt>now?'Retry in '+Math.ceil((x.retryAt-now)/1000)+' s':
    task.state.readers&&now-Math.max(task.state.readSince,lastByte)>4000?
      (lastByte?'Last data '+age+' s ago':'Waiting for first data · '+Math.floor((now-task.state.readSince)/1000)+' s'):'';
  const info=[size,rate,activity,eta,mib(received)+' MiB received this transfer',x.retries?x.retries+' retries':''].filter(Boolean).join(' · ');
  $('transfer-percent').textContent=label;
  $('transfer-rate').textContent=rate;
  strip.title=info;
  strip.hidden=completed;
  $('transfer-progress').value=pct;
  $('transfer-summary').textContent=completed?'100% · '+size+' · Verified':label+' · '+info;
  status.hidden=false;
 }
 const tick=setInterval(()=>paint(true),1000);
 return {paint,close(){
   clearInterval(tick);if($('system-status').open)readStorage();
   strip.hidden=true;
   status.hidden=!copyFinished;
 }};
}

const copyField=$('copy-state');
const copyChannel=typeof BroadcastChannel==='function'?new BroadcastChannel('missy-copy:'+new URL('./',location.href).pathname):null;
let copying=null,copyStarting=false,copyFinished=false,copyAfter=0,manualUntil=0;
function copyText(text){
 if(copyField.textContent!==text)copyField.textContent=text;
}
function foreground(ms=6500,notify=true){
 copyAfter=Math.max(copyAfter,Date.now()+ms);
 if(copying){copying.pause();copyText('Waiting for the current task')}
 if(notify)copyChannel?.postMessage({type:'foreground',ms});
}
copyChannel?.addEventListener('message',e=>{
 if(e.data?.type==='foreground')foreground(e.data.ms,false);
 if(e.data?.type==='manual'){
   manualUntil=Date.now()+12000;foreground(3500,false);
   copyFinished=false;
 }
});
function watchInputs(doc){
 if(!doc || watchedDocs.has(doc))return;
 watchedDocs.add(doc);
 // Watch only activity. Never inspect a file, file name or field value.
 const change=e=>{
   if(e.type==='drop'||e.target?.type==='file')foreground(30000);
   else if(e.type==='submit')foreground(12000);
   else if(doc!==document && Date.now()>copyAfter-1500)foreground(3200);
 };
 for(const name of ['drop','change','submit','pointerdown','keydown'])doc.addEventListener(name,change,true);
}
const watchedDocs=new WeakSet();
function inspectInputs(){
 const walk=(win,level)=>{
   try{
    watchInputs(win.document);
    if(level<3)for(let i=0;i<win.frames.length;i++)walk(win.frames[i],level+1);
   }catch{}
 };
 walk(window,0);
}
function blockedCopy(){
 if(window.MissyVoiceDock?.downloading)return 'Waiting for voice download';
 if(location.protocol==='file:'||!isSecureContext||!navigator.locks||!navigator.serviceWorker||!window.caches)return 'Use the local launcher or manual installation';
 if(pauseWarmup)return 'Paused · Manual installation is available';
 if(navigator.connection?.saveData)return 'Paused · Browser data saver is on';
 if(!navigator.onLine)return 'Offline · Waiting for a connection';
 if(Date.now()<manualUntil)return 'Manual installation in progress in another tab';
 if(document.hidden)return 'Paused while the console is hidden';
 if(admission || transfer || !active || !frames.get(active)?.dataset.ready ||
    $('stage').getAttribute('aria-busy')==='true' || $('loading').open || $('wheel').open ||
    Date.now()<copyAfter)return 'Waiting for the current task';
 return '';
}
async function copyTick(){
 const reason=blockedCopy();
 if(reason){
   if(copying)copying.pause();
   if(!copyFinished)copyText(reason);
   return;
 }
 if(copyFinished||copyStarting)return;
 copyStarting=true;
 let meter;
 try{
   copyText('Checking saved site…');
   const tools=await import('./recovery/install.js');
   if(blockedCopy())return;
   if(!tools.QuietInstaller || tools.BUILD!=='OI15.54-P10as')throw Error('version');
   const state=await tools.savedState();
   if(state.installed==='complete'){
     const full=await tools.inventory();
     if(await tools.Installer.installed(full,'complete')===full.profiles.complete.length){
       copyFinished=true;copyText('Complete site saved · '+full.profiles.complete.length+' files');return;
     }
   }
   if(blockedCopy())return;
   // Budget in binary KiB/s. Use the lower target on a constrained link.
   const link=navigator.connection;
   const constrained=slowLink() || /^(slow-2g|2g|3g)$/.test(link?.effectiveType) ||
     (link?.downlink>0 && link.downlink<4);
   const budget=speeds[constrained?0:1]*1024;
   const task=copying=new tools.QuietInstaller(budget);
   meter=copyMeter(task);
   let last=0;
   task.addEventListener('progress',e=>{
     const x=e.detail;
     if(copying!==task||task._stop)return;
     meter.paint(x.phase==='done');
     if(x.phase==='done'){readStorage();return}
     if(performance.now()-last<350 && x.phase!=='manifest')return;
     last=performance.now();
     const done=x.filesTotal?x.verified+' / '+x.filesTotal+' verified':'File list';
     const rate='Target '+budget/1024+' KiB/s';
     copyText('Saving '+(task.profile==='runtime'?'Runtime':'Complete')+' · '+done+' · '+rate+
       (x.retries?' · Retries '+x.retries:''));
   });
   // Make Runtime usable first. Then add the remaining website files.
   for(const profile of state.installed?['complete']:['runtime','complete']){
     if(blockedCopy()||task._stop)return;
     task.profile=profile;
     await task.start();
     if(task._stop||task.state.phase!=='done')return;
   }
   copyFinished=true;copyText('Complete site saved · '+task.state.verified+' files');
   await readStorage();
 }catch(error){
   if(blockedCopy())return;
   const lock=error.message?.includes('another tab');
   const limited=error.message==='Range support required';
   copyText(lock?'Another tab is saving the site':limited?'Automatic copy needs byte ranges · Use manual installation':
     'Transfer interrupted · Retrying in one minute');
   copyRetry=Date.now()+(lock?15000:limited?300000:60000);
 }finally{
   meter?.close();copying=null;copyStarting=false;
 }
}
let copyRetry=0;
const speedKey='missy.console.copy-speed.v1:'+new URL('./',location.href).pathname;
const speedDefault=[1,4];
function readSpeeds(){
 try{
  const a=JSON.parse(localStorage.getItem(speedKey));
  if(Array.isArray(a)&&a.length===2&&a.every(n=>n>0&&Number.isSafeInteger(n*1024))&&a[0]<=a[1])return a;
 }catch{}
 return speedDefault;
}
let speeds=readSpeeds(),speedPersistent=true;
const speedDialog=$('download-settings');
function fillSpeeds(pair){
 $('limited-rate').value=pair[0];$('normal-rate').value=pair[1];$('speed-error').textContent='';
}
function downloadSettings(){
 fillSpeeds(speeds);
 speedDialog.showModal();
 sync();
}
$('speed-open').onclick=downloadSettings;
$('speed-reset').onclick=()=>fillSpeeds(speedDefault);
$('speed-fast').onclick=()=>fillSpeeds([200,400]);
$('speed-cancel').onclick=()=>speedDialog.close();
speedDialog.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))sync()});
$('speed-form').onsubmit=e=>{
 e.preventDefault();
 const low=$('limited-rate').valueAsNumber,high=$('normal-rate').valueAsNumber;
 if(![low,high].every(n=>Number.isSafeInteger(n)&&n>=1&&Number.isSafeInteger(n*1024))||low>high){
  $('speed-error').textContent='Use positive whole numbers. The slow rate must be at or below the normal rate.';
  $('limited-rate').focus();return;
 }
 speeds=[low,high];
 try{localStorage.setItem(speedKey,JSON.stringify(speeds));speedPersistent=true}catch{speedPersistent=false}
 applySpeeds();
 speedDialog.close();
};
function applySpeeds(){
 $('speed-open').textContent='Download speed · '+speeds.join('–')+' KiB/s'+(speedPersistent?'':' · This tab only');
 // Stop only the background job. Resume with its stored prefixes and new rate.
 copyRetry=0;
 if(copying)foreground(1200,false);
}
addEventListener('storage',e=>{
 if(e.key!==speedKey&&e.key!==null)return;
 const untouched=$('limited-rate').valueAsNumber===speeds[0]&&$('normal-rate').valueAsNumber===speeds[1];
 speeds=readSpeeds();
 speedPersistent=true;
 applySpeeds();
 if(speedDialog.open){
  if(untouched)fillSpeeds(speeds);
  else $('speed-error').textContent='Another tab changed the limits to '+speeds.join('–')+' KiB/s. Save to use your edits or cancel to keep the new limits.';
 }
});
applySpeeds();

function scheduleWarmup(){
 refreshStartupBadges();
 if(pauseWarmup && copying)copying.pause();
 if(pauseWarmup&&!copyFinished)copyText('Paused · Manual installation is available');
}
watchInputs(document);
setInterval(()=>{
 inspectInputs();
 if(Date.now()>=copyRetry)void copyTick();
},1000);
addEventListener('pagehide',()=>foreground(5000,false));
addEventListener('offline',()=>foreground(3000,false));
addEventListener('online',()=>{copyRetry=0;foreground(3000,false)});
document.addEventListener('visibilitychange',()=>foreground(4500,false));
$('open-recovery').addEventListener('click',()=>foreground(15000));
for(const k of warmOrder){
 const b=document.querySelector('[data-startup="'+k+'"]');
 b.querySelector('small').textContent='On demand';
}

document.addEventListener('visibilitychange',scheduleWarmup);
const bootStart=performance.getEntriesByName('missy-shell-start')[0]?.startTime ?? performance.now();
let signedBootLog='';
function openStartupLog(){
 renderStartupLog();
 openModal('boot-report');
}
function renderStartupLog(){
 $('boot-report-body').textContent=bootRecords.join('\n')+
   '\n[DATA] No experiment files are read by shell startup.\n\nMISSY analysis engine\n'+
   (signedBootLog || 'Its own component timing log becomes available when the analysis workspace opens.');
}
$('boot-report-close').onclick=()=>$('boot-report').close();
let restoreTarget=false, nextRequest=0, admission=null;
function sendTo(k,data){frames.get(k)?.contentWindow?.postMessage(data,'*');}
function applyTarget(){
 if(!restoreTarget)return;
 restoreTarget=false;
 if(reading && active!=='lc480')sendTo(active,{...reading,type:'shell-restore-reading'});
 if(activeId && (native(active)||active==='analysis'))sendTo(active,{type:'shell-destination',id:activeId,visit:stack.at(-1)?.visit,request:admission?.request});
 if(active==='catrina' && detail && /^ch[1-9]$/.test(activeId))sendTo('catrina',{type:'shell-list-parts'});
}

let active='',timer=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const native=k=>k==='catrina'||k==='r2';
// Run bucket: exports captured from any module, offered back to the others.
const runPool=[];
let checking=null;
function confirmQC(text,names){
 const d=$('replace-qc');
 $('replace-text').textContent=text;
 $('replace-files').textContent=names.join('\n');
 d.returnValue='';
 return new Promise(resolve=>{
   d.addEventListener('close',()=>resolve(d.returnValue==='replace'&&$('run-bucket').open),{once:true});
   d.showModal();
 });
}
function cancelChecks(){
 checking=null;
 if($('replace-qc').open)$('replace-qc').close();
 updateSelection();
}
$('run-bucket').addEventListener('close',cancelChecks);
$('qc-cancel').onclick=cancelChecks;
const jobSteps=[0,0,0,0,0], jobIndex=()=>$('job-select').selectedIndex;
const jobButtons=['Review in CATRINA','Return original to R2','Open in MISSY analysis','Repeat review'];
function jobUI(){
 const i=jobIndex(),n=jobSteps[i];
 $('job-sop').href='shared/jobs/P'+(11+i)+'.sop.json';
 $('job-go').textContent=jobButtons[n];
 const busy=!!transfer || !!checking;
 $('job-go').disabled=$('job-select').disabled=busy;
 if(busy){$('job-info').textContent='Another transfer is in progress. Finish it before starting a project.';return;}
 $('job-info').textContent=['Ready for review.','CATRINA accepted the run. Original verified.','R2 accepted the original. MISSY will replace the active analysis and SOP.','QC read the run and applied its SOP.'][n];
}
$('job-select').onchange=jobUI;
async function unpack(data){
 const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
 return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
$('job-go').onclick=async()=>{
 if(transfer||checking){jobUI();return;}
 const i=jobIndex(),step=jobSteps[i];
 if(step===2&&!await confirmQC('Open this simulation in MISSY?',[$('job-select').selectedOptions[0].textContent]))return;
 $('job-go').disabled=$('job-select').disabled=true;
 try{
  $('job-info').textContent='Checking the local simulation archive...';
  if(!window.trainingJobs)await new Promise((ok,fail)=>{
   const s=document.createElement('script');s.src='shared/jobs/catalog.js';s.onload=ok;s.onerror=()=>fail(Error('Missing project catalogue.'));document.head.append(s);
  });
  const job=window.trainingJobs[i],bytes=job.returned||await unpack(job.archive);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!==job.sha)throw Error('Archive checksum failed.');
  if(!$('run-bucket').open)return;
  const xml=step===2?await unpack(job.xml):null;
  const telemetry=step===2?[await (await openArchive(bytes)).text('analysis/temperature-statistics.json').catch(()=>null)]:undefined;
  if(!$('run-bucket').open || jobIndex()!==i || jobSteps[i]!==step)return;
  sendRun({name:job.id+'.rdmlt',bytes,i,job,xml,telemetry},['catrina-home','r2','analysis','catrina-home'][step]);
 }catch(e){$('job-info').textContent=e.message;}
 finally{if(transfer||checking)jobUI();else $('job-go').disabled=$('job-select').disabled=false;}
};

let transfer=null;
// Generated archives stay local to the session. Never merge dissimilar SOPs.
const qcGroups=[],qcSelector=document.createElement('select'),qcBusy=document.createElement('dialog');
qcSelector.id='generated-runs';qcSelector.hidden=true;qcSelector.setAttribute('aria-label','Load generated experiments and SOPs');
qcSelector.style.cssText='max-width:31vw;font:inherit;background:#32263c;color:#fff;border:1px solid #ca9fc9;border-radius:1em;padding:.2em .75em';
$('mode-chip').before(qcSelector);
qcBusy.style.cssText='margin:auto;height:auto;max-height:88dvh;place-items:stretch;overflow:auto;width:min(78vw,46em);font:clamp(17px,1.15vw,42px)/1.45 Segoe UI,sans-serif;background:#191420;color:#eee4f1;border:0;border-top:.35em solid #ffa973;border-left:1em solid #c997ce;border-radius:1.6em 0 0;padding:1.4em 2em';
qcBusy.innerHTML='<strong style="font-size:1.4em;color:#ffbf91">MISSY analysis \u00b7 Virtual experiments</strong><p></p><progress max="6" style="width:100%;height:1em;accent-color:#74e2df"></progress><ol style="font: .85em/1.6 Consolas,monospace"></ol>';
document.body.append(qcBusy);
qcBusy.setAttribute('aria-label','Loading virtual experiments in MISSY analysis');
qcBusy.querySelector('progress').setAttribute('aria-label','Import progress');
qcBusy.querySelector('ol').setAttribute('aria-live','polite');
qcBusy.oncancel=e=>e.preventDefault();
let qcSerial=0,qcChain=Promise.resolve(),qcDeadline;
function qcStep(step,msg){
 qcBusy.querySelector('progress').value=step;
 const row=document.createElement('li');row.textContent=msg;qcBusy.querySelector('ol').append(row);
}
function qcOptions(){
 qcSelector.hidden=active!=='analysis'||!qcGroups.length;
 qcSelector.replaceChildren(new Option('Load generated runs ('+qcGroups.reduce((n,g)=>n+g.batch.length,0)+')',''));
 for(const g of qcGroups)qcSelector.add(new Option(g.label+' \u00b7 '+g.batch.length+' run(s) \u00b7 '+g.title,g.id));
 qcSelector.value='';
}
function qcStart(g){
 if(!g||transfer||active!=='analysis'||admission){qcOptions();return;}
 qcBusy.querySelector('ol').replaceChildren();qcBusy.querySelector('p').textContent=g.label+' / '+g.title;
 qcStep(1,g.batch.length+' run(s) \u00b7 '+g.records+' measurements \u00b7 '+g.targets.size+' targets');
 qcStep(2,'RDML data and matching SOP JSON ready \u00b7 '+g.ids.join(', '));
 qcBusy.showModal();
 transfer={target:'analysis',request:++nextRequest,sent:false,run:{group:g,batch:g.batch.slice(),telemetry:g.telemetry.slice(),sop:g.sop}};
 clearTimeout(qcDeadline);const token=transfer.request;
 qcDeadline=setTimeout(()=>{if(transfer?.request===token){transfer=null;updateSelection();qcBusy.close();qcOptions();announce('caution','QC load timed out. Select the generated experiment to retry.')}},145000);
 dispatchTransfer();
}
qcSelector.onchange=()=>{const group=qcGroups.find(g=>g.id===qcSelector.value);if(group)qcStart(group);else qcOptions()};
// A completed simulation must never change an explicit navigation choice.
function autoQC(visitId){
 if(activeId!=='results'||stack.at(-1)?.visit!==visitId)return;
 const latest=qcGroups.at(-1);
 if(active==='analysis'&&!admission&&!transfer&&latest?.pending)qcStart(latest);
}
async function readQCInputs(archive,name){
 const xml=await archive.get('rdml_data.xml');
 if(!xml)throw Error('Missing RDML file (rdml_data.xml) in '+name);
 const sop=await archive.text('analysis/missy.sop.json');
 if(sop===null)throw Error('Missing SOP profile (analysis/missy.sop.json) in '+name);
 let profile;
 try{profile=JSON.parse(sop);}catch{throw Error('Invalid SOP profile JSON in '+name);}
 const schema=profile?.schema,supported='qpcr-sop-profile/1';
 if(typeof schema!=='string'||!schema.trim())throw Error('Missing or invalid SOP schema in '+name);
 if(schema!==supported){
  const version=/^[\w./-]{1,60}$/.test(schema)?' '+schema:'';
  throw Error('Unsupported SOP schema'+version+' in '+name+'. Expected '+supported+'.');
 }
 return {xml,sop,profile};
}
async function rememberVirtual(module,bytes,name){
 const archive=await openArchive(bytes);
 const {xml,sop,profile}=await readQCInputs(archive,name||'the generated run');
 const doc=new DOMParser().parseFromString(new TextDecoder().decode(xml),'application/xml');
 const id=doc.querySelector('run')?.getAttribute('id');
 if(!id||doc.querySelector('parsererror')||doc.querySelectorAll('run').length!==1)throw Error('Invalid virtual experiment in '+(name||'the generated run'));
 const label=module==='r2'?'R2 F90':'CATRINA';
 let g=qcGroups.at(-1);
 if(!g||g.module!==module||g.sop!==sop||g.ids.includes(id)||g.batch.length>=8){
  g={id:String(++qcSerial),label,title:profile.name,sop,records:0,targets:new Set(),ids:[],batch:[]};
  g.label+=' #'+g.id;g.module=module;
  qcGroups.push(g);
 }
 (g.telemetry??=[]).push(await archive.text('analysis/temperature-statistics.json').catch(()=>null));
 g.batch.push(xml);g.ids.push(id);g.records+=doc.querySelectorAll('react data').length;
 for(const t of doc.querySelectorAll('tar'))g.targets.add(t.getAttribute('id'));
 g.pending=true;qcOptions();
}
addEventListener('message',e=>{
 if(e.data?.type!=='generated-qc')return;
 const module=['catrina-home','r2'].find(k=>frames.get(k)?.contentWindow===e.source);
 if(!module)return;
 qcChain=qcChain.then(async()=>{
  await rememberVirtual(module,new Uint8Array(e.data.bytes),e.data.name);
  if(active==='analysis'&&!admission&&!transfer)announce('advisory','New simulation ready. Choose Load generated runs or open Results.');
 }).catch(err=>announce('caution','Virtual run unavailable in MISSY. '+err.message));
});


function dispatchTransfer(){
 const t=transfer;
 if(!t||t.sent||active!==t.target||admission)return;
 const f=frames.get(t.target);
 if(!f?.dataset.ready || (t.target==='catrina-home'&&!f.dataset.runReady))return;
 t.sent=true;
 if(t.target==='analysis'){
  sendTo('analysis',{type:'shell-qc-job',generated:!!t.run.group||t.run.generated===true,request:t.request,archives:t.run.archives,telemetry:t.run.telemetry,id:t.run.job?.id||'Captured',xml:t.run.xml,sop:t.run.job?.sop||t.run.sop,batch:t.run.batch});return;
 }
 announce('advisory',t.target==='r2'?'Checking the native R2 run.':'Reading the archive for CATRINA. Review the sample roles when prompted.');
 sendTo(t.target,{type:'shell-import-runs',request:t.request,name:t.run.name,project:t.run.job?.id,bytes:t.run.bytes.slice().buffer});
}
function sendRun(run,target){
 if(transfer){
   if(run.job){jobUI();return;}
   $('run-bucket').close();visit(transfer.target,transfer.target==='analysis'?'load':transfer.target==='r2'?'home':'catrina-home');
   announce('caution','Finish the current run transfer first.');return;
 }
 $('run-bucket').close();
 transfer={target,run,request:++nextRequest,sent:false};
 if(run.archives){
   qcBusy.querySelector('ol').replaceChildren();qcBusy.querySelector('p').textContent='Loading '+run.archives.length+' experiments and their own SOPs';
   qcStep(1,'Checking the selected group');qcBusy.showModal();
   const token=transfer.request;setTimeout(()=>{if(transfer?.request===token){transfer=null;qcBusy.close();updateSelection();announce('caution','QC import timed out.')}},145000);
 }
 const prior=stack.at(-1);
 visit(target,target==='analysis'?'load':target==='r2'?'home':'catrina-home');
 if(transfer && target==='analysis' && stack.at(-1)!==prior)transfer.transientLoad=stack.at(-1);
 dispatchTransfer();
}
function updateSelection(){
 if($('run-bucket').open)jobUI();
 const n=runPool.filter(r=>r.checked).length;
 const busy=!!checking||!!transfer;
 $('qc-send').disabled=!n||busy;
 $('qc-all').disabled=busy;
 $('qc-cancel').hidden=!checking;
 $('run-bucket-list').inert=!!checking;
 $('qc-send').textContent=transfer?'Transfer in progress':checking?'Checking archives':'Open selected in MISSY ('+n+')';
 $('qc-all').textContent=n===runPool.length?'Clear selection':'Select all';
 if(!checking)$('qc-info').textContent='';
}
$('qc-all').onclick=()=>{
 const select=runPool.some(r=>!r.checked);
 for(const r of runPool)r.checked=select;
 drawPool();
};
$('qc-send').onclick=async()=>{
 const selected=runPool.filter(r=>r.checked),batch=[];
 if(!selected.length||transfer||checking)return;
 const token=checking={};updateSelection();
 const cancelled=()=>checking!==token||!$('run-bucket').open;
 try{
  let sop;
  const ids=new Set();
  for(const r of selected){
   if(cancelled())return;
   $('qc-info').textContent='Checking archive '+(batch.length+1)+' of '+selected.length+' / '+r.name;
   await new Promise(resolve=>setTimeout(resolve,16));
   if(cancelled())return;
   const {xml,sop:profile}=await readQCInputs(await openArchive(r.bytes),r.name);
   if(sop&&profile!==sop){
     const label=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),
       byte=>byte.toString(16).padStart(2,'0')).join('').slice(0,12);
     const [first,other]=await Promise.all([label(sop),label(profile)]);
     if(cancelled())return;
     throw Error('Different SOPs. '+selected[0].name+' ('+first+') and '+r.name+' ('+other+'). Select matching profiles.');
   }
   sop=profile;
   const source=new DOMParser().parseFromString(new TextDecoder().decode(xml),'application/xml');
   const runs=source.querySelectorAll('run'),id=runs[0]?.getAttribute('id');
   if(!id||runs.length!==1||source.querySelector('parsererror'))throw Error('Expected one identified run per archive.');
   if(ids.has(id))throw Error('Duplicate run '+id+'. Select only one copy.');
   if(r.generatedSource){
     const prior=await openArchive(r.generatedSource);
     const original=await prior.get('rdml_data.xml');
     if(!original||original.length!==xml.length||!original.every((v,i)=>v===xml[i])||
        await prior.text('analysis/missy.sop.json')!==profile)
       throw Error('The run or SOP changed after generation. Review the export independently.');
   }
   ids.add(id);batch.push(xml);
  }
  if(cancelled())return;
  if(!await confirmQC(batch.length+' captured run(s) using '+JSON.parse(sop).name,selected.map(r=>r.name))||cancelled())return;
  sendRun({batch,sop,generated:selected.every(r=>!!r.generatedSource),telemetry:await Promise.all(selected.map(async r=>(await openArchive(r.bytes)).text('analysis/temperature-statistics.json').catch(()=>null)))},'analysis');
 }catch(e){if(!cancelled()){cancelChecks();$('qc-info').textContent=e.message;}}
 finally{if(checking===token)cancelChecks();}
};
function drawPool(){jobUI();
 $('qc-actions').hidden=!runPool.length;
 updateSelection();
 const box=$('run-bucket-list');box.replaceChildren();
 if(!runPool.length){const p=document.createElement('p');p.textContent='No runs captured yet. Export a run from CATRINA or R2 and it appears here.';box.append(p);return;}
 runPool.forEach((r,i)=>{
  const row=document.createElement('p');
  row.textContent=(i+1)+'. '+r.name+' — from '+(r.module||'unknown')+' · '+r.bytes.length+' bytes  ';
  const pick=document.createElement('input');pick.type='checkbox';pick.checked=!!r.checked;
  pick.style.cssText='width:26px;height:26px;vertical-align:middle';
  pick.setAttribute('aria-label','Include '+(i+1)+' '+r.name+' in MISSY');
  pick.onchange=()=>{r.checked=pick.checked;updateSelection()};row.prepend(pick);
  for(const target of ['catrina-home','r2']){
   
   const b=document.createElement('button');b.textContent='Send to '+(target==='r2'?'R2':'CATRINA');
   if(target==='r2'&&r.module!=='r2'){
     b.disabled=true;b.textContent='R2 unavailable';b.title='Requires an R2 native instrument record';b.setAttribute('aria-label',b.title);
   }else b.onclick=()=>sendRun(r,target);
   row.append(b);}
  const save=document.createElement('button');save.textContent='Download copy';
  save.onclick=()=>{
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([r.bytes]));link.download=r.name;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),2000);
  };
  row.append(save);box.append(row);});
}
function poolAdd(module,name,bytes,generatedSource=null){
 if(runPool.length>=64){
   const i=runPool.findIndex(r=>!r.checked);
   const msg=i<0?'All 64 exports selected. Capture refused for '+name:'Bucket full. Replaced '+runPool[i].name+' with '+name;
   $('bucket-limit').textContent=msg;
   announce('caution',msg,'Keep downloaded copies. Uncheck an export to allow replacement.');
   if(i<0)return;
   runPool.splice(i,1);
 }
 runPool.push({module,name,bytes,generatedSource,at:Date.now()});
 if($('run-bucket').open)drawPool();
 else if(runPool.length<64||!$('bucket-limit').textContent)
  announce('advisory','Run captured · '+runPool.length+' in the bucket.',name+' · Open Settings → Run bucket to send it to another module.','','run-bucket');
}
const examination=MissyExamination({send:data=>sendTo(active,data),context:()=>({module:active,destination:activeId}),reveal:revealControls,
 navigate:(module,id)=>{if(!native(module)||!entries(module).some(e=>e.id===id))return false;playing=false;visit(module,id);return true;},
 warn:note=>announce('caution',note,'Open the recorded model and retry.')});
const storyChapter=()=>active==='catrina' && /^ch[1-9]$/.test(activeId)?Number(activeId.slice(2)):0;
function textIfChanged(id,value){if($(id).textContent!==value)$(id).textContent=value;}
function minuteClock(ms){
 const sec=Math.floor(ms/1000);
 return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}
let cueDetail=false;
let timeline=null, graceTimer=0, graceStarted=0;
function clearGrace(){
 if(!graceTimer)return;
 clearInterval(graceTimer);graceTimer=0;graceStarted=0;
 document.body.classList.remove('advancing');
 $('next-chapter').style.removeProperty('--advance-fill');
}
function navigateChapter(step){
 const target=storyChapter()+step;
 if(target>=1 && target<=9)visit('catrina','ch'+target);
}
function alertPanelOpen(){
 return !!$('missy-alerts')?.shadowRoot?.querySelector('dialog[open]');
}
window.addEventListener('missy-alert-visibility',()=>{if(active)sync();});
function updateGrace(){
 const chapter=storyChapter();
 if(!chapter || chapter>=9 || timeline?.chapter!==chapter || !timeline.ended || !playing || detail ||
    examination.open || examination.editing || cueDetail || overviewPart || structureView || molecularFocus || timeline.inspecting || document.hidden || alertPanelOpen() || document.querySelector('dialog[open]')){clearGrace();return;}
 if(graceTimer)return;
 graceStarted=performance.now();document.body.classList.add('advancing');
 graceTimer=setInterval(()=>{
   const elapsed=performance.now()-graceStarted;
   $('next-chapter').style.setProperty('--advance-fill',Math.min(100,elapsed/25)+'%');
   if(elapsed>=2500){clearGrace();navigateChapter(1);}
 },50);
}
addEventListener('visibilitychange',updateGrace);
function showPosition(d){
 timeline=d;
 textIfChanged('caption-text',d.inspecting?'':d.caption);

 textIfChanged('presentation-clock',minuteClock(d.elapsed)+' / '+minuteClock(d.total));
 updateGrace();
}
function syncExamination(){
 const modelTools=examination.available;
 $('inspect-view').textContent=detail?'Return to scene':'Inspect scene';
 $('examine-view').hidden=!modelTools;
 $('examine-view').textContent=examination.open?'Close examination':'Examine parts';
 $('caption-band').hidden=!storyChapter()&&!modelTools;
 $('clock').hidden=!storyChapter();
 $('scene-controls').hidden=!!storyChapter();
 $('scene-controls').textContent=modelTools?'Examine parts':'Controls';
 $('scene-controls').setAttribute('aria-controls',modelTools?'exam-panel':'stage');
 $('scene-controls').setAttribute('aria-expanded',String(modelTools?examination.open:detail));
}
// The browser retains the original CSS layout and chart coordinates at each
// scale. The surrounding toolbar stays in view, including when a dialog opens.
const footer=window.createConsoleFooter({
 current:()=>({key:active,id:activeId,frame:frames.get(active)}),
 show:openModal, sound:()=>soundEnabled, toggleSound:toggleAlertAudio
});
const pageReader=(()=>{
 const stage=$('stage'),tools=$('page-reader'),levels=[1,1.25,1.5,1.75,2,2.5,3];
 const minus=$('page-minus'),plus=$('page-plus'),fit=$('page-fit');
 const arrows=Array.from(tools.querySelectorAll('[data-move]'));
 let step=0,x=0,y=0,key='',target=null,overlay=false;
 let watched=null,watchAbort=null;
 // Dialogs inside a magnified document would be clipped by the outer
 // viewport. Suspend the transform only, retaining the exact zoom and pan.
 function updateOverlay(){
   const open=!!watched?.querySelector('dialog[open],#statusbar:popover-open,.qc-panel:not([hidden])');
   if(open!==overlay){overlay=open;apply();}
 }
 const panels=new MutationObserver(updateOverlay);
 function watchPanels(){
   const doc=active==='lc480'?target?.contentDocument:
     active==='analysis'?target?.contentDocument?.getElementById('analysis')?.contentDocument:null;
   if(doc===watched)return;
   watchAbort?.abort();panels.disconnect();watched=doc;
   if(doc){
     watchAbort=new AbortController();
     const config={capture:true,signal:watchAbort.signal};
     doc.addEventListener('toggle',updateOverlay,config);
     doc.addEventListener('close',updateOverlay,config);
     panels.observe(doc,{attributes:true,attributeFilter:active==='lc480'?['open','hidden']:['open'],subtree:true});
   }
   updateOverlay();
 }
 function apply(){
   const z=levels[step],max=(z-1)*100;
   x=Math.min(max,Math.max(x,0));y=Math.min(max,Math.max(y,0));
   const scaled=step>0&&!overlay;
   stage.classList.toggle('zoom-page',scaled);
   if(target){
     target.style.scale=scaled?String(z):'';
     target.style.translate=scaled?(-x*stage.clientWidth/100)+'px '+(-y*stage.clientHeight/100)+'px':'';
   }
   minus.disabled=overlay||step===0;plus.disabled=overlay||step===levels.length-1;
   fit.disabled=overlay;
   fit.textContent=scaled?Math.round(z*100)+'%':'Fit';
   fit.title=overlay?'Close the panel to resume page zoom':'Reset zoom';
   fit.setAttribute('aria-label',overlay?fit.title:step?'Fit page, currently '+fit.textContent:'Fit page');
   const edge={left:x===0,right:x===max,up:y===0,down:y===max};
   for(const b of arrows)b.disabled=overlay||edge[b.dataset.move];
 }
 function zoom(at){
   const ratio=levels[at]/levels[step];
   x=(x+50)*ratio-50;y=(y+50)*ratio-50;
   step=at;apply();
 }
 minus.onclick=()=>zoom(Math.max(0,step-1));
 plus.onclick=()=>zoom(Math.min(levels.length-1,step+1));
 fit.onclick=()=>zoom(0);
 for(const b of arrows)b.onclick=()=>{
   const [dx,dy]={left:[-20,0],right:[20,0],up:[0,-20],down:[0,20]}[b.dataset.move];
   x+=dx;y+=dy;apply();
 };
 new ResizeObserver(()=>{if(step)apply();}).observe(stage);
 let savedCue=null;
 function showReader(show){
   const next=show?frames.get(active):null;
   const visitKey=active+'/'+activeId;
   if(next!==target||key!==visitKey){
     savedCue=null;step=x=y=0;apply();
     key=visitKey;target=next;
   }
   tools.hidden=!next;
   watchPanels();
 }
 // Native focus scrolling cannot see the clipping outside the scaled story frame.
 showReader.cue=open=>{
   if(!target)return;
   if(open && !savedCue)savedCue={step,x,y};
   if(!open && savedCue){({step,x,y}=savedCue);savedCue=null;apply();}
   const button=target.contentDocument?.querySelector(open?'#cue-detail button':'#cue-expand');
   if(!button||!step||!stage.clientWidth||!stage.clientHeight)return;
   const box=button.getBoundingClientRect(),frame=target.getBoundingClientRect();
   const view=stage.getBoundingClientRect(),z=levels[step];
   const offset=(lo,hi)=>lo<0?lo:Math.max(0,hi);
   x+=100*offset(frame.left+box.left*z-view.left-10,frame.left+box.right*z-view.right+10)/stage.clientWidth;
   y+=100*offset(frame.top+box.top*z-view.top-10,frame.top+box.bottom*z-view.bottom+10)/stage.clientHeight;
   apply();
 };
 return showReader;
})();
function restoreNavigation(){
 if(!document.body.classList.contains('native-expanded'))return;
 document.body.classList.remove('native-expanded');
 sendTo(active,{type:'native-restore'});
}
addEventListener('message',e=>{
 if(e.data?.type!=='native-expand'||e.source!==frames.get(active)?.contentWindow||
    !['r2','catrina','catrina-home'].includes(active))return;
 document.body.classList.toggle('native-expanded',e.data.on===true);
 // Reserve the rendered chip width now, before the next ResizeObserver
 // delivery. This also covers a changed language, zoom or alert count.
 if(e.data.on===true){
  const chip=$('missy-alerts')?.shadowRoot?.querySelector('.chip');
  const width=chip?.getBoundingClientRect().width;
  if(width>0)document.documentElement.style.setProperty('--alerts-space',Math.ceil(width+20)+'px');
 }
});
function sync(){
 $('workspace-tools').hidden=active!=='analysis';
 document.body.classList.toggle('native-workspace',active==='r2'||active==='catrina-home');
 updateWorkspaceState();
 qcSelector.hidden=active!=="analysis"||!qcGroups.length;
 $('back').style.visibility=['catrina-home','r2'].includes(active) && frames.get(active)?.dataset.modal==='true'?'hidden':'';
 const paused=alertPanelOpen() || !!document.querySelector('dialog[open]') || !!admission;
 const wasCinema=document.body.classList.contains('cinema');
 document.body.classList.toggle('cinema',active==='catrina' && /^ch[1-9]$/.test(activeId) && playing && !paused && !detail);
 if(wasCinema!==document.body.classList.contains('cinema'))revealControls();
 const view=destinationName(active,activeId);
 const chapter=active==='catrina' && /^ch[1-9]$/.test(activeId)?activeId.slice(2)+' · ':'';
 const bound=active==='catrina'?chapterEvidence[activeId]:null;
 const inspection=evidenceRoute(active);
 syncExamination();
 $('overview-inspection').hidden=!overviewPart;
 $('caption-text').hidden=!!overviewPart;
 $('overview-structure').hidden=!overviewPart?.structure;
 if(overviewPart){
   $('overview-inspection').dataset.part=String(overviewPart.id);
   textIfChanged('overview-part-name',overviewPart.name);
   textIfChanged('overview-part-description',overviewPart.description);
 }else delete $('overview-inspection').dataset.part;
 $('transport').hidden=!chapter;
 pageReader(!['r2','catrina-home'].includes(active));
 footer.sync();
 $('prev-chapter').disabled=!chapter||storyChapter()===1;
 $('next-chapter').disabled=!chapter||storyChapter()===9;
 if(!chapter || !detail)$('part-select-label').hidden=true;
 if(timeline?.chapter!==storyChapter()){
   timeline=null;textIfChanged('caption-text','');textIfChanged('presentation-clock','');
 }
 updateGrace();
 $('chapter-claim').textContent=bound?.claim||'';
 $('chapter-claim').hidden=!bound;
 $('chapter-inspect').hidden=!bound;
 if(bound)$('chapter-inspect').textContent='Inspect '+bound.title.toLowerCase();
 const workspace=nick[groupOf(active)];
 textIfChanged('view-id',workspace+(view && view!==workspace?' · '+chapter+view:''));
 $('origin').textContent=active==='catrina'?(sceneProvenance?.id===activeId?sceneProvenance.label:'Simulated teaching scene'):active==='r2'?'Simulated instrument':inspection?inspection.origin:active==='labs'?'Local laboratory files':active==='lc480'?'Equipment qualification only · IXO':active==='catrina-home'?'Simulated PRAME workbench':active==='analysis'?'Analysis workspace · see source per run':routes[active][0];
 $('selection').textContent=reading && active!=='lc480' && active!=='labs' && !inspection?((activeId==='thermal')?'Selected: ':'Linked selection: ')+reading.run+' / A0'+reading.well+' / Cycle '+reading.cycle:'';
 const modeLabel=active==='analysis' && modes.has(activeId)?destinationName(active,activeId):
   (chapter?'Story':active==='r2'?'Instrument':active==='analysis'?'Analysis':'MISSY modes');
 document.body.classList.toggle('story-view',!!chapter);
 const instrumentLink=active==='r2';
 $('mode-chip').hidden=modeLabel==='Analysis'||modeLabel==='MISSY modes'||(instrumentLink && activeId==='home');
 document.body.classList.toggle('demo-screen',active==='catrina-home' && frames.get(active)?.dataset.demoScreen==='true');
 $('quick-workbench').hidden=!chapter;
 $('camera-play').textContent=playing?'Pause':'Play';
 document.querySelector('[data-camera="1187"]').disabled=playing;
 $('camera-assay').hidden=![4,5].includes(storyChapter());
 $('camera-hla').hidden=![3,9].includes(storyChapter());
 $('mode-chip').textContent=modeLabel;
 const chip=$('mode-chip');
 if(instrumentLink){
   chip.removeAttribute('aria-haspopup');
   chip.removeAttribute('aria-controls');
   chip.removeAttribute('aria-expanded');
   chip.setAttribute('aria-label','Instrument home');
   chip.title='Open R2 instrument home';
 }else{
   chip.removeAttribute('title');
   chip.setAttribute('aria-haspopup','dialog');
   chip.setAttribute('aria-controls',chapter?'story-tools':'mode-picker');
   chip.setAttribute('aria-expanded',String($(chapter?'story-tools':'mode-picker').open));
   chip.setAttribute('aria-label',chapter?'Chapters':modeLabel==='MISSY modes'?modeLabel:modeLabel+'. Open MISSY modes');
 }
 for(const [k,f] of frames)if(native(k))f.contentWindow?.postMessage({type:'shell-run',detail,visible:k===active&&!paused,run:k===active&&!paused&&(k!=='catrina'||playing)},'*');
 $('back').disabled=!inR2Page() && !inDemos() && !storyActivity && !cueDetail && !r2ComponentOpen && !overviewPart && !structureView && !molecularFocus && !modeExcursion && stack.length<2;$('play').hidden=active!=='catrina';$('play').textContent=playing?'Pause':(storyChapter()===9 && timeline?.ended?'Replay':'Play');
 $('mode-readout').textContent=modes.has(activeId)?$('mode-chip').textContent:'';
 $('where').textContent='Current · '+(routes[active][0]===destinationName(active,activeId)?routes[active][0]:routes[active][0]+' / '+destinationName(active,activeId))
   +(reading && active!=='lc480' && active!=='labs' && !inspection?' · '+reading.run+' · '+(reading.well===1?'A01':reading.well===2?'A02':'Well '+reading.well)+' · cycle '+reading.cycle:'');
 scheduleWarmup();

}
// A browser paints HTML as it streams. Hiding the frame at opacity 0 until the
// last byte is what turned a slow load into a black screen: the document was
// building the whole time, behind an invisible layer. On a slow link the frame
// stays visible so it can be watched assembling itself; it stays inert, so a
// half-built view cannot be clicked. Every module frame passes through here.
function gate(frame,on){
 if(!frame)return;
 frame.style.opacity=on?(slowLink()?'1':'0'):'1';
 frame.inert=on;
 if(on)frame.dataset.pending='true';else delete frame.dataset.pending;
}
function maybeReveal(){
 if(!slowLink())return;
 for(const f of frames.values())if(f.dataset.pending)f.style.opacity='1';
}

const STEP_PCT={0:0,1:12,2:40,3:70,4:100};
/* A quiet readout of what is actually crossing the wire: speed, megabytes and
   time left. It sits in the bottom corner of the footer, on its own thin line,
   and takes no space at all when there is nothing to report. It counts only
   bytes that really came over the network - a file served from cache arrived
   instantly and would otherwise flatter the figure. */
const net={got:0,total:0,busy:false,samples:[],stop:0,lastAdd:0,waiting:null};
function netStart(frame){net.stream=frame;net.stop=0;net.waiting=null;net.got=0;net.total=0;net.busy=true;net.samples.length=0;net.lastAdd=performance.now();}
function netTotal(t){if(t>0)net.total=t;}
function netAdd(b){
 if(!(b>0))return;
 net.waiting=null;
 const now=performance.now();
 // a load after a quiet spell starts its own count rather than adding to the last
 if(!net.busy&&net.stop&&now-net.stop>8000){net.got=0;net.total=0;net.samples.length=0;}
 net.got+=b;net.busy=true;net.lastAdd=now;
}
function netDone(){net.stream=null;net.waiting=null;net.busy=false;net.stop=performance.now();net.total=0;}
function netRate(){
 const now=performance.now();
 net.samples.push([now,net.got]);
 while(net.samples.length>2&&now-net.samples[0][0]>6000)net.samples.shift();
 const a=net.samples[0],b=net.samples[net.samples.length-1];
 const dt=(b[0]-a[0])/1000;
 return dt>0.5?Math.max(0,(b[1]-a[1])/dt):0;
}
function timeLeft(sec){
 if(!isFinite(sec)||sec<=0)return null;
 if(sec<1.5)return null;            // not worth announcing a second
 if(sec<90)return Math.round(sec)+' s left';
 const m=sec/60;
 return m<90?Math.round(m)+' min left':(Math.round(m/6)/10)+' h left';
}
// The loading panel is a modal dialog, drawn in the top layer above the footer,
// so it needs its own copy of the line. One text, two places.
const netSinks=['netstat','netstat-load'];
function showNet(text){
 for(const id of netSinks){
  const el=$(id);
  if(!el)continue;
  if(text)el.textContent=text;
  el.hidden=!text;
 }
}
function renderNet(){
 // A file in flight has no size or rate to report yet: name it and count seconds.
 const w=net.waiting;
 if(w){
  // A wait is only real while that document is still fetching. If it has
  // finished, or the frame is gone, the line must stop counting rather than
  // sit there naming a file that arrived long ago.
  let live=false;
  try{const d=w.frame&&w.frame.contentDocument;live=!!d&&d.readyState!=='complete'&&w.frame.isConnected;}catch(e){live=false;}
  if(!live)net.waiting=null;
  else{showNet('receiving '+w.name+(w.more?' +'+w.more:'')+' · '+Math.round((performance.now()-w.from)/1000)+' s');return;}
 }
 if(!net.busy&&(!net.stop||performance.now()-net.stop>5000)){showNet('');return;}
 const rate=netRate(),mb=net.got/1048576,bits=[];
 // finished: report what arrived, not a rate of zero
 // Nothing crossed the wire, so there is nothing to report: a cached module
 // should not sign off with '0.0 MiB loaded'.
 if(!net.busy){showNet(mb>=0.05?mb.toFixed(1)+' MiB loaded':'');return;}
 const idle=net.lastAdd?performance.now()-net.lastAdd:0;
 // Only the stream reader knows that an active body has ended.
 if(net.stream&&idle>6000){
  const age=Math.floor(idle/1000);
  showNet((navigator.onLine?'Waiting for data':'Offline · waiting')+' · '+age+' s'+(net.got?' · '+mb.toFixed(1)+' MiB received':''));
  return;
 }
 if(!net.stream&&net.busy&&idle>10000){netDone();return;}
 const quiet=net.busy&&idle>6000;
 // A rate of zero is not information. Say nothing rather than '0.0 KiB/s'.
 if(quiet)bits.push('waiting on the network');
 else if(rate>=52)bits.push((rate/1024).toFixed(rate<10240?1:0)+' KiB/s');
 bits.push(net.total?mb.toFixed(1)+' / '+(net.total/1048576).toFixed(1)+' MiB':mb.toFixed(1)+' MiB');
 if(net.total&&rate>0&&!quiet){const t=timeLeft((net.total-net.got)/rate);if(t)bits.push(t);}
 showNet(bits.join(' '+String.fromCharCode(183)+' '));
}
setInterval(renderNet,500);
function setPct(pct){
 const bar=$('progress');bar.max=100;
 bar.value=Math.max(Number(bar.value)||0,Math.min(100,Math.round(pct)));
 $('count').textContent=bar.value+' %';
}
function logLine(text,dedupe,atMs){
 const log=$('log');
 if(dedupe&&log.lastElementChild?.dataset.message===text)return;
 const row=document.createElement('li');if(dedupe)row.dataset.message=text;
 // atMs is when the thing actually happened. Resources inside a module are
 // all discovered in one poll, so stamping them at discovery printed one
 // identical time for every file and hid the order they really arrived in.
 const elapsed=Math.round((atMs??performance.now())-(admission?.start??bootStart));
 row.textContent=elapsed.toLocaleString('en-US')+' ms · '+text;
 log.append(row);
 while(log.childElementCount>400)log.firstElementChild.remove();
 log.parentElement&&(log.parentElement.scrollTop=log.parentElement.scrollHeight);
}
function step(n,text){
 setPct(STEP_PCT[n]??0);
 $('status').textContent=text;
 logLine(text,true);
}
// Each module is a separate same-origin document, so its own resource timeline is
// readable from here. That is where file-by-file detail and a bar with real
// resolution come from: the shell cannot see inside the fetch, but it can see
// every file the module pulls once the document itself has arrived.
function trackInner(k,f){
 if(f.__tracker){clearInterval(f.__tracker);if(net.waiting?.frame===f)net.waiting=null;}
 const seen=f.__seen||(f.__seen=new Set());let waitUrl='',waitFrom=0,waitLogged=false;
 let request=null,started=bootStart,completed=0;
 const shortName=u=>decodeURIComponent(u.split('/').pop().split('?')[0]).slice(0,44)||'document';
 const clearWait=()=>{if(net.waiting?.frame===f)net.waiting=null;};
 const poll=()=>{
  if(frames.get(k)!==f){clearInterval(timer);clearWait();return;}
  let win,perf,doc;
  try{win=f.contentWindow;if(!win||win.location.href==='about:blank')return;perf=win.performance;doc=win.document;}catch(e){clearInterval(timer);clearWait();return;}
  if(!perf||!perf.getEntriesByType)return;
  // The frame can outlive several selections. Associate progress and waits
  // with the active request, even on a retry of the same destination.
  if(admission?.k===k&&request!==admission.request){
   request=admission.request;started=admission.start;completed=0;
   waitUrl='';waitLogged=false;clearWait();
  }
  const shown=$('loading').open&&k===active;
  // The module has its own performance clock; line the two up so a file is
  // reported at the moment it finished rather than the moment it was noticed.
  let skew=performance.now()-perf.now();
  try{if(perf.timeOrigin&&performance.timeOrigin)skew=perf.timeOrigin-performance.timeOrigin;}catch(e){}
  const rows=perf.getEntriesByType('resource')
    .filter(x=>!seen.has(x.name))
    .sort((a,b)=>a.responseEnd-b.responseEnd);   // the order they really arrived
  for(const x of rows){
   seen.add(x.name);
   // A previous view may have finished between polls. Remember its URL
   // for the pending-file check without charging the new view for it.
   const ended=skew+x.responseEnd;
   if(!Number.isFinite(ended)||ended<started)continue;
   completed++;
   const fromNet=x.deliveryType!=='cache' && x.transferSize!==0;
   const kb=fromNet?(x.transferSize||0)/1024:0;
   // Only the module being opened belongs in the readout. Warm-up frames load
   // in the background and counting them left it reporting tens of megabytes
   // long after the page the user asked for was on screen.
   if(k===active)netAdd(kb*1024);
   if(shown)logLine(shortName(x.name)+' · '+(kb>=1?Math.round(kb).toLocaleString('en-US')+' KiB':kb>0?Math.round(kb*1024)+' B':x.deliveryType==='cache'?'from cache':'size unavailable')
           +' · '+Math.round(x.duration)+' ms',false,ended);
  }
  if(shown&&completed)setPct(40+Math.min(55,completed*1.6));
  // A resource has no timing entry until it has finished, so what is still in
  // flight has to be read from the document that is asking for it.
  const pending=doc.readyState==='complete'?[]:
    [...doc.querySelectorAll('script[src],link[rel=stylesheet][href]')]
      .map(e=>e.src||e.href).filter(u=>/^https?:/.test(u)&&!seen.has(u));
  if(!pending.length){waitUrl='';clearWait();return;}
  const now=performance.now(),more=pending.length-1;
  if(pending[0]!==waitUrl){waitUrl=pending[0];waitFrom=now;waitLogged=false;clearWait();}
  if(now-waitFrom<2000)return;
  if(k===active){net.waiting={frame:f,name:shortName(waitUrl),more,from:waitFrom};net.busy=true;}
  if(shown&&!waitLogged){waitLogged=true;logLine('receiving '+shortName(waitUrl)+(more?' and '+more+' more':''));}
 };
 const timer=setInterval(poll,250);
 f.__tracker=timer;f.__poll=poll;
}
function bootEvent(key,label,failed=false,cause=''){
 const repeated=!failed && bootDone.has(key) && bootRecords.some(row=>row.includes('[OK] '+label));
 bootDone.add(key);const now=performance.now();
 if(!repeated)bootRecords.push((failed?'[FAILED] ':'[OK] ')+label+' · '+Math.round(now-bootStart)+' ms');
 const badge=document.querySelector('[data-startup="'+key+'"]');
 if(badge){badge.dataset.state=failed?'failed':'ready';badge.querySelector('small').textContent=failed?'Failed':key==='analysis'?'Verified':'Ready';}
 renderStartupLog();scheduleWarmup();
}
let panelTimer=0;
function refreshPanel(){
 if(!$('loading').open){clearInterval(panelTimer);panelTimer=0;return;}
 // slowLink() cannot decide at frame-creation time, before anything has crossed
 // the wire, so the decision is revisited here while the panel polls.
 maybeReveal();
 const data=frames.get(active)?.dataset;
 const origin=admission?.origin;
 $('load-back').hidden=!origin?.k||origin.k===active&&origin.id===activeId||!frames.get(origin.k)?.dataset.ready;
 const failed=!!data?.failure || !!admission?.demoError;
 $('load-confirmed').hidden=!failed && $('retry').hidden;
 if(!$('load-confirmed').hidden){
   const stage=data?.ready?'workspace started':data?.document?'document received':'destination selected';
   const note=admission?.demoError?'Retry the demo or choose Equipment qualification in Menu.':
     failed?'Retry reopens this workspace only.':
     data?.ready?'Waiting for the view. Retry keeps the loaded workspace.':
     'Still loading. You can wait, or retry to restart this workspace.';
   textIfChanged('load-confirmed','Last confirmed step · '+stage+'. '+note);
 }
 $('load-time').textContent=((performance.now()-(admission?.start??bootStart))/1000).toFixed(1)+' s';
 $('load-size').textContent=innerWidth+' × '+innerHeight+' px';
 $('load-source').textContent=location.protocol==='file:'?'Offline files':['localhost','127.0.0.1','[::1]'].includes(location.hostname)?'Local site':location.hostname;
 $('load-phase').textContent=failed?'Needs attention':data?.ready&&admission?.training?'Preparing demo runs':data?.ready?'Rendering view':data?.document?
   (active==='analysis'?'Checking workspace':native(active)||active==='catrina-home'?'Starting Fortran':'Preparing view'):'Opening document';
}
function showPanel(){
 if(!$('wheel').open && !$('loading').open)openModal('loading');

 if($('loading').open){refreshPanel();if(!panelTimer)panelTimer=setInterval(refreshPanel,125);}
}
function complete(k,id){
 if(k==='analysis'&&id==='results'&&!transfer){
   const visitId=stack.at(-1)?.visit;
   queueMicrotask(()=>qcChain.then(()=>autoQC(visitId)));
 }
 queueMicrotask(dispatchTransfer);
 const f=frames.get(k);if(active!==k || activeId!==id || !f)return;
 clearTimeout(timer);clearTimeout(delayPanel);
 f.__poll?.();   // log what arrived since the last tick
 step(4,'Displayed '+destinationName(k,id));
 foreground(5000);inspectInputs();
 gate(f,false);
 if(k==='r2'||k==='catrina-home')requestAnimationFrame(()=>{
  if(active===k&&!f.inert)f.contentDocument?.querySelector('#simulation-resume button')?.focus({preventScroll:true});
 });
 MissyAlerts.refreshFeed?.();f.dataset.visibleDestination=id;observed(k,'View displayed');
 $('stage').setAttribute('aria-busy','false');$('loading').close();queueMicrotask(scheduleWarmup);
 if(f.__tracker){clearInterval(f.__tracker);f.__tracker=0;netDone();}
 examination.admitted();
 const entry=stack.at(-1);
 if(k==='catrina-home' && entry?.restoreDemo){
   const button=f.contentDocument?.querySelector('article[data-card="'+entry.returnCard+'"] .demo-qc');
   if(button?.getClientRects().length&&!button.disabled)button.focus({preventScroll:true});
   delete entry.restoreDemo;delete entry.returnCard;
 }
 if(k==='catrina')bootEvent(k,'CATRINA chapter frame rendered');
 if(k==='lc480')bootEvent(k,'MISSY IXO IQ document displayed');
}

async function streamFrame(f,k,url){
 const abs=new URL(url,location.href);
 const label=abs.pathname.split('/').pop()||'document';
 logLine('requesting '+label);
 if(k===active)netStart(f);
 f.__loadAbort=new AbortController();
 const r=await fetch(abs.href,{cache:'force-cache',signal:f.__loadAbort.signal});
 if(frames.get(k)!==f)return;
 if(!r.ok||!r.body)throw new Error('HTTP '+r.status);
 // The reader yields decoded bytes. Encoded lengths cannot predict decoded progress.
 const encoding=r.headers.get('Content-Encoding');
 const total=encoding&&encoding.toLowerCase()!=='identity'?0:Number(r.headers.get('Content-Length'))||0;
 if(net.stream===f)netTotal(total);
 const reader=r.body.getReader(),parts=[];
 let got=0,markT=performance.now(),markB=0,rate=0;
 for(;;){
  const {done,value}=await reader.read();
  if(done)break;
  if(frames.get(k)!==f){try{reader.cancel();}catch(e){}return;}
  parts.push(value);got+=value.length;
  if(k!==active||net.stream!==f)continue;
  netAdd(value.length);
  const now=performance.now();
  if(now-markT>1200){
   rate=(got-markB)/((now-markT)/1000);markT=now;markB=got;
   noteRate(rate/1024);
   const mb=(got/1048576).toFixed(1);
   if(total){
    setPct(12+(got/total)*56);
    const left=rate>0?Math.round((total-got)/rate):null;
    logLine(label+' · '+mb+'/'+(total/1048576).toFixed(1)+' MiB · '+(rate/1024).toFixed(0)+' KiB/s'
            +(left!=null?' · '+left+' s left':''));
   }else logLine(label+' · '+mb+' MiB · '+(rate/1024).toFixed(0)+' KiB/s');
  }
 }
 if(frames.get(k)!==f)return;
 const blob=new Blob(parts,{type:'text/html'});
 if(k===active)logLine(label+' · '+(got/1048576).toFixed(1)+' MiB received · building the view');
 if(net.stream===f)netDone();
 if(k===active)setPct(70);
 // Insert the base at a byte boundary. A decoded character count is not a byte offset.
 const head=new TextDecoder('windows-1252').decode(await blob.slice(0,4096).arrayBuffer());
 if(frames.get(k)!==f)return;
 const insert=/<head[^>]*>/i.exec(head);
 const tag='<base href="'+new URL('.',abs).href+'">';
 const offset=insert?insert.index+insert[0].length:0;
 const out=new Blob([blob.slice(0,offset),tag,blob.slice(offset)],{type:'text/html;charset=utf-8'});
 const href=f.__loadURL=URL.createObjectURL(out);
 f.addEventListener('load',()=>setTimeout(()=>URL.revokeObjectURL(href),30000),{once:true});
 f.src=href;
}
// An iframe load event also fires for HTTP errors and offline fallback documents.
const pageMarker={lc480:'qc-main',labs:'lab-a-file',pilot:'review',library:'session-guide',
 r2:'display',catrina:'display','catrina-home':'display',analysis:'analysis'};
function frameFailure(k,f,cause){
 if(frames.get(k)!==f || f.dataset.failure)return;
 clearInterval(f.__tracker);f.__tracker=0;
 if(net.waiting?.frame===f)net.waiting=null;
 const message=routes[k][0]+' could not load. '+cause+' Choose Retry or open Menu.';
 f.dataset.failure=message;observed(k,'Load failed');
 if(document.querySelector('[data-startup="'+k+'"]'))bootEvent(k,message,true);
 if(active!==k)return;
 clearTimeout(timer);clearTimeout(delayPanel);netDone();
 $('stage').setAttribute('aria-busy','false');
 $('retry').hidden=false;$('status').textContent=message;
 logLine(message);showPanel();
}
function verifyPage(k,f){
 if(f.dataset.ready)return true;
 if(location.protocol==='file:'){
   // An opaque local iframe can be verified only by the child's own signal.
   if(!native(k)&&k!=='analysis'&&k!=='catrina-home'&&!f.dataset.localMarker){
     f.dataset.arrived='yes';
     setTimeout(()=>{if(!f.dataset.localMarker)frameFailure(k,f,'The local page did not identify itself. Check the extracted folder.');},5000);
     return false;
   }
   return true;
 }
 let reason='';
 try{
   const w=f.contentWindow;
   const code=w.performance?.getEntriesByType?.('navigation')[0]?.responseStatus;
   if(code>=400)reason='The server returned HTTP '+code+'.';
   else if(!w.document.getElementById(pageMarker[k]))reason='The expected workspace is missing. Check the connection or repair the offline copy.';
   else if(k==='lc480' && (w.document.getElementById('qc-main').dataset.iqReady!=='yes' ||
           !w.document.querySelector('link[href$="shared/workspace.css"]')?.sheet))
     reason='MISSY IXO IQ did not finish starting. Check the connection or repair the installed copy.';
 }catch(error){reason='The browser blocked the page or could not reach it.';}
 if(reason)frameFailure(k,f,reason);
 return !reason;
}
// The first explicit R2 ring selection gives the engine a head start.
// No eager load on home, hover, other workspaces or constrained devices.
// Ownership transfers to visit() exactly once. Never remove an admitted frame.
let stagedR2=null,stagingExpiry=0;
function endR2Stage(claim=false){
 const f=stagedR2;
 if(!f)return;
 stagedR2=null;clearTimeout(stagingExpiry);
 if(frames.get('r2')!==f)return;
 sendTo('r2',{type:'shell-prime-r2',run:false});
 if(claim&&!f.dataset.failure){
   for(const prop of ['display','visibility','position','inset'])f.style.removeProperty(prop);
   return;
 }
 clearInterval(f.__tracker);
 if(net.waiting?.frame===f)net.waiting=null;
 frames.delete('r2');bootDone.delete('r2');observed('r2','Preparation canceled');
 f.remove();
 const badge=document.querySelector('[data-startup="r2"]');
 if(badge){badge.dataset.state='';badge.querySelector('small').textContent=pauseWarmup?'Paused':'On demand';}
}
function startR2Stage(){
 if(browsed!=='r2'||!$('wheel').open||document.hidden||active==='r2'||admission||
    frames.has('r2')||lowMemory||pauseWarmup||navigator.connection?.saveData||
    /^(slow-2g|2g|3g)$/.test(navigator.connection?.effectiveType||'')||
    (slowLink()&&!['127.0.0.1','localhost','[::1]'].includes(location.hostname)))return;
 stagedR2=makeFrame('r2',true);
 stagingExpiry=setTimeout(()=>endR2Stage(),30000);
}
$('wheel').addEventListener('close',()=>{if(!$('wheel').open)endR2Stage();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)endR2Stage();});
function makeFrame(k,prepare=false){
 const badge=document.querySelector('[data-startup="'+k+'"]');
 if(badge){badge.dataset.state='loading';badge.querySelector('small').textContent=prepare?'Preparing':'Loading';}
 const f=document.createElement('iframe');f.title=routes[k][0];if(k==='lc480')f.className='instrument-qc';if(k==='analysis')f.className='analysis-workspace';f.allow=k==='catrina'?'autoplay *; fullscreen; microphone':'fullscreen; microphone';frames.set(k,f);observed(k,'Opening document');
 if(k==='library')f.name='missy-workspaces';
 f.hidden=k!==active;gate(f,true);
 if(prepare&&k==='r2'){
   // Preserve the hidden attribute for navigation and accessibility selectors.
   // Still lay out the native viewport so the first frame uses its actual size.
   f.style.setProperty('display','block','important');
   f.style.visibility='hidden';f.style.position='absolute';f.style.inset='0';
 }
 f.addEventListener('load',()=>{
   if(frames.get(k)!==f)return;
   // An iframe inserted without a src gets about:blank and fires load for it.
   // That empty document is not the module: flagging it reports an arrival that
   // has not happened and starts a tracker with nothing to track.
   let inner='';try{inner=f.contentWindow.location.href;}catch(e){}
   if(inner==='about:blank'||f.dataset.failure||!verifyPage(k,f))return;
   f.dataset.document='yes';
   if(k==='catrina'){
     const dialog=f.contentDocument?.getElementById('cue-detail');
     if(dialog){
       // The dialog close event is queued. A keyboard user can reopen it first.
       // Pan before paint and ignore stale messages from the previous opening.
       const reveal=()=>{if(active===k&&frames.get(k)===f&&storyChapter())pageReader.cue(dialog.open)};
       new MutationObserver(reveal).observe(dialog,{attributes:true,attributeFilter:['open']});
       new ResizeObserver(()=>{if(dialog.open)reveal()}).observe(dialog);
     }
   }
   if(badge && badge.dataset.state==='loading')badge.querySelector('small').textContent=k==='analysis'?'Verifying':'Initializing';
   if(active===k && admission?.k===k)step(2,'Loaded the local '+routes[k][0]+' document');
   if(k==='analysis' && active===k)sendTo(k,{type:'shell-activate'});
   if(!native(k)&&k!=='analysis'&&k!=='catrina-home')finish(k,f);
 });
 let frameURL=routes[k][1]+(native(k)?'&direct':(k==='analysis'?'?prepare':''));
 // A frame navigation can have no initiating client ID. Identify the requesting
 // shell explicitly so an upgrade cannot switch only its child documents.
 if(confirmedWorker&&confirmedWorker===navigator.serviceWorker.controller){
  const child=new URL(frameURL,location.href);
  if(child.origin!==location.origin)throw Error('Unexpected workspace origin');
  frameURL+=(child.search?'&':'?')+'missyBuild=p10as';
 }else if(navigator.serviceWorker?.controller){
  // The first frame can precede the worker reply. Disambiguate two consoles
  // with the same URL without waiting or claiming an installed copy.
  frameURL+=(frameURL.includes('?')?'&':'?')+'missyShell=p10as';
 }
 // On a slow link the shell fetches the document itself so it can count bytes.
 // A browser reports nothing while an iframe navigation is in flight, which is
 // why minutes could pass with a single log line. The bytes are handed over as a
 // blob with a <base> injected, so the few relative references inside resolve as
 // before. Any failure falls back to the ordinary navigation.
 // Not for a URL carrying a query: a blob: address has none, and CATRINA and R2
 // read theirs to know they are inside the console. Without it they start up
 // standalone and never report ready, which hung the panel at 70 per cent.
 // A blob frame loses service-worker control in Chrome. Keep installed IQ
 // inside the worker scope even when the browser still reports online.
 const installedIQ=k==='lc480' && navigator.serviceWorker?.controller;
 if(!installedIQ&&slowLink()&&/\.html$/.test(frameURL.split('?missyBuild=')[0])) streamFrame(f,k,frameURL).catch(()=>{if(frames.get(k)!==f)return;if(net.stream===f)netDone();try{f.src=frameURL;}catch(e){}});
 else f.src=frameURL;
 $('stage').append(f);
 // Started now, not on load: load comes only after the parser-blocking files,
 // which is exactly the wait that needs reporting. One tracker per frame.
 trackInner(k,f);
 return f;
}
// A loaded IQ document can still be unpacking or checking the training runs.
// Retain the workspace on a failed demo so retry never discards real data.
let demoDeadline=0;
function iqDemoResult(f,request,result){
 const pending=admission;
 if(active!=='lc480'||frames.get('lc480')!==f||f.dataset.failure||!pending?.training||
    pending.request!==request||pending.demoWait!==request||pending.demoError)return;
 clearTimeout(demoDeadline);
 if(result.ok===true && result.count===4){
   step(3,'Verified all four embedded IXO runs');
   complete('lc480','lc480');admission=null;sync();return;
 }
 clearTimeout(timer);clearTimeout(delayPanel);
 pending.demoError=result.reason==='occupied'?'The current session contains real or staged data. Open Equipment qualification to review it.':
   result.reason==='busy'?'IQ is busy. Wait for the current import to finish and retry.':
   result.reason==='timeout'?'The training import did not confirm completion in time.':
   'IQ could not verify all four embedded demo runs.';
 $('status').textContent=pending.demoError;logLine(pending.demoError);
 $('stage').setAttribute('aria-busy','false');$('retry').hidden=false;
 observed('lc480','Demo unavailable');showPanel();
}
function requestIQDemo(f,pending){
 if(pending.demoError){
   $('status').textContent=pending.demoError;$('retry').hidden=false;
   $('stage').setAttribute('aria-busy','false');showPanel();return;
 }
 step(3,'Loading and checking four embedded IXO runs');
 if(pending.demoWait===pending.request)return;
 const request=pending.demoWait=pending.request;
 clearTimeout(demoDeadline);
 demoDeadline=setTimeout(()=>iqDemoResult(f,request,{reason:'timeout'}),90000);
 sendTo('lc480',{type:'lc480-demo',request});
}
function finish(k,f){
 if(frames.get(k)!==f||f.dataset.failure)return;
 if(!f.dataset.ready)observed(k,'Runtime ready');
 f.dataset.ready='yes';
 if(k==='analysis'){
   const badge=document.querySelector('[data-startup="analysis"]');
   badge.querySelector('small').textContent='Ready';
 }
 if(active!==k || !admission)return;
 step(3,native(k)?'Fortran runtime ready':k==='analysis'?'Analysis workspace ready':'Local document ready');
 applyTarget();
 if(!native(k)&&k!=='analysis'){
   const pending=admission,target=activeId;
   requestAnimationFrame(()=>{
    if(active!==k || target!==activeId || frames.get(k)!==f || f.dataset.failure || pending!==admission)return;
    if(k==='lc480' && pending.training){requestIQDemo(f,pending);return;}
    complete(k,target);admission=null;sync();
    if(k==='lc480' && pending.shortcut==='trends')showFinderTool('trends');
   });
 }
}
function saveDeparture(discard){
 const entry=stack.at(-1);
 if(!entry || modeExcursion)return;
 entry.reading=reading?{...reading}:null;
 if(native(active)||active==='analysis')sendTo(active,{type:'shell-save-view',visit:entry.visit,discard});
}
function visit(k,id,push=true,popped=null,departure=null){
 const training=k==='lc480' && id==='lc-demo';
 if(training)id='lc480';
 restoreNavigation();
 foreground();
 if(k==='catrina' && id==='catrina-home')k='catrina-home';
 storyActivity=0;
 $('camera-tools').hidden=true;
 if(!routes[k])return;
 if(stack.length)delete stack.at(-1).replaceOnResults;
 if(transfer&&!transfer.sent&&k!==transfer.target){transfer=null;updateSelection();}
 $('shell-notice').hidden=true;
 $('wheel').close();clearTimeout(timer);
 id=id??locations.get(k)??(k==='r2'?'drawing':k==='catrina'?'ch1':k==='analysis'?'load':k);
 // A native filter editor may share the last visible destination.
 const explicitResults=push && k==='r2' && id==='results' && inR2Page();
 const changing=explicitResults || active!==k || activeId!==id;
 if(changing&&cueDetail){sendTo('catrina',{type:'shell-close-cue'});cueDetail=false;}
 let discardedPending=false;
 if(changing && admission?.pushed && stack.at(-1)===admission.pushed){
   stack.pop();discardedPending=true;
 }
 const origin=discardedPending?admission.origin:departure||{k:active,id:activeId,excursion:modeExcursion,reading};
 if(changing){examination.reset();r2ComponentOpen=false;admission=null;molecularFocus=false;structureView=false;overviewPart=null;}
 let pushed=null;
 if(push){
   const current=stack.at(-1);
   if(explicitResults || current?.k!==k || current?.id!==id){
     if(!discardedPending)saveDeparture(false);
     pushed={k,id,visit:++nextVisit,reading:reading?{...reading}:null};
     stack.push(pushed);
   }
   modeExcursion=false;
 }
 endR2Stage(k==='r2');
 const existing=frames.get(k);
 const needsTarget=training || changing || !existing?.dataset.ready || existing?.dataset.visibleDestination!==id;
 if(needsTarget && !admission)admission={request:++nextRequest,start:performance.now(),k,id,origin,pushed,popped,training};
 else if(k==='lc480' && push && admission){
   admission={...admission,request:++nextRequest,start:performance.now(),training,demoError:null};
 }
 if(!admission?.training)clearTimeout(demoDeadline);
 if(active!==k && net.busy){netDone();net.stop=0;showNet('');}
 if(active!==k || activeId!==id){sceneProvenance=null;$('sound-hint').hidden=true;}
 active=k;activeId=id;MissyAlerts.view(k);
 for(const [key,f] of frames)f.hidden=key!==k;
 clearTimeout(delayPanel);
 if(!admission && !needsTarget){$('loading').close();sync();return;}
 restoreTarget=true;
 let f=existing;
 gate(f,true);$('stage').setAttribute('aria-busy','true');
 $('load-title').textContent=admission.training?'Load 4 IXO demos':destinationName(k,id)||routes[k][0];
 $('progress').max=100;$('progress').value=0;$('count').textContent='0 %';$('retry').hidden=true;$('log').replaceChildren();
 step(1,'Selected '+routes[k][0]+' / '+destinationName(k,id));
 if(!f?.dataset.ready || f.dataset.failure)showPanel();
 else{
   const token=admission.request;
   delayPanel=setTimeout(()=>{if(admission?.request===token)showPanel();},180);
 }
 if(!f)f=makeFrame(k);
 if(f.dataset.document)step(2,'Local '+routes[k][0]+' document is available');
 if(k==='analysis')sendTo(k,{type:'shell-activate'});
 if(f.dataset.ready)finish(k,f);
 sync();
 if(f.dataset.failure){$('stage').setAttribute('aria-busy','false');$('status').textContent=f.dataset.failure;$('retry').hidden=false;showPanel();return;}
 const token=admission?.request;
 timer=setTimeout(()=>{if(admission && admission.request===token){$('retry').hidden=false;showPanel();}},12000);
}
addEventListener('message',e=>{
 for(const [k,f] of frames){
   if(e.source!==f.contentWindow)continue;
   if(k==='lc480'&&e.data?.type==='lc480-demo-result'){
     iqDemoResult(f,e.data.request,e.data);return;
   }
   if(location.protocol==='file:' && e.data?.type==='shell-local-marker' && e.data.id===pageMarker[k] && !f.dataset.failure){
     f.dataset.localMarker='yes';
     if(f.dataset.arrived){f.dataset.document='yes';finish(k,f);}
     return;
   }
   if(k==='catrina-home'&&e.data?.type==='shell-run-ready'&&!f.dataset.failure){
     f.dataset.runReady='yes';
     bootEvent(k,'CATRINA workbench runtime loaded');
     finish(k,f);dispatchTransfer();
   }
   if(k==='catrina-home'&&e.data?.type==='shell-failed'){
     observed(k,'Startup failed');f.dataset.failure='Workbench unavailable. Retry loading the local engine.';
     bootEvent(k,f.dataset.failure,true);
     if(active===k){clearTimeout(timer);netDone();$('stage').setAttribute('aria-busy','false');$('status').textContent=f.dataset.failure;$('retry').hidden=false;showPanel();}
   }
   if(e.data?.type==='shell-generation-full'&&k===active&&['catrina','catrina-home'].includes(k)){
     announce('caution','CATRINA refused generation: insufficient history space.'+(Number.isInteger(e.data.filed)?' Filed runs: '+e.data.filed+'.':''),'Save runs to disk before reloading. The run bucket is temporary.');
   }
   if(k==='analysis'&&e.data?.type==='qc-stage'&&transfer?.run.group&&e.data.request===transfer.request)qcStep(e.data.step,e.data.text);
   if(e.data?.type==='shell-runs-imported'&&transfer?.sent&&k===transfer.target&&e.data.request===transfer.request){
     const result=e.data,run=transfer.run,load=transfer.transientLoad;
     if(result.count>0 && load?.id==='load' && active==='analysis'){
       if(stack.at(-2)===load && stack.at(-1)?.id==='results')stack.splice(-2,1);
       else if(stack.at(-1)===load)load.replaceOnResults=true;
     }
     if(run.archives)qcBusy.close();transfer=null;updateSelection();
     if(run.group){
       clearTimeout(qcDeadline);
       if(result.count){
         run.group.pending=run.group.batch.length!==result.count;
         qcStep(6,'Verified '+result.count+' run IDs and the active SOP checksum');
       }else{run.group.pending=false}
       qcOptions();qcBusy.close();
     }else if(k==='analysis'){qcOptions()}
     if(result.count&&run.job){
       if(k==='catrina-home'){
        const original=new Uint8Array(result.original);
        if(original.length!==run.bytes.length||!original.every((v,i)=>v===run.bytes[i])){announce('caution','Original archive verification failed.');return;}
        run.job.returned=original;
       }
       jobSteps[run.i]=k==='catrina-home'?1:k==='r2'?2:3;jobUI();
     }
     if(result.count&&(run.batch||run.archives))announce('advisory',result.count+' captured run(s) opened in MISSY analysis.');
     else if(result.count)announce('advisory','Run accepted by '+routes[k][0]+'.');
     else announce('caution','Run not imported. '+(result.rejected?.[0]?.reason||'The module refused this file.'));
   }
   if(e.data?.type==='shell-failed'&&transfer?.target===k){transfer=null;updateSelection();}
   if(f===stagedR2&&e.data?.type==='shell-prepared'&&!f.dataset.failure)
     sendTo('r2',{type:'shell-prime-r2',run:true});
   if((native(k) && e.data?.type==='shell-prepared') || (k==='analysis' && e.data?.type==='shell-analysis-ready'))finish(k,f);
   if(active===k && admission?.k===k && e.data?.type==='shell-nav-progress' &&
     (e.data.request==null || e.data.request===admission.request) && typeof e.data.message==='string')step(3,e.data.message);
   return;
 }
});
addEventListener('message',e=>{
 const f=frames.get(active);
 if(['shell-failed','shell-analysis-failed'].includes(e.data?.type)){
   for(const [k,frame] of frames)if((native(k)||k==='analysis')&&e.source===frame.contentWindow){frame.dataset.failure=String(e.data.message||'Unavailable');observed(k,'Startup failed');}
 }
 if(e.source!==f?.contentWindow || !(native(active)||active==='analysis'))return;
 if(['shell-failed','shell-analysis-failed'].includes(e.data?.type)){
   clearTimeout(timer);clearTimeout(delayPanel);netDone();$('stage').setAttribute('aria-busy','false');showPanel();
   const cause=String(e.data.message||'The runtime did not report a cause.');
   $('status').textContent=routes[active][0]+' could not start. Choose Retry or open Menu. ('+cause+')';
   if(active==='catrina')bootEvent(active,routes[active][0]+' unavailable: '+cause,true,cause);
   $('retry').hidden=false;
 }else if(active==='catrina' && e.data?.type==='shell-transport'){
   if(playing!==e.data.playing){playing=e.data.playing;sync();}
 }
});
addEventListener('message',e=>{
 if(e.source!==frames.get(active)?.contentWindow)return;
 const d=e.data;
 if(active==='lc480')return;
 if(d?.type==='shell-examination' && native(active)){
   examination.receive(d);
   syncExamination();updateGrace();return;
 }
 if(d?.type==='shell-runs-exported' && d.bytes instanceof ArrayBuffer && /[.]rdmlt$/i.test(d.name)){
   let from='';for(const [k,f] of frames)if(f.contentWindow===e.source)from=k;
   poolAdd(from||active,d.name||'run.rdmlt',new Uint8Array(d.bytes),['catrina-home','r2'].includes(from) && d.generatedSource instanceof Uint8Array?d.generatedSource:null);return;
 }
 if(d?.type==='missy-module-transfer' && active==='library' && e.source===frames.get('library')?.contentWindow && ['catrina','r2','analysis','lc480','pilot'].includes(d.module)){
   visit(d.module);return;
 }
 if(d?.type==='shell-audio-gesture' && storyChapter()===d.chapter){$('sound-hint').hidden=!d.needed;return;}
 if(d?.type==='shell-audio-blocked' && storyChapter()===d.chapter && playing){
   playing=false;sync();return;
 }
 if(d?.type==='shell-audio-error' && storyChapter()===d.chapter){
   playing=false;sync();announce('caution','Chapter narration could not be loaded.','Reopen the chapter from the participant folder.');return;
 }
 if(d?.type==='shell-cue-detail' && active==='catrina'){
   const dialog=frames.get(active)?.contentDocument?.getElementById('cue-detail');
   if(!storyChapter()||!dialog||dialog.open!==(d.open===true))return;
   cueDetail=dialog.open;
   if(cueDetail)playing=false;
   sync();pageReader.cue(cueDetail);return;
 }
 if(d?.type==='shell-cue-model' && active==='catrina' && storyChapter()){
   if(d.id==='markers' || entries('r2').some(view=>view.id===d.id)){
     playing=false;
     visit(d.id==='markers'?'markers':'r2',d.id);
   }
   return;
 }
 if(d?.type==='shell-story-time' && storyChapter()===d.chapter){
   showPosition(d);
   if(d.ended && d.chapter===9 && playing){playing=false;sync();}
   return;
 }
 if(d?.type==='shell-parts' && detail && storyChapter()===d.chapter && Array.isArray(d.parts)){
   const select=$('part-select');
   select.replaceChildren(new Option('Choose a visible part',''));
   for(const part of d.parts)select.add(new Option(part.name,String(part.id)));
   if(overviewPart)select.value=String(overviewPart.id);
   $('part-select-label').hidden=!d.parts.length;return;
 }
 if(d?.type==='shell-r2-part-state' && active==='r2'){r2ComponentOpen=Number(d.part)>0;sync();return;}
 if(d?.type==='shell-overview-part' && storyChapter()===d.chapter){
   overviewPart=d.part||null; $('part-select').value=overviewPart?String(overviewPart.id):'';
   if(overviewPart)playing=false;
   sync();revealControls();return;
 }
 if(d?.type==='shell-inspect-structure-open' && active==='catrina'){
   overviewPart=null;structureView=true;playing=false;sync();return;
 }
 if(d?.type==='shell-focus-state' && active==='catrina'){
   structureView=d.inStructure===true;
   molecularFocus=d.focused===true;updateGrace();
   $('back').disabled=!inR2Page() && !inDemos() && !storyActivity && !cueDetail && !r2ComponentOpen && !overviewPart && !structureView && !molecularFocus && !modeExcursion && stack.length<2;
   return;
 }
 if(d?.type==='shell-back'){back(d.exact===true);return;}
 if(d?.request!=null && d.request!==admission?.request)return;
 if(d?.type==='shell-navigation-error'){
   if(d.request!=null && admission){
     const {origin,pushed,popped}=admission;admission=null;
     if(pushed && stack.at(-1)===pushed && origin.k)stack.pop();
     if(popped)stack.push(popped);
     if(origin.k){
       modeExcursion=origin.excursion;reading=origin.reading;
       visit(origin.k,origin.id,false);
     }
   }
   announce('caution','The requested view did not open.','Open Menu to select another destination.',d.message||'The runtime did not report a cause.');return;
 }
 if(d?.type==='shell-reading' && typeof d.run==='string' && Number.isInteger(d.well) && Number.isInteger(d.cycle) && d.cycle>0){
   reading={run:d.run,well:d.well,cycle:d.cycle};sync();
 }else if(d?.type==='shell-location' && !restoreTarget && (native(active)||active==='analysis') && entries(active).some(x=>x.id===d.id)){
   if(admission){
     if(d.request!==admission.request || d.id!==admission.id || !d.painted)return;
     const shortcut=admission.shortcut;
     complete(active,d.id);
     if(active==='analysis' && d.id==='sop' && shortcut==='preview')showFinderTool(shortcut);
     if(active==='r2' && admission.pushed)recordR2Open(d.id);
     admission=null;
   }
   if(active==='analysis' && !modeExcursion && !modes.has(d.id) && !d.painted &&
      stack.at(-1)?.k===active && stack.at(-1).id!==d.id){
     const top=stack.at(-1),replace=top.replaceOnResults && d.id==='results';
     delete top.replaceOnResults;
     if(!replace)stack.push({k:active,id:d.id,visit:++nextVisit,reading:reading?{...reading}:null});
     sendTo('analysis',{type:'shell-view-visit',visit:stack.at(-1)?.visit,id:d.id});
   }
   activeId=d.id;frames.get(active).dataset.visibleDestination=d.id;locations.set(active,d.id);if(active==='analysis'&&!modes.has(d.id))analysisPage=d.id;
   if(stack.length && !modeExcursion && !(active==='analysis'&&modes.has(d.id))){const entry=stack.at(-1);entry.k=active;entry.id=d.id;}sync();
 }
});
function openMenu(){
 restoreNavigation();
 menuTopicCounts=new Map(r2TopicCounts);
 $('detail').hidden=active!=='catrina'||!/^ch[1-9]$/.test(activeId);$('detail').textContent=$('camera-tools').hidden?'Scene controls':'Close controls';clearTimeout(timer);clearTimeout(delayPanel);$('loading').close();browsed=groupOf(active);topic='All';drawMenu();
 if($('wheel').open)sync();else openModal('wheel');
 focusSelection($('modules'));
}
function resume(){visit(active,activeId,false);$('menu').focus();}
addEventListener('message',e=>{
 const frame=frames.get('catrina-home');
 if(frame && e.source===frame.contentWindow && e.data?.type==='demo-page'){
   frame.dataset.demoPage=String(e.data.open===true);
   if(active==='catrina-home')sync();
 }
});
function inR2Page(){return active==='r2' && frames.get(active)?.dataset.r2Back==='true';}
addEventListener('message',e=>{
 const r=frames.get('r2'), w=frames.get('catrina-home');
 if(r && e.source===r.contentWindow && e.data?.type==='r2-local-back'){
   r.dataset.r2Back=String(e.data.open===true);
   if(active==='r2')sync();
 }
 const pilot=frames.get('pilot');
 if(pilot && e.source===pilot.contentWindow && e.data?.type==='review-protocol')pilot.dataset.protocol=String(e.data.open===true);
 if(r && e.source===r.contentWindow && e.data?.type==='workbench-modal'){
   r.dataset.modal=String(e.data.open===true);
   if(active==='r2')sync();
 }
 if(w && active==='catrina-home' && e.source===w.contentWindow && e.data?.type==='demo-to-qc'){
   if(transfer){announce('caution','Finish the current run transfer first.');return}
   const archives=e.data.archives;
   if(stack.at(-1)?.k==='catrina-home' && /^\d+$/.test(e.data.returnCard))stack.at(-1).returnCard=e.data.returnCard;
   if(Array.isArray(archives)&&archives.length&&archives.length<=62)sendRun({archives},'analysis');
   return;
 }
 if(w && e.source===w.contentWindow && e.data?.type==='demo-screen'){
   w.dataset.demoScreen=String(e.data.open===true);
   if(active==='catrina-home')sync();
 }
 if(w && e.source===w.contentWindow && e.data?.type==='workbench-modal'){
   w.dataset.modal=String(e.data.open===true);
   if(active==='catrina-home')sync();
 }
});
function inDemos(){return active==='catrina-home' && frames.get(active)?.dataset.demoPage==='true';}
function back(exact=false){
 if(active==='pilot'&&frames.get(active)?.dataset.protocol==='true'){sendTo(active,{type:'review-back'});return;}
 if(inDemos()){sendTo(active,{type:'workbench-back'});return;}
 if(storyActivity){sendTo('catrina',{type:'story-return',chapter:storyChapter()});storyActivity=0;playing=false;sync();return;}
 if(exact!==true && examination.editing && examination.escape())return;
 if(inR2Page()){sendTo('r2',{type:'r2-go-back'});return;}
 if(exact!==true && r2ComponentOpen && active==='r2'){sendTo('r2',{type:'shell-r2-part-back'});return;}
 if(cueDetail && active==='catrina'){sendTo('catrina',{type:'shell-close-cue'});return;}
 if(exact!==true && overviewPart && active==='catrina'){sendTo(active,{type:'shell-clear-part'});return;}
 if(exact!==true && (structureView||molecularFocus) && active==='catrina'){sendTo(active,{type:'shell-focus-back'});return;}
 const departure={k:active,id:activeId,excursion:modeExcursion,reading:reading?{...reading}:null};
 let popped=null;
 if(modeExcursion)modeExcursion=false;
 else{
   if(stack.length<2)return;
   saveDeparture(true);
   popped=stack.pop();
 }
 const entry=stack.at(-1);
 reading=entry.reading?{...entry.reading}:null;
 entry.restoreDemo=!!entry.returnCard && popped?.k==='analysis';
 visit(entry.k,entry.id,false,popped,departure);
}
function full(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});}
const wheelSvg=$('modules').ownerSVGElement;
// The square viewBox uses the smaller content dimension (meet).
// Avoid a synchronous screen transform query when the modal opens.
new ResizeObserver(([entry])=>{
 const {width,height}=entry.contentRect;
 const side=Math.min(width,height);
 if(side<=0)return;
 const minimum=String(16.1*360/side)+'px';
 if(wheelSvg.style.getPropertyValue('--arc-min')!==minimum)wheelSvg.style.setProperty('--arc-min',minimum);
}).observe(wheelSvg);
$('file-source').onclick=()=>{$('source-picker').close();visit('analysis','load');announce('advisory','Choose an experiment file to inspect its data.');};
$('cancel-source').onclick=()=>$('source-picker').close();
const ns='http://www.w3.org/2000/svg';
function element(tag,attrs){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;}
// Follow the centre of each Fortran-generated sector. Reverse the lower arcs
// so the words always run in the readable direction.
const arcMeasure=document.createElement('canvas').getContext('2d');
// Labels use one fixed system font. Bound the cache even when labels change.
arcMeasure.font='600 100px system-ui';
const arcWidths=new Map();
function textWidth(str){
 if(arcWidths.has(str))return arcWidths.get(str);
 if(arcWidths.size>=256)arcWidths.clear();
 const width=arcMeasure.measureText(str).width/100;
 arcWidths.set(str,width);
 return width;
}
function arcLabel(group,key,index,count,radius,role,label,number=''){
 const a=(index+.5)*2*Math.PI/count-Math.PI/2;
 const dir=Math.sin(a)>1e-6?-1:1;
 const half=Math.min(1.16,Math.PI/count-.043);

 const words=label.trim().split(/\s+/);
 const size=role==='module'?7.3:7.6;
 const available=2*half*(radius-6)*.94;
 let rows=[label];
 if(textWidth(label)*size>available && words.length>1){
   let best=Infinity;
   for(let i=1;i<words.length;i++){
     const pair=[words.slice(0,i).join(' '),words.slice(i).join(' ')];
     const width=Math.max(...pair.map(textWidth));
     if(width<best){best=width;rows=pair;}
   }
 }
 const font=Math.min(size,available/Math.max(...rows.map(textWidth)));
 const labels=number?[number.padStart(2,'0'),...rows]:rows;
 const defs=element('defs',{});group.append(defs);
 labels.forEach((v,line)=>{
   const num=number&&line===0;
   const r=radius-dir*((line-(labels.length-1)/2)*(font+1.6)+.33*font);
   const id='arc-'+key+'-'+index+'-'+line;
   const point=t=>[r*Math.cos(t),r*Math.sin(t)].join(' ');
   const d='M'+point(a-dir*half)+' A'+r+' '+r+' 0 0 '+(dir>0?1:0)+' '+point(a+dir*half);
   defs.append(element('path',{id,d,fill:'none',stroke:'none'}));
   const text=element('text',{'aria-hidden':'true','text-anchor':'middle',style:'font-size:'+(num?5.4:font)+'px'});
   if(num)text.setAttribute('class','number');
   const path=element('textPath',{href:'#'+id,startOffset:'50%'});
   path.textContent=v;text.append(path);group.append(text);
 });
}
function focusSelection(node){
 const selected=node.querySelector('[aria-pressed=true]');
 if(selected && document.activeElement!==selected)selected.focus();
}
// Only retain the live ring. A redraw can change actions even if all the
// visible labels match, so always dispatch against the latest item list.
const renderedRings=new WeakMap();
function ring(node,items,geometry,scale,role,action){
 const tabStop=Math.max(0,items.findIndex(item=>item.selected));
 const last=renderedRings.get(node);
 const fill=(it,i)=>it.color||(it.selected?'#ffb378':role==='topic'?'#ad96c7':i%2?'#d7a8cc':'#e9b5a0');
 if(last && (role==='module'||last.group===browsed) && last.geometry===geometry && items.length===node.childElementCount &&
   items.every((it,i)=>it.id===last.items[i].id && it.label===last.items[i].label && it.short===last.items[i].short)){
   items.forEach((it,i)=>{
     const g=node.children[i],old=last.items[i];
     if(it.selected!==old.selected || it.color!==old.color){
       if(role!=='destination')g.setAttribute('aria-pressed',String(!!it.selected));
       else if(it.selected)g.setAttribute('aria-current','page');
       else g.removeAttribute('aria-current');
       g.firstElementChild.setAttribute('fill',fill(it,i));
     }
     if(g.tabIndex!==(i===tabStop?0:-1))g.setAttribute('tabindex',i===tabStop?'0':'-1');
   });
   last.items=items;last.action=action;
   return;
 }
 const current={items,action,geometry,group:browsed};
 renderedRings.set(node,current);
 const parts=items.map((it,i)=>{
   const sector=geometry[i],{path}=sector,selected=it.selected;
   const number=role==='destination'?(browsed==='catrina'&&/^ch\d+$/.test(it.id)?it.id.slice(2):browsed==='analysis'&&sections.some(v=>v.id===it.id)?String(sections.findIndex(v=>v.id===it.id)+1):''):'';
   const g=element('g',{class:'sector '+role,role:'button',tabindex:i===tabStop?'0':'-1','aria-label':it.label});
   if(role==='destination')g.dataset.destinationId=it.id;
   if(role==='topic')g.dataset.groupBy='function';
   if(role==='destination'){if(selected)g.setAttribute('aria-current','page');}else g.setAttribute('aria-pressed',String(!!selected));
   g.append(element('path',{fill:fill(it,i),d:path,transform:'scale('+scale+')'}));
   const title=element('title',{});title.textContent=it.label;g.append(title);
   arcLabel(g,node.id,i,items.length,role==='module'?42.6:141*scale,role,it.short||it.label,number);
   g.onfocus=()=>{
     if(g.tabIndex===0)return;
     node.querySelector('[tabindex="0"]')?.setAttribute('tabindex','-1');
     g.setAttribute('tabindex','0');
   };
   g.onclick=()=>current.action(current.items[i]);g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();g.onclick();}else if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();node.children[(i+items.length+(e.key==='ArrowRight'?1:-1))%items.length].focus();}};
   return g;
 });node.replaceChildren(...parts);
}
function drawMenu(){
 if(browsed!=='r2')endR2Stage();
 if(!window.MissyRadialLayout||!window.MissyRadialRings){
   let count=1;
   try{count=Number(sessionStorage.getItem('ringFallbacks')||0)+1;sessionStorage.setItem('ringFallbacks',String(count));}catch{}
   console.warn('Using embedded menu geometry', {count,protocol:location.protocol,layout:!!window.MissyRadialLayout,rings:!!window.MissyRadialRings});
 // Same generated sectors for offline navigation if the layout script failed to load.
 // Generated by shared/tools/radial_layout.f90. Coordinates are SVG viewBox units.
window.MissyRadialLayout=
[
{"path":"M5.608982,-169.907443 A170.000000 170.000000 0 0 1 169.907443,-5.608982 L76.958077,-2.540539 A77.000000 77.000000 0 0 0 2.540539,-76.958077 Z","x":87.681241,"y":-82.681241,"topicX":52.404664,"topicY":-107.382166},
{"path":"M169.907443,5.608982 A170.000000 170.000000 0 0 1 5.608982,169.907443 L2.540539,76.958077 A77.000000 77.000000 0 0 0 76.958077,2.540539 Z","x":87.681241,"y":92.681241,"topicX":52.404664,"topicY":117.382166},
{"path":"M-5.608982,169.907443 A170.000000 170.000000 0 0 1 -169.907443,5.608982 L-76.958077,2.540539 A77.000000 77.000000 0 0 0 -2.540539,76.958077 Z","x":-87.681241,"y":92.681241,"topicX":-52.404664,"topicY":117.382166},
{"path":"M-169.907443,-5.608982 A170.000000 170.000000 0 0 1 -5.608982,-169.907443 L-2.540539,-76.958077 A77.000000 77.000000 0 0 0 -76.958077,-2.540539 Z","x":-87.681241,"y":-82.681241,"topicX":-52.404664,"topicY":-107.382166} 
]
;
window.MissyRadialRings={
1:
[
{"path":"M5.641976,-170.906899 A171.000000 171.000000 0 1 1 -5.641976,-170.906899 L-3.662335,-110.939566 A111.000000 111.000000 0 1 0 3.662335,-110.939566 Z","x":0.000000,"y":146.000000} 
]
,
2:
[
{"path":"M5.641976,-170.906899 A171.000000 171.000000 0 0 1 5.641976,170.906899 L3.662335,110.939566 A111.000000 111.000000 0 0 0 3.662335,-110.939566 Z","x":141.000000,"y":5.000000},
{"path":"M-5.641976,170.906899 A171.000000 171.000000 0 0 1 -5.641976,-170.906899 L-3.662335,-110.939566 A111.000000 111.000000 0 0 0 -3.662335,110.939566 Z","x":-141.000000,"y":5.000000} 
]
,
3:
[
{"path":"M5.641976,-170.906899 A171.000000 171.000000 0 0 1 150.830704,80.567355 L97.907650,52.298108 A111.000000 111.000000 0 0 0 3.662335,-110.939566 Z","x":122.109582,"y":-65.500000},
{"path":"M145.188728,90.339544 A171.000000 171.000000 0 0 1 -145.188728,90.339544 L-94.245315,58.641458 A111.000000 111.000000 0 0 0 94.245315,58.641458 Z","x":0.000000,"y":146.000000},
{"path":"M-150.830704,80.567355 A171.000000 171.000000 0 0 1 -5.641976,-170.906899 L-3.662335,-110.939566 A111.000000 111.000000 0 0 0 -97.907650,52.298108 Z","x":-122.109582,"y":-65.500000} 
]
,
4:
[
{"path":"M5.641976,-170.906899 A171.000000 171.000000 0 0 1 170.906899,-5.641976 L110.939566,-3.662335 A111.000000 111.000000 0 0 0 3.662335,-110.939566 Z","x":99.702056,"y":-94.702056,"topicX":59.589175,"topicY":-122.789398},
{"path":"M170.906899,5.641976 A171.000000 171.000000 0 0 1 5.641976,170.906899 L3.662335,110.939566 A111.000000 111.000000 0 0 0 110.939566,3.662335 Z","x":99.702056,"y":104.702056,"topicX":59.589175,"topicY":132.789398},
{"path":"M-5.641976,170.906899 A171.000000 171.000000 0 0 1 -170.906899,5.641976 L-110.939566,3.662335 A111.000000 111.000000 0 0 0 -3.662335,110.939566 Z","x":-99.702056,"y":104.702056,"topicX":-59.589175,"topicY":132.789398},
{"path":"M-170.906899,-5.641976 A171.000000 171.000000 0 0 1 -5.641976,-170.906899 L-3.662335,-110.939566 A111.000000 111.000000 0 0 0 -110.939566,-3.662335 Z","x":-99.702056,"y":-94.702056,"topicX":-59.589175,"topicY":-122.789398} 
]
,
5:
[
{"path":"M5.641976,-170.906899 A171.000000 171.000000 0 0 1 160.798654,-58.178974 L104.378073,-37.765299 A111.000000 111.000000 0 0 0 3.662335,-110.939566 Z","x":82.877721,"y":-109.071396},
{"path":"M164.285586,-47.447298 A171.000000 171.000000 0 0 1 105.021009,134.950316 L68.171532,87.599328 A111.000000 111.000000 0 0 0 106.641521,-30.799123 Z","x":134.098969,"y":48.571396},
{"path":"M95.892100,141.582856 A171.000000 171.000000 0 0 1 -95.892100,141.582856 L-62.245749,91.904661 A111.000000 111.000000 0 0 0 62.245749,91.904661 Z","x":0.000000,"y":146.000000},
{"path":"M-105.021009,134.950316 A171.000000 171.000000 0 0 1 -164.285586,-47.447298 L-106.641521,-30.799123 A111.000000 111.000000 0 0 0 -68.171532,87.599328 Z","x":-134.098969,"y":48.571396},
{"path":"M-160.798654,-58.178974 A171.000000 171.000000 0 0 1 -5.641976,-170.906899 L-3.662335,-110.939566 A111.000000 111.000000 0 0 0 -104.378073,-37.765299 Z","x":-82.877721,"y":-109.071396} 
]
,
6:
[
{"path":"M5.641976,-170.906899 A171.000000 171.000000 0 0 1 145.188728,-90.339544 L94.245315,-58.641458 A111.000000 111.000000 0 0 0 3.662335,-110.939566 Z","x":70.500000,"y":-117.109582},
{"path":"M150.830704,-80.567355 A171.000000 171.000000 0 0 1 150.830704,80.567355 L97.907650,52.298108 A111.000000 111.000000 0 0 0 97.907650,-52.298108 Z","x":141.000000,"y":5.000000},
{"path":"M145.188728,90.339544 A171.000000 171.000000 0 0 1 5.641976,170.906899 L3.662335,110.939566 A111.000000 111.000000 0 0 0 94.245315,58.641458 Z","x":70.500000,"y":127.109582},
{"path":"M-5.641976,170.906899 A171.000000 171.000000 0 0 1 -145.188728,90.339544 L-94.245315,58.641458 A111.000000 111.000000 0 0 0 -3.662335,110.939566 Z","x":-70.500000,"y":127.109582},
{"path":"M-150.830704,80.567355 A171.000000 171.000000 0 0 1 -150.830704,-80.567355 L-97.907650,-52.298108 A111.000000 111.000000 0 0 0 -97.907650,52.298108 Z","x":-141.000000,"y":5.000000},
{"path":"M-145.188728,-90.339544 A171.000000 171.000000 0 0 1 -5.641976,-170.906899 L-3.662335,-110.939566 A111.000000 111.000000 0 0 0 -94.245315,-58.641458 Z","x":-70.500000,"y":-117.109582} 
]
,
7:
[
{"path":"M5.641976,-170.906899 A171.000000 171.000000 0 0 1 130.102680,-110.969783 L84.452617,-72.033017 A111.000000 111.000000 0 0 0 3.662335,-110.939566 Z","x":61.177607,"y":-122.036610},
{"path":"M137.138109,-102.147634 A171.000000 171.000000 0 0 1 167.877364,32.529843 L108.973026,21.115863 A111.000000 111.000000 0 0 0 89.019474,-66.306359 Z","x":137.464836,"y":-26.375452},
{"path":"M165.366448,43.530883 A171.000000 171.000000 0 0 1 79.236969,151.533834 L51.434524,98.364067 A111.000000 111.000000 0 0 0 107.343133,28.256889 Z","x":110.238239,"y":92.912062},
{"path":"M69.070480,156.429757 A171.000000 171.000000 0 0 1 -69.070480,156.429757 L-44.835224,101.542123 A111.000000 111.000000 0 0 0 44.835224,101.542123 Z","x":0.000000,"y":146.000000},
{"path":"M-79.236969,151.533834 A171.000000 171.000000 0 0 1 -165.366448,43.530883 L-107.343133,28.256889 A111.000000 111.000000 0 0 0 -51.434524,98.364067 Z","x":-110.238239,"y":92.912062},
{"path":"M-167.877364,32.529843 A171.000000 171.000000 0 0 1 -137.138109,-102.147634 L-89.019474,-66.306359 A111.000000 111.000000 0 0 0 -108.973026,21.115863 Z","x":-137.464836,"y":-26.375452},
{"path":"M-130.102680,-110.969783 A171.000000 171.000000 0 0 1 -5.641976,-170.906899 L-3.662335,-110.939566 A111.000000 111.000000 0 0 0 -84.452617,-72.033017 Z","x":-61.177607,"y":-122.036610} 
]
,
8:
[
{"path":"M5.641976,-170.906899 A171.000000 171.000000 0 0 1 116.859948,-124.838907 L75.856457,-81.035781 A111.000000 111.000000 0 0 0 3.662335,-110.939566 Z","x":53.958364,"y":-125.267014},
{"path":"M124.838907,-116.859948 A171.000000 171.000000 0 0 1 170.906899,-5.641976 L110.939566,-3.662335 A111.000000 111.000000 0 0 0 81.035781,-75.856457 Z","x":130.267014,"y":-48.958364},
{"path":"M170.906899,5.641976 A171.000000 171.000000 0 0 1 124.838907,116.859948 L81.035781,75.856457 A111.000000 111.000000 0 0 0 110.939566,3.662335 Z","x":130.267014,"y":58.958364},
{"path":"M116.859948,124.838907 A171.000000 171.000000 0 0 1 5.641976,170.906899 L3.662335,110.939566 A111.000000 111.000000 0 0 0 75.856457,81.035781 Z","x":53.958364,"y":135.267014},
{"path":"M-5.641976,170.906899 A171.000000 171.000000 0 0 1 -116.859948,124.838907 L-75.856457,81.035781 A111.000000 111.000000 0 0 0 -3.662335,110.939566 Z","x":-53.958364,"y":135.267014},
{"path":"M-124.838907,116.859948 A171.000000 171.000000 0 0 1 -170.906899,5.641976 L-110.939566,3.662335 A111.000000 111.000000 0 0 0 -81.035781,75.856457 Z","x":-130.267014,"y":58.958364},
{"path":"M-170.906899,-5.641976 A171.000000 171.000000 0 0 1 -124.838907,-116.859948 L-81.035781,-75.856457 A111.000000 111.000000 0 0 0 -110.939566,-3.662335 Z","x":-130.267014,"y":-48.958364},
{"path":"M-116.859948,-124.838907 A171.000000 171.000000 0 0 1 -5.641976,-170.906899 L-3.662335,-110.939566 A111.000000 111.000000 0 0 0 -75.856457,-81.035781 Z","x":-53.958364,"y":-125.267014} 
]
,
9:
[
{"path":"M5.641976,-170.906899 A171.000000 171.000000 0 0 1 105.534833,-134.548872 L68.505067,-87.338742 A111.000000 111.000000 0 0 0 3.662335,-110.939566 Z","x":48.224840,"y":-127.496660},
{"path":"M114.178841,-127.295688 A171.000000 171.000000 0 0 1 167.330720,-35.233933 L108.618187,-22.871150 A111.000000 111.000000 0 0 0 74.116090,-82.630534 Z","x":122.109582,"y":-65.500000},
{"path":"M169.290158,-24.121410 A171.000000 171.000000 0 0 1 150.830704,80.567355 L97.907650,52.298108 A111.000000 111.000000 0 0 0 109.890103,-15.657757 Z","x":138.857893,"y":29.484393},
{"path":"M145.188728,90.339544 A171.000000 171.000000 0 0 1 63.755325,158.670282 L41.385036,102.996499 A111.000000 111.000000 0 0 0 94.245315,58.641458 Z","x":90.633053,"y":113.012266},
{"path":"M53.151879,162.529621 A171.000000 171.000000 0 0 1 -53.151879,162.529621 L-34.502097,105.501684 A111.000000 111.000000 0 0 0 34.502097,105.501684 Z","x":0.000000,"y":146.000000},
{"path":"M-63.755325,158.670282 A171.000000 171.000000 0 0 1 -145.188728,90.339544 L-94.245315,58.641458 A111.000000 111.000000 0 0 0 -41.385036,102.996499 Z","x":-90.633053,"y":113.012266},
{"path":"M-150.830704,80.567355 A171.000000 171.000000 0 0 1 -169.290158,-24.121410 L-109.890103,-15.657757 A111.000000 111.000000 0 0 0 -97.907650,52.298108 Z","x":-138.857893,"y":29.484393},
{"path":"M-167.330720,-35.233933 A171.000000 171.000000 0 0 1 -114.178841,-127.295688 L-74.116090,-82.630534 A111.000000 111.000000 0 0 0 -108.618187,-22.871150 Z","x":-122.109582,"y":-65.500000},
{"path":"M-105.534833,-134.548872 A171.000000 171.000000 0 0 1 -5.641976,-170.906899 L-3.662335,-110.939566 A111.000000 111.000000 0 0 0 -68.505067,-87.338742 Z","x":-48.224840,"y":-127.496660} 
]
,
10:
[
{"path":"M5.641976,-170.906899 A171.000000 171.000000 0 0 1 95.892100,-141.582856 L62.245749,-91.904661 A111.000000 111.000000 0 0 0 3.662335,-110.939566 Z","x":43.571396,"y":-129.098969},
{"path":"M105.021009,-134.950316 A171.000000 171.000000 0 0 1 160.798654,-58.178974 L104.378073,-37.765299 A111.000000 111.000000 0 0 0 68.171532,-87.599328 Z","x":114.071396,"y":-77.877721},
{"path":"M164.285586,-47.447298 A171.000000 171.000000 0 0 1 164.285586,47.447298 L106.641521,30.799123 A111.000000 111.000000 0 0 0 106.641521,-30.799123 Z","x":141.000000,"y":5.000000},
{"path":"M160.798654,58.178974 A171.000000 171.000000 0 0 1 105.021009,134.950316 L68.171532,87.599328 A111.000000 111.000000 0 0 0 104.378073,37.765299 Z","x":114.071396,"y":87.877721},
{"path":"M95.892100,141.582856 A171.000000 171.000000 0 0 1 5.641976,170.906899 L3.662335,110.939566 A111.000000 111.000000 0 0 0 62.245749,91.904661 Z","x":43.571396,"y":139.098969},
{"path":"M-5.641976,170.906899 A171.000000 171.000000 0 0 1 -95.892100,141.582856 L-62.245749,91.904661 A111.000000 111.000000 0 0 0 -3.662335,110.939566 Z","x":-43.571396,"y":139.098969},
{"path":"M-105.021009,134.950316 A171.000000 171.000000 0 0 1 -160.798654,58.178974 L-104.378073,37.765299 A111.000000 111.000000 0 0 0 -68.171532,87.599328 Z","x":-114.071396,"y":87.877721},
{"path":"M-164.285586,47.447298 A171.000000 171.000000 0 0 1 -164.285586,-47.447298 L-106.641521,-30.799123 A111.000000 111.000000 0 0 0 -106.641521,30.799123 Z","x":-141.000000,"y":5.000000},
{"path":"M-160.798654,-58.178974 A171.000000 171.000000 0 0 1 -105.021009,-134.950316 L-68.171532,-87.599328 A111.000000 111.000000 0 0 0 -104.378073,-37.765299 Z","x":-114.071396,"y":-77.877721},
{"path":"M-95.892100,-141.582856 A171.000000 171.000000 0 0 1 -5.641976,-170.906899 L-3.662335,-110.939566 A111.000000 111.000000 0 0 0 -62.245749,-91.904661 Z","x":-43.571396,"y":-129.098969} 
]
,
11:
[
{"path":"M5.641976,-170.906899 A171.000000 171.000000 0 0 1 87.652913,-146.826315 L56.897505,-95.308310 A111.000000 111.000000 0 0 0 3.662335,-110.939566 Z","x":39.724291,"y":-130.288509},
{"path":"M97.145578,-140.725750 A171.000000 171.000000 0 0 1 153.118622,-76.129413 L99.392790,-49.417339 A111.000000 111.000000 0 0 0 63.059410,-91.348294 Z","x":106.560690,"y":-87.335363},
{"path":"M157.806145,-65.865170 A171.000000 171.000000 0 0 1 169.970250,18.738039 L110.331566,12.163288 A111.000000 111.000000 0 0 0 102.435568,-42.754584 Z","x":139.564823,"y":-15.066392},
{"path":"M168.364376,29.907136 A171.000000 171.000000 0 0 1 132.857525,107.656296 L86.240849,69.882157 A111.000000 111.000000 0 0 0 109.289157,19.413404 Z","x":128.258111,"y":63.573517},
{"path":"M125.468108,116.184138 A171.000000 171.000000 0 0 1 53.563474,162.394440 L34.769272,105.413935 A111.000000 111.000000 0 0 0 81.444210,75.417774 Z","x":76.230355,"y":123.616748},
{"path":"M42.736601,165.573497 A171.000000 171.000000 0 0 1 -42.736601,165.573497 L-27.741303,107.477533 A111.000000 111.000000 0 0 0 27.741303,107.477533 Z","x":0.000000,"y":146.000000},
{"path":"M-53.563474,162.394440 A171.000000 171.000000 0 0 1 -125.468108,116.184138 L-81.444210,75.417774 A111.000000 111.000000 0 0 0 -34.769272,105.413935 Z","x":-76.230355,"y":123.616748},
{"path":"M-132.857525,107.656296 A171.000000 171.000000 0 0 1 -168.364376,29.907136 L-109.289157,19.413404 A111.000000 111.000000 0 0 0 -86.240849,69.882157 Z","x":-128.258111,"y":63.573517},
{"path":"M-169.970250,18.738039 A171.000000 171.000000 0 0 1 -157.806145,-65.865170 L-102.435568,-42.754584 A111.000000 111.000000 0 0 0 -110.331566,12.163288 Z","x":-139.564823,"y":-15.066392},
{"path":"M-153.118622,-76.129413 A171.000000 171.000000 0 0 1 -97.145578,-140.725750 L-63.059410,-91.348294 A111.000000 111.000000 0 0 0 -99.392790,-49.417339 Z","x":-106.560690,"y":-87.335363},
{"path":"M-87.652913,-146.826315 A171.000000 171.000000 0 0 1 -5.641976,-170.906899 L-3.662335,-110.939566 A111.000000 111.000000 0 0 0 -56.897505,-95.308310 Z","x":-39.724291,"y":-130.288509} 
]
,
12:
[
{"path":"M5.641976,-170.906899 A171.000000 171.000000 0 0 1 80.567355,-150.830704 L52.298108,-97.907650 A111.000000 111.000000 0 0 0 3.662335,-110.939566 Z","x":36.493485,"y":-131.195542},
{"path":"M90.339544,-145.188728 A171.000000 171.000000 0 0 1 145.188728,-90.339544 L94.245315,-58.641458 A111.000000 111.000000 0 0 0 58.641458,-94.245315 Z","x":99.702056,"y":-94.702056},
{"path":"M150.830704,-80.567355 A171.000000 171.000000 0 0 1 170.906899,-5.641976 L110.939566,-3.662335 A111.000000 111.000000 0 0 0 97.907650,-52.298108 Z","x":136.195542,"y":-31.493485},
{"path":"M170.906899,5.641976 A171.000000 171.000000 0 0 1 150.830704,80.567355 L97.907650,52.298108 A111.000000 111.000000 0 0 0 110.939566,3.662335 Z","x":136.195542,"y":41.493485},
{"path":"M145.188728,90.339544 A171.000000 171.000000 0 0 1 90.339544,145.188728 L58.641458,94.245315 A111.000000 111.000000 0 0 0 94.245315,58.641458 Z","x":99.702056,"y":104.702056},
{"path":"M80.567355,150.830704 A171.000000 171.000000 0 0 1 5.641976,170.906899 L3.662335,110.939566 A111.000000 111.000000 0 0 0 52.298108,97.907650 Z","x":36.493485,"y":141.195542},
{"path":"M-5.641976,170.906899 A171.000000 171.000000 0 0 1 -80.567355,150.830704 L-52.298108,97.907650 A111.000000 111.000000 0 0 0 -3.662335,110.939566 Z","x":-36.493485,"y":141.195542},
{"path":"M-90.339544,145.188728 A171.000000 171.000000 0 0 1 -145.188728,90.339544 L-94.245315,58.641458 A111.000000 111.000000 0 0 0 -58.641458,94.245315 Z","x":-99.702056,"y":104.702056},
{"path":"M-150.830704,80.567355 A171.000000 171.000000 0 0 1 -170.906899,5.641976 L-110.939566,3.662335 A111.000000 111.000000 0 0 0 -97.907650,52.298108 Z","x":-136.195542,"y":41.493485},
{"path":"M-170.906899,-5.641976 A171.000000 171.000000 0 0 1 -150.830704,-80.567355 L-97.907650,-52.298108 A111.000000 111.000000 0 0 0 -110.939566,-3.662335 Z","x":-136.195542,"y":-31.493485},
{"path":"M-145.188728,-90.339544 A171.000000 171.000000 0 0 1 -90.339544,-145.188728 L-58.641458,-94.245315 A111.000000 111.000000 0 0 0 -94.245315,-58.641458 Z","x":-99.702056,"y":-94.702056},
{"path":"M-80.567355,-150.830704 A171.000000 171.000000 0 0 1 -5.641976,-170.906899 L-3.662335,-110.939566 A111.000000 111.000000 0 0 0 -52.298108,-97.907650 Z","x":-36.493485,"y":-131.195542} 
]
};

 }

 const hubState=String(browsed==='settings');
 if(settingsHub.getAttribute('aria-pressed')!==hubState)settingsHub.setAttribute('aria-pressed',hubState);
 ring($('modules'),modules.map(k=>({id:k,label:moduleTitles[k],selected:k===browsed})),window.MissyRadialLayout,.345,'module',it=>{if(it.id!==browsed||topic!=='All'){browsed=it.id;topic='All';drawMenu();}if(it.id==='r2')startR2Stage();focusSelection($('modules'));});
 const all=entries(browsed).map((e,i)=>({...e,category:category(browsed,e,i)}));
 const categories=[...new Set(all.map(e=>e.category))];
 if(browsed==='r2')categories.sort((a,b)=>(menuTopicCounts.get(b)||0)-(menuTopicCounts.get(a)||0));
 const automatic=categories.length===1;
 const topics=all.length<=12 && !automatic?['All',...categories]:categories;
 if(!topics.includes(topic)){
   const current=browsed===groupOf(active) && all.find(entry=>entry.id===activeId);
   topic=current?.category||topics[0];
 }
 const band=$('topics');
 if(band.dataset.automatic!==String(automatic))band.dataset.automatic=String(automatic);
 if($('topic-step').hidden!==automatic)$('topic-step').hidden=automatic;
 if(automatic && (band.childElementCount!==1 || band.firstElementChild.getAttribute('aria-label')!==topic)){
   renderedRings.delete(band);
   const layout=window.MissyRadialRings[1][0];
   const path=element('path',{d:layout.path,transform:'scale(.627)',fill:'#ad96c7'});
   const group=element('g',{class:'sector topic','aria-label':topic});
   group.append(path);
   arcLabel(group,'topics',0,1,141*.627,'topic',topic);
   band.replaceChildren(group);
 }else if(!automatic){
   ring($('topics'),topics.map(label=>({label,selected:label===topic})),window.MissyRadialRings[topics.length],.627,'topic',it=>{if(topic!==it.label){topic=it.label;drawMenu();}focusSelection($('topics'));});
 }
 const visible=all.filter(e=>topic==='All'||topic===e.category);
 const countText='Showing '+visible.length+' of '+all.length+' '+nick[browsed]+' destinations';
 if($('ring-count').textContent!==countText)$('ring-count').textContent=countText;
 const order=browsed==='r2' && menuTopicCounts.size?'local opening frequency':'registry sequence';
 if(band.dataset.orderBy!==order)band.dataset.orderBy=order;
 ring($('destinations'),visible.map(e=>({...e,selected:groupOf(active)===browsed && activeId===e.id})),window.MissyRadialRings[visible.length],1,'destination',it=>{
   openDestination(browsed,it);
 });
}
 // Route through the same menu actions as a pointer selection. The list excludes
 // demos and mode changes so a navigation command cannot replace a session.
 const pageNames={
  analysis:['load files','open profile','open results','open control panel','open graphs','open quality review','open formats','open file integrity'],
  catrina:['open story','open genes','open cells','open cycles','open values','open reference genes','open controls','open tracking','open limits','open workbench'],
  r2:['open instrument','open scenarios','open profile','open results','open theatre','open temperature','open optics','open electronics','open references','load files','open virtual instrument','open matrix','open components','open fault drawing','open drawing','open assembly','open molecule','open amplification','open cutaway','open cycling','open circuit','open heating','open light','open fluid','open enzymes','open surface','open active site']
 };
 const jumps=[
  ['open analysis','MISSY','analysis','load'],
  ['open qualification','IXO IQ','lc480','lc480'],
  ['open instrument','R2 F90','r2','home'],
  ['open workbench','CATRINA','catrina','catrina-home']
 ];
 function pages(){
  const group=groupOf(active);
  const links=jumps.map(([phrase,label,key,id])=>({phrase,label,key,id,workspace:true}));
  // Use native item IDs rather than relying on the user's current topic order.
  for(const [i,phrase] of (pageNames[group]||[]).entries()){
   const page=entries(group)[i];
   if(page&&!page.action)links.push({phrase,label:page.label,key:group,id:page.id});
  }
  return links;
 }
 window.MissyVoicePages=Object.freeze({
  pages,
  go(phrase){
   const link=pages().find(item=>item.phrase===phrase);
   if(!link||admission||document.querySelector('dialog[open]')||alertPanelOpen())return false;
   const page=entries(link.key).find(item=>item.id===link.id&&!item.action);
   if(!page)return false;
   openDestination(link.key,page);
   return true;
  }
 });

function openDestination(group,item){
 if(item.action){item.action();return;}
 if(['pilot','labs','library','catrina-home'].includes(item.id))visit(item.id,item.id);
 else visit(group,item.id);
}
// Build from the same registry as the rings. Commands that load training
// data or switch operating mode remain explicit actions on the wheel.
const finder=$('view-finder'),query=$('finder-query');
// These shortcuts only reveal a tool. They cannot load practice data or apply edits.
function iqTrendTools(){
 try{return frames.get('lc480')?.contentWindow?.MissyIqTrends}catch{return null}
}
function showFinderTool(shortcut){
 if(shortcut==='preview'&&active==='analysis'){
   sendTo('analysis',{type:'shell-preview-rule'});
 }else if(shortcut==='trends'&&active==='lc480'&&!iqTrendTools()?.open()){
   announce('advisory','Trend charts unavailable.','Check the loaded runs.');
 }
}
function findTool(group,item){
 if(!item.shortcut){openDestination(group,item);return}
 visit(group,item.id);
 if(admission?.k===group && admission.id===item.id)admission.shortcut=item.shortcut;
 else if(!admission && active===group && activeId===item.id)showFinderTool(item.shortcut);
}
function listViews(){
 const terms=query.value.toLowerCase().trim().split(/\s+/);
 const list=$('finder-list');
 list.replaceChildren();
 let count=0;
 for(const group of modules){
   const section=document.createElement('section'),title=document.createElement('h3');
   title.textContent=moduleTitles[group];
   section.append(title);
   const views=entries(group),options=views.slice();
   if(group==='analysis')options.splice(2,0,{id:'sop',label:'SOP rule preview',shortcut:'preview',topic:'Prepare',aliases:'what if threshold synthetic boundary limit'});
   if(group==='lc480' && iqTrendTools()?.canOpen())options.push({id:'lc480',label:'Trend charts',shortcut:'trends',topic:'Control panel',aliases:'linked synchronized compare instruments'});
   for(const item of options){
     if(item.action)continue;
     const topicName=item.topic||category(group,item,views.indexOf(item));
     const haystack=[title.textContent,topicName,item.label,item.aliases||''].join(' ').toLowerCase();
     if(!terms.every(t=>haystack.includes(t)))continue;
     const button=document.createElement('button');
     button.dataset.module=group;button.dataset.view=item.shortcut||item.id;
     const topic=document.createElement('small');
     topic.style.cssText='display:block;font:inherit;font-size:.86em;font-weight:400;line-height:1.35';
     topic.textContent=topicName;
     button.append(topic,document.createTextNode(item.label));
     button.setAttribute('aria-label',[title.textContent,topicName,item.label].join(' / '));
     if(!item.shortcut && groupOf(active)===group && activeId===item.id)button.setAttribute('aria-current','page');
     button.onclick=()=>{finder.close();findTool(group,item)};
     section.append(button);count++;
   }
   if(section.childElementCount>1)list.append(section);
 }
 list.scrollTop=0;
 $('finder-count').textContent=count?count+(count===1?' view':' views')+' · Select a view to open it.':'No matching views. Try a shorter name.';
}
$('find-view').onclick=()=>{query.value='';listViews();finder.showModal();query.focus()};
$('finder-back').onclick=()=>finder.close();
query.oninput=listViews;
query.onkeydown=e=>{
 if(e.isComposing)return;
 if(e.key==='ArrowDown'){e.preventDefault();$('finder-list').querySelector('button')?.focus()}
 if(e.key==='Enter' && $('finder-list').querySelectorAll('button').length===1){
   e.preventDefault();$('finder-list').querySelector('button').click();
 }
};
finder.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!e.repeat)finder.close();return}
 if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
 const at=e.target.closest('#finder-list button');
 if(!at)return;
 const adjacent=at.parentElement,items=Array.from(adjacent.querySelectorAll('button')),i=items.indexOf(at);
 let next;
 switch(e.key){
  case 'ArrowUp':next=items[i-1]||query;break;
  case 'ArrowDown':next=items[i+1];break;
  case 'Home':next=items[0];break;
  case 'End':next=items.at(-1);break;
  case 'ArrowRight':
  case 'ArrowLeft':{
   const group=e.key==='ArrowRight'?adjacent.nextElementSibling:adjacent.previousElementSibling;
   const targets=group?.querySelectorAll('button');
   if(targets?.length)next=targets[Math.min(i,targets.length-1)];
   break;
  }
  default:return;
 }
 e.preventDefault();e.stopPropagation();
 if(next){next.focus({preventScroll:true});if(next!==query)next.scrollIntoView({block:'nearest'})}

});

$('chapter-inspect').onclick=()=>{
 const bound=active==='catrina'?chapterEvidence[activeId]:null;
 if(bound)visit(bound.route,bound.route);
};
$('menu').onclick=$('load-menu').onclick=openMenu;$('close').onclick=resume;$('back').onclick=back;
$('load-back').onclick=()=>{
 const previous=admission;
 if(!previous?.origin?.k||$('load-back').hidden||!$('loading').open)return;
 const {origin,pushed,popped}=previous;
 if(pushed && stack.at(-1)===pushed)stack.pop();
 if(popped)stack.push(popped);
 admission=null;modeExcursion=origin.excursion;reading=origin.reading;
 visit(origin.k,origin.id,false);
};
$('retry').onclick=()=>{
 const k=active,f=frames.get(k);
 if(!f || $('retry').hidden || !$('loading').open)return;
 $('retry').hidden=true;
 // Retain the original back destination, but never accept the old reply.
 if(admission)admission={...admission,request:++nextRequest,start:performance.now(),demoError:null};
 if(f.dataset.ready && !f.dataset.failure){
   delete f.dataset.visibleDestination;
 }else{
   clearInterval(f.__tracker);
   if(net.waiting?.frame===f)net.waiting=null;
   frames.delete(k);bootDone.delete(k);
   f.__loadAbort?.abort();
   if(f.__loadURL)URL.revokeObjectURL(f.__loadURL);
   f.remove();
 }
 observed(k,'Retry requested');
 visit(k,activeId,false);
};
$('overview-structure').onclick=()=>sendTo('catrina',{type:'shell-part-structure'});
$('prev-chapter').onclick=()=>navigateChapter(-1);
$('next-chapter').onclick=()=>navigateChapter(1);
$('scene-controls').onclick=()=>{if(examination.toggle()){sync();return;}setDetail(!detail);sync();revealControls();if(detail)sendTo('catrina',{type:'shell-list-parts'});};
$('part-select').onchange=()=>{
 const id=Number($('part-select').value);
 if(id)sendTo('catrina',{type:'shell-choose-part',id});else sendTo('catrina',{type:'shell-clear-part'});
};
$('play').onclick=()=>{
 if(overviewPart)sendTo('catrina',{type:'shell-clear-part'});
 if(storyChapter()===9 && timeline?.ended){sendTo('catrina',{type:'shell-replay-final'});playing=true;}
 else playing=!playing;
 sync();
};
$('wheel').oncancel=e=>{e.preventDefault();resume();};$('loading').oncancel=e=>{e.preventDefault();openMenu();};
addEventListener('keydown',e=>{
 if(alertPanelOpen())return;
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,select'))return;
 if($('mode-picker').open||$('animal-settings').open||document.querySelector('dialog[open]:not(#wheel):not(#loading)'))return;
 if(examination.shortcut(e)){e.preventDefault();return;}
 if(e.key==='Backspace' && !$('loading').open){e.preventDefault();back(e.shiftKey);return;}
 if(e.key.toLowerCase()==='m'){e.preventDefault();if($('wheel').open)resume();else openMenu();}
 if($('wheel').open && /^[1-4]$/.test(e.key)){e.preventDefault();$('modules').children[Number(e.key)-1].dispatchEvent(new MouseEvent('click'));}
});
addEventListener('message',e=>{
 if(e.source===frames.get('catrina')?.contentWindow && active==='catrina' && e.data?.type==='shell-play'){playing=true;sync();}
 if(e.source===frames.get('catrina')?.contentWindow && active==='catrina' && e.data?.type==='shell-pause'){
   playing=false;sync();$('play').focus();
 }
 for(const k of ['r2','analysis']){
   if(e.source!==frames.get(k)?.contentWindow)continue;
   if(e.data?.type==='shell-analysis-boot-report' && k==='analysis'){
     signedBootLog=String(e.data.report).slice(0,12000);renderStartupLog();
   }
   if(e.data?.type==='shell-prepared'&&!frames.get(k)?.dataset.failure){
     if(k==='r2')bootEvent(k,'R2 Fortran engine initialized');
     else if(/^[a-f0-9]{64}$/.test(e.data.digest))bootEvent(k,'MISSY analysis document verified | '+Number(e.data.bytes).toLocaleString('en-US')+' bytes | SHA-256 '+e.data.digest);
   }
   if(['shell-failed','shell-analysis-failed'].includes(e.data?.type))bootEvent(k,routes[k][0]+' unavailable: '+String(e.data.message||'Initialization failed')+'. Other workspaces remain available.',true,String(e.data.message||'The runtime did not report a cause.'));
 }
});

addEventListener('keydown',e=>{
 if(alertPanelOpen()||document.querySelector('dialog[open]'))return;
 if(e.key==='Escape'){e.preventDefault();if(!e.repeat){
   if(document.body.classList.contains('native-expanded'))restoreNavigation();else escapeStory();
 }}
 else if(e.key===' ' && active==='catrina' && !e.target.closest?.('button,input,select,textarea,summary,a[href],[contenteditable]')){e.preventDefault();$('play').click();}
});
for(const name of ['pointermove','pointerdown','wheel','focusin'])addEventListener(name,revealControls,{passive:true});
addEventListener('keydown',e=>{if(e.key!=='Escape')revealControls();});
addEventListener('message',e=>{
 if(active!=='catrina'||e.source!==frames.get('catrina')?.contentWindow)return;
 if(['shell-activity','shell-reveal'].includes(e.data?.type))revealControls();
 if(e.data?.type==='shell-escape')escapeStory();
 if(e.data?.type==='shell-provenance'){sceneProvenance={id:e.data.id,label:e.data.label};sync();}
});
const storyTools=$('story-tools');
for(const [i,entry] of MissyNativeDestinations.catrina.slice(0,9).entries()){
 const b=document.createElement('button');
 b.type='button';b.dataset.chapter=String(i+1);b.textContent=(i+1)+'  '+(entry.label||entry[1]);
 $('story-chapters').append(b);
}

$('quick-workbench').onclick=()=>visit('catrina-home','catrina-home');
$('mode-chip').onclick=()=>{
 if(active==='r2'){visit('r2','home');return;}
 if(!storyChapter()){openModal('mode-picker');return;}
 const box=$('mode-chip').getBoundingClientRect();
 storyTools.style.setProperty('--story-top',Math.max(4,Math.min(box.bottom+6,innerHeight*.14))+'px');
 storyTools.style.setProperty('--story-right',Math.max(4,innerWidth-box.right)+'px');
 for(const b of $('story-chapters').querySelectorAll('button'))b.setAttribute('aria-current',Number(b.dataset.chapter)===storyChapter()?'page':'false');
 openModal('story-tools');
 $('story-chapters').querySelector('[aria-current=page]')?.focus();
};
storyTools.addEventListener('click',e=>{
 if(e.target===storyTools){
  const b=storyTools.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)storyTools.close();
  return;
 }
 if(!e.target.dataset.chapter)return;
 const n=Number(e.target.dataset.chapter);
 storyTools.close();
 if(n!==storyChapter())navigateChapter(n-storyChapter());
});
$('inspect-view').onclick=()=>{
 if(detail){setDetail(false);if(examination.open)examination.toggle();}
 else{setDetail(true);playing=false;if(examination.available&&!examination.open)examination.toggle();}
 $('camera-tools').hidden=true;
 sync();revealControls();
 if(detail)sendTo('catrina',{type:'shell-list-parts'});
};
$('examine-view').onclick=()=>{$('camera-tools').hidden=true;examination.toggle();sync();revealControls();};
storyTools.addEventListener('close',revealControls);
$('molecule-open').onclick=()=>{
 storyActivity=1220;$('camera-tools').hidden=true;playing=true;sync();
 sendTo('catrina',{type:'story-follow',id:1220});
};
$('camera-close').onclick=()=>{$('camera-tools').hidden=true;$('mode-chip').focus();};
$('camera-play').onclick=()=>$('play').click();
$('camera-tools').addEventListener('click',e=>{
 const b=e.target.closest('[data-camera]');if(!b)return;
 sendTo('catrina',{type:'story-camera',id:Number(b.dataset.camera),arg:Number(b.dataset.arg||0)});
});
addEventListener('message',e=>{
 if(e.source!==frames.get('catrina')?.contentWindow)return;
 if(e.data?.type==='story-restored'){storyActivity=0;sync();}
 if(e.data?.type==='story-labels')document.querySelector('[data-camera="1185"]').textContent=e.data.on?'Hide labels':'Show labels';
});
$('run-bucket-close').onclick=()=>$('run-bucket').close();
$('mode-close').onclick=()=>$('mode-picker').close();
$('mode-picker').addEventListener('close',()=>{sync();revealControls();});
document.querySelectorAll('[data-operator]').forEach(b=>b.onclick=()=>activateMode(b.dataset.operator));
const animalIcons=['🐀','🐂','🐅','🐇','🐉','🐍','🐎','🐐','🐒','🐓','🐕','🐖'];
const animalNames=['Rat','Ox','Tiger','Rabbit','Dragon','Snake','Horse','Goat','Monkey','Rooster','Dog','Pig'];
const defaults=['catrina/ch1','r2/thermal','catrina/ch3','','','','','','','','',''];
function deny(){
 try{
  const audio=new AudioContext(),osc=audio.createOscillator(),gain=audio.createGain();
  osc.connect(gain);gain.connect(audio.destination);gain.gain.value=.035;osc.frequency.value=165;
  osc.start();osc.stop(audio.currentTime+.09);osc.onended=()=>audio.close();
 }catch{}
}
const choices=new Map();
for(const k of ['catrina','r2','analysis'])for(const e of entries(k))choices.set(k+'/'+e.id,nick[k]+' / '+e.label);
let assigned=defaults.slice();
try{
 const saved=JSON.parse(localStorage.getItem('missy.console.animals.v1'));
 if(Array.isArray(saved))assigned=defaults.map((v,i)=>choices.has(saved[i])?saved[i]:'');
}catch{}
function animalButtons(){
 $('animals').replaceChildren();
 assigned.forEach((value,i)=>{
   const b=document.createElement('button');const label=animalNames[i]+' · '+(choices.get(value)||'empty');b.textContent=animalIcons[i]+' '+label;b.title=label;b.setAttribute('aria-label',label);
   b.onclick=()=>{if(!choices.has(value)){deny();return;}const [k,id]=value.split('/');if(k==='analysis'&&modes.has(id)){activateMode(id);return;}visit(['pilot','labs'].includes(id)?id:k,id);};$('animals').append(b);
 });
 const configure=document.createElement('button');configure.textContent='⚙';configure.title='Configure animal shortcuts';configure.setAttribute('aria-label',configure.title);
 configure.onclick=()=>{
  $('animal-fields').replaceChildren(...assigned.map((value,i)=>{
   const label=document.createElement('label'),select=document.createElement('select');
   label.textContent=animalIcons[i];select.setAttribute('aria-label','Destination for '+animalIcons[i]);select.add(new Option('Empty',''));for(const [id,title] of choices)select.add(new Option(title,id));select.value=value;label.append(select);return label;
  }));openModal('animal-settings');
 };$('animals').append(configure);
}
animalButtons();
$('animal-toggle').onclick=()=>{const open=$('animals').hidden;$('animals').hidden=!open;$('animal-toggle').setAttribute('aria-expanded',String(open));};
$('animal-cancel').onclick=()=>$('animal-settings').close();
$('animal-reset').onclick=()=>$('animal-fields').querySelectorAll('select').forEach((el,i)=>el.value=defaults[i]);
$('animal-save').onclick=()=>{
 assigned=[...$('animal-fields').querySelectorAll('select')].map(el=>el.value);
 try{localStorage.setItem('missy.console.animals.v1',JSON.stringify(assigned));}catch{}
 $('animal-settings').close();animalButtons();$('animal-toggle').focus();
};
$('detail').onclick=()=>{const wasOpen=!$('camera-tools').hidden;resume();$('camera-tools').hidden=wasOpen;};
bootEvent('shell','Shell navigation initialized');
const requested=new URL(location.href).searchParams.get('view')?.split('/');
if(requested?.length===2 && ['analysis','lc480','r2','catrina'].includes(requested[0]) &&
   entries(requested[0]).some(item=>item.id===requested[1]&&!item.action&&
      (requested[0]!=='analysis'||sections.some(d=>d.id===item.id)))){
 visit(requested[0],requested[1]);
}else visit('catrina','ch1');
})();
