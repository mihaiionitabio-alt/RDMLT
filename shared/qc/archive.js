/* SPDX-License-Identifier: GPL-3.0-only. Stored ZIP writer from MISSY. */
const bytesFrom=v=>v instanceof Uint8Array?v:new TextEncoder().encode(v);
const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(bytes){bytes=bytesFrom(bytes);let c=0xffffffff;for(const b of bytes)c=CRC_TABLE[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function dosStamp(date){
  const t=((date.getHours()&31)<<11)|((date.getMinutes()&63)<<5)|((date.getSeconds()/2)&31);
  const d=(((date.getFullYear()-1980)&127)<<9)|(((date.getMonth()+1)&15)<<5)|(date.getDate()&31);
  return {t,d};
}
function makeStoredZip(entries){
  return assembleZip(entries.map(({name,data})=>({name,data})));
}
// Compress long tabular exports when native raw DEFLATE is available.
// Other callers still get the byte-for-byte stored format.
async function makeAnalysisZip(entries){
  try { new CompressionStream('deflate-raw'); }
  catch { return makeStoredZip(entries); }
  const packed=[];
  for(const entry of entries){
    const data=bytesFrom(entry.data);
    if(data.length<4096||entry.name.endsWith('.png')){packed.push(entry);continue;}
    const stream=new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
    packed.push(bytes.length<data.length ? {name:entry.name,data:bytes,originalSize:data.length,crc:crc32(data)} : entry);
  }
  return assembleZip(packed);
}
function assembleZip(entries){
  if(entries.length>=65535)throw Error('Too many files for a ZIP. Export fewer runs.');
  const enc=new TextEncoder(),now=dosStamp(new Date()),locals=[],central=[];let offset=0;
  for(const e of entries){
    const nameBytes=enc.encode(e.name),data=bytesFrom(e.data),crc=e.crc??crc32(data);
    const method=e.originalSize==null?0:8,size=e.originalSize??data.length;
    if(offset+data.length+nameBytes.length+30>=0xffffffff||size>=0xffffffff)throw Error('ZIP size limit reached. Export fewer runs.');
    const lh=new Uint8Array(30+nameBytes.length),dv=new DataView(lh.buffer);
    dv.setUint32(0,0x04034b50,true);dv.setUint16(4,20,true);dv.setUint16(6,0x0800,true);dv.setUint16(8,method,true);
    dv.setUint16(10,now.t,true);dv.setUint16(12,now.d,true);dv.setUint32(14,crc,true);
    dv.setUint32(18,data.length,true);dv.setUint32(22,size,true);
    dv.setUint16(26,nameBytes.length,true);dv.setUint16(28,0,true);lh.set(nameBytes,30);
    locals.push(lh,data);
    const ch=new Uint8Array(46+nameBytes.length),cv=new DataView(ch.buffer);
    cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,method,true);
    cv.setUint16(12,now.t,true);cv.setUint16(14,now.d,true);cv.setUint32(16,crc,true);
    cv.setUint32(20,data.length,true);cv.setUint32(24,size,true);
    cv.setUint16(28,nameBytes.length,true);cv.setUint32(42,offset,true);ch.set(nameBytes,46);
    central.push(ch);
    offset+=lh.length+data.length;
  }
  const centralSize=central.reduce((a,c)=>a+c.length,0);
  const eocd=new Uint8Array(22),ev=new DataView(eocd.buffer);
  ev.setUint32(0,0x06054b50,true);ev.setUint16(8,entries.length,true);ev.setUint16(10,entries.length,true);
  ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);
  const parts=[...locals,...central,eocd],total=parts.reduce((a,p)=>a+p.length,0),out=new Uint8Array(total);
  let p=0;for(const part of parts){out.set(part,p);p+=part.length;}
  return out;
}
async function openArchive(bytes){
  const u=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
  if(u.length<22||u.length>128*1024*1024)throw Error('Unsupported archive size.');
  const d=new DataView(u.buffer,u.byteOffset,u.byteLength),u16=n=>d.getUint16(n,true),u32=n=>d.getUint32(n,true);
  let e=u.length-22;
  while(e>=Math.max(0,u.length-65557)&&(u32(e)!==0x06054b50||e+22+u16(e+20)!==u.length))e--;
  if(e<Math.max(0,u.length-65557)||u16(e+4)||u16(e+6)||u16(e+8)!==u16(e+10))throw Error('Invalid ZIP directory.');
  const count=u16(e+10),members=new Map();let at=u32(e+16),total=0;
  if(count>4096||at+u32(e+12)!==e)throw Error('Unsupported archive directory.');
  for(let i=0;i<count;i++){
    if(at+46>e||u32(at)!==0x02014b50)throw Error('Corrupt ZIP directory entry.');
    const n=u16(at+28),extra=u16(at+30),comment=u16(at+32),next=at+46+n+extra+comment;
    const name=new TextDecoder().decode(u.subarray(at+46,at+46+n)),size=u32(at+24),compressed=u32(at+20),local=u32(at+42),method=u16(at+10);
    if(next>e||members.has(name)||u16(at+8)&1||![0,8].includes(method)||local+30>e||u32(local)!==0x04034b50)throw Error('Unsupported or ambiguous ZIP member.');
    const localNameSize=u16(local+26),flags=u16(at+8);
    const offset=local+30+localNameSize+u16(local+28);
    if(u16(local+6)!==flags||u16(local+8)!==method||localNameSize!==n||
       !u.subarray(at+46,at+46+n).every((b,j)=>b===u[local+30+j]))
      throw Error('ZIP member headers disagree.');
    // Data descriptors (flag 3) allow placeholders in the local size and CRC fields.
    if(!(flags&8)&&(u32(local+14)!==u32(at+16)||u32(local+18)!==compressed||u32(local+22)!==size))
      throw Error('Inconsistent ZIP member size or checksum.');
    if(offset+compressed>u32(e+16)||(total+=size)>256*1024*1024||size>64*1024*1024)throw Error('Archive member exceeds its limits.');
    members.set(name,{size,compressed,offset,method,crc:u32(at+16)});at=next;
  }
  if(at!==e)throw Error('ZIP directory length does not match its entries.');
  async function get(name){
    const m=members.get(name);if(!m)return null;
    let data=u.subarray(m.offset,m.offset+m.compressed);
    if(m.method===8){
      const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const out=new Uint8Array(m.size);let used=0;
      for(;;){const {done,value}=await reader.read();if(done)break;if(used+value.length>m.size){await reader.cancel();throw Error('Inflated size mismatch.');}out.set(value,used);used+=value.length;}
      if(used!==m.size)throw Error('Truncated compressed member.');data=out;
    }
    if(data.length!==m.size||crc32(data)!==m.crc)throw Error('ZIP integrity check failed for '+name);
    return data;
  }
  return {members,get,text:async name=>{const b=await get(name);return b?new TextDecoder().decode(b):null;}};
}
const sha256=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
