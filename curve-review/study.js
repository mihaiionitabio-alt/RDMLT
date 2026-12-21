'use strict';
window.CurveStudy = (() => {
  const protocol = 'curve-hard-v2';
  const labels = ['clean','drift','hook','dropout','atypical'];
  const enc = new TextEncoder();
  const fail = message => { throw new Error(message); };
  const requireThat = (ok,message) => { if (!ok) fail(message); };
  const exact = (obj,keys) => obj && typeof obj === 'object' &&
    Object.keys(obj).sort().join('|') === [...keys].sort().join('|');
  function canonical(value) {
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (value !== null && typeof value === 'object')
      return '{' + Object.keys(value).sort().map(k => JSON.stringify(k)+':'+canonical(value[k])).join(',') + '}';
    return JSON.stringify(value);
  }
  const bytes = s => Uint8Array.from(atob(s),c => c.charCodeAt(0));
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
  async function digest(b) {
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
  }
  const safeId = id => typeof id === 'string' && /^[a-zA-Z0-9._-]{1,80}$/.test(id);
  function checkPack(pack) {
    requireThat(exact(pack,['id','protocol','items']) && safeId(pack.id) && pack.protocol===protocol &&
      Array.isArray(pack.items) && pack.items.length>=2 && pack.items.length<=512,'Invalid pilot pack.');
    const seen=new Set();
    for(const item of pack.items) {
      requireThat(exact(item,['id','y']) && safeId(item.id) && !seen.has(item.id) &&
        Array.isArray(item.y) && item.y.length>=9 && item.y.length<=512 &&
        item.y.every(v=>Number.isFinite(v) && Math.abs(v)<=1e10),'Invalid or duplicate curve.');
      seen.add(item.id);
    }
  }
  async function packHash(pack) { checkPack(pack); return digest(enc.encode(canonical(pack))); }
  function checkRating(v,item) {
    requireThat(typeof v.valid==='boolean' && labels.includes(v.artifact) &&
      (v.cq===null || (Number.isFinite(v.cq) && v.cq>=6 && v.cq<=item.y.length-2)),
      'Invalid rating for '+item.id+'.');
  }
  function ratingsFor(pack,ratings) {
    requireThat(Array.isArray(ratings) && ratings.length===pack.items.length,'One rating is required per curve.');
    const byId=new Map(ratings.map(row=>[row?.id,row]));
    return pack.items.map(item=>{
      const row=byId.get(item.id);
      requireThat(exact(row,['id','valid','cq','artifact']),'Missing, duplicate or unrecognised rating.');
      checkRating(row,item); return row;
    });
  }
  function database() {
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('missy-curve-pilot-keys-v1',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('keys');
      req.onerror=()=>reject(req.error); req.onsuccess=()=>resolve(req.result);
    });
  }
  async function stored(action) {
    const db=await database();
    try {return await new Promise((resolve,reject)=>{
      const tx=db.transaction('keys','readwrite'), req=action(tx.objectStore('keys'));
      tx.oncomplete=()=>resolve(req.result); tx.onabort=()=>reject(tx.error || req.error);
    });} finally {db.close();}
  }
  async function pair(replace=false) {
    if(!replace){const existing=await stored(s=>s.get('current')); if(existing)return existing;}
    const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
    if(replace) await stored(s=>s.put(keys,'current'));
    else try{await stored(s=>s.add(keys,'current'));}catch(e){if(e.name==='ConstraintError')return stored(s=>s.get('current'));throw e;}
    return keys;
  }
  async function fingerprint(keys){return digest(await crypto.subtle.exportKey('spki',keys.publicKey));}
  async function currentRater(){return fingerprint(await pair());}
  async function newRater(){return fingerprint(await pair(true));}
  async function objectHash(value){return digest(enc.encode(canonical(value)));}
  // Scope the first link to the pack, log type and public-key fingerprint.
  async function makeAudit(scope,events) {
    requireThat(Array.isArray(events) && events.length>0 && events.length<=18000,'Invalid audit length.');
    let last=await objectHash(scope);const entries=[];
    for(const [index,event] of events.entries()){
      const link={seq:index+1,prev_hash:last,event};
      last=await objectHash(link);entries.push({...link,chain_hash:last});
    }
    return {entries,head:last};
  }
  async function auditEvents(scope,audit){
    requireThat(exact(audit,['entries','head']) && Array.isArray(audit.entries) && audit.entries.length>0 &&
      audit.entries.length<=18000,'Invalid audit history.');
    let last=await objectHash(scope);const events=[];
    for(const [i,row] of audit.entries.entries()){
      requireThat(exact(row,['seq','prev_hash','event','chain_hash']) && row.seq===i+1 && row.prev_hash===last,'Broken audit sequence.');
      last=await objectHash({seq:row.seq,prev_hash:last,event:row.event});
      requireThat(row.chain_hash===last,'Audit event digest mismatch.');events.push(row.event);
    }
    requireThat(last===audit.head,'Audit head mismatch.');return events;
  }
  function replayRatings(events,pack,ordered){
    const byId=new Map(pack.items.map(i=>[i.id,i])), latest=new Map();
    let editing=false;
    for(const ev of events){
      requireThat(exact(ev,['action','id','valid','artifact','cq','chosen','at']) &&
        ['draft-restored','rating'].includes(ev.action) && Number.isSafeInteger(ev.at) && ev.at>=0 &&
        byId.has(ev.id) && (ev.valid===null||typeof ev.valid==='boolean') &&
        (ev.artifact===''||labels.includes(ev.artifact)) && typeof ev.chosen==='boolean' &&
        (ev.cq===null||(Number.isFinite(ev.cq)&&ev.cq>=6&&ev.cq<=byId.get(ev.id).y.length-2)), 'Invalid rating event.');
      if(ev.action==='draft-restored')requireThat(!editing && !latest.has(ev.id),'Unexpected restored draft event.');
      else editing=true;
      latest.set(ev.id,ev);
    }
    for(const row of ordered){
      const last=latest.get(row.id);
      requireThat(last && last.chosen && last.valid===row.valid && last.artifact===row.artifact && last.cq===row.cq,'Rating history disagrees with final rating.');
    }
  }
  async function seal(keys,payload){
    const pk=await crypto.subtle.exportKey('spki',keys.publicKey);
    const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},keys.privateKey,enc.encode(canonical(payload)));
    return {payload,publicKey:b64(pk),signature:b64(signature)};
  }
  async function authenticate(envelope,fingerprint){
    requireThat(exact(envelope,['payload','publicKey','signature']) && typeof envelope.publicKey==='string' &&
      envelope.publicKey.length<=200 && typeof envelope.signature==='string' && envelope.signature.length<=100,'Invalid signed envelope.');
    const pk=bytes(envelope.publicKey);
    requireThat(fingerprint===await digest(pk),'Contributor fingerprint mismatch.');
    const key=await crypto.subtle.importKey('spki',pk,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    requireThat(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,bytes(envelope.signature),enc.encode(canonical(envelope.payload))),'Signature verification failed.');
  }
  async function sign(pack,ratings,events){
    const hash=await packHash(pack), ordered=ratingsFor(pack,ratings), keys=await pair(), rater=await fingerprint(keys);
    const scope={type:'reviewer-events-v2',packHash:hash,rater};
    if(events===undefined)events=ordered.map(r=>({...r,chosen:true,action:'draft-restored',at:Date.now()}));
    replayRatings(events,pack,ordered);
    const audit=await makeAudit(scope,events);
    const envelope=await seal(keys,{version:2,protocol,packId:pack.id,packHash:hash,rater,ratings:ordered,audit});
    requireThat(enc.encode(JSON.stringify(envelope,null,2)).length+1<=8*1024*1024,'Rating history exceeds the coordinator import limit.');
    return envelope;
  }
  async function verify(envelope,pack) {
    const hash=await packHash(pack),p=envelope?.payload;
    const keys=['version','protocol','packId','packHash','rater','ratings'];
    requireThat(p && [1,2].includes(p.version) && exact(p,p.version===2?[...keys,'audit']:keys) &&
      p.protocol===protocol && p.packId===pack.id && p.packHash===hash,'Result belongs to another pack or protocol.');
    const ordered=ratingsFor(pack,p.ratings);
    await authenticate(envelope,p.rater);
    if(p.version===2)replayRatings(await auditEvents({type:'reviewer-events-v2',packHash:hash,rater:p.rater},p.audit),pack,ordered);
    return p;
  }

  // Read-only diagnostics for the chapter exercise. Rebuild the entire sequence
  // from its scope so a broken predecessor remains visible in descendant links.
  async function inspectRatingLinks(pack,envelope){
    const p=envelope.payload, packDigest=await packHash(pack);
    const expected=await makeAudit({type:'reviewer-events-v2',packHash:packDigest,rater:p.rater},
      p.audit.entries.map(link=>link.event));
    return expected.entries.map((link,i)=>{
      const stored=p.audit.entries[i];
      return {valid:stored.seq===link.seq && stored.prev_hash===link.prev_hash && stored.chain_hash===link.chain_hash,
        computed:link.chain_hash};
    });
  }
  async function inspectRecordedImport(pack,envelope,seal){
    const p=seal.payload, packDigest=await packHash(pack);
    requireThat(p.type==='panel-reveal-v1' && p.packHash===packDigest,'Receipt belongs to another pack.');
    await authenticate(seal,p.coordinator);
    const events=await auditEvents({type:p.type,packHash:packDigest,coordinator:p.coordinator},p.audit);
    const index=events.findIndex(e=>e.action==='import' && e.rater===envelope.payload.rater);
    requireThat(index>=0 && events.at(-1).action==='reveal','Missing import or reveal record.');
    return {importPosition:index+1,revealPosition:events.length,matches:events[index].digest===await objectHash(envelope)};
  }
  function checkFigure(event){
    requireThat(exact(event,['action','module','destination','modelHash','state']) && event.action==='save-view' &&
      ['r2','catrina'].includes(event.module) && safeId(event.destination) && /^[a-f0-9]{64}$/.test(event.modelHash) &&
      event.state && typeof event.state==='object' && typeof event.state.scene==='string' && event.state.scene.length<=128,
      'Invalid model view record.');
    const visibility=event.state.partVisibility;
    if(visibility!==undefined)requireThat(Array.isArray(visibility)&&visibility.length<=32767 &&
      visibility.every(row=>Array.isArray(row)&&row.length===2&&Number.isInteger(row[0])&&
        ['solid','ghost','hidden','solo'].includes(row[1])) &&
      new Set(visibility.map(row=>row[0])).size===visibility.length,'Invalid saved visibility state.');
  }
  async function signFigures(events){
    requireThat(Array.isArray(events) && events.length>0 && events.length<=128,'Too many saved views in one report.');
    events.forEach(checkFigure);
    const keys=await pair(),rater=await fingerprint(keys),first=events[0];
    const scope={type:'missy-model-views-v1',rater,module:first.module,modelHash:first.modelHash};
    for(const ev of events)requireThat(ev.module===scope.module && ev.modelHash===scope.modelHash,'Views belong to different models.');
    const audit=await makeAudit(scope,events);
    const report=await seal(keys,{scope,audit});
    requireThat(enc.encode(JSON.stringify(report,null,2)).length<=8*1024*1024,'View report exceeds 8 MiB.');
    return report;
  }
  async function verifyFigures(report){
    const p=report?.payload,scope=p?.scope;
    requireThat(exact(p,['scope','audit']) && exact(scope,['type','rater','module','modelHash']) &&
      scope.type==='missy-model-views-v1' && p.audit?.entries?.length<=128,'Unrecognised model view report.');
    await authenticate(report,scope.rater);
    const events=await auditEvents(scope,p.audit);
    for(const ev of events){
      checkFigure(ev);
      requireThat(ev.module===scope.module && ev.modelHash===scope.modelHash,'Model view scope mismatch.');
    }
    return events;
  }
  async function commitSubmission(env){
    const key='signed/'+env.payload.packHash+'/'+env.payload.rater;
    try{await stored(s=>s.add(env,key));return env;}
    catch(error){if(error.name!=='ConstraintError')throw error;return stored(s=>s.get(key));}
  }
  async function committedSubmission(hash,rater){return stored(s=>s.get('signed/'+hash+'/'+rater));}
  return {signFigures,verifyFigures,committedSubmission,commitSubmission,packHash,sign,verify,newRater,currentRater,inspectRatingLinks,inspectRecordedImport};
})();
