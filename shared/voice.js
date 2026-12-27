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
  mic.title=pending?'Cancel microphone setup':session?'Turn microphone off':'Start continuous offline listening';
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
 function model(){
  if(!loading)loading=fetch(new URL('en-us-0.15.tar.gz',base),{method:'HEAD',signal:AbortSignal.timeout(12000)})
     .then(response=>{
       if(!response.ok && ![405,501].includes(response.status))throw Error('English model unavailable');
     },()=>{throw Error('English model unavailable')})
     .then(()=>new Promise((resolve,reject)=>{
    const start=()=>{
      try{
       const local=new Vosk.Model(new URL('en-us-0.15.tar.gz',base).href,-1);
       const timer=setTimeout(()=>{local.terminate();reject(Error('English model timeout. Retry Mic.'))},65000);
       local.on('load',ev=>{clearTimeout(timer);if(ev.result)resolve(local);else reject(Error('English model unavailable'))});
       local.on('error',()=>{clearTimeout(timer);reject(Error('English engine error'))});
      }catch(err){reject(err)}
    };
    if(window.Vosk)return start();
    const s=document.createElement('script');s.src=new URL('vosk.js',base);
    const scriptTimer=setTimeout(()=>{s.onload=s.onerror=null;s.remove();reject(Error('English engine timeout'))},18000);
    s.onload=()=>{clearTimeout(scriptTimer);start()};s.onerror=()=>{clearTimeout(scriptTimer);reject(Error('Missing local English engine'))};
    document.head.append(s);
  })).catch(e=>{loading=null;throw e});
  return loading;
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
 if(!usable(control))return feedback(control?.disabled?'View limit reached. Zoom in to move.':'View controls unavailable here.');
 if(control.tagName==='SELECT'){
   control.value='1';control.dispatchEvent(new owner.win.Event('change',{bubbles:true}));
 }else control.click();
 const scale=box.querySelector('#'+keys[2]);
 feedback(phrase+' · '+(scale.selectedOptions?.[0]?.textContent||scale.textContent));
}
function sharedAction(owner,phrase){
 if(phrase==='sound catalogue'||phrase==='sound catalog'){showGuide(true);return true}
 if(!commands.includes(phrase))return false;
 if(groups.View.includes(phrase)){readView(owner,phrase);return true}
 if(groups.Data.includes(phrase)){
   if(owner.handlers.openTab&&['show results','show graphs'].includes(phrase)){
     const name=phrase.slice(5);
     feedback(owner.handlers.openTab(name)?'Showing '+name:'Finish the current selection first.');
     return true;
   }
   return false; // Preserve the module's own checks and feedback.
 }
 if(phrase==='where am i'){
   feedback(element('view-id')?.textContent||owner.win.document.title);return true;
 }
 const keys={'workspace status':'system-open','open menu':'menu','open settings':'menu','go back':'back'};
 const control=phrase==='open alerts'?element('missy-alerts')?.shadowRoot?.getElementById('missy-alert-button'):element(keys[phrase]);
 if(!usable(control)){feedback(phrase==='go back'?'No previous view.':'Unavailable here. Open the main console.');return true}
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


function command(rec,value){
  if(approval||!canUse(rec.owner))return;
  let text=value.trim().toLowerCase().replace(/[.!?]+$/,'').replace(/\s+/g,' ');
  if(!text)return;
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
   feedback('Say one command at a time.');finishOnce(rec);return;
  }
  rec.hold();
  clearTimeout(rec.onceTimer);
  const phrase=text.slice(text.indexOf(' ')+1);
  if(/^(?:voice help|what can i say here|help|what can i say|commands|show commands)$/.test(phrase)){
   finishOnce(rec);showGuide();return;
  }
  if(/^(?:stop listening|microphone off|mic off)$/.test(phrase)){rec.abort();return}
  if(/\b(?:do not|don['’]?t|never|not|instead|correction|scratch that|and then|then)\b/.test(phrase)){
   feedback('No action taken. Say one new command.');finishOnce(rec);return;
  }
  try{
      if(sharedAction(rec.owner,phrase)){finishOnce(rec);return}
      if(phrase==='show graphs'){
        const target={r2:'show fluorescence',catrina:'show curves'}[rec.owner.moduleName];
        if(target)text=text.split(' ')[0]+' '+target;
      }
    }catch{feedback('Command unavailable here.');finishOnce(rec);return}
    const execute=()=>{
   if(session!==rec||!canUse(rec.owner)){finishOnce(rec);return}
   const result=[{transcript:text}];result.isFinal=true;
   const i=rec.index++,results={length:i+1,[i]:result};
   feedback('Heard · '+phrase.slice(0,100));
   try{
    rec.owner.win.MISSY_COMPUTER_SOUND?.chime?.('wakeTone');
    rec.onresult?.({resultIndex:i,results});
    const reply=rec.owner.handlers.reply?.(text);
    if(reply)report(rec.owner,'answer',reply);
   }catch{feedback('Command failed. Check the current view.')}
   finally{finishOnce(rec)}
  };
  try{
   const rule=rec.owner.handlers.guard?.(text);
   if(rule===false){finishOnce(rec);return}
   if(rule?.confirm){review(rec,rule,execute);return}
   execute();
  }catch{feedback('Command unavailable. Check the current view.');finishOnce(rec)}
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
  guide=make('voice-guide','Voice commands','<small class="voice-scope"></small><article class="voice-groups"></article><details class="voice-extras"><summary>More in this workspace</summary><ul></ul></details><details class="voice-keys"><summary>R2 keyboard and mouse</summary><small>F1 or ? opens this guide. Esc closes it. Enter opens the instrument from its start screen. Space stops an active simulation. Use ← and → for theatre scenes. Scroll to zoom the chart or molecule and drag to pan or rotate. Speech controls narration. Stop silences speech.</small></details><details class="cue-panel"><summary>Sound catalogue</summary><small>Select a sound to preview. These labels are separate from spoken commands.</small><div class="cue-tools"><input type="search" aria-label="Find a sound" placeholder="Find a sound"><select aria-label="Sound group"><option value="">All groups</option></select><button class="cue-stop">Stop preview</button></div><output class="cue-count" aria-live="polite"></output> <button class="cue-retry" hidden>Retry</button> <output class="cue-status" aria-live="polite"></output><article class="cue-list"></article></details><div><button type="button" class="voice-close" autofocus>Close</button><button type="button" class="voice-once">Listen once</button></div>');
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
    const decoder=this.decoder=new local.KaldiRecognizer(this.ctx.sampleRate);
    decoder.on('result',ev=>{
     if(this.decoder===decoder&&!this.blocked())command(this,ev.result.text||'');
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
    this.resumeAt=0;session?.abort();session=this;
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
     stage('Waiting for microphone permission. Allow access or select Cancel.',15000,'Microphone request timed out. Check site permissions and retry.');
     const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1},video:false});
     if(!active()){stream.getTracks().forEach(t=>t.stop());return}
     this.stream=stream;
     const track=stream.getAudioTracks()[0];
     if(!track||track.readyState==='ended')throw Error('Microphone disconnected. Reconnect and try again.');
     track.onended=()=>{if(active()){this.abort();feedback('Microphone disconnected. Reconnect and try again.')}};
     stage('Opening bundled English model…',85000,'English model startup timed out. Retry Mic.');
     const failed=(stage,cause)=>Object.assign(new Error(stage,{cause}),{offlineStage:stage});
     const [local]=await Promise.all([
       model().catch(e=>{throw failed(/model/i.test(e.message)?'Offline English model unavailable.':'Offline English engine unavailable.',e)}),
       Promise.resolve().then(()=>ctx.audioWorklet.addModule(new URL('capture.js?gate=2',base))).catch(e=>{throw failed('Audio processor unavailable.',e)})
     ]);
     if(!active())return;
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
   abort(quiet=false){
    if(session!==this)return;
    this.attempt=null;
    clearTimeout(this.setupTimer);clearTimeout(this.onceTimer);this.ready=false;
    if(!quiet)owner.handlers?.cancelPrompt?.();
    if(approval){this.once=false;cancelApproval()}
    meter(0);session=null;
    this.node?.disconnect();this.source?.disconnect();
    this.stream?.getTracks().forEach(t=>t.stop());
    this.ctx?.close().catch(()=>{});this.decoder?.remove();this.decoder=null;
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
