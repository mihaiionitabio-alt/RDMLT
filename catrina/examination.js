/* Transport for the native 9PKV examination record. */
(() => {
  'use strict';
  if (parent === window) return;
  const modes=['inspect','distance','angle','pin','section'];
  const planes=['off','x','y','z','view'];
  const states=['solid','ghost','hidden','solo'];
  const names=['Complex','HLA heavy chain','\u03b22-microglobulin','PRAME peptide'];
  const residues=["GLY 1","SER 2","HIS 3","SER 4","MET 5","ARG 6","TYR 7","PHE 8","PHE 9","THR 10","SER 11","VAL 12","SER 13","ARG 14","PRO 15","GLY 16","ARG 17","GLY 18","GLU 19","PRO 20","ARG 21","PHE 22","ILE 23","ALA 24","VAL 25","GLY 26","TYR 27","VAL 28","ASP 29","ASP 30","THR 31","GLN 32","PHE 33","VAL 34","ARG 35","PHE 36","ASP 37","SER 38","ASP 39","ALA 40","ALA 41","SER 42","GLN 43","ARG 44","MET 45","GLU 46","PRO 47","ARG 48","ALA 49","PRO 50","TRP 51","ILE 52","GLU 53","GLN 54","GLU 55","GLY 56","PRO 57","GLU 58","TYR 59","TRP 60","ASP 61","GLY 62","GLU 63","THR 64","ARG 65","LYS 66","VAL 67","LYS 68","ALA 69","HIS 70","SER 71","GLN 72","THR 73","HIS 74","ARG 75","VAL 76","ASP 77","LEU 78","GLY 79","THR 80","LEU 81","ARG 82","GLY 83","TYR 84","TYR 85","ASN 86","GLN 87","SER 88","GLU 89","ALA 90","GLY 91","SER 92","HIS 93","THR 94","VAL 95","GLN 96","ARG 97","MET 98","TYR 99","GLY 100","CYS 101","ASP 102","VAL 103","GLY 104","SER 105","ASP 106","TRP 107","ARG 108","PHE 109","LEU 110","ARG 111","GLY 112","TYR 113","HIS 114","GLN 115","TYR 116","ALA 117","TYR 118","ASP 119","GLY 120","LYS 121","ASP 122","TYR 123","ILE 124","ALA 125","LEU 126","LYS 127","GLU 128","ASP 129","LEU 130","ARG 131","SER 132","TRP 133","THR 134","ALA 135","ALA 136","ASP 137","MET 138","ALA 139","ALA 140","GLN 141","THR 142","THR 143","LYS 144","HIS 145","LYS 146","TRP 147","GLU 148","ALA 149","ALA 150","HIS 151","VAL 152","ALA 153","GLU 154","GLN 155","LEU 156","ARG 157","ALA 158","TYR 159","LEU 160","GLU 161","GLY 162","THR 163","CYS 164","VAL 165","GLU 166","TRP 167","LEU 168","ARG 169","ARG 170","TYR 171","LEU 172","GLU 173","ASN 174","GLY 175","LYS 176","GLU 177","THR 178","LEU 179","GLN 180","ARG 181","THR 182","ASP 183","ALA 184","PRO 185","LYS 186","THR 187","HIS 188","MET 189","THR 190","HIS 191","ALA 199","THR 200","LEU 201","ARG 202","CYS 203","TRP 204","ALA 205","LEU 206","SER 207","PHE 208","TYR 209","PRO 210","ALA 211","GLU 212","ILE 213","THR 214","LEU 215","THR 216","TRP 217","GLN 218","ARG 219","GLN 226","ASP 227","THR 228","GLU 229","LEU 230","VAL 231","GLU 232","THR 233","ARG 234","PRO 235","ALA 236","GLY 237","ASP 238","GLY 239","THR 240","PHE 241","GLN 242","LYS 243","TRP 244","ALA 245","ALA 246","VAL 247","VAL 248","VAL 249","THR 258","CYS 259","HIS 260","VAL 261","GLN 262","HIS 263","GLU 264","GLY 265","LEU 266","PRO 267","LYS 268","PRO 269","LEU 270","THR 271","LEU 272","ILE 1","GLN 2","ARG 3","THR 4","PRO 5","LYS 6","ILE 7","GLN 8","VAL 9","TYR 10","SER 11","ARG 12","HIS 13","SER 20","ASN 21","PHE 22","LEU 23","ASN 24","CYS 25","TYR 26","VAL 27","SER 28","GLY 29","PHE 30","HIS 31","PRO 32","SER 33","ASP 34","ILE 35","GLU 36","VAL 37","ASP 38","LEU 39","LEU 40","LYS 41","ASN 42","GLY 43","GLU 44","ARG 45","ILE 46","GLU 47","LYS 48","VAL 49","GLU 50","HIS 51","SER 52","ASP 53","LEU 54","SER 55","PHE 56","SER 57","LYS 58","ASP 59","TRP 60","SER 61","PHE 62","TYR 63","LEU 64","LEU 65","TYR 66","TYR 67","THR 68","GLU 69","PHE 70","THR 71","GLU 77","TYR 78","ALA 79","CYS 80","ARG 81","VAL 82","ASN 83","HIS 84","VAL 85","THR 86","LEU 87","SER 88","GLN 89","PRO 90","LYS 91","ILE 92","VAL 93","LYS 94","TRP 95","ASP 96","ARG 97","ASP 98","MET 99","SER 1","LEU 2","LEU 3","GLN 4","HIS 5","LEU 6","ILE 7","GLY 8","LEU 9"];
  // These are the two authored 9PKV crosshairs, in the same centered units
  // as pmhc_point in pmhc_9pkv.f90. Compare the geometry, never infer a gesture.
  const landmarkCenters=new Map([
    [69, [-0.669611418,-0.053765088,-0.088379151]],
    [155,[-0.635831847,-0.506728933,-0.071500575]]
  ]);
  const coordinateFrame={
    id:'9PKV-v1.1-A-B-P/centered-normalized',
    coordinates:'modelXYZ',angstromsPerUnit:35.8232969898,
    description:'Centered 9PKV model coordinates before display transforms.'
  };
  function pointReference(point) {
    const id=point.residue;
    const chain=id<=251?'A':id<=339?'B':'P';
    const center=landmarkCenters.get(id);
    const atCenter=!!center && center.every((coordinate,i)=>coordinate===point.modelXYZ[i]);
    return {chain,authorResidue:residues[id-1],position:atCenter?'deposited-ca-center':'rendered-surface'};
  }
  const words=32+15*24;
  let ptr=0,maskPtr=0,previous='',wasOpen=false,lastView=null,pinNotes=new Map(),pinTimes=new Map();
  function read(engine) {
    if (!ptr) ptr=engine._malloc(words*8);
    if (!engine._native_examine(1,0,ptr)) return null;
    const a=Array.from(engine.HEAPF64.subarray(ptr/8,ptr/8+words));
    if (!maskPtr) maskPtr=engine._malloc(348*4);
    if(engine._native_exam_parts)engine._native_exam_parts(0,0,maskPtr);else engine.HEAP32.fill(-1,maskPtr/4,maskPtr/4+348);
    a.visibility=Array.from(engine.HEAP32.subarray(maskPtr/4,maskPtr/4+348));return a;
  }
  function encode(a) {
    const measurements=[],pins=[],pointReferences=[];
    for (let j=0;j<a[6];j++) {
      const k=32+15*j, type=a[k], count=a[k+1], measured=a[k+2];
      const points=Array.from({length:count},(_,i)=>({partId:1000+a[k+3+i],residue:a[k+3+i],modelXYZ:a.slice(k+6+i*3,k+9+i*3)}));
      pointReferences.push(points.map(pointReference));
      const note=pinNotes.get(j)||'';
      if(type===3 && !pinTimes.has(j))pinTimes.set(j,Math.round(performance.now()));
      if (type===3) pins.push({entry:j,note,points,moduleElapsedMs:pinTimes.get(j),label:'Pin '+(pins.length+1)+' \u00b7 '+names[points[0].residue<=251?1:points[0].residue<=339?2:3]});
      else {
        const name=type===1?'Distance':'Angle', total=type===1?2:3;
        const seed=type===1&&a[k+5]===-1;
        const label=seed?'Ala69 to Gln155 (deposited C-alpha) \u00b7 '+measured.toFixed(2)+' \u00c5':type===2&&count===2?'Distance '+measured.toFixed(2)+' \u00c5, choose a third point for the angle':count<total?name+' \u00b7 '+count+' of '+total+' points':measured<0?name+' \u00b7 undefined (coincident points)':name+' \u00b7 '+measured.toFixed(2)+(type===1?' \u00c5':'\u00b0');
        // Native kind 2 returns a length at two picks and degrees at three.
        const complete=count===total;
        const item={entry:j,label,points,type:type===2?'angle':'distance',
          unit:type===2?'deg':'angstrom',complete,value:complete&&measured>=0?measured:null};
        if(type===2&&count>=2)item.vertexIndex=1;
        if(type===2&&count===2)item.firstLegAngstrom=measured;
        measurements.push(item);
      }
    }
    const parts=names.slice(1).map((name,i)=>({id:i+1,name,parent:0,state:states[a[7+i]]}));
    for(let i=0;i<residues.length;i++){
      const chain=i<251?1:i<339?2:3;
      const actual=a[6+chain]===2?2:a.visibility[i]<0?a[6+chain]:a.visibility[i];
      parts.push({id:1001+i,name:residues[i],parent:chain,state:states[actual]});
    }
    return {scene:'9PKV',coordinateFrame,pointReferences,modelVersion:'9PKV-v1.1-A-B-P',visibilityOverrides:a.visibility,units:'\u00c5',mode:modes[a[2]],plane:planes[a[3]],
      offset:a[4],explode:a[5],parts,measurements,pins,selected:a[18]?1000+a[18]:a[16]||null,canUndo:pins.length>0||measurements.some(item=>a[32+15*item.entry+5]!==-1),
      capabilities:['mode','distance','angle','pin','section','plane','offset','explode','visibility','clear','undo','restore','snapshot','pin-note','delete'],
      camera:a.slice(13,16),nativeRecord:a.slice(0,32+15*a[6])};
  }
  function publish(force=false,requestId) {
    const engine=window.NativeTransport?.engine;
    if (!engine?._native_examine) return;
    if (!engine._native_examine(0,0,0)) {
      if (wasOpen) parent.postMessage({type:'shell-examination',state:null},'*');
      wasOpen=false;previous='';return;
    }
    const a=read(engine);if (!a) return;
    if(!wasOpen&&lastView){
      const v=lastView.nativeRecord;
      // Preserve source-attached notes across a new visit while keeping the new camera and display settings.
      a[6]=v[6];for(let i=32;i<v.length;i++)a[i]=v[i];
      engine.HEAPF64.set(a,ptr/8);engine._native_examine(9,0,ptr);
      MissyBrowser.blit(engine,document.querySelector('canvas'));
    }
    wasOpen=true;
    const state=encode(a), fingerprint=JSON.stringify(state);lastView=state;
    if (force||previous!==fingerprint) parent.postMessage({type:'shell-examination',state,requestId},'*');
    previous=fingerprint;
  }
  addEventListener('message',e=>{
    if (e.source!==parent||e.data?.type!=='shell-examine') return;
    const engine=window.NativeTransport?.engine;
    if (!engine?._native_examine) return;
    if (e.data.action==='enter' && e.data.value==='9PKV') {
      if (!engine._native_examine(0,0,0)) dispatchEvent(new Event('catrina-inspect-structure'));
      publish(true,e.data.requestId);return;
    }
    if (!engine._native_examine(0,0,0)) return;
    const {action,value,requestId}=e.data;
    const old=read(engine);let op=0,arg=0;
    if (action==='snapshot') {publish(true,requestId);return;}
    if (action==='mode') {op=2;arg=modes.indexOf(value);}
    else if (action==='plane') {op=3;arg=planes.indexOf(value);}
    else if (action==='offset'||action==='explode') {
      op=action==='offset'?4:5;
      if (!Number.isFinite(value)) return;
      engine.HEAPF64[ptr/8]=value;
    } else if (action==='visibility') {
      op=6;arg=Number(value?.id);
      if(arg>1000){
        engine.HEAP32[maskPtr/4]=states.indexOf(value?.state);
        if(!engine._native_exam_parts(2,arg-1000,maskPtr))return;
        MissyBrowser.blit(engine,document.querySelector('canvas'));publish(true,requestId);return;
      }
      engine.HEAPF64[ptr/8]=states.indexOf(value?.state);
    } else if (action==='clear') op=7;
    else if (action==='undo') op=8;
    else if (action==='delete') {
      const current=encode(old);
      const item=(value?.kind==='pin'?current.pins:value?.kind==='measurement'?current.measurements:[])[value?.index];
      if (!item) return;
      old.splice(32+item.entry*15,15);old[6]--;
      engine.HEAPF64.fill(0,ptr/8,ptr/8+words);engine.HEAPF64.set(old,ptr/8);
      if (!engine._native_examine(9,0,ptr))return;
      pinNotes=new Map([...pinNotes].filter(([i])=>i!==item.entry).map(([i,n])=>[i>item.entry?i-1:i,n]));
      pinTimes=new Map([...pinTimes].filter(([i])=>i!==item.entry).map(([i,n])=>[i>item.entry?i-1:i,n]));
      MissyBrowser.blit(engine,document.querySelector('canvas'));publish(true,requestId);return;
    } else if (action==='pin-note') {
      const pin=encode(old).pins[value?.index];
      if (!pin || typeof value.note!=='string') return;
      pinNotes.set(pin.entry,value.note.slice(0,240));publish(true,requestId);return;
    } else if (action==='restore') {
      const v=value?.nativeRecord;
      if (value?.scene!=='9PKV'||value.modelVersion!=='9PKV-v1.1-A-B-P'||!Array.isArray(v)||v.length<32||v.length>words||
          !Number.isInteger(v[6])||v.length!==32+15*v[6]||!v.every(Number.isFinite)||
          !Array.isArray(value.visibilityOverrides)||value.visibilityOverrides.length!==348||
          !value.visibilityOverrides.every(x=>Number.isInteger(x)&&x>=-1&&x<=2))return;
      engine.HEAPF64.fill(0,ptr/8,ptr/8+words);engine.HEAPF64.set(v,ptr/8);op=9;
    } else return;
    if (!engine._native_examine(op,arg,ptr)) return;
    if(op===9){engine.HEAP32.set(value.visibilityOverrides,maskPtr/4);engine._native_exam_parts(1,0,maskPtr);}
    if(op===7||op===9){pinNotes.clear();pinTimes.clear();}
    if(op===8){pinNotes.delete(old[6]-1);pinTimes.delete(old[6]-1);}
    if(op===9 && Array.isArray(value.pins))for(const pin of value.pins){
      if(Number.isInteger(pin?.entry))pinTimes.set(pin.entry,Number.isFinite(pin.moduleElapsedMs)?pin.moduleElapsedMs:null);
      if(Number.isInteger(pin?.entry)&&typeof pin.note==='string')pinNotes.set(pin.entry,pin.note.slice(0,240));
    }
    const canvas=document.querySelector('canvas');
    if(canvas)MissyBrowser.blit(engine,canvas);
    publish(true,requestId);
  });
  // Frame loop owns the canvas. Notify the parent only when the native pose or examination record changes.
  setInterval(()=>{if(!document.hidden)publish();},200);
  addEventListener('keydown',e=>{
    if (!wasOpen||e.target.closest?.('input,textarea,select')||e.ctrlKey||e.altKey||e.metaKey) return;
    const engine=window.NativeTransport.engine;
    const a=read(engine);if(!a)return;
    const key=e.key.toLowerCase(), mode=key==='escape'&&a[2]!==0?0:key==='m'?1:key==='p'?3:key==='s'?4:-1;
    if(mode<0)return;
    e.preventDefault();e.stopImmediatePropagation();
    engine._native_examine(2,mode,ptr);publish(true);
  },true);
})();
