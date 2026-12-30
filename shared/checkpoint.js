/* SPDX-License-Identifier: GPL-3.0-only
 * Local simulated-run journal. One atomic write per generation. A stale
 * tab cannot overwrite or resurrect another tab's completed simulation. */
(()=>{
'use strict';
if(window.MissyCheckpoint)return;
const scope=new URL('../',document.currentScript.src).pathname;
const database='missy-resume:'+scope;
const engines=['r2','catrina'];
const codec=new TextEncoder();
// This prefix is the v1 checksum contract, independent of the installed UI release.
const schema='OI15.23-P10n';
let connection;
function databaseReady(){
 if(!connection)connection=new Promise((resolve,reject)=>{
  const req=indexedDB.open(database,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('checkpoints');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result;
   db.onversionchange=()=>{db.close();connection=null};
   db.onclose=()=>{connection=null};resolve(db);
  };
 }).catch(e=>{connection=null;throw e});
 return connection;
}
async function access(key,change){
 const db=await databaseReady();
 return new Promise((resolve,reject)=>{
  let tx,answer,err;
  if(change){
   try{tx=db.transaction('checkpoints','readwrite',{durability:'strict'})}
   catch{tx=db.transaction('checkpoints','readwrite')}
  }else tx=db.transaction('checkpoints','readonly');
  const store=tx.objectStore('checkpoints'),get=store.get(key);
  tx.oncomplete=()=>resolve(answer);
  tx.onabort=()=>reject(err||tx.error||Error('Checkpoint write interrupted.'));
  get.onsuccess=()=>{
   try{
    answer=get.result||{revision:0};
    if(change){answer=change(answer);store.put(answer,key)}
   }catch(e){err=e;tx.abort()}
  };
 });
}
async function fingerprint(key,record){
 const prefix=JSON.stringify([schema,key,record.version,record.kind,record.saved]);
 const bytes=await new Blob([prefix,record.body]).arrayBuffer();
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function encode(data){
 if(data instanceof Uint8Array)return {kind:'bytes',body:new Uint8Array(data)};
 if(!data||typeof data!=='object')throw Error('Missing simulation state.');
 const json=JSON.stringify(data,(k,v)=>{
  if(typeof v==='number'&&!Number.isFinite(v)||ArrayBuffer.isView(v)||v instanceof ArrayBuffer)throw Error('Unsupported checkpoint value.');
  return v;
 });
 return {kind:'json',body:codec.encode(json)};
}
function statusChanged(key){
 try{window.parent.postMessage({type:'simulation-checkpoint',workspace:key},location.origin)}catch{}
}
const portableFormat='missy.checkpoint/1', maxEncoded=32*1024*1024-1024;
const invalid='The saved simulation is damaged or from a different version. No data loaded.';
function assertKey(key){
 if(!engines.includes(key))throw Error('Unknown simulation workspace.');
}
function token(){
 // If site storage is evicted and recreated, revision 1 is no longer unique.
 return Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
}
function sequence(row){
 if(!Number.isSafeInteger(row.revision)||row.revision<0||row.revision>=Number.MAX_SAFE_INTEGER)throw Error(invalid);
 return row.revision;
}
// Never treat an explicit version change like a corrupt payload. Loading a
// fallback would allow a subsequent save or discard to erase newer data.
function protectVersion(row,version){
 if(row.current?.version!=null&&row.current.version!==version)
  throw Object.assign(Error('Unsupported saved simulation version.'),{code:'UNSUPPORTED_CHECKPOINT'});
}
async function inspect(key,row,version,checkReplay=false){
 protectVersion(row,version);
 if(!row.current&&!row.previous)return null;
 for(const r of [row.current,row.previous]){
  if(!r||r.version!==version||!['bytes','json'].includes(r.kind)||!Number.isSafeInteger(r.saved)||r.saved<=0||
     !(r.body instanceof Uint8Array)||typeof r.digest!=='string'||await fingerprint(key,r)!==r.digest)continue;
  if(r.kind==='bytes'){if(checkReplay)continue;return {record:r,value:r.body.slice()}}
  try{
   const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(r.body));
   if(value&&typeof value==='object'&&(!checkReplay||plausible(key,value)))return {record:r,value};
  }catch{/* A malformed current payload must not hide an intact older generation. */}
 }
 const unsupported=[row.current,row.previous].some(x=>x && x.version!==version);
 const code=unsupported?'UNSUPPORTED_CHECKPOINT':'NO_USABLE_CHECKPOINT';
 throw Object.assign(Error(unsupported?'Unsupported saved simulation version.':invalid),{code});
}
// Validate the transport contract before import. Native replay remains the
// authority on allowed profile settings and reproduced simulation values.
const boundedList=(x,n)=>Array.isArray(x)&&x.length<=n;
const vector=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isSafeInteger);
function profile(text,catrina=false){
 if(typeof text!=='string'||text.length>=65536)return false;
 try{
  const data=JSON.parse(text);
  if(!catrina)return ['missy-native-profile/1','missy-native-profile/2','missy-native-profile/3'].includes(data.format);
  return data.format==='catrina-prame-profile/1'&&
   (data.patientCodes===undefined||Array.isArray(data.patientCodes)&&!data.patientCodes.some(Boolean));
 }catch{return false}
}
function validInstrumentStep(r,i){
 if(!Array.isArray(r)||!r.length)return false;
 const finite=Number.isFinite;
 if(i===0)return r[0]==='base'&&r.length===5&&profile(r[1])&&typeof r[2]==='boolean'&&
   (r[3]===null||Array.isArray(r[3])&&r[3].length===2&&r[3].every(finite))&&Number.isSafeInteger(r[4]);
 switch(r[0]){
  case 'p':return r.length===2&&profile(r[1]);
  case 'r':return r.length===2&&vector(r[1],16);
  case 'i':return r.length===3&&typeof r[1]==='string'&&/^[a-f0-9]{64}$/.test(r[1])&&
    Number.isSafeInteger(r[2])&&r[2]>0&&r[2]<=67108864;
  case 'voice':return r.length===3&&['start','stop'].includes(r[1])&&finite(r[2]);
  case 'v':return r.length===2&&Number.isSafeInteger(r[1]);
  case 't':return (r.length===2||r.length===3)&&finite(r[1])&&(r.length===2||finite(r[2]));
  // The recorder stores accepted voice commands separately, never raw speech.
  case 'e':return (r.length===5||r.length===6)&&[1,2,3,4,5,6,11].includes(r[1])&&r.slice(2).every(finite);
  default:return false;
 }
}
function validWellEvent(event){
 return Array.isArray(event)?event.length===2&&[1500,1501,1502,1503,1505,1506].includes(event[0])&&
  [-1,0,1].includes(event[1]):Number.isFinite(event)&&event>0;
}
function structureError(key,value){
 if(!value||typeof value!=='object')return 'Expected a simulation object.';
 const field=(record,name,path)=>Object.hasOwn(record,name)?
   'Invalid '+path+name+'.':'Missing '+path+name+'.';
 if(key==='r2'){
  if(value.format!==1)return field(value,'format','R2 ');
  if(typeof value.build!=='string'||!/^[a-f0-9]{64}$/.test(value.build))return field(value,'build','R2 ');
  if(!vector(value.state,12))return field(value,'state','R2 ');
  if(!boundedList(value.steps,1000000)||!value.steps.length)return field(value,'steps','R2 ');
  const bad=value.steps.findIndex((step,index)=>!validInstrumentStep(step,index));
  return bad<0?'':'Invalid R2 step '+(bad+1)+'.';
 }
 if(key!=='catrina')return 'Unknown simulation workspace.';
 if(!boundedList(value.runs,8))return field(value,'runs','CATRINA ');
 for(const [index,run] of value.runs.entries()){
  const path='CATRINA run '+(index+1)+' ';
  if(!run||!Number.isInteger(run.demo)||run.demo<0||run.demo>6)return 'Invalid '+path+'demo.';
  if(run.demo===0&&!profile(run.profile,true))return field(run,'profile',path);
  if(run.stopped!==undefined&&typeof run.stopped!=='boolean')return field(run,'stopped',path);
  if(!vector(run.started,16))return field(run,'started',path);
  if(!vector(run.state,16))return field(run,'state',path);
  if(!boundedList(run.ticks,500000)||!run.ticks.every(t=>Number.isFinite(t)&&t>0))return field(run,'ticks',path);
 }
 if(value.well){
  const well=value.well,path='CATRINA well ';
  if(!profile(well.profile,true))return field(well,'profile',path);
  if(!boundedList(well.events,100000)||!well.events.every(validWellEvent))return field(well,'events',path);
  if(!vector(well.state,15))return field(well,'state',path);
 }else if(!value.runs.length)return 'Expected a CATRINA run or well.';
 return '';
}
function plausible(key,value){return !structureError(key,value)}
async function exportRecord(key){
 assertKey(key);
 const hit=await inspect(key,await access(key),'v1',true);
 if(!hit)throw Error('No simulation saved for this workspace.');
 const {body,version,kind,saved,digest}=hit.record;
 if(4*Math.ceil(body.length/3)>maxEncoded)throw Error('Simulation too large for a 32 MiB backup.');
 const chunks=[];
 for(let pos=0;pos<body.length;pos+=24576)chunks.push(btoa(String.fromCharCode(...body.subarray(pos,pos+24576))));
 return {format:portableFormat,workspace:key,version,kind,saved,digest,body:chunks.join('')};
}
async function importRecord(key,data,engine){
 assertKey(key);
 if(!data||data.format!==portableFormat||data.workspace!==key||data.version!=='v1'||data.kind!=='json')
  throw Error('Wrong simulation workspace, format or version.');
 const {body,kind,saved,version,digest}=data;
 if(typeof body!=='string'||!body.length||body.length>maxEncoded||body.length%4||
    typeof digest!=='string'||!/^[a-f0-9]{64}$/.test(digest)||!Number.isSafeInteger(saved)||saved<=0)throw Error(invalid);
 let raw;
 try{raw=atob(body);if(btoa(raw)!==body)throw Error(invalid)}catch{throw Error(invalid)}
 const bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 const record={body:bytes,kind,saved,version,digest};
 const hit=await inspect(key,{current:record},'v1');
 const reason=structureError(key,hit.value);
 if(reason)throw Error(reason);
 if(key==='r2'&&engine&&hit.value.build!==engine)throw Error('This backup requires a different R2 engine.');
 const row=await access(key,current=>{
  if(current.current||current.previous)throw Error('A saved simulation already exists. No data overwritten.');
  return {revision:sequence(current)+1,token:token(),current:record,previous:null};
 });
 statusChanged(key);return {workspace:key,saved,revision:row.revision};
}
function open(key,version,{checkReplay=false}={}){
 if(!engines.includes(key)||!version)throw Error('Unknown simulation version.');
 let revision,identity,unreadable=false,good=null,tail=Promise.resolve(),rollback=false;
 const serial=fn=>{
  const result=tail.then(fn);
  tail=result.catch(()=>{});
  return result;
 };
 const write=async next=>{
  const row=await access(key,current=>{
   if(revision===undefined||current.revision!==revision||current.token!==identity)throw Error('Simulation changed in another tab. Reopen this workspace to use the latest saved run.');
   protectVersion(current,version);
   return {revision:sequence(current)+1,token:token(),current:next,previous:next?good:null};
  });
  revision=row.revision;identity=row.token;unreadable=false;good=next;rollback=false;statusChanged(key);
 };
 return Object.freeze({
  load:()=>serial(async()=>{
   revision=undefined;identity=undefined;unreadable=true;good=null;rollback=false;
   const row=await access(key);
   revision=sequence(row);identity=row.token;
   const hit=await inspect(key,row,version,checkReplay);
   unreadable=false;
   if(!hit)return null;
   good=hit.record;rollback=good!==row.current;return hit.value;
  }),
  save(data){
   let packed;
   try{packed={...encode(data),version,saved:Date.now()}}catch(error){return Promise.reject(error)}
   return serial(async()=>{
    if(unreadable)throw Error(invalid);
    if(revision===undefined)throw Error('Read the previous checkpoint before saving.');
    packed.digest=await fingerprint(key,packed);await write(packed);
   });
  },
  clear:()=>serial(()=>write(null)),
  get savedAt(){return good?.saved||null},
  get recoveredPrevious(){return rollback},
  offer:(name,text)=>offer(name,text,good?.saved,rollback)
 });
}
function offer(name,text,time,rollback){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-labelledby','resume-heading');
  dialog.setAttribute('aria-describedby','resume-info');
  dialog.id='simulation-resume';
  dialog.style.cssText='width:min(35em,85vw);max-height:85vh;overflow:auto;box-sizing:border-box;color:#f6edf6;background:#191420;border:2px solid #cda4d7;border-top:6px solid #ffa16a;border-radius:20px;padding:1.45em;font:clamp(16px,1.15vw,26px)/1.45 system-ui;text-align:left;position:fixed;inset:0;margin:auto;';
  const element=(tag,label)=>{const el=document.createElement(tag);el.textContent=label;dialog.append(el);return el};
  const title=element('h2','Resume '+name+' simulation?');title.id='resume-heading';title.style.cssText='margin:0;color:#ffb982;font-size:1.3em';
  element('p',(rollback?'Recovered earlier checkpoint \u00b7 ':'Saved in this browser \u00b7 ')+(time?new Date(time).toLocaleString():'')).style.color='#98e5de';
  const info=element('p',text||'A simulation was interrupted.');info.id='resume-info';info.style.overflowWrap='anywhere';
  const message=element('p','Time spent away does not advance the simulation.');
  message.setAttribute('role','status');
  const resume=element('button','Resume simulation'),discard=element('button','Discard\u2026');
  for(const b of [resume,discard]){
   b.type='button';
   b.style.cssText='display:inline-block;width:auto;height:auto;position:static;font:inherit;font-weight:650;min-height:44px;background:#ffb77d;color:#18121d;border-radius:2em;padding:.5em 1em;margin:.25em .6em .25em 0;cursor:pointer;border:1px solid #fff';
  }
  discard.style.background='#ded2e4';
  const finish=value=>{dialog.close();dialog.remove();resolve(value)};
  resume.onclick=()=>finish('resume');
  let confirm=false;
  discard.onclick=()=>{
   if(confirm)return finish('discard');
   confirm=true;discard.textContent='Confirm discard';
   message.textContent='Discarding removes this saved simulation from this browser.';resume.focus();
  };
  dialog.addEventListener('cancel',e=>{e.preventDefault();confirm=false;message.textContent='Time spent away does not advance the simulation.';discard.textContent='Discard\u2026';resume.focus()});
  document.body.append(dialog);dialog.showModal();resume.focus();
 });
}
async function list(){
 const entries=await Promise.all(engines.map(async key=>{
const row = await access(key);
try {
  const hit = await inspect(key, row, 'v1', true);
  if (!hit) return null;
  return {workspace:key, saved:hit.record.saved, revision:row.revision,
          recoveredPrevious:hit.record !== row.current};
} catch (error) {
  if (!['NO_USABLE_CHECKPOINT','UNSUPPORTED_CHECKPOINT'].includes(error.code)) throw error;
  return {workspace:key, saved:null, revision:row.revision, unavailable:true};
}
 }));
 return entries.filter(Boolean);
}
window.MissyCheckpoint=Object.freeze({open,list,exportRecord,importRecord,validReplay:plausible});
})();
