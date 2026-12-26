/* SPDX-License-Identifier: GPL-3.0-only */
const groups={hardware:['1 · Hardware','thermal and optical measurements'],software:['2 · Software','acquisition timing and record coverage'],method:['3 · Method','target-specific amplification'],operator:['4 · Operator','source-assigned controls']};
const definitions=[
 ['heat','B-H1','hardware','Peak heating rate (2-s window)','°C/s','Median peak heating slope over contiguous positive transitions in the selected temperature series.'],
 ['cool','B-H2','hardware','Peak cooling rate (2-s window)','°C/s','Median absolute peak cooling slope over contiguous negative transitions.'],
 ['readingTemp','B-H4','hardware','Block temperature at optical reading','°C','Median stored AcquisitionStore temperature across valid source acquisition rows.'],
 ['duration','A-H4a','hardware','Temperature-log duration','min','Last minus first timestamp in the selected temperature series.'],
 ['bg','A-H3','hardware','First recorded fluorescence','source units','Median first available acquisition over reaction traces. View individual targets in chart details.'],
 ['endpoint','A-H3b','hardware','End-point fluorescence','source units','Median last available acquisition over reaction traces.'],
 ['interval','B-S9','software','Temperature-log sampling interval','s','Median positive interval between successive timestamps.'],
 ['late','B-S10','software','Temperature-log intervals over 500 ms','%','Fraction of intervals above 500 ms in a Roche TemperatureLog only.'],
 ['points','S-ACQ','software','Stored fluorescence points','points','Number of finite, explicitly stored RDML amplification observations.'],
 ['invalid','B-S11','software','Invalid fluorescence readings','%','Percentage of optical acquisition entries explicitly marked invalid by the source.'],
 ['cq','M-CQ','method','Median reported Cq','cycles','Median of positive, finite Cq values in RDML. Excludes values beyond the last acquired cycle and values equal to it without N0 or efficiency. Select a target to inspect its contribution.'],
 ['reported','M-CALL','method','Reactions with a reported Cq','%','Share of reaction-target records with a positive, finite Cq after the same cycle checks as M-CQ.'],
 ['control','O-NTC','operator','NTCs with a reported Cq','%','Share of source-assigned no-template control reactions with a positive, finite Cq after the same cycle checks as M-CQ.']
].map(([id,code,group,title,unit,note])=>({id,code,group,title,unit,note}));
const xml=s=>{const d=new DOMParser().parseFromString(s,'application/xml');if(d.querySelector('parsererror'))throw Error('Invalid archive XML.');return d;};
const tag=(el,k)=>el?Array.from(el.children).find(c=>c.localName===k):null;
const val=(el,k)=>tag(el,k)?.textContent.trim()||'';
const finite=s=>typeof s==='string'&&s.trim()!==''&&Number.isFinite(Number(s))?Number(s):null;
const median=a=>{if(!a.length)return null;const xs=a.slice().sort((x,y)=>x-y),i=Math.floor(xs.length/2);return xs.length%2?xs[i]:(xs[i]+xs[i-1])/2;};
function getOptics(records){
  const values=(key)=>records.map(r=>r[key]).filter(Number.isFinite),cq=values('cq');
  return {bg:median(values('first')),endpoint:median(values('last')),cq:median(cq),points:records.reduce((s,r)=>s+r.points,0),
    reported:records.length?100*cq.length/records.length:null,
    control:records.some(r=>r.ntc)?100*records.filter(r=>r.ntc&&r.cq!=null).length/records.filter(r=>r.ntc).length:null};
}
async function archiveStudies(bytes,name,depth=0){
  const z=await openArchive(bytes),decoder=new TextDecoder(),mt=await z.text('rdmlt_data.xml'),m=mt?xml(mt):null;
  if(!z.members.has('rdml_data.xml')){
    const batch=[...z.members.keys()].filter(k=>/\.rdmlt$/i.test(k));
    if(depth>0||!batch.length||batch.length>64)throw Error('Expected RDMLt core or a batch ZIP with up to 64 RDMLt archives.');
    const studies=[];for(const entry of batch)studies.push(...await archiveStudies(await z.get(entry),entry.split('/').at(-1)));
    return studies;
  }
  const files=new Map(),paths=new Set();
  if(m){
    for(const f of Array.from(m.documentElement.children).filter(e=>e.localName==='file')){
      const path=val(f,'filename'),id=f.getAttribute('id'),expected=val(f,'sha256'),count=val(f,'byteCount'),member=z.members.get(path);
      if(!id||files.has(id)||paths.has(path)||!member||String(member.size)!==count||!expected||await sha256(await z.get(path))!==expected.toLowerCase())throw Error('Companion file integrity failure: '+path);
      files.set(id,path);paths.add(path);
    }
    for(const n of ['rdml_data.xml','source/provenance.xml','telemetry/source-sensors.tsv'])if(z.members.has(n)&&!paths.has(n))throw Error('Companion manifest omits '+n);
  }
  const bytesRDML=await z.get('rdml_data.xml');if(!bytesRDML)throw Error('Archive does not contain rdml_data.xml.');
  const d=xml(decoder.decode(bytesRDML));
  if(d.documentElement.localName!=='rdml'||d.documentElement.namespaceURI!=='http://www.rdml.org')throw Error('Expected RDML core XML.');
  const provenanceText=await z.text('source/provenance.xml'),prov=provenanceText?xml(provenanceText):null,src=prov?.querySelector('source');
  const hash=await sha256(bytesRDML),sourceHash=src?.getAttribute('sha256')?.match(/^[0-9a-f]{64}$/i)?.[0]||hash;
  const samples=new Map(Array.from(d.documentElement.children).filter(e=>e.localName==='sample').map(e=>[e.id,e]));
  const protocols=new Map(Array.from(d.documentElement.children).filter(e=>e.localName==='thermalCyclingConditions').map(e=>[e.id,e]));
  const inst=m&&Array.from(m.documentElement.children).find(e=>e.localName==='instrument');
  const model=val(inst,'model'),serial=val(inst,'serialNumber');
  const r2=inst?.id==='simulated-native'&&/MISSY R2/i.test(model),virtual=r2||prov?.documentElement.getAttribute('virtual')==='1';
  const baseInstrument=r2?'MISSY R2 simulator':virtual?'MISSY CATRINA simulator':serial?[model,serial].filter(Boolean).join(' · '):'Unidentified instrument · '+sourceHash.slice(0,10);
  const runs=Array.from(d.getElementsByTagNameNS('*','run'));
  if(!runs.length)throw Error('No RDML run in this archive.');
  let original=null;
  if(depth===0&&m&&paths.has('source/original.bin')){
    const bin=await z.get('source/original.bin');
    if(bin[0]===80&&bin[1]===75){
      let nested=null;
      try{nested=await openArchive(bin);}catch(e){if(/\.rdmlt$/i.test(src?.getAttribute('name')||''))throw e;}
      if(nested?.members.has('rdmlt_data.xml')&&nested.members.has('rdml_data.xml')){
        const inner=await archiveStudies(bin,src?.getAttribute('name')||name,1);
        if(inner.length===1)original=inner[0];
      }
    }
  }
  const rows=[];
  for(const [index,run] of runs.entries()){
    const manifestRun=Array.from(m?.getElementsByTagNameNS('*','run')||[]).find(e=>e.id===run.id);
    const protocolId=tag(run,'thermalCyclingConditions')?.id,protocolNode=protocols.get(protocolId)||(protocols.size===1?[...protocols.values()][0]:null);
    const pdesc=val(protocolNode,'description')||protocolId||'Protocol unrecorded';
    const protocolSig=protocolNode?await sha256(new TextEncoder().encode(new XMLSerializer().serializeToString(protocolNode))):'';
    const time=val(manifestRun,'runDate')||val(run,'runDate')||null;
    const records=[];
    let lastCycle=0;
    for(const reaction of Array.from(run.children).filter(n=>n.localName==='react')){
      const sample=samples.get(tag(reaction,'sample')?.id);
      for(const data of Array.from(reaction.children).filter(n=>n.localName==='data')){
        const target=tag(data,'tar')?.id||'Target unrecorded';
        const sampleTypes=Array.from(sample?.children||[]).filter(n=>n.localName==='type'&&(!n.getAttribute('targetId')||n.getAttribute('targetId')===target));
        const values=Array.from(data.children).filter(n=>n.localName==='adp').map(n=>({x:finite(val(n,'cyc')),y:finite(val(n,'fluor'))})).filter(p=>p.x!==null&&p.y!==null).sort((a,b)=>a.x-b.x);
        for(const point of Array.from(data.children).filter(n=>n.localName==='adp')){
          const cycle=finite(val(point,'cyc'));
          if(cycle>lastCycle)lastCycle=cycle;
        }
        const cq=finite(val(data,'cq'));
        const hasEstimate=finite(val(data,'N0'))!==null||finite(val(data,'ampEff'))!==null;
        records.push({target,first:values[0]?.y,last:values.at(-1)?.y,points:values.length,hasEstimate,cq:cq>0?cq:null,ntc:sampleTypes.some(n=>n.textContent.trim()==='ntc')});
      }
    }
    // Resolve only after reading all reactions in this run. Preserve the optical points.
    if(lastCycle>0)for(const record of records){
      const q=record.cq;
      if(q!==null&&(q>lastCycle||(Math.abs(q-lastCycle)<1e-9&&!record.hasEstimate)))record.cq=null;
    }
    const metrics=getOptics(records),targets=Array.from(new Set(records.map(r=>r.target))).map(label=>({label,metrics:getOptics(records.filter(r=>r.target===label))}));
    const sensorStreams=new Map(),reading=[],validity=[];
    if(runs.length===1&&z.members.has('telemetry/source-sensors.tsv')){
      const [header,...lines]=(await z.text('telemetry/source-sensors.tsv')).split(/\r?\n/),cols=header.split('\t');
      for(const line of lines){
        if(!line)continue;
        const cells=line.split('\t'),field=k=>cells[cols.indexOf(k)]||'',t=finite(field('time_ms'));
        if(field('source_sha256')!==sourceHash)throw Error('Sensor provenance differs from the original source.');
        const loc=field('source_field');
        if(loc==='AcquisitionStore'){
          const valid=finite(field('valid')),temp=finite(field('block_C'));if(valid===0||valid===1)validity.push(valid);
          if(valid===1&&temp!==null)reading.push(temp);
        }else if(t!==null){
          for(const k of ['block_C','sample_C','cover_C']){
            const y=finite(field(k));if(y===null)continue;
            const key=loc+' / '+k,arr=sensorStreams.get(key)||[];arr.push([t/1000,y]);sensorStreams.set(key,arr);
          }
        }
      }
    }
    const rich={};
    if(manifestRun){
      for(const entry of Array.from(manifestRun.children)){
        if(!['temperatureLog','series'].includes(entry.localName))continue;
        const table=tag(entry,'table'),fileId=tag(table,'file')?.id,path=files.get(fileId);
        if(!path)continue;
        const columns=Array.from(table.children).filter(c=>c.localName==='column');
        const tcol=columns.find(c=>val(c,'unit')==='s'&&/elapsed/i.test(c.id));if(!tcol)continue;
        const [head,...lines]=(await z.text(path)).split(/\r?\n/),keys=head.split('\t'),xt=keys.indexOf(tcol.id);
        const sensor=tag(entry,'sensor')?.id||fileId,keepAll=entry.localName==='temperatureLog'&&!sensorStreams.size;
        const cols=columns.filter(c=>c!==tcol).map(c=>({id:c.id,unit:val(c,'unit'),desc:val(c,'quantity'),j:keys.indexOf(c.id),
          all:keepAll?[]:null,trace:[],min:Infinity,max:-Infinity,count:0,total:0,last:null}));
        const stride=Math.max(1,Math.ceil(lines.length/179));
        for(const [i,line] of lines.entries()){
          if(!line)continue;
          const cells=line.split('\t'),x=finite(cells[xt]);if(x===null)continue;
          for(const c of cols){
            const y=finite(cells[c.j]);if(y===null)continue;
            c.min=Math.min(c.min,y);c.max=Math.max(c.max,y);c.total+=y;c.count++;c.last=[x,y];
            if(c.all)c.all.push(c.last);if(!c.trace.length||i%stride===0)c.trace.push(c.last);
          }
        }
        for(const c of cols){
          if(!c.count)continue;if(c.trace.at(-1)!==c.last)c.trace.push(c.last);
          if(c.all)sensorStreams.set(sensor,c.all);
          const id='sensor.'+fileId+'.'+c.id,group=/firmware/i.test(fileId)?'software':'hardware';
          if(!/^[a-zA-Z0-9._-]{1,140}$/.test(id))continue;
          metrics[id]=c.total/c.count;
          rich[id]={title:c.desc||val(entry,'quantity')||sensor,unit:c.unit,group,path,column:c.id,mean:metrics[id],min:c.min,max:c.max,count:c.count,trace:c.trace};
        }
      }
    }
    const series=[...sensorStreams.entries()].find(([k])=>/block/i.test(k))||[...sensorStreams.entries()].find(([k])=>/sample/i.test(k));
    let thermalSource=null;
    if(series){
      thermalSource=series[0];const pts=series[1],t=pts.map(p=>p[0]),y=pts.map(p=>p[1]),dt=t.slice(1).map((v,i)=>v-t[i]);
      if(dt.length&&dt.every(v=>v>0)){
        const rates=ccPeakRates(t,y);metrics.duration=(t.at(-1)-t[0])/60;metrics.heat=rates.heat;metrics.cool=rates.cool;metrics.interval=median(dt);
        if(thermalSource.startsWith('TemperatureLog /'))metrics.late=100*dt.filter(v=>v>.5).length/dt.length;
      }
    }
    metrics.readingTemp=median(reading);if(validity.length)metrics.invalid=100*validity.filter(v=>v===0).length/validity.length;
    if(original){
      for(const d of definitions.filter(d=>['heat','cool','duration','readingTemp','interval','late','invalid'].includes(d.id)))if(Number.isFinite(original.metrics[d.id]))metrics[d.id]=original.metrics[d.id];
      Object.assign(rich,original.rich);for(const [id,v] of Object.entries(rich))metrics[id]=v.mean;
      thermalSource=original.thermalSource||thermalSource;
    }
    rows.push({id:sourceHash+'#'+(run.id||index),sourceHash,telemetryIdentity:original?.telemetryIdentity||hash+'#'+(run.id||index),name:src?.getAttribute('name')||name,archiveName:name,instrument:original?.instrument||baseInstrument,
      protocol:original?.protocol||pdesc,protocolKey:original?.protocolKey||protocolSig||'unrecorded',sourceIdentityKnown:original?.sourceIdentityKnown||!!serial||virtual,virtual:original?.virtual||virtual,time:original?.time||time,metrics,thermalSource,targets,rich,integrity:m?'SHA-256 and ZIP CRC verified':'ZIP CRC verified'});
  }
  return rows;
}
