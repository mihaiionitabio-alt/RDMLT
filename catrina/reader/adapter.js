/* GPL-3.0-only. Structural import boundary; research QC remains in Fortran. */
// The native record stores exactly 24 printable ASCII bytes per target.
function exactTargetId(id) {
  if(typeof id!=='string'||!/^[\x20-\x7e]{1,24}$/.test(id)||id.trim()!==id)
    throw Error('Target IDs require 1–24 printable ASCII characters without surrounding spaces. Map this ID explicitly before import.');
  return id;
}
(() => {
  'use strict';
  const enc=new TextEncoder(),dec=new TextDecoder();
  const clean=(v,n)=>{v=String(v??'').replace(/[\r\n\t]/g,' ').trim();if(!v||v.length>n||/[^\x20-\x7e]/.test(v))throw Error('Unsupported or overlong sample/target label; create an explicit ASCII mapping first.');return v;};
  const role=v=>({'ntc':1,'no template control':1,'blank':2,'nac':2,'negative control':2,'positive control':3,'pos':3,'nrt':4,'no-rt':4,'no rt':4}[String(v??'').toLowerCase()]||0);
  const sensorHeader='source_sha256\tsource_field\trow\ttime_axis\ttime_ms\tblock_C\tsample_C\tcover_C\tchannel\tvalid';
  const sensorLimit=4*1024*1024;
  function numberField(value){
    if(value==null||String(value).trim()==='')return null;
    const n=Number(value);
    return Number.isFinite(n)?n:null;
  }
  // Verified LC480 ARZ envelopes. Do not select byte offsets by plausible temperatures.
  function ixoSensorArray(element,tag,width){
    if(!element)return null;
    const b=base64ToBytes(element.textContent.trim());
    if(b.length<12||String.fromCharCode(...b.subarray(0,4))!==tag||![0,2].includes(b[8]))return null;
    const wide=(b[10]&128)!==0,offset=wide?13:12;
    const size=wide?b[11]*256+b[12]:(b[10]&63)*256+b[11];
    const end=offset+size;
    if(!(end===b.length||(end===b.length-1&&b[end]===0)))return null;
    const payload=b.subarray(offset,end);
    const data=b[8]===0?payload:ccLzss(payload,0);
    if(data.length%width)return null;
    const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
    return Array.from({length:data.length/width},(_,i)=>width===4?view.getUint32(i*4,true):view.getFloat64(i*8,true));
  }
  async function sourceTelemetry(run,source,sha){
    const lines=[sensorHeader];let length=sensorHeader.length+1;
    const append=(locator,ordinal,axis,time,block,sample,cover,channel,valid)=>{
      const fields=[time,block,sample,cover,channel,valid].map(numberField);
      if(fields.every(n=>n===null))return;
      const line=[sha,locator,ordinal,axis,...fields].join('\t');
      length+=line.length+1;
      if(length>sensorLimit)throw Error('Source sensor telemetry exceeds the 4 MiB import limit.');
      lines.push(line);
    };
    if(run.eds){
      const log=run.eds.temperatureLogText;
      if(log){
        const [header,...data]=log.trimEnd().split(/\r?\n/);
        const cols=header.split('\t');
        const index=k=>cols.indexOf(k);
        if(index('Timestamp')>=0&&['Block','Sample','Cover'].some(k=>index(k)>=0)){
          data.forEach((line,i)=>{
            const values=line.split('\t');
            append('logs/temperature.log',i+1,'unix',values[index('Timestamp')],values[index('Block')],values[index('Sample')],values[index('Cover')],null,null);
          });
        }
      }
      for(const [i,line] of (run.eds.temperatureMessages||[]).entries()){
        const match=line.match(/^Temperature\s+(\d{9,}(?:\.\d+)?)\s+(.*)$/);
        if(!match)continue;
        const time=Number(match[1])*1000,fields=match[2];
        const cover=fields.match(/(?:^|\s)-cover=([^\s]+)/)?.[1];
        if(cover!=null)append('messages.log/cover',i+1,'unix',time,null,null,cover,null,null);
        const zones=fields.match(/(?:^|\s)-sample=([^\s]+)/)?.[1];
        if(zones!=null)zones.split(',').forEach((value,k)=>append('messages.log/sample_'+(k+1),i+1,'unix',time,null,value,null,null,null));
      }
    }else if(source.kind==='ixo'){
      const raw=dec.decode(source.bytes),end=raw.indexOf('</objectstream>');
      if(end<0)return null;
      const dom=new DOMParser().parseFromString(raw.slice(0,end+15),'application/xml');
      const log=dom.querySelector('obj[name="TemperatureLog"]');
      const times=ixoSensorArray(log?.querySelector(':scope > prop[name="Times"]'),'LARZ',4);
      const temps=ixoSensorArray(log?.querySelector(':scope > prop[name="Temps"]'),'DARZ',8);
      if(log&&((log.querySelector('prop[name="Times"]')&&!times)||(log.querySelector('prop[name="Temps"]')&&!temps)))
        throw Error('Unsupported IXO TemperatureLog array layout. The source sensor export requires an explicit decoder for this layout.');
      for(let i=0;i<Math.max(times?.length||0,temps?.length||0);i++)append('TemperatureLog',i+1,'instrument_relative',times?.[i],temps?.[i],null,null,null,null);
      const store=dom.querySelector('prop[name="AcquisitionStore"]');
      if(store){
        const inner=dec.decode(await inflate(base64ToBytes(store.textContent.trim()),'deflate'));
        const acquisitions=new DOMParser().parseFromString(inner,'application/xml').querySelectorAll('obj[class="THTCFloAcquisition"]');
        acquisitions.forEach((a,i)=>{
          const field=k=>a.querySelector(':scope > prop[name="'+k+'"]')?.textContent;
          const temp=field('Temp'),temperature=/^\$[\da-f]{16}$/i.test(temp||'')?hexBEToDouble(temp.slice(1)):numberField(temp);
          append('AcquisitionStore',i+1,'instrument_relative',field('Time'),temperature,null,null,field('Channel'),field('Valid'));
        });
      }
    }
    return lines.length>1?lines.join('\n')+'\n':null;
  }
  function normalizedChannel(w,sourceKind){
    // LC filter pairs identify the acquisition even when a dye was never assigned.
    const candidates=sourceKind==='ixo'?[w.filterComb,w.filterName]:[w.dye,w.filterName,typeof w.channel==='string'?w.channel:''];
    for(const text of candidates){
      if(typeof text==='string'&&/^[a-z0-9_.-]{1,8}$/i.test(text)&&/[a-z0-9]/i.test(text))return text;
    }
    // A generic RDML reader channel index can be assigned from the target list.
    // Only source optical channels have a meaningful numeric fallback here.
    if(sourceKind!=='rdml'&&Number.isInteger(w.channel)&&w.channel>=0)return 'CH'+(w.channel+1);
    return '';
  }
  function verifyTargetRoles(data,xml){
    if(!/^MISSY-THERAPY-DATA-5\r?\n/.test(data)||!xml)return;
    const lines=data.split(/\r?\n/),count=Number(lines[5]?.trim().split(/\s+/)[3]);
    if(!Number.isInteger(count)||count<1||count>1024)throw Error('Invalid imported measurement count.');
    const doc=new DOMParser().parseFromString(dec.decode(xml),'application/xml');
    const root=doc.documentElement;
    if(root.localName!=='rdml'||doc.querySelector('parsererror'))throw Error('Invalid RDML companion.');
    const roles=new Map();
    for(const node of rdmlKids(root,'target')){
      const id=exactTargetId(node.getAttribute('id')),type=rdmlText(node,'type');
      if(roles.has(id)||rdmlKids(node,'type').length!==1||!['toi','ref'].includes(type))
        throw Error('Duplicate or invalid RDML target declaration: '+id);
      roles.set(id,type);
    }
    const reactions=Array.from(root.getElementsByTagNameNS('*','react'));
    if(reactions.length!==count)throw Error('RDML and native measurement counts disagree.');
    for(let i=0;i<count;i++){
      const target=exactTargetId(lines[7+8*i]),type=lines[8+8*i]?.replace(/^user-/,'');
      const tar=reactions[i].getElementsByTagNameNS('*','tar');
      if(tar.length!==1||tar[0].getAttribute('id')!==target||!type||roles.get(target)!==type)
        throw Error('RDML and native target declarations disagree for '+target);
    }
  }
  async function decode(name,ab,depth=0){
    if(depth>2)throw Error('Nested archive limit exceeded.');
    if(ArrayBuffer.isView(ab))ab=ab.buffer.slice(ab.byteOffset,ab.byteOffset+ab.byteLength);
    const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',ab)),b=>b.toString(16).padStart(2,'0')).join('');
    if(/\.(rdmlt|zip)$/i.test(name)){
      let members=await readZip(ab,name,null);
      const roots=members.filter(m=>m.name==='normalized.txt');
      if(roots.length>1 || (roots.length && members.some(m=>/\.rdmlt$/i.test(m.name))))
        throw Error(name+': ambiguous run layout. Select one run or a ZIP of separate RDMLt files.');
      if(roots.length===1){
        const prefix=roots[0].path.slice(0,-'normalized.txt'.length);
        if(members.some(m=>!m.path.startsWith(prefix)||m.path.includes('\\')||
             m.path.split('/').some(part=>!part||part==='..'||part==='.')))
          throw Error(name+': mixed or invalid run paths. Select one run folder.');
        if(prefix)members=members.map(m=>({...m,path:m.path.slice(prefix.length)}));
      }
      const at=path=>members.find(m=>m.path===path);
      function attach(record){
        if(!at('rdmlt_data.xml')||!at('analysis/sop.json'))return record;
        const read=k=>at(k)?JSON.parse(dec.decode(at(k).bytes)):null;
        const procedure=read('analysis/sop.json'),profileSop=read('analysis/missy.sop.json');
        return {...(typeof record==='string'?{data:record}:record),procedure,profileSop};
      }
      const native=at('normalized.txt')||members.find(m=>m.name==='normalized.txt');
      if(native){
        await verifyCatrinaCompanion(members);
        if(at('rdmlt_data.xml')&&native.path!=='normalized.txt')throw Error('Missing canonical normalized.txt member.');
        const dir=native.path.slice(0,-'normalized.txt'.length);
        const profile=at(dir+'therapy-profile.json'),optical=at(dir+'optical-controls.csv');
        const sop=at('analysis/sample-roles.sop.json'),sensors=at('telemetry/source-sensors.tsv');
        const data=dec.decode(native.bytes);
        verifyTargetRoles(data,at(dir+'rdml_data.xml')?.bytes);
        let tsv=null;
        if(sensors){
          if(sensors.bytes.length>sensorLimit)throw Error('Source sensor telemetry exceeds the 4 MiB import limit.');
          tsv=dec.decode(sensors.bytes);
          const lines=tsv.replace(/(?:\r?\n)+$/,'').split(/\r?\n/),hash=data.split(/\r?\n/)[2];
          if(lines[0]!==sensorHeader||lines.slice(1).some(l=>l.split('\t').length!==10||l.split('\t')[0]!==hash))
            throw Error('Source sensor table schema or source hash disagrees with normalized run.');
        }
        const record={data,profile:profile?dec.decode(profile.bytes):null,optical:optical?.bytes.length?dec.decode(optical.bytes):null};
        if(sop)record.roleSop=JSON.parse(dec.decode(sop.bytes));
        return {records:[attach(record)],telemetry:[tsv],originals:[at('source/original.bin')?.bytes ?? null]};
      }
      const nested=members.filter(m=>/\.rdmlt$/i.test(m.name));
      if(nested.length){
        const records=[],telemetry=[],originals=[];
        for(const m of nested){
          const result=await decode(m.name,m.bytes,depth+1);
          records.push(...result.records);originals.push(...result.originals);telemetry.push(...(result.telemetry||result.records.map(()=>null)));
          if(records.length>8)throw Error('At most eight runs can be imported.');
        }
        return {records,telemetry,originals};
      }
      const rdml=members.filter(m=>/(rdml_data\.xml|\.rdml)$/i.test(m.name));
      if(rdml.length!==1)throw Error('Select a single RDML/RDMLt source; ambiguous archive.');
      await verifyCatrinaCompanion(members);
      const result=await decode(rdml[0].name.replace(/\.xml$/i,'.rdml'),rdml[0].bytes,depth+1);
      result.records=result.records.map(s=>{const a=s.split('\n');a[2]=sha;a[3]=clean(name,160);return a.join('\n');});
      const roleFile=at('analysis/sample-roles.sop.json'),plateFile=at('rdmlt_data.xml') && at('source/run-input.json');
      if(roleFile||plateFile){
        const roleSop=roleFile?JSON.parse(dec.decode(roleFile.bytes)):null;
        const config=plateFile?JSON.parse(dec.decode(plateFile.bytes)):null;
        const plate=config?.format==='missy-native-run-input/2' && Array.isArray(config.plate)
          ?config.plate.filter(w=>typeof w?.sample==='string' && typeof w.role==='string')
            .map(w=>({sample:w.sample,role:w.role})):null;
        if(roleFile&&!roleSop)throw Error('Missing archived sample roles.');
        result.records=result.records.map(data=>({data,roleSop,plate}));
      }
      result.records=result.records.map(attach);
      result.originals=result.records.map(()=>new Uint8Array(ab));
      return result;
    }
    const source=await stageReaderFile({name},new Uint8Array(ab));
    if(!source)throw Error('No compatible reader detected this file.');
    const runs=await decodeReaderSource(source),records=[],telemetry=[];
    for(const run of runs){
      let rows=[];
      if(run.pcrdLocked)throw Error('Encrypted PCRD contains no accessible measurements.');
      const raw=run.zpcr||run.pcrd;
      if(raw){
        if(raw.grid?.referenceRows===null)throw Error('Reference-row geometry is unresolved; use the full reader for explicit geometry review.');
        const steps=[...new Set(raw.reads.map(r=>r.step))];
        if(steps.length!==1)throw Error('Multiple acquisition steps require explicit step selection in the full MISSY reader. No steps were merged.');
        const reads=raw.reads.slice().sort((a,b)=>a.cycle-b.cycle),first=reads[0];
        if(!first)throw Error('No raw acquisitions.');
        const nr=raw.grid?.sampleRows||first.rows,nc=raw.grid?.cols||first.cols;
        const addTrace=(pos,ch,sample,target,sampleRole,dye='',replicate=0)=>{
          if(!Number.isInteger(ch)||ch<0||ch>=first.channels)throw Error('PCRD dye assignment has an invalid optical channel.');
          rows.push({sample:sample||`Well_${pos+1}`,target:target||`CHANNEL_${ch+1}`,role:sampleRole,pos,channel:ch,dye,replicate,
            cycles:reads.map(a=>a.cycle),curve:reads.map(a=>a.wellData[(ch*a.rows*a.cols+pos)*4])});
        };
        if(run.pcrd?.layout.length){
          for(const well of raw.layout.filter(w=>w.loaded)){
            const sampleRole={wcntc:1,wcnrt:4,wcpostivecontrol:3,wcpositivecontrol:3,wcnegativecontrol:2}[well.role.toLowerCase()]||0;
            addTrace(well.position,well.channelPosition,well.sample,well.target||well.dye,sampleRole,well.dye,well.replicate);
          }
        }else{
          if(nr*nc*first.channels>1024)throw Error('More than 1024 measurements; select a smaller panel in the full reader.');
          for(let ch=0;ch<first.channels;ch++)for(let pos=0;pos<nr*nc;pos++)addTrace(pos,ch,'','',0);
        }
      }else{
        rows=(run.wells||[]).filter(w=>w.kind==='quant').map(w=>({...w,target:w.target||w.targetName,role:role(w.instrRole||w.role)}));
        if(!rows.length && run.isTemplate && run.eds?.plate){
          for(const well of run.eds.plate.wells){
            for(const task of well.tasks||[]){
              if(task.target)rows.push({pos:well.i,sample:well.sample,target:task.target,
                channel:task.reporter,role:role(task.task),cycles:[],curve:[]});
            }
          }
        }
        if(!rows.length)for(const v of Object.values(run.allCurves||{})){
          const plateWell=run.plate?.[v.pos];
          const channel=plateWell?.channels?.[v.channel];
          const filter=run.protocol?.channels?.filter(c=>c.active)[v.channel];
          const filterComb=source.kind==='ixo'&&filter?.ex&&filter?.em?filter.ex+'-'+filter.em:'';
          rows.push({...v,filterComb,sample:plateWell?.name||`Well_${Number(v.pos)+1}`,
            target:channel?.targetName||`CHANNEL_${Number(v.channel)+1}`,targetType:channel?.targetType,role:0});
        }
      }
      if(!rows.length||rows.length>1024)throw Error('No supported measurements, or more than 1024 measurements.');
      const seen=new Set(),types=new Map();
      const lines=['MISSY-THERAPY-DATA-5',clean(run.isTemplate?"eds-template":source.kind,24),sha,clean(name,160),'0 0 0',''];let max=0;
      for(const w of rows){
        const target=exactTargetId(w.target||'UNMAPPED');
        const type=w.rdml?.targetRole??(w.targetType==='dtTarget'?'toi':w.targetType==='dtReference'?'ref':'');
        if(types.has(target)&&types.get(target)!==type)throw Error('Conflicting roles for target '+target);
        types.set(target,type);
        const sample=clean(w.sample||`Well_${Number(w.pos)+1}`,64);
        const key=`${w.pos}|${target}|${w.channel}`;if(seen.has(key))throw Error('Multiple analyses for one well/target; select one analysis explicitly in MISSY.');seen.add(key);
        if(w.IsIncluded==='false'||w.IsIncluded===false||w.rdml?.excl)throw Error('Source contains excluded measurements; review exclusions in the full MISSY reader.');
        const adp=w.rdml?.amplification;
        const y=adp?.length?adp.map(a=>a[1]):(w.curve||[]),x=adp?.length?adp.map(a=>a[0]):(w.cycles||y.map((_,i)=>i+1));
        if(y.length>120||x.length!==y.length)throw Error('Cycle limit (120) or inconsistent coordinate arrays.');
        for(let i=0;i<y.length;i++)if(!Number.isFinite(y[i])||!Number.isInteger(x[i])||x[i]<1||x[i]>120||(i&&x[i]<=x[i-1]))throw Error('Invalid fluorescence or noninteger/nonincreasing cycle coordinates.');
        max=Math.max(max,...x);const cp=Number(w.Cp)||0;
        const well=Number.isInteger(w.pos)&&w.pos>=0?w.pos+1:0;
        const rep=Number(w.replicate);
        const replicate=Number.isInteger(rep)&&rep>0&&rep<=10000?rep:0;
        lines.push(sample,target,type,`${well} ${replicate}`,normalizedChannel(w,source.kind),`${w.role||0} ${Number(w.pos)||0} 1 ${y.length} ${cp>0&&cp<=120?cp:0}`,x.join(' '),y.join(' '));
      }
      // Imported runs remain unconfirmed until the operator confirms the mapped assay.
      lines[5]=`0 0 1 ${rows.length} ${max}`;records.push(lines.join('\n')+'\n');
      telemetry.push(await sourceTelemetry(run,source,sha));
    }
    return {records,telemetry,originals:records.map(()=>new Uint8Array(ab))};
  }
  addEventListener('message',async e=>{
    if(e.source!==parent||e.data?.channel!=='missy-therapy-import')return;
    const {id,name,bytes}=e.data;
    window.MissyInteractivePassword=e.data.interactive===true;
    try{if(bytes.byteLength>67108864)throw Error('Source limit is 64 MiB.');const result=await decode(name,bytes);parent.postMessage({channel:'missy-therapy-import',id,result},'*');}
    catch(err){parent.postMessage({channel:'missy-therapy-import',id,error:String(err.message||err)},'*');}
    finally{window.MissyInteractivePassword=false;}
  });
  window.MissyTherapyDecode=decode;
  parent.postMessage({channel:'missy-therapy-reader-ready'},'*');
})();
