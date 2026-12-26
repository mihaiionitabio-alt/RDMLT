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
 let loading,session,bar,mic,stop,level,msg;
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
 function feedback(value){if(msg&&msg.textContent!==value){msg.textContent=value;msg.title=value}}
 function display(){
  if(!bar)return;
  mic.textContent=session?'Mic on':'Mic';
  mic.setAttribute('aria-pressed',String(!!session));
  mic.title=session?'Turn microphone off':'Start continuous offline listening';
  level.hidden=!session;
  bar.classList.toggle('listening',!!session);
 }
 function update(){
  if(session&&!visible(session.owner.win))session.abort();
  if(bar)bar.hidden=!current()&&!session;

 }
 function silence(force=false){
  let did=false;
  for(const x of routes)if(visible(x.win))did=x.hush(force)||did;
  if(did)session?.hold();
  if(did||force)feedback(did?'Speech stopped':'No speech playing');
  return did;
 }
 function escape(e){
  if(e.key!=='Escape'||e.repeat||!silence())return;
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
    s.onload=start;s.onerror=()=>reject(Error('Missing local English engine'));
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
 function command(rec,value){
  const text=value.trim().toLowerCase().replace(/[.!?]+$/,'');
  if(/^((computer|missy) +)?(stop speaking|stop narration|stop talking|silence|quiet)$/.test(text)){
   silence(true);return;
  }
  if(!/^(computer|missy)\s+\S/.test(text))return;
  if(/\b(computer|missy)\b/.test(text.slice(text.indexOf(' '))))return;
  // Close the input gate before invoking any callback that can produce audio.
  rec.hold();
  const result=[{transcript:text}];result.isFinal=true;
  const i=rec.index++,results={length:i+1,[i]:result};
  rec.owner.win.MISSY_COMPUTER_SOUND?.chime?.('wakeTone');
  rec.onresult?.({resultIndex:i,results});
 }
 function draw(){
  bar=document.createElement('div');bar.id='voice-dock';
  bar.innerHTML='<button type="button" class="vm" aria-label="Continuous microphone">Mic</button><meter aria-label="Microphone input level" min="0" max="1" value="0" hidden></meter><button type="button" class="vs" title="Stop speech (Esc)" aria-label="Stop speech">■ Stop</button><div class="line"><output>Offline English</output></div>';
  const style=document.createElement('style');
  style.textContent='#voice-dock{display:flex;align-items:center;gap:5px;font:600 clamp(13px,.9vw,22px)/1.2 system-ui;color:var(--ms-ink,#fff4ec);position:relative;z-index:40}#voice-dock [hidden],#voice-dock[hidden]{display:none!important}#voice-dock button{font:inherit;height:2em;min-height:0;padding:0 .72em;border:0;border-radius:1em;background:var(--ms-secondary,#d1acd2);color:var(--ms-bg,#150e17);cursor:pointer}#voice-dock .vs{background:var(--ms-action,#ffbc91)}#voice-dock .vm[aria-pressed=true]{background:var(--ms-focus,#80e7da)}#voice-dock meter{width:clamp(35px,5vw,160px);height:1.2em;accent-color:var(--ms-missing,#70ddd5)}#voice-dock .line{position:absolute;bottom:calc(100% + .55em);right:0;min-width:16em;width:max-content;max-width:min(65vw,38em);padding:.5em .9em;background:var(--ms-panel,#201827);border:1px solid var(--ms-boundary,#856e90);border-left:5px solid var(--ms-missing,#70ddd5);border-radius:.65em;overflow-wrap:anywhere;box-shadow:0 2px 12px #0006}#voice-dock .line:not(.open){display:none}footer:has(#voice-dock.listening),body:has(#voice-dock.listening) footer{opacity:1!important;pointer-events:auto!important}#voice-dock.host{margin-inline-end:.65em}#voice-actions{grid-column:3;grid-row:1;display:flex;justify-self:end;align-items:center}#voice-dock.solo{position:fixed;right:1em;bottom:3.2em;z-index:2147483600;background:var(--ms-panel,#211826);padding:5px;border-radius:2em}';
  document.head.append(style);
  const menu=document.querySelector('footer #menu');
  if(menu){
   const actions=document.createElement('div');actions.id='voice-actions';
   menu.before(actions);actions.append(bar,menu);bar.classList.add('host');
  }else{document.body.append(bar);bar.classList.add('solo')}
  const get=sel=>bar.querySelector(sel);
  mic=get('.vm');level=get('meter');stop=get('.vs');msg=get('output');
  const line=get('.line');let timer;
  new MutationObserver(()=>{
   line.classList.add('open');clearTimeout(timer);
   timer=setTimeout(()=>line.classList.remove('open'),2600);
  }).observe(msg,{childList:true});
  mic.onclick=()=>{if(session){session.abort();return}const x=current();if(x)x.handlers.listen()};
  stop.onclick=()=>silence(true);
  update();display();setInterval(update,350);
 }
 function attach(win){
  const owner={win};routes.add(owner);
  if(win!==window)win.addEventListener('keydown',escape,true);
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
    if(mic&&mic.textContent!=='Mic paused'){
     mic.textContent='Mic paused';mic.title='Listening paused for playback. Click to switch off.';
     meter(0);
    }
   }
   blocked(){
    if(session!==this||!visible(win))return true;
    if(owner.speaking()){this.hold();return true}
    return this.ctx.currentTime<(this.resumeAt||0);
   }
   decode(local){
    const decoder=this.decoder=new local.KaldiRecognizer(this.ctx.sampleRate);
    decoder.on('result',ev=>{
     if(this.decoder===decoder&&!this.blocked())command(this,ev.result.text||'');
    });
    display();
    return decoder;
   }
   async start(){
    if(session===this)return;
    this.resumeAt=0;session?.abort();session=this;display();feedback('Preparing microphone…');
    try{
     if(!visible(win)||!navigator.mediaDevices?.getUserMedia)throw Error('Use localhost and allow microphone access');
     const ctx=this.ctx=new AudioContext({sampleRate:16000});
     await ctx.resume();
     if(session!==this)return;
     const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1},video:false});
     if(session!==this){stream.getTracks().forEach(t=>t.stop());return}
     this.stream=stream;
     stream.getAudioTracks()[0].onended=()=>this.abort();
     feedback('Opening bundled English model…');
     const failed=(stage,cause)=>Object.assign(new Error(stage,{cause}),{offlineStage:stage});
     const [local]=await Promise.all([
       model().catch(e=>{throw failed(/model/i.test(e.message)?'Offline English model unavailable.':'Offline English engine unavailable.',e)}),
       Promise.resolve().then(()=>ctx.audioWorklet.addModule(new URL('capture.js?gate=2',base))).catch(e=>{throw failed('Audio processor unavailable.',e)})
     ]);
     if(session!==this)return;
     // Only create a decoder after a complete, post-playback input block.
     const node=this.node=new AudioWorkletNode(ctx,'missy-input');
     node.port.onmessage=e=>{
      if(session!==this||!visible(win))return;
      if(this.blocked()||e.data.at<(this.resumeAt||0))return;
      const decoder=this.decoder||this.decode(local);
      const samples=e.data.samples;let sum=0;for(const x of samples)sum+=x*x;
      meter(Math.max(0,Math.min(1,(20*Math.log10(Math.sqrt(sum/samples.length)+1e-8)+60)/54)));
      decoder.acceptWaveformFloat(samples,ctx.sampleRate);
     };
     this.source=ctx.createMediaStreamSource(stream);this.source.connect(node);node.connect(ctx.destination);
     feedback('Listening · say Missy or Computer plus a command');this.onstart?.();
    }catch(e){
     if(session!==this)return;
     const denied=['NotAllowedError','SecurityError'].includes(e.name);
     const offline=e.offlineStage;
     this.onerror?.(offline?{error:'offline-engine',message:offline}:{error:denied?'not-allowed':'audio-capture'});
     this.abort();feedback(offline||(denied?'Microphone permission denied':('Voice unavailable · '+e.message)));
    }
   }
   stop(){this.abort()}
   abort(){
    if(session!==this)return;
    meter(0);session=null;
    this.node?.disconnect();this.source?.disconnect();
    this.stream?.getTracks().forEach(t=>t.stop());
    this.ctx?.close().catch(()=>{});this.decoder?.remove();this.decoder=null;
    display();feedback('Microphone off');this.onend?.();
   }
  }
  return {owner,Recognition,report(){},
   watch(media){
    const hold=()=>{if(session?.owner===owner)session.hold()};
    const audio=media instanceof win.HTMLMediaElement;
    for(const name of (audio?['playing','pause','ended','error']:['start','end','error'])){
     media.addEventListener(name,hold,{once:true});
    }
   },
   stopAudio:()=>silence(true),bind(h){owner.handlers=h;update()}};
 }
 dock=window.MissyVoiceDock={attach};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',draw);else draw();
 document.addEventListener('visibilitychange',()=>{if(document.hidden)session?.abort()});
}
if(kind==='shell')return;
const api=window.MissyVoice=dock.attach(window);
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
