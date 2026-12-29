/* Offline English command transport. Recognition and audio stay in this browser. */
(()=>{
'use strict';
if(window.MissyVoice)return;
const src=document.currentScript;
const kind=src.dataset.voiceHost;
let dock;
if(kind!=='shell')try{
 // Keep controls in the nearest console footer, outside the drawing surface.
 for(let w=parent;w!==self;w=w.parent){
  if(w.MissyVoiceDock?.attach){dock=w.MissyVoiceDock;break}
  if(w===w.parent)break;
 }
}catch{}
if(!dock){
 const base=new URL('./voice/',src.src);
 const routes=new Set();
 let loading,session,bar,mic,stop,level,msg,retryOnce,previousOwner;
 function visible(w){
  try{
   while(w!==window){
    const f=w.frameElement;
    if(!f||!f.isConnected||f.hidden||!f.getClientRects().length||f.ownerDocument.defaultView.getComputedStyle(f).visibility==='hidden')return false;
    w=w.parent;
   }
   return true;
  }catch{return false}
 }
 function current(){return Array.from(routes).reverse().find(x=>visible(x.win)&&x.handlers)}
 function feedback(value){if(retryOnce)retryOnce.hidden=true;if(msg){msg.textContent=value;msg.title=value}}
 function display(){
  if(!bar)return;
  mic.textContent=!session?'Mic':!session.ready?'Cancel':session.once?'Listening':'Mic on';
  mic.setAttribute('aria-pressed',String(!!session));
  const pending=session&&!session.ready;
  mic.title=pending?'Cancel microphone setup':session?'Turn microphone off':engineState+' · Start continuous listening';
  mic.setAttribute('aria-label',pending?'Cancel microphone setup':'Continuous microphone');
  if(!session)retryOnce.hidden=true;
  level.hidden=!session;
  bar.classList.toggle('listening',!!session);
 }
 function update(){
  if(approval&&(!approval.stillValid()||!document.getElementById('voice-confirm')?.open))approval.done(false);
  const active=current();
  if(previousOwner&&previousOwner!==active){
   previousOwner.handlers?.cancelPrompt?.();
   if(!session)feedback('');
  }
  previousOwner=active;
  if(session&&!canUse(session.owner))session.abort();
  if(bar)bar.hidden=!current()&&!session;

 }
 function silence(force=false){
  let did=false;
  for(const x of routes)if(visible(x.win))did=x.hush(force)||did;
  if(did)session?.hold();
  if((did||force)&&(!session||session.ready))feedback(did?'Speech stopped':'No speech playing');
  return did;
 }
 function helpKey(e){
  if(e.ctrlKey||e.altKey||e.metaKey||!['F1','?'].includes(e.key))return;
  if(e.target?.closest?.('input,textarea,select,[contenteditable]')&&e.key!=='F1')return;
  if(!guide||approval||!canUse(current()))return;
  if(!guide.open&&(document.querySelector('dialog[open]')||
     current().win.document.querySelector('dialog[open]')||
     element('missy-alerts')?.shadowRoot?.querySelector('dialog[open]')))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat){if(guide.open)guide.close();else showGuide()}
 }
 window.addEventListener('keydown',helpKey,true);
 function escape(e){
  if(e.key!=='Escape'||e.repeat)return;
  if(approval){e.preventDefault();e.stopImmediatePropagation();cancelApproval();return}
  if(!guide?.open&&session&&!session.ready&&!document.querySelector('dialog[open]')){
   e.preventDefault();e.stopImmediatePropagation();session.abort();return;
  }
  if(guide?.open||!silence())return;
  // An opted-in local dialog handles the same key after narration stops.
  if(e.target?.closest?.('dialog[open][data-escape-after-stop]'))return;
  // R2 can consume this same key to leave the scenario view, even during its cue.
  const owner=e.currentTarget.MissyVoice?.owner;
  if(owner?.handlers?.routeEscapeAfterStop?.(e))return;
  e.preventDefault();e.stopImmediatePropagation();
 }
 window.addEventListener('keydown',escape,true);
 // The shell and its frames share one engine. Preparing it never opens a device.
 let engineState='Preparing voice…', worklet, english, script;
 function engineStatus(text){
  engineState=text;
  if(guide)guide.querySelector('.engine-state').textContent=text;
  if(bar)bar.dataset.engine=text;
  if(mic&&!session)mic.title=text+' · Start continuous listening';
 }
 function loadScript(){
  if(window.Vosk)return Promise.resolve();
  if(!script)script=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   tag.src=new URL('vosk.js',base);tag.async=true;tag.fetchPriority='low';
   tag.integrity='sha256-5QRqnEzJONaz6pgPXgBpMPwYK8KIEk/WRv1EQFLvi5g=';
   const failed=()=>{clearTimeout(timer);tag.onload=tag.onerror=null;tag.remove();reject(Error('Missing local English engine'))};
   const timer=setTimeout(failed,600000);
   tag.onerror=failed;tag.onload=()=>{if(!window.Vosk)return failed();clearTimeout(timer);resolve()};
   document.head.append(tag);
  }).catch(e=>{script=null;throw e});
  return script;
 }
 let retryDownload=false;
 async function openModel(){
  await loadScript();
  // Fetch before creating the worker. A partial response or HTTP error must
  // never reach the native archive extractor. Skip a stale cache on retry.
  const response=await fetch(new URL('en-us-0.15.tar.gz',base),{
   integrity:'sha256-Q3kGJJwB/52mvOQ+wqFS+a9U3CJd+bOP+7THX3Us8BM=',priority:'low',cache:retryDownload?'reload':'force-cache',
   signal:AbortSignal.timeout(3600000)
  });
  if(!response.ok)throw Error('English model unavailable');
  const source=URL.createObjectURL(await response.blob());
  try{
   return await new Promise((resolve,reject)=>{
    const local=new Vosk.Model(source,-1);
    let done=false;
    const finish=ok=>{
     if(done)return;
     done=true;clearTimeout(timer);
     if(ok)resolve(local);
     else{
      // Vosk's regular shutdown assumes the native model already exists.
      local.worker?.terminate();
      reject(Error('English model unavailable'));
     }
    };
    const timer=setTimeout(()=>finish(false),120000);
    local.on('load',ev=>finish(ev.result));local.on('error',()=>finish(false));
   });
  }finally{URL.revokeObjectURL(source)}
 }
 function loadModel(){
  if(!english)english=openModel().catch(e=>{english=null;retryDownload=true;throw e});
  return english;
 }
 function loadCapture(){
  // Retain the verified processor in this tab, so the first click can work
  // after disconnecting even when the offline installer hasn't finished.
  if(!worklet)worklet=fetch(new URL('capture.js?gate=2',base),{
   integrity:'sha256-jgyv2fMxZHKXaoRehdJLUarIyNaqkenwSyYQGgHkyWQ=',priority:'low',signal:AbortSignal.timeout(60000)
  }).then(r=>{if(!r.ok)throw Error('Missing capture processor');return r.blob()})
    .then(blob=>URL.createObjectURL(new Blob([blob],{type:'text/javascript'})))
    .catch(e=>{worklet=null;throw e});
  return worklet;
 }
 function model(){
  if(!loading){
   engineStatus('Preparing voice…');
   loading=Promise.all([loadModel(),loadCapture()]).then(parts=>{
    engineStatus('Voice ready');return parts;
   }).catch(e=>{loading=null;engineStatus('Voice unavailable · Mic retries');throw e});
  }
  return loading;
 }
 function prepareVoice(){
  if(canListen()&&location.protocol!=='file:')model().catch(()=>{});
 }
 function meter(v){
  if(level)level.value=v;
  session?.owner.handlers?.meter?.(v);
 }
 // Do not hand partial hypotheses to command handlers. Require a whole,
 // addressed phrase, never a wake word embedded in help text.
 let approval=null,onceOwner=null,onceExpiry=0,guide;
 const routeKey=()=>[document.getElementById('view-id')?.textContent,location.href].join('|');
 function canUse(owner){
  return !!owner && !document.hidden && current()===owner && visible(owner.win);
 }
 function report(owner,kind,value){
  if(!canUse(owner)||!msg||approval)return;
  const note=String(value||'').trim();
  if(!note)return;
  const short=note.length>200?note.slice(0,199).replace(/\s+\S*$/,'')+'…':note;
  feedback(short);msg.title=note;
 }
 function finishOnce(rec){
  if(rec.once && rec===session)rec.abort(true);
 }
 function cancelApproval(reason){
  if(approval)approval.done(false,reason||'Cancelled · no action taken');
 }
 function review(rec,spec,execute){
  const dialog=document.getElementById('voice-confirm');
  if(!dialog||approval||document.querySelector('dialog[open]')){
   feedback('Close the open dialog first. No action taken.');finishOnce(rec);return;
  }
  const route=routeKey(),expires=performance.now()+15000;
  const approve=dialog.querySelector('.voice-approve'),cancel=dialog.querySelector('.voice-cancel');
  const owner=rec.owner;
  const stillValid=()=>{
   try{return session===rec&&canUse(owner)&&performance.now()<expires&&routeKey()===route&&
    !owner.win.document.querySelector('dialog[open]:not(#voice-confirm)')&&(!spec.valid||!!spec.valid())}
   catch{return false}
  };
  dialog.querySelector('h2').textContent=String(spec.confirm);
  approve.textContent=String(spec.label||'Confirm');
  dialog.querySelector('p').textContent='Microphone paused. Confirm within 15 seconds or cancel.';
  const item=approval={stillValid,done(yes,message){
   if(approval!==item)return;
   const good=yes&&stillValid();
   approval=null;clearTimeout(item.timer);
   approve.onclick=cancel.onclick=dialog.oncancel=null;
   if(dialog.open)dialog.close();
   if(good){rec.hold();execute()}
   else{feedback(message||'Request expired or view changed · no action taken');finishOnce(rec)}
  }};
  cancel.onclick=()=>cancelApproval();
  dialog.oncancel=e=>{e.preventDefault();cancelApproval()};
  approve.onclick=()=>item.done(true);
  item.timer=setTimeout(()=>item.done(false,'Confirmation timed out · no action taken'),15000);
  feedback('Waiting for confirmation');
  try{dialog.showModal();cancel.focus()}catch{item.done(false,'Confirmation unavailable · no action taken')}
 }
 // Canonical voice grammar, common to every workspace. No cue ID is an intent.
const groups={
 'Workspace':['where am i','workspace status','open menu','open settings','open alerts','go back'],
 'View':['zoom in','zoom out','fit page','move left','move right','move up','move down'],
 'Data':['status report','check the controls','show results','show graphs'],
 'Voice':['voice help','sound catalogue','stop speaking','stop listening']
};
const commands=Object.freeze(Object.values(groups).flat());
// Keep the decoder's vocabulary in sync with the guide and the active workspace.
// Unknown words and negations must remain audible to the rejection checks.
function commandGrammar(owner){
 const h=owner.handlers;
 const examples=h.guideEntries?.()??(typeof h.examples==='function'?h.examples():h.examples||[]);
 const more={
  analysis:['compare','show chart','display chart','locate sample','locate file','next chart','next run','full report','read everything','report status','what build is this','who am i','who is the operator','what views are there','where is privacy','where is pseudonymisation','are there any alarms','open results','load files','open files','control panel','quality and forensic review','open formats','file integrity','show controls','show the plate map','show plate map','show curves','results','graphs','show what needs attention','highlight this chart','check controls','reset the view','go home','yes','no','affirmative','negative','cancel'],
  iq:['checksum','show the plate map','show plate map','next chart','previous chart','reset zoom','open console','summary','plate','curves','trends','evidence','well a b c d e f g h','run','chart','view','show','open','status'],
  r2:['start run','stop run','show live run','next run','previous run','endogenous channel','target channel','show temperature','reset zoom','show scenarios','show references','animation theatre','configure profile','go home','sound off','sound on','show fluorescence','download','temperature','scenarios','references','profile'],
  catrina:['show the plate map','show curves','show markers','hide markers','show results','start run','stop run','all genes','references only','target only','all samples','home','show chart','rna assay','dna assay','quality review','show plate map','start simulation','stop simulation']
 };
 const key=owner.moduleName==='lc480'?'iq':owner.moduleName;
 const phrases=new Set([...commands,...(more[key]||[]),'voice commands','what can i say','what can i say here','commands','help','show commands','mic off','microphone off','stop narration','stop talking','quiet','silence','sound catalog','red alert','cancel red alert','start run','stop run','show temperature','cancel','yes','no']);
 for(const row of examples){
   const text=String(Array.isArray(row)?row[0]:row).toLowerCase().trim();
   if(/^[a-z ]+$/.test(text))phrases.add(text);
 }
 const words=['[unk]','do not',"don't",'never','not','no','instead','correction','scratch that','and then','then','and','or','please','the','is','a','an','uh','um'];
 if(key==='analysis'||key==='iq')words.push('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred');
 for(const phrase of phrases)words.push(phrase,'missy '+phrase,'computer '+phrase);
 return JSON.stringify(words);
}
const element=id=>document.getElementById(id);
function usable(button){
 return !!button&&!button.disabled&&button.getClientRects().length&&
   button.ownerDocument.defaultView.getComputedStyle(button).visibility!=='hidden';
}
function readView(owner,phrase){
 const page=element('page-reader'),native=owner.win.document.getElementById('native-reader');
 const box=usable(page)?page:native;
 const keys=box===page?['page-plus','page-minus','page-fit']:['read-more','read-less','read-scale'];
 const idx=groups.View.indexOf(phrase);
 const control=box?.querySelector(idx<3?'#'+keys[idx]:'[data-move="'+phrase.slice(5)+'"]');
 if(!usable(control)){feedback(control?.disabled?'View limit reached. Zoom in to move.':'View controls unavailable here.');return false}
 if(control.tagName==='SELECT'){
   control.value='1';control.dispatchEvent(new owner.win.Event('change',{bubbles:true}));
 }else control.click();
 const scale=box.querySelector('#'+keys[2]);
 feedback(phrase+' · '+(scale.selectedOptions?.[0]?.textContent||scale.textContent));return true;
}
function sharedAction(owner,phrase){
 if(phrase==='sound catalogue'||phrase==='sound catalog'){showGuide(true);return true}
 if(!commands.includes(phrase))return false;
 if(groups.View.includes(phrase))return readView(owner,phrase)||'refused';
 if(groups.Data.includes(phrase)){
   if(owner.handlers.openTab&&['show results','show graphs'].includes(phrase)){
     const name=phrase.slice(5);
     const opened=owner.handlers.openTab(name);
     feedback(opened?'Showing '+name:'Finish the current selection first.');
     return opened||'refused';
   }
   return false; // Preserve the module's own checks and feedback.
 }
 if(phrase==='where am i'){
   feedback(element('view-id')?.textContent||owner.win.document.title);return true;
 }
 const keys={'workspace status':'system-open','open menu':'menu','open settings':'menu','go back':'back'};
 const control=phrase==='open alerts'?element('missy-alerts')?.shadowRoot?.getElementById('missy-alert-button'):element(keys[phrase]);
 if(!usable(control)){feedback(phrase==='go back'?'No previous view.':'Unavailable here. Open the main console.');return 'refused'}
 control.click();
 if(phrase==='open settings')element('settings-hub')?.dispatchEvent(new MouseEvent('click',{bubbles:true}));
 feedback('Heard · '+phrase);
 return true;
}
// Use the exact sound definitions shipped with analysis. Load only on demand.
let catalogue=null,pendingCatalogue=null;
const catalogueHash='0246920e6880848811c3092f3abf0a14423bca31d030cd5d142afd639dae4713';
function freezeTree(value){
 if(value&&typeof value==='object'){for(const item of Object.values(value))freezeTree(item);Object.freeze(value)}
 return value;
}
async function fetchCatalogue(){
 const res=await fetch(new URL('catalog.json',base),{cache:'no-cache'});
 if(!res.ok)throw Error('Missing sound catalogue');
 const raw=await res.arrayBuffer();
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),n=>n.toString(16).padStart(2,'0')).join('');
 if(hash!==catalogueHash)throw Error('Sound catalogue integrity check failed');
 const rows=JSON.parse(new TextDecoder().decode(raw));
 if(rows.length!==515||new Set(rows.map(r=>r.id)).size!==515||new Set(rows.map(r=>r.group)).size!==19)throw Error('Incomplete sound catalogue');
 return catalogue=freezeTree(rows);
}
function loadCatalog(){
 if(catalogue)return Promise.resolve(catalogue);
 if(!pendingCatalogue)pendingCatalogue=fetchCatalogue().finally(()=>{pendingCatalogue=null});
 return pendingCatalogue;
}
const sounds=Object.freeze({get catalog(){return catalogue},loadCatalog});
// Windows WebKit supports native media but has no Web Audio context.
const wavFiles=Object.freeze({"ready":"1","working":"2","received":"3","loaded":"4","affirmative":"5","download":"6","logs":"7","error":"8","redalert":"9","enter":"10","loadPage":"11","sopPage":"12","resultsPage":"13","panelPage":"14","graphsPage":"15","reviewPage":"16","formatsPage":"17","consoleOpen":"18","consoleClose":"19","commandOpen":"20","commandClose":"21","assistedOpen":"22","assistedClose":"23","previous":"24","next":"25","chartClose":"26","chartMenu":"27","viewMenu":"28","appearanceMenu":"29","zoomMenu":"30","panMenu":"31","zoomIn":"32","zoomOut":"33","zoomReset":"34","panLeft":"35","panRight":"36","panUp":"37","panDown":"38","themeLight":"39","themeDark":"40","chartType":"41","chartAxis":"42","language":"43","profileSelect":"44","profileOpen":"45","profileSave":"46","profileLock":"47","commandClear":"48","cancel":"49","voiceStart":"50","voiceStop":"51","voiceSetup":"52","timeSaved":"53","statusSave":"54","details":"55","license":"56","shortcutSettings":"57","shortcutSave":"58","reportBuild":"59","reportSelection":"60","voiceAcknowledge":"61","reviewOverview":"62","reviewPlate":"63","reviewCompare":"64","reviewStatistics":"65","reviewControls":"66","reviewRuns":"67","reviewCurves":"68","reviewRising":"69","reviewInstrument":"70","workspaceEnter":"71","workspaceBack":"72","graphSelected":"73","signalSelected":"74","targetSelected":"75","resultsFiltered":"76","demoBegin":"77","demoPlayback":"78","demoExit":"79","packChecking":"80","packInstalling":"81","packReady":"82","packFailed":"83","voiceNoSpeech":"84","voicePermission":"85","voiceUnavailable":"86","voiceTimeLimit":"87","graphCSV":"88","graphSVG":"89","graphPNG":"90","graphBundle":"91","resultCSV":"92","resultWorkbook":"93","resultBundle":"94","derivedTable":"95","allDerivedTables":"96","logDisplay":"97","interactiveDisplay":"98","colourDisplay":"99","map002":"100","map003":"101","map004":"102","map005":"103","map013":"104","map014":"105","map015":"106","map016":"107","map017":"108","map018":"109","map020":"110","map021":"105","map022":"111","map025":"112","map028":"113","map029":"114","map030":"104","map039":"115","map040":"116","map042":"107","map043":"107","map044":"117","map045":"118","map046":"108","map049":"105","map050":"105","map051":"105","map052":"105","map053":"105","map054":"105","map055":"105","map056":"105","map057":"105","map058":"105","map059":"105","map060":"119","map061":"108","map062":"120","map066":"106","map067":"121","map069":"107","map071":"112","map072":"106","map074":"105","map075":"120","map076":"122","map077":"123","map078":"124","map079":"125","map080":"126","map081":"108","map083":"127","map084":"128","map085":"129","map086":"130","map087":"131","map089":"132","map090":"133","map091":"106","map092":"134","map093":"126","map094":"135","map098":"136","map099":"130","map100":"137","map107":"138","map108":"105","map109":"105","map110":"107","map111":"107","map112":"107","map114":"139","map115":"140","map116":"141","map117":"106","map118":"112","map119":"142","map120":"108","map121":"108","map123":"143","map124":"106","map125":"144","map126":"145","map127":"105","map128":"121","map129":"108","map130":"105","map131":"105","map132":"146","map133":"147","map134":"148","map135":"106","map136":"149","map137":"110","map138":"150","map139":"151","map140":"152","map141":"106","map142":"153","map143":"154","map144":"106","map145":"100","map146":"105","map147":"121","map148":"121","map150":"106","map152":"106","map154":"155","map155":"156","map156":"157","map157":"158","map158":"159","map159":"160","map160":"161","map163":"162","map165":"121","map166":"163","map167":"121","map168":"141","map173":"164","map174":"165","map175":"143","map176":"110","map177":"166","map178":"108","map179":"120","map180":"106","map181":"106","map182":"106","map183":"106","map184":"146","map185":"167","map186":"102","map187":"168","map188":"149","map189":"108","map190":"105","map191":"106","map192":"112","map193":"112","map194":"112","map195":"112","map196":"112","map197":"142","map198":"142","map199":"169","map200":"127","map201":"143","map202":"110","map208":"115","map212":"169","map213":"106","map214":"107","map215":"107","map216":"166","map217":"170","map218":"152","map219":"171","map220":"141","map222":"108","map223":"112","map224":"142","map225":"112","map226":"112","map227":"112","map228":"112","map231":"112","map232":"112","map233":"112","map234":"142","map235":"112","map236":"112","map237":"112","map238":"112","map239":"168","map240":"112","map241":"112","map242":"112","map243":"142","map245":"108","map247":"112","map248":"172","map268":"105","map269":"105","map275":"173","map276":"106","map277":"105","map283":"174","map284":"175","map285":"176","map286":"177","map287":"178","map288":"179","control000":"180","control001":"181","control002":"182","control003":"183","control004":"184","control005":"185","control006":"186","control007":"187","control008":"188","control009":"189","control010":"190","control011":"191","control012":"192","control013":"193","control014":"194","control015":"195","control016":"196","control017":"197","control018":"198","control019":"199","control020":"200","control021":"201","control022":"202","control023":"203","control024":"204","control025":"205","control026":"206","control027":"207","control028":"208","control029":"209","control030":"210","control031":"211","control032":"212","control033":"213","control034":"214","control035":"215","control036":"216","control037":"217","control038":"218","control039":"219","control040":"220","control041":"221","control042":"222","control043":"223","control044":"224","control045":"225","control046":"226","control047":"227","control048":"228","control049":"229","control050":"230","control051":"231","control052":"232","control053":"233","control054":"234","control055":"235","control056":"236","control057":"237","control058":"238","control059":"239","control060":"240","control061":"241","control062":"242","control063":"243","control064":"244","control065":"245","control066":"246","control067":"247","control068":"248","control069":"249","control070":"250","control071":"251","control072":"252","control073":"253","control074":"254","control075":"255","control076":"256","control077":"257","control078":"258","control079":"259","control080":"260","control081":"261","control082":"262","control083":"263","control084":"264","control085":"265","control086":"266","control087":"267","control088":"268","control089":"269","control090":"270","control091":"271","control092":"272","control093":"273","control094":"274","control095":"275","control096":"276","control097":"277","control098":"278","control099":"279","control100":"280","control101":"281","control102":"282","control103":"283","control104":"284","control105":"285","control106":"286","control107":"287","control108":"288","control109":"289","control110":"290","control111":"291","control112":"292","control113":"293","control114":"294","control115":"295","control116":"296","control117":"297","control118":"298","control119":"299","control120":"300","control121":"301","control122":"302","control123":"303","control124":"304","control125":"305","control126":"306","control127":"307","control128":"308","control129":"309","control130":"310","control131":"311","control132":"312","control133":"313","control134":"314","control135":"315","control136":"316","control137":"317","control138":"318","control139":"319","control140":"320","control141":"321","control142":"322","control143":"323","control144":"324","control145":"325","control146":"326","control147":"327","control148":"328","control149":"329","control150":"330","control151":"331","control152":"332","control153":"333","control154":"334","control155":"335","control156":"336","control157":"337","control158":"338","control159":"339","control160":"340","control161":"341","control162":"342","control163":"343","control164":"344","control165":"345","control166":"346","control167":"347","control168":"348","control169":"349","control170":"350","control171":"351","control172":"352","control173":"353","control174":"354","control175":"355","control176":"356","control177":"357","control178":"358","control179":"359","control180":"360","control181":"361","control182":"362","control183":"363","control184":"364","control185":"365","control186":"366","control187":"367","control188":"368","control189":"369","control190":"370","control191":"371","control192":"372","control193":"373","control194":"374","control195":"375","control196":"376","control197":"377","control198":"378","control199":"379","control200":"380","control201":"381","control202":"382","control203":"383","control204":"384","control205":"385","control206":"386","control207":"387","control208":"388","control209":"389","control210":"390","loadingTick":"391","voiceAnswer":"392","wakeTone":"393","navigationTone":"394"});
let previewContext,previewPlayer;
function playWav(item,status){
 const asset=wavFiles[item.id];
 if(!asset||!document.createElement('audio').canPlayType('audio/wav')){
   status.textContent='Audio preview unavailable in this browser.';return;
 }
 const player=previewPlayer=new Audio();
 const fail=()=>{
   if(previewPlayer!==player)return;
   endPreview();status.textContent='Preview unavailable. Check the offline files or try another browser.';
 };
 status.textContent='Loading preview…';
 player.onplaying=()=>{if(previewPlayer===player)status.textContent='Preview · '+item.id};
 player.onended=()=>{if(previewPlayer===player){endPreview();status.textContent=''}};
 player.onerror=fail;
 try{
   player.src=new URL('previews/'+asset+'.wav',base).href;
   player.play().catch(fail);
 }catch{fail()}
}
function endPreview(){
 const player=previewPlayer;previewPlayer=null;
 if(player){
   player.onplaying=player.onended=player.onerror=null;
   player.pause();player.removeAttribute('src');player.load();
 }
 const ctx=previewContext;previewContext=null;
 if(ctx)ctx.close().catch(()=>{});
}
 function note(c,f,start,length,volume=.035,type='sine',end=null,nodes=null,filter=null,output=null){if(type==='noise'&&filter?.[0]==='bandpass')volume*=8;const g=c.createGain();let o;if(type==='noise'){o=c.createBufferSource();const b=c.createBuffer(1,Math.max(1,Math.ceil(length*c.sampleRate)),c.sampleRate),data=b.getChannelData(0);let seed=123456789;for(let i=0;i<data.length;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;data[i]=(seed>>>0)/2147483648-1;}o.buffer=b;}else{o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f,start);if(end)o.frequency.linearRampToValueAtTime(end,start+length);}let tail=o,fil;if(filter){fil=c.createBiquadFilter();fil.type=filter[0];fil.frequency.value=filter[1];fil.Q.value=filter[2];tail.connect(fil);tail=fil;}tail.connect(g);const attack=Math.min(.015,length/4),release=Math.max(attack,length-.04);g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(volume,start+attack);g.gain.setValueAtTime(volume,start+release);g.gain.linearRampToValueAtTime(0,start+length);g.connect(output||c.destination);if(nodes)nodes.add(o);o.onended=()=>{nodes?.delete(o);o.disconnect();fil?.disconnect();g.disconnect();};o.start(start);o.stop(start+length+.01);return o;}
 function scheduleCue(c,item,t,preview=false,nodes=null,destination=null,layer='event'){const gain=(layer==='background'?.016:.09)*(item.volume??1),buses=[],sources=[];let previous=null;for(const [f,at,d,type='sine',end=null,filter=null]of item.pattern){const bus=c.createGain();bus.gain.value=1;if(previous)previous.connect(bus);previous=bus;buses.push(bus);sources.push(note(c,f,t+at,d,gain,type,end,nodes,filter,bus));}if(previous)previous.connect(destination||c.destination);let remaining=sources.length;for(const source of sources)source.addEventListener('ended',()=>{if(--remaining===0)for(const bus of buses)bus.disconnect();},{once:true});}
 const sampleBuffers=new Map();
 function sampleDuration(item){return item.sample.frames/item.sample.rate;}
 function scheduleSample(c,item,t,nodes=null,destination=null){let buffer=sampleBuffers.get(item.id);if(!buffer){const bytes=Uint8Array.from(atob(item.sample.pcm16le),x=>x.charCodeAt(0)),view=new DataView(bytes.buffer);buffer=c.createBuffer(1,item.sample.frames,item.sample.rate);const a=buffer.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=view.getInt16(i*2,true)/32768;sampleBuffers.set(item.id,buffer);}const source=c.createBufferSource(),gain=c.createGain();source.buffer=buffer;gain.gain.value=item.volume??.55;source.connect(gain);gain.connect(destination||c.destination);if(nodes)nodes.add(source);source.onended=()=>{nodes?.delete(source);source.disconnect();gain.disconnect();};source.start(t);if(nodes)document.dispatchEvent(new CustomEvent('missy-interface-tone',{detail:{id:item.id,durationMs:sampleDuration(item)*1000}}));}
async function playCue(item,status){
 endPreview();
 // A selected preview takes priority over live and queued narration.
 for(const owner of routes)if(visible(owner.win)&&owner.handlers)owner.hush(true);
 let started;
 try{
   if(!window.AudioContext)return playWav(item,status);
   const c=started=previewContext=new AudioContext();
   await c.resume();
   if(c!==previewContext)return;
   const dest=c.createGain();dest.gain.value=.45;dest.connect(c.destination);
   const at=c.currentTime+.02;
   if(item.sample)scheduleSample(c,item,at,null,dest);
   else scheduleCue(c,item,at,true,null,dest,item.playbackLayer||'event');
   const duration=item.sample?sampleDuration(item):Math.max(0,...item.pattern.map(x=>x[1]+x[2]));
   status.textContent='Preview · '+item.id;
   setTimeout(()=>{if(previewContext===c){endPreview();status.textContent=''}},duration*1000+120);
 }catch{if(started&&previewContext!==started)return;endPreview();playWav(item,status)}
}
function setUpGuide(){
 const pick=sel=>guide.querySelector(sel);
 const layout=pick('.voice-groups');
 for(const [title,entries] of Object.entries(groups)){
   const col=document.createElement('section'),heading=document.createElement('strong');
   heading.textContent=title;col.append(heading);
   for(const phrase of entries){
     const line=document.createElement('span');line.textContent=phrase==='where am i'?'Where am I':phrase[0].toUpperCase()+phrase.slice(1);col.append(line);
   }
   layout.append(col);
 }
 const panel=pick('.cue-panel'),query=pick('input'),group=pick('select'),out=pick('.cue-list');
 const count=pick('.cue-count'),retry=pick('.cue-retry'),status=pick('.cue-status');
 const stop=()=>{endPreview();status.textContent=''};
 function render(){
   stop();out.replaceChildren();
   if(!catalogue)return;
   const filter=query.value.trim().toLowerCase();
   const matches=catalogue.filter(x=>(!group.value||x.group===group.value)&&
     [x.en,x.zh,x.id,x.group].some(v=>v.toLowerCase().includes(filter)));
   count.textContent=catalogue.length+' cues · '+(group.length-1)+' groups · '+matches.length+' matches';
   const batch=document.createDocumentFragment();
   for(const x of matches){
     const btn=document.createElement('button');btn.type='button';btn.textContent=x.group+' · '+x.en;
     btn.title=x.id+' · '+x.zh;
     if(!x.sample&&!x.pattern.length){btn.disabled=true;btn.textContent+=' · Silent'}
     else btn.onclick=()=>playCue(x,status);
     batch.append(btn);
   }
   out.append(batch);
 }
 async function refresh(){
   retry.hidden=true;count.textContent='Loading sounds…';
   try{
     const rows=await loadCatalog();
     if(group.length===1)for(const label of [...new Set(rows.map(x=>x.group))].sort())group.add(new Option(label,label));
     render();
   }catch{count.textContent=location.protocol==='file:'?'Open the local server with python Start-MISSY.py, then use the address it shows.':'Sound catalogue unavailable. Check the offline installation or connection.';retry.hidden=false}
 }
 query.oninput=group.onchange=render;retry.onclick=refresh;
 pick('.cue-stop').onclick=stop;
 panel.ontoggle=()=>{if(panel.open)refresh();else stop()};
 guide.addEventListener('close',()=>{stop();panel.open=false;query.value='';group.value='';out.replaceChildren()});
}


// Input feedback is independent of speech synthesis and announcement volume.
// Use the original local wake sample and acknowledgment pattern without a
// catalogue fetch in the middle of a command.
const wakeCue={"id":"wakeTone","group":"Voice","en":"Wake word heard \u2014 Candidate A","zh":"\u5524\u9192\u8bcd\u5df2\u8bc6\u522b\u2014\u63d0\u793a\u97f3A","pattern":[],"toneOnly":true,"kind":"sample","volume":0.55,"sample":{"rate":22050,"frames":5954,"pcm16le":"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","sourceClipSHA256":"2fcd9f129bdce79c2e1535bd42de2087bd2d71aa22144bd53f80f5404de2269f","pcmSHA256":"3b9c55ad6e52705eed7e0669661b591c81edef255fcbf161918d6e93570f4baf"}};
const heardCue={"id":"voiceAcknowledge","group":"Voice","en":"Acknowledged.","zh":"\u5df2\u6536\u5230\u3002","pattern":[[880,0,0.045],[1174,0.065,0.055]]};
const refusedCue={pattern:[[440,0,.065],[294,.09,.08]]};
let tonesEnabled=true;
try{tonesEnabled=localStorage.getItem('missy.voice.tones')!=='off'}catch{}
function voiceTone(rec,id){
 const ctx=rec.ctx, sound=rec.owner.win.MISSY_COMPUTER_SOUND;
 if(!tonesEnabled||!ctx?.createGain||document.hidden||sound?.alerting)return;
 try{
  if(sound?.cueEnabled?.(id)===false)return;
  const t=Math.max(ctx.currentTime+.008,rec.nextTone||0);
  const wake=id==='wakeTone', denied=id==='error';
  if(wake)scheduleSample(ctx,wakeCue,t);
  else scheduleCue(ctx,denied?refusedCue:heardCue,t);
  rec.nextTone=t+(wake?sampleDuration(wakeCue):denied ? .18 : .13)+.028;
  document.dispatchEvent(new CustomEvent('missy-voice-tone',{detail:{id,delay:t-ctx.currentTime}}));
 }catch{} // A blocked audio device must not prevent a manual or voice action.
}
function wake(rec,words){
 if(rec.wakeNoted||!/^(missy|computer)(?: |$)/i.test(words.trim()))return;
 rec.wakeNoted=true;
 voiceTone(rec,'wakeTone');
}
function responseTone(rec,accepted){
 if(rec.responded)return;
 rec.responded=true;
 voiceTone(rec,accepted?'voiceAcknowledge':'error');
}
let lastDispatch=0;
function command(rec,value){
  if(approval||!canUse(rec.owner))return;
  let text=value.trim().toLowerCase().replace(/[.!?]+$/,'').replace(/\s+/g,' ');
  if(!text)return;
  const ticket=++lastDispatch;
  rec.responded=false;
  wake(rec,text);
  rec.wakeNoted=false;
  if(text.includes('[unk]')){
   if(rec.once||/^(missy|computer) /.test(text)){responseTone(rec,false);feedback('Unclear command. No action taken.')}
   finishOnce(rec);return;
  }
  if(/^((computer|missy) +)?(stop speaking|stop narration|stop talking|silence|quiet)$/.test(text)){
   silence(true);finishOnce(rec);return;
  }
  // Ignore a single hesitation in one-shot mode. Keep the original deadline.
  // Never strip a word from a longer phrase or join separate instructions.
  if(rec.once&&/^(?:uh+|um+|hm+|ah+|a|an|the|missy|computer)$/.test(text)){
   feedback('Listening · say one command');return;
  }
  if(rec.once&&!/^(computer|missy)\b/.test(text))text='missy '+text;
  if(!/^(computer|missy)\s+\S/.test(text)){
   if(/^(computer|missy)$/.test(text))feedback('Say the name and command together.');
   // A near miss is only a hint. Never execute it or remove a guessed prefix.
   else if(!rec.once&&(/^(?:mrs|misses|computers)\s/.test(text)||commands.includes(text))){
    feedback('Wake word missed. Try one command without a name.');
    retryOnce.hidden=false;
   }
   finishOnce(rec);return;
  }
  if(/\b(computer|missy)\b/.test(text.slice(text.indexOf(' ')))){
   responseTone(rec,false);feedback('Say one command at a time.');finishOnce(rec);return;
  }
  rec.hold();
  clearTimeout(rec.onceTimer);
  const phrase=text.slice(text.indexOf(' ')+1);
  if(/^(?:voice help|what can i say here|help|what can i say|commands|show commands)$/.test(phrase)){
   responseTone(rec,true);finishOnce(rec);showGuide();return;
  }
  if(/^(?:stop listening|microphone off|mic off)$/.test(phrase)){responseTone(rec,true);rec.abort(false,true);return}
  if(/\b(?:do not|don['’]?t|never|not|instead|correction|scratch that|and then|then)\b/.test(phrase)){
   responseTone(rec,false);feedback('No action taken. Say one new command.');finishOnce(rec);return;
  }
  try{
      const shared=sharedAction(rec.owner,phrase);
      if(shared){responseTone(rec,shared!=='refused');finishOnce(rec);return}
      if(phrase==='show graphs'){
        const target={r2:'show fluorescence',catrina:'show curves'}[rec.owner.moduleName];
        if(target)text=text.split(' ')[0]+' '+target;
      }
    }catch{responseTone(rec,false);feedback('Command unavailable here.');finishOnce(rec);return}
    const execute=()=>{
   if(session!==rec||!canUse(rec.owner)){finishOnce(rec);return}
   const result=[{transcript:text}];result.isFinal=true;
   const i=rec.index++,results={length:i+1,[i]:result};
   feedback('Heard · '+phrase.slice(0,100));
   try{
    // IQ may complete after a one-shot input has already been released.
    const confirmVoice=ok=>{
     if(ticket!==lastDispatch||!canUse(rec.owner)||rec.ctx?.state==='closed')return;
     rec.waitTone=false;responseTone(rec,ok);
    };
    rec.waitTone=['lc480','iq'].includes(rec.owner.moduleName);
    const accepted=rec.onresult?.({resultIndex:i,results,confirmVoice});
    if(rec.owner.handlers.guard)confirmVoice(accepted!==false);
    const reply=rec.owner.handlers.reply?.(text);
    if(reply)report(rec.owner,'answer',reply);
   }catch{responseTone(rec,false);feedback('Command failed. Check the current view.')}
   finally{finishOnce(rec)}
  };
  try{
   const rule=rec.owner.handlers.guard?.(text);
   if(rule===false){responseTone(rec,false);finishOnce(rec);return}
   if(rule?.confirm){review(rec,rule,execute);return}
   execute();
  }catch{responseTone(rec,false);feedback('Command unavailable. Check the current view.');finishOnce(rec)}
 }
 function canListen(){
  return !!(window.isSecureContext&&navigator.mediaDevices?.getUserMedia&&window.AudioContext&&window.AudioWorkletNode);
 }
 function listenOnce(){
  const owner=current();
  if(!canUse(owner)||approval)return;
  if(session){
   if(session.owner!==owner||!session.ready||session.once)return;
   session.abort();
  }
  silence(true);onceOwner=owner;onceExpiry=performance.now()+4000;
  try{owner.handlers.listen()}catch{onceOwner=null;feedback('Microphone unavailable')}
 }
 function showGuide(openSounds=false){
  const owner=current();
  if(!guide||guide.open||approval||!canUse(owner))return;
  const name=({r2:'R2 F90',catrina:'CATRINA',analysis:'MISSY',lc480:'IXO IQ',iq:'IXO IQ'})[owner.moduleName]||owner.win.document.title;
  const list=guide.querySelector('.voice-extras ul'), extras=list.parentElement;
  const h=owner.handlers;
  const entries=h.guideEntries?.()??(typeof h.examples==='function'?h.examples():h.examples||[]);
  const seen=new Set(commands);
  list.replaceChildren();
  for(const entry of entries){
    const [phrase,note]=Array.isArray(entry)?entry:[entry,''];
    const key=phrase.trim().toLowerCase();
    if(!key||seen.has(key))continue;
    seen.add(key);
    const li=document.createElement('li'),text=document.createElement('b');
    text.textContent=phrase[0].toUpperCase()+phrase.slice(1);
    li.append(text);
    if(note){const hint=document.createElement('small');hint.textContent=note;li.append(hint)}
    list.append(li);
  }
  guide.querySelector('h2').textContent='Voice commands · '+name;
  extras.querySelector('summary').textContent=name+(h.guideEntries?' commands':' examples')+' · '+list.children.length;
  extras.hidden=!list.children.length;
  extras.open=!extras.hidden&&!openSounds;
  guide.querySelector('.voice-keys').hidden=owner.moduleName!=='r2';
  guide.querySelector('.voice-keys').open=false;
  const once=guide.querySelector('.voice-once');
  once.hidden=!!session&&(!session.ready||session.once)||!canListen();
  guide.querySelector('p').textContent=session?'Listening paused. Close to resume, or choose Listen once to switch off continuous listening.':'Listen once · Wait for Listening, then say “Status report”.  Mic · Say “Missy status report” or “Computer status report”.';
  if(!canListen())guide.querySelector('p').textContent=window.isSecureContext?
    'Microphone unavailable. Voice input needs Web Audio and microphone access. Use the on-screen controls.':
    'Microphone unavailable. Open the site on localhost or HTTPS for voice input.';
  guide.querySelector('.voice-scope').textContent=owner.moduleName==='catrina'&&!list.children.length?
    'Shared commands · Open the workbench for run and chart commands.':
    'Shared commands · Data needs a suitable run. Zoom in before moving the page.';
  for(const line of guide.querySelectorAll('.voice-groups span')){
    const key=line.textContent.toLowerCase();
    const id={'open settings':'menu','open menu':'menu','workspace status':'system-open','go back':'back'}[key];
    line.hidden=!!id&&!element(id);
  }
    session?.hold();guide.showModal();guide.scrollTop=0;
    const cues=guide.querySelector('.cue-panel');cues.open=openSounds===true;
    if(cues.open)cues.querySelector('input').focus();
 }
 function dialogs(){
  const make=(id,title,body)=>{
   const el=document.createElement('dialog');el.id=id;el.className='missy-voice-panel';
   el.setAttribute('aria-labelledby',id+'-heading');
   el.innerHTML='<h2 id="'+id+'-heading">'+title+'</h2><p></p>'+body;
   document.body.append(el);return el
  };
  make('voice-confirm','Confirm command','<div><button type="button" class="voice-cancel" autofocus>Cancel</button><button type="button" class="voice-approve"></button></div>');
  guide=make('voice-guide','Voice commands','<small class="engine-state" role="status"></small> <label class="voice-tones"><input type="checkbox"> Command tones</label><small class="voice-scope"></small><article class="voice-groups"></article><details class="voice-extras"><summary>More in this workspace</summary><ul></ul></details><details class="voice-keys"><summary>R2 keyboard and mouse</summary><small>F1 or ? opens this guide. Esc closes it. Enter opens the instrument from its start screen. Space stops an active simulation. Use ← and → for theatre scenes. Scroll to zoom the chart or molecule and drag to pan or rotate. Speech controls narration. Stop silences speech.</small></details><details class="cue-panel"><summary>Sound catalogue</summary><small>Select a sound to preview. These labels are separate from spoken commands.</small><div class="cue-tools"><input type="search" aria-label="Find a sound" placeholder="Find a sound"><select aria-label="Sound group"><option value="">All groups</option></select><button class="cue-stop">Stop preview</button></div><output class="cue-count" aria-live="polite"></output> <button class="cue-retry" hidden>Retry</button> <output class="cue-status" aria-live="polite"></output><article class="cue-list"></article></details><div><button type="button" class="voice-close" autofocus>Close</button><button type="button" class="voice-once">Listen once</button></div>');
  const tones=guide.querySelector('.voice-tones input');
  tones.checked=tonesEnabled;
  tones.onchange=()=>{
   tonesEnabled=tones.checked;
   try{localStorage.setItem('missy.voice.tones',tonesEnabled?'on':'off')}catch{}
  };
  engineStatus(canListen()?engineState:'Voice input unavailable');
  setUpGuide();guide.querySelector('.voice-close').onclick=()=>guide.close();
  guide.querySelector('.voice-once').onclick=()=>{guide.close();listenOnce()};
  guide.addEventListener('close',()=>{if(session&&!session.once)session.hold()});
 }
 function draw(){
  bar=document.createElement('div');bar.id='voice-dock';
  bar.innerHTML='<button type="button" class="vm" aria-label="Continuous microphone">Mic</button><meter aria-label="Microphone input level" min="0" max="1" value="0" hidden></meter><button type="button" class="vs" title="Stop speech (Esc)" aria-label="Stop speech">■ Stop</button><button type="button" class="voice-help" title="Voice commands (F1 or ?)" aria-label="Voice commands and listen once" aria-haspopup="dialog" aria-controls="voice-guide" aria-keyshortcuts="F1 ?">Commands</button><div class="line"><output role="status" aria-live="polite" aria-atomic="true">Offline English</output></div>';
  const style=document.createElement('style');
  style.textContent='#voice-dock{display:flex;align-items:center;gap:5px;font:600 clamp(13px,.9vw,22px)/1.2 system-ui;color:var(--ms-ink,#fff4ec);position:relative;z-index:40}#voice-dock [hidden],#voice-dock[hidden]{display:none!important}#voice-dock button{font:inherit;height:2em;min-height:0;padding:0 .72em;border:0;border-radius:1em;background:var(--ms-secondary,#d1acd2);color:var(--ms-bg,#150e17);cursor:pointer}#voice-dock .vs{background:var(--ms-action,#ffbc91)}#voice-dock .vm[aria-pressed=true]{background:var(--ms-focus,#80e7da)}#voice-dock meter{width:clamp(35px,5vw,160px);height:1.2em;accent-color:var(--ms-missing,#70ddd5)}#voice-dock .line{position:absolute;bottom:calc(100% + .55em);right:0;min-width:16em;width:max-content;max-width:min(65vw,38em);padding:.5em .9em;background:var(--ms-panel,#201827);border:1px solid var(--ms-boundary,#856e90);border-left:5px solid var(--ms-missing,#70ddd5);border-radius:.65em;overflow-wrap:anywhere;box-shadow:0 2px 12px #0006}#voice-dock .line:not(.open){display:none}footer:has(#voice-dock.listening),body:has(#voice-dock.listening) footer{opacity:1!important;pointer-events:auto!important}#voice-dock.host{margin-inline-end:.65em}#voice-actions{grid-column:3;grid-row:1;display:flex;justify-self:end;align-items:center}#voice-dock.solo{position:fixed;right:1em;bottom:3.2em;z-index:2147483600;background:var(--ms-panel,#211826);padding:5px;border-radius:2em}';
  style.textContent+='.missy-voice-panel{color:var(--ms-ink,#fff4ec);background:var(--ms-panel,#201827);border:1px solid var(--ms-boundary,#9984a1);border-top:5px solid var(--ms-action,#ffbc91);border-radius:1em;padding:1.35em;box-sizing:border-box;width:min(28em,94vw);max-height:90dvh;overflow:auto;position:fixed;inset:0;margin:auto;font:500 clamp(16px,1vw,24px)/1.45 system-ui;text-align:left}.missy-voice-panel::backdrop{background:#090611b8}.missy-voice-panel h2{color:inherit;margin:0;font:700 1.28em/1.26 system-ui}.missy-voice-panel p{margin:.75em 0;color:inherit}.missy-voice-panel ul{padding-left:1.4em;font-weight:650;color:var(--ms-focus,#80e7da)}.missy-voice-panel div:not(#missy-alerts){display:flex;justify-content:flex-end;gap:.8em;flex-wrap:wrap}.missy-voice-panel button{font:600 1em/1.3 system-ui;background:var(--ms-secondary,#d1acd2);color:var(--ms-bg,#150e17);padding:.6em 1em;border:0;border-radius:2em;min-height:44px;cursor:pointer}.missy-voice-panel button[hidden]{display:none}.missy-voice-panel button:focus-visible,#voice-dock button:focus-visible{outline:3px solid var(--ms-focus,#80e7da);outline-offset:3px}.missy-voice-panel .voice-approve,.missy-voice-panel .voice-once{background:var(--ms-action,#ffbc91)}#voice-dock .line button{pointer-events:auto}#voice-dock .line{pointer-events:none;max-height:25vh;overflow:hidden}#voice-dock .voice-help{min-width:2em}#voice-dock meter{max-width:5em}@media(max-width:850px){#voice-dock button{padding-inline:.43em}#voice-dock meter{position:absolute;bottom:0;left:8px;max-width:38px;height:5px}}';
  style.textContent+='.missy-voice-panel[open]{display:block!important;height:fit-content!important;min-height:0!important;grid-template-rows:none!important;align-content:start!important}.missy-voice-panel:not([open]){display:none!important}.missy-voice-panel button{width:auto}.missy-voice-panel ul{list-style:disc;margin-block:.6em}.missy-voice-panel div:not(#missy-alerts){margin-top:1em}';
  style.textContent+='#voice-guide{width:min(52em,94vw);max-width:94vw;justify-items:stretch!important;text-align:left}#voice-guide>article,#voice-guide>details,#voice-guide>div:not(#missy-alerts){width:100%;box-sizing:border-box}#voice-guide .voice-groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(10em,100%),1fr));gap:.8em;margin-bottom:.6em}#voice-guide section{display:grid;align-content:start;gap:.22em;padding:.6em;border-radius:.55em;background:#100b154d}#voice-guide strong{color:var(--ms-focus,#80e7da)}#voice-guide summary{padding:.52em 0;cursor:pointer;font-weight:650}#voice-guide .cue-tools{justify-content:start;margin:.5em 0}#voice-guide input,#voice-guide select{font:inherit;min-width:0;max-width:100%;padding:.4em;border-radius:.45em}#voice-guide .cue-list{max-height:27vh;overflow:auto;display:grid;gap:.25em;margin-top:.4em}#voice-guide .cue-list button{border-radius:.5em;text-align:left;background:#18121e;color:#ffeedd;white-space:normal;overflow-wrap:anywhere}#voice-guide .cue-list button:hover{background:#45374d}#voice-guide [hidden]{display:none!important}';
  style.textContent+='#voice-guide{width:min(57em,95vw);padding-bottom:0}#voice-guide .voice-scope{display:block;color:inherit;margin-bottom:.6em}#voice-guide .voice-extras ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(12em,100%),1fr));gap:.5em;list-style:none;padding:0;margin:.15em 0 .6em}#voice-guide .voice-extras li{border-left:3px solid var(--ms-secondary,#d1acd2);padding:.18em .5em;line-height:1.28}#voice-guide small{display:block;color:var(--ms-ink,#fff4ec);font-weight:450;font-size:.88em}#voice-guide>div:not(#missy-alerts){position:sticky;bottom:0;background:inherit;padding:.65em 0;border-top:1px solid var(--ms-boundary,#9984a1);margin-top:.4em}#voice-guide .voice-groups span[hidden]{display:none}#voice-guide .voice-extras b{font-weight:650}#voice-guide details{border-top:1px solid var(--ms-boundary,#9984a1)}#voice-guide .voice-groups section{min-height:0}#voice-guide{scroll-padding-bottom:5em}';
  document.head.append(style);dialogs();
  const menu=document.querySelector('footer #menu');
  if(menu){
   const actions=document.createElement('div');actions.id='voice-actions';
   menu.before(actions);actions.append(bar,menu);bar.classList.add('host');
  }else{document.body.append(bar);bar.classList.add('solo')}
  const get=sel=>bar.querySelector(sel);
  mic=get('.vm');level=get('meter');stop=get('.vs');msg=get('output');
  const line=get('.line');let timer;
  retryOnce=document.createElement('button');retryOnce.type='button';
  retryOnce.textContent='Listen once';retryOnce.hidden=true;
  retryOnce.onclick=()=>{if(session&&session.ready&&!session.once)listenOnce()};
  line.append(' ',retryOnce);
  new MutationObserver(()=>{
   clearTimeout(timer);line.classList.toggle('open',!!msg.textContent);
   if(!msg.textContent)return;
   if(!session||session.ready)timer=setTimeout(()=>line.classList.remove('open'),retryOnce.hidden?3800:10000);
  }).observe(msg,{childList:true});
  get('.voice-help').onclick=()=>showGuide();
 if(!canListen()){
   mic.disabled=true;mic.textContent='Mic unavailable';
   mic.title='Open Voice commands for browser requirements.';
 }
  mic.onclick=()=>{if(!canListen()){showGuide();return}if(session){session.abort();return}const x=current();if(x)x.handlers.listen()};
  stop.onclick=()=>silence(true);
  update();display();setInterval(update,350);
 }
 function attach(win,moduleName){
  const owner={win,moduleName};routes.add(owner);
  if(win!==window){win.addEventListener('keydown',escape,true);win.addEventListener('keydown',helpKey,true)}
  win.addEventListener('pagehide',()=>{if(session?.owner===owner)session.abort();routes.delete(owner)});
  class Recognition{
   get processLocally(){return true}
   set processLocally(value){}
   static async available(){return 'available'}
   static async install(){await model();return true}
   constructor(){this.owner=owner;this.index=0}
   // Flush both queued worker results and already captured audio. Each new
   // recognizer has its own identity, even within a continuous mic session.
   hold(){
    if(session!==this)return;
    this.resumeAt=(this.ctx?.currentTime||0)+1.2;
    const old=this.decoder;
    this.decoder=null;
    old?.remove();
    if(this.ready&&mic&&mic.textContent!=='Mic paused'){
     mic.textContent='Mic paused';mic.title='Listening paused for playback. Click to switch off.';
     meter(0);
    }
   }
   blocked(){
    if(session!==this||!canUse(owner)||approval)return true;
    if(guide?.open||document.querySelector('dialog[open]')||
          element('missy-alerts')?.shadowRoot?.querySelector('dialog[open]')||
          owner.win.document.querySelector('dialog[open]')){if(this.decoder)this.hold();return true}
    if(owner.speaking()){this.hold();return true}
    return this.ctx.currentTime<(this.resumeAt||0);
   }
   decode(local){
    const decoder=this.decoder=new local.KaldiRecognizer(this.ctx.sampleRate,commandGrammar(owner));
    this.wakeNoted=false;
    // A partial hypothesis can signal attention, never authorize an action.
    decoder.on('partialresult',ev=>{
     if(this.decoder===decoder&&!this.blocked())wake(this,ev.result?.partial||'');
    });
    decoder.on('result',ev=>{
     if(this.decoder===decoder&&!this.blocked()){command(this,ev.result.text||'');this.wakeNoted=false}
    });
    if(!this.ready){
     clearTimeout(this.setupTimer);this.ready=true;
     if(this.once)this.onceTimer=setTimeout(()=>{if(session===this){this.abort();feedback('No command heard. Try again.')}},15000);
     feedback(this.once?'Listening · say one command':'Listening · say Missy or Computer plus a command');
    }
    display();
    return decoder;
   }
   async start(){
    if(session===this)return;
    this.once=onceOwner===owner&&performance.now()<onceExpiry;
    onceOwner=null;this.ready=false;
    this.resumeAt=0;session?.abort();++lastDispatch;session=this;
    const token=this.attempt={};
    const active=()=>session===this&&this.attempt===token;
    const stage=(label,ms,reason)=>{
     clearTimeout(this.setupTimer);
     feedback(label);
     this.setupTimer=setTimeout(()=>{
      if(!active()||this.ready)return;
      this.abort();feedback(reason);
     },ms);
    };
    display();stage('Starting browser audio…',12000,'Audio startup timed out. Select Mic to retry.');
    try{
     if(!visible(win)||!canListen())throw Error('Use a browser with Web Audio and microphone support on localhost or HTTPS.');
     const ctx=this.ctx=new AudioContext({sampleRate:16000});
     await ctx.resume();
     if(!active())return;
     const failed=(stage,cause)=>Object.assign(new Error(stage,{cause}),{offlineStage:stage});
     stage('Preparing voice · microphone off. Cancel to leave it downloading.',85000,'Voice still preparing. Retry Mic when ready.');
     const [local,processor]=await model().catch(e=>{throw failed('Voice unavailable. Check your connection and retry Mic.',e)});
     if(!active())return;
     await ctx.audioWorklet.addModule(processor).catch(e=>{throw failed('Audio processor unavailable.',e)});
     if(!active())return;
     stage('Waiting for microphone permission. Allow access or select Cancel.',15000,'Microphone request timed out. Check site permissions and retry.');
     const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1},video:false});
     if(!active()){stream.getTracks().forEach(t=>t.stop());return}
     this.stream=stream;
     const track=stream.getAudioTracks()[0];
     if(!track||track.readyState==='ended')throw Error('Microphone disconnected. Reconnect and try again.');
     track.onended=()=>{if(active()){this.abort();feedback('Microphone disconnected. Reconnect and try again.')}};
     stage('Waiting for microphone input…',12000,'No microphone input. Check your device and retry.');
     // Only create a decoder after a complete, post-playback input block.
     const node=this.node=new AudioWorkletNode(ctx,'missy-input');
     node.port.onmessage=e=>{
      if(!active()||!visible(win))return;
      if(this.blocked()||e.data.at<(this.resumeAt||0))return;
      const decoder=this.decoder||this.decode(local);
      const samples=e.data.samples;let sum=0;for(const x of samples)sum+=x*x;
      meter(Math.max(0,Math.min(1,(20*Math.log10(Math.sqrt(sum/samples.length)+1e-8)+60)/54)));
      decoder.acceptWaveformFloat(samples,ctx.sampleRate);
     };
     this.source=ctx.createMediaStreamSource(stream);this.source.connect(node);node.connect(ctx.destination);
     display();

    this.onstart?.();
    }catch(e){
     if(!active())return;
     const denied=['NotAllowedError','SecurityError'].includes(e.name);
     const offline=e.offlineStage;
     this.onerror?.(offline?{error:'offline-engine',message:offline}:{error:denied?'not-allowed':'audio-capture'});
     this.abort();feedback(offline||(['NotFoundError','NotReadableError','NotSupportedError'].includes(e.name)?'Microphone unavailable. Check the input device or use a browser with Web Audio.':denied?'Microphone permission denied':('Voice unavailable · '+e.message)));
    }
   }
   stop(){this.abort()}
   abort(quiet=false,playTail=false){
    if(session!==this)return;
    this.attempt=null;
    clearTimeout(this.setupTimer);clearTimeout(this.onceTimer);this.ready=false;
    if(!quiet)owner.handlers?.cancelPrompt?.();
    if(approval){this.once=false;cancelApproval()}
    meter(0);session=null;
    this.node?.disconnect();this.source?.disconnect();
    this.stream?.getTracks().forEach(t=>t.stop());
    // Stop input immediately. Let a short output cue finish after one-shot release.
    const ctx=this.ctx;
    const tail=ctx&&this.nextTone?Math.min(650,Math.ceil((this.nextTone-ctx.currentTime)*1000)):0;
    if(quiet&&this.waitTone)setTimeout(()=>ctx?.close().catch(()=>{}),650);
    else if((quiet||playTail)&&tail>0)setTimeout(()=>ctx.close().catch(()=>{}),tail);
    else ctx?.close().catch(()=>{});
    this.decoder?.remove();this.decoder=null;
    display();if(!quiet)feedback('Microphone off');this.onend?.();
   }
  }
  return {owner,Recognition,commands,sounds,showGuide(){if(canUse(owner))showGuide()},closeGuide(){if(canUse(owner)&&guide?.open)guide.close()},report(kind,value){report(owner,kind,value)},
   watch(media){
    const hold=()=>{if(session?.owner===owner)session.hold()};
    const audio=media instanceof win.HTMLMediaElement;
    for(const name of (audio?['playing','pause','ended','error']:['start','end','error'])){
     media.addEventListener(name,hold,{once:true});
    }
   },
   stopAudio:()=>silence(true),bind(h){owner.handlers=h;update()}};
 }
 dock=window.MissyVoiceDock={attach,commands,sounds};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',draw);else draw();
 if(document.readyState==='complete')prepareVoice();
 else window.addEventListener('load',prepareVoice,{once:true});
 window.addEventListener('online',prepareVoice);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)session?.abort()});
}
if(kind==='shell')return;
const api=window.MissyVoice=dock.attach(window,kind);
if(kind!=='analysis'&&!window.MISSY_COMPUTER_SOUND)window.MISSY_COMPUTER_SOUND=api.sounds;
if(kind==='r2'&&window.speechSynthesis){
 const speak=speechSynthesis.speak.bind(speechSynthesis);
 speechSynthesis.speak=u=>{api.watch(u);return speak(u)};
}
const sounding=()=>!!(window.speechSynthesis?.speaking||window.speechSynthesis?.pending||
 (window.__mcalm&&!window.__mcalm.paused&&!window.__mcalm.ended)||
 window.MISSY_CALM_VOICE?.busy||window.MISSY_COMPUTER_SOUND?.speakingReply||api.owner.handlers?.speaking?.());
api.owner.speaking=sounding;
api.owner.hush=force=>{
 const was=sounding();
 if(!was&&!force)return false;
 window.__mcg=(window.__mcg||0)+1;
 window.__mcalm?.pause();
 window.MISSY_COMPUTER_SOUND?.interrupt?.();window.MISSY_CALM_VOICE?.stop?.();
 api.owner.handlers?.stop?.();window.speechSynthesis?.cancel();
 return was;
};
})();
