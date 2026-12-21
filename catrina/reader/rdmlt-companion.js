/* SPDX-License-Identifier: GPL-3.0-only */
// Check the manifest before applying archived rules or exposing telemetry for QC.
async function verifyCatrinaCompanion(members) {
  const files=new Map();
  for(const member of members){
    const path=member.path || member.name;
    if(files.has(path))throw Error('Duplicate archive member: '+path);
    files.set(path,member.bytes);
  }
  const bytes=files.get('rdmlt_data.xml');
  if(!bytes){
    if(files.has('analysis/sample-roles.sop.json')||files.has('telemetry/source-sensors.tsv'))
      throw Error('Run SOP or telemetry is missing its RDMLt companion manifest.');
    return; // Earlier CATRINA packages carried only rdmlt.xml.
  }
  const ns='urn:rdmlt:1';
  const doc=new DOMParser().parseFromString(new TextDecoder().decode(bytes),'application/xml');
  const root=doc.documentElement;
  if(doc.querySelector('parsererror')||root.namespaceURI!==ns||root.localName!=='rdmlt')
    throw Error('Invalid RDMLt companion XML.');
  const declared=new Set(),ids=new Set(),checks=[];
  for(const node of Array.from(root.children).filter(n=>n.namespaceURI===ns&&n.localName==='file')){
    const field=key=>Array.from(node.children).find(n=>n.namespaceURI===ns&&n.localName===key)?.textContent.trim();
    const id=node.getAttribute('id'),path=field('filename'),payload=files.get(path);
    if(!id||ids.has(id)||!payload||declared.has(path))throw Error('Ambiguous or missing RDMLt file entry: '+path);
    if(String(payload.byteLength)!==field('byteCount'))throw Error('RDMLt byte count mismatch: '+path);
    checks.push({path,payload,expected:field('sha256')?.toLowerCase()});
    declared.add(path);ids.add(id);
  }
  for(let begin=0;begin<checks.length;){
    let end=begin+1,size=checks[begin].payload.byteLength;
    while(end<checks.length && end-begin<16 && size+checks[end].payload.byteLength<=8*1024*1024)
      size+=checks[end++].payload.byteLength;
    await Promise.all(checks.slice(begin,end).map(async ({path,payload,expected})=>{
      const digest=await crypto.subtle.digest('SHA-256',payload);
      const hex=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
      if(hex!==expected)throw Error('RDMLt SHA-256 mismatch: '+path);
    }));
    begin=end;
  }
  for(const path of ['rdml_data.xml','normalized.txt','therapy-profile.json','optical-controls.csv',
                      'analysis/sample-roles.sop.json','telemetry/source-sensors.tsv','source/original.bin','source/run-input.json','analysis/sop.json','analysis/missy.sop.json']){
    if(files.has(path)&&!declared.has(path))throw Error('RDMLt manifest omits '+path);
  }
}
