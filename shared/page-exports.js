/* SPDX-License-Identifier: GPL-3.0-only */
(()=>{
'use strict';
const data=new WeakMap();
const element=(name,text)=>{const e=document.createElement(name);if(text!=null)e.textContent=text;return e};
function action(label,fn){const b=element('button',label);b.type='button';b.onclick=fn;return b}
function visible(el){
 const r=el.getBoundingClientRect(),s=el.ownerDocument.defaultView.getComputedStyle(el);
 return r.width>0&&r.height>0&&s.visibility==='visible'&&!el.closest('[hidden]')&&s.opacity!=='0';
}
function items(scope){
 const found=[];
 function scan(parent){
  const modal=[...parent.querySelectorAll('dialog[open]')].filter(visible).at(-1);
  for(const el of (modal||parent).querySelectorAll('iframe,canvas,svg,img,table')){
   if(!visible(el))continue;
   if(el.localName==='iframe'){
    try{if(el.contentDocument)scan(el.contentDocument)}catch{}
    continue;
   }
   if(el.closest('.modebar,#js-plotly-tester,.plotly-notifier')||el.matches('svg.icon'))continue;
   if(el.localName==='svg'&&el.ownerSVGElement)continue;
   // Plotly paints the data, axes and annotations on separate sheets.
   if(el.matches('svg.main-svg')&&el!==el.parentElement.querySelector(':scope > svg.main-svg'))continue;
   if(el.closest('button,a[role=button],[aria-hidden=true]')&&el.clientWidth<64)continue;
   if(el.localName==='table'&&(!el.rows.length||el.getAttribute('role')==='presentation'))continue;
   found.push(el);
  }
 }
 scan(scope);return found;
}
function csv(rows){
 const field=v=>{
  let s=String(v??'');
  if(/^\s*[+=@-]/.test(s)&&!(s.trim()&&Number.isFinite(Number(s))))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
 };
 return '\ufeff'+rows.map(row=>row.map(field).join(',')).join('\r\n')+'\r\n';
}
function save(filename,blob){
 const a=element('a');a.download=filename;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function freeze(el,index,owner){
 const doc=el.ownerDocument,w=doc.defaultView,kind=el.localName;
 const policy=owner||doc;
 const pseudo=!!policy.getElementById('exp-pseudo')?.checked;
 if(owner&&(!owner.defaultView||owner.defaultView.document!==owner))throw Error('Source is no longer available');
 const mask=t=>pseudo?(policy.defaultView.missyExportMask?.(String(t))??'Masked'):String(t);
 const device=el.closest('[data-device-sn]')?.dataset.deviceSn;
 const title=mask((device?device+' · ':'')+(el.closest('.qc-trend-device')&&el.parentElement.querySelector('small,div')?.textContent?.trim().slice(0,72)||el.getAttribute('aria-label')||el.alt||el.querySelector('title,caption')?.textContent||el.closest('article,figure,section')?.querySelector('h2,h3,figcaption')?.textContent||doc.title||kind)).trim().slice(0,115);
 const prefix=String(index+1).padStart(3,'0')+'-'+(kind==='table'?'table':'figure');
 const rec={prefix,title,kind,pseudo};
 let rows=data.get(el)||w.missyExportRows?.(el);
 if(data.has(el)&&pseudo)rows=rows.map(row=>row.map(cell=>typeof cell==='string'?mask(cell):cell));
 if(kind==='table'&&!rows){
  rows=[...el.rows].filter(visible).map(r=>[...r.cells].filter(visible).map(c=>mask(c.innerText.trim())));
  rec.scope='Displayed table rows';
 }else if(rows)rec.scope='Source export';
 if(rows)rec.csv=typeof rows==='string'?rows:csv(rows);
 if(kind==='table')return rec;
 const r=el.getBoundingClientRect();
 const width=Math.max(1,Math.round(el.naturalWidth||el.width?.baseVal?.value||el.width||r.width)),height=Math.max(1,Math.round(el.naturalHeight||el.height?.baseVal?.value||el.height||r.height));
 rec.width=width;rec.height=height;
 if(!rec.csv){
   const labels=kind==='svg'?[...el.querySelectorAll('text')].map(t=>mask(t.textContent.trim())).filter(Boolean):[];
   rec.scope='Image metadata and displayed labels only';
   rec.csv=csv([['Figure','Type','Width px','Height px','Data'],[title,kind,width,height,rec.scope],...labels.map(t=>['Label',t,'','',''])]);
 }
 if(kind==='svg'){
   if(pseudo&&el.querySelector('image')){rec.problem='Embedded pixels cannot be masked safely.';return rec}
   const clone=el.cloneNode(true),orig=[el,...el.querySelectorAll('*')];
   if(el.matches('svg.main-svg')){
     for(const layer of el.parentElement.querySelectorAll(':scope > svg.main-svg')){
       if(layer===el||layer.querySelector('.hoverlayer'))continue;
       for(const child of layer.children){
         if(pseudo&&(child.matches('image')||child.querySelector('image'))){rec.problem='Embedded pixels cannot be masked safely.';return rec}
         clone.append(child.cloneNode(true));orig.push(child,...child.querySelectorAll('*'));
       }
     }
   }
   const copies=[clone,...clone.querySelectorAll('*')];
   for(let i=0;i<copies.length;i++){
    const c=copies[i],style=w.getComputedStyle(orig[i]);
    if(['script','foreignObject','metadata'].includes(c.localName)){c.remove();continue}
    for(const attr of [...c.attributes])if(/^on|^data-|^aria-/i.test(attr.name)||(/href$/i.test(attr.name)&&!attr.value.startsWith('#')&&!attr.value.startsWith('data:image/')))c.removeAttribute(attr.name);
    for(const k of ['font-family','font-size','font-weight','fill','stroke','stroke-width','text-anchor','dominant-baseline','opacity','color','stroke-dasharray','visibility']){
      const value=style.getPropertyValue(k);
      if(value&&!value.includes('://'))c.style.setProperty(k,value);
    }
    if(pseudo&&c.localName!=='style')for(const child of c.childNodes)if(child.nodeType===3&&child.textContent.trim())child.textContent=mask(child.textContent);
   }
   clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width',width);clone.setAttribute('height',height);
   rec.svg=new XMLSerializer().serializeToString(clone);rec.graphics='Vector';
 }else if(kind==='img'&&el.src.startsWith('data:image/svg+xml')){
   const pos=el.src.indexOf(',');
   rec.svg=el.src.slice(0,pos).includes('base64')?new TextDecoder().decode(Uint8Array.from(atob(el.src.slice(pos+1)),c=>c.charCodeAt(0))):decodeURIComponent(el.src.slice(pos+1));
   if(pseudo){
     const tree=new DOMParser().parseFromString(rec.svg,'image/svg+xml');
     if(tree.querySelector('parsererror,image,script,foreignObject')){delete rec.svg;rec.problem='This chart cannot be masked safely.';return rec}
     for(const c of tree.querySelectorAll('*')){
       for(const a of [...c.attributes])if(/^on|^data-|^aria-/i.test(a.name))c.removeAttribute(a.name);
       for(const t of c.childNodes)if(t.nodeType===3&&t.textContent.trim()&&c.localName!=='style')t.textContent=mask(t.textContent);
     }
     rec.svg=new XMLSerializer().serializeToString(tree.documentElement);
   }
   rec.graphics='Vector';
 }else{
   if(pseudo){rec.problem='Raster labels cannot be masked safely. Use the source chart export.';return rec}
   const canvas=element('canvas');canvas.width=width;canvas.height=height;
   if(kind==='img'&&(!el.complete||!el.naturalWidth))throw Error('Image is still loading');
   canvas.getContext('2d').drawImage(el,0,0,width,height);
   const uri=canvas.toDataURL('image/png');
   rec.svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><image width="'+width+'" height="'+height+'" href="'+uri+'"/></svg>';
   rec.graphics='Embedded PNG';
 }
 return rec;
}
async function file(rec,ext){
 if(ext==='csv')return new Blob([rec.csv],{type:'text/csv;charset=utf-8'});
 if(!rec.svg)throw Error(rec.problem||'No image available');
 const svg=new Blob([rec.svg],{type:'image/svg+xml;charset=utf-8'});
 if(ext==='svg')return svg;
 const url=URL.createObjectURL(svg);
 try{
  const img=new Image();img.src=url;await img.decode();
  const c=element('canvas');c.width=rec.width;c.height=rec.height;
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('PNG encoding failed')),'image/png'));
 }finally{URL.revokeObjectURL(url)}
}
const modal=element('dialog');modal.id='missy-downloads';modal.setAttribute('aria-label','Page downloads');
const style=element('style',[
'#missy-downloads{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(94vw,64em);height:fit-content;max-height:88dvh;overflow:auto;background:#140e19;color:#f5eef7;border:2px solid #d5a4ce;border-radius:1em;padding:1.2em;font:clamp(16px,1.15vw,30px)/1.4 system-ui}',
'#missy-downloads::backdrop{background:#050309cc}',
'#missy-downloads h2{color:#ffb477;margin:0 auto 0 0;font-size:1.4em}',
'#missy-downloads div{display:flex;align-items:center;gap:.45em;flex-wrap:wrap;padding:.75em 0;border-bottom:1px solid #755e79}',
'#missy-downloads strong{flex:1;min-width:9em;overflow-wrap:anywhere}',
'#missy-downloads button{font:inherit;color:#150d19;background:#d6aed4;border:0;border-radius:2em;padding:.35em .9em}',
'#missy-downloads .bulk{background:#8ee4dc;font-weight:650}',
'#missy-downloads small{display:block;color:#ccbdd6;font-weight:400}',
'#missy-downloads p{margin:.65em 0}',
'#missy-downloads [role=status]{color:#ffcb98}',
'#missy-downloads button:focus-visible{outline:3px solid white;outline-offset:2px}',
'#voice-actions #page-files{margin-inline:.3em;white-space:nowrap} @media(max-width:980px){#page-files{font-size:0!important;padding:.5rem!important}#page-files:after{content:"↓";font-size:18px}}'
].join('\n'));
document.head.append(style);document.body.append(modal);
modal.addEventListener('keydown',e=>e.stopPropagation());
modal.addEventListener('close',()=>modal.replaceChildren());
function open(scope=document,owner=null){
 if(modal.open)return;
 const records=items(scope).map((el,i)=>{
   try{return freeze(el,i,owner)}catch(err){return {prefix:String(i+1).padStart(3,'0'),title:'Unavailable figure or table',problem:err.message}}
 });
 const header=element('div'),status=element('p'),close=action('Close',()=>modal.close());
 status.setAttribute('role','status');
 const bulk=action('Download all images and tables',async()=>{
   bulk.disabled=true;const entries=[],manifest=[];
   try{
    for(const r of records){
     const {svg,csv,...info}=r;info.files=[];manifest.push(info);
     for(const ext of formats(r)){
      status.textContent='Preparing '+r.prefix+' · '+ext.toUpperCase();
      try{
       const b=await file(r,ext),name=r.prefix+'.'+ext;
       entries.push({name,data:new Uint8Array(await b.arrayBuffer())});info.files.push(name);
      }catch(e){info.problem=e.message}
     }
    }
    entries.push({name:'manifest.json',data:new TextEncoder().encode(JSON.stringify(manifest,null,2))});
    save('MISSY-page.zip',new Blob([makeStoredZip(entries)],{type:'application/zip'}));
    const failed=manifest.filter(x=>x.problem);
    status.textContent=(entries.length-1)+' files prepared. '+(failed.length?'Incomplete items · '+failed.map(x=>x.prefix+' '+x.problem).join(', '):'Manifest included.');
   }catch(e){status.textContent='Page archive unavailable · '+e.message}finally{bulk.disabled=false}
 });
 const formats=r=>[...(r.svg?['png','svg']:[]),...(r.csv?['csv']:[])];
 bulk.className='bulk';bulk.disabled=!records.some(r=>formats(r).length);
 header.append(element('h2','Page downloads'),bulk,close);
 modal.append(header,element('p',records.length?'Captured when this panel opened. CSV contents are listed under each item. Canvas graphics use a PNG inside the SVG.':'No visible figures or tables on this page.'),status);
 for(const r of records){
  const row=element('div'),label=element('strong',r.prefix+' · '+r.title);
  label.append(element('small',[r.scope,r.graphics,r.problem].filter(Boolean).join(' · ')));
  row.append(label);
  for(const ext of formats(r))row.append(action(ext.toUpperCase(),async()=>{
    try{save(r.prefix+'.'+ext,await file(r,ext));status.textContent=r.prefix+' · '+ext.toUpperCase()+' ready.'}
    catch(e){status.textContent=e.message}
  }));
  modal.append(row);
 }
 modal.showModal();close.focus();
}
window.MissyPageExports={open,bind(el,rows,head){if(rows.length)data.set(el,[head,...rows])}};
function mount(){
 const menu=document.getElementById('menu');
 if(!menu||document.getElementById('page-files'))return;
 const b=action('Downloads',()=>open());b.id='page-files';b.setAttribute('aria-label','Page downloads');b.title='Download images and tables';
 menu.before(b);
 const wheel=document.getElementById('wheel');
 const note=element('output');
 note.id='site-download-status';note.setAttribute('role','status');
 const button=action('↓',async()=>{
   button.disabled=true;
   try{
    note.textContent='Reading website manifest…';
    async function read(name){
     const path=name.split('/');
     if(path.some(x=>!x||x==='.'||x==='..'||x.includes('\\')))throw Error('Invalid site path');
     const r=await fetch(path.map(encodeURIComponent).join('/'),{cache:'no-store',mode:'same-origin',redirect:'error'});
     if(!r.ok)throw Error('Missing file · '+name);
     return new Uint8Array(await r.arrayBuffer());
    }
    const manifest='SHA256SUMS.json',raw=await read(manifest);
    const files=Object.entries(JSON.parse(new TextDecoder().decode(raw)));
    if(!files.some(([k])=>k==='console.html')||!files.some(([k])=>k==='Start-MISSY.py'))throw Error('Incomplete manifest');
    const entries=new Array(files.length);
    let next=0,done=0,failed=false;
    const worker=async()=>{
     while(!failed&&next<files.length){
      const i=next++,[name,expected]=files[i];
      try{
       const data=await read(name);
       const sum=await crypto.subtle.digest('SHA-256',data);
       const actual=Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,'0')).join('');
       if(actual!==expected)throw Error('Changed file · '+name);
       entries[i]={name,data};
       if(!failed)note.textContent='Verified '+(++done)+' of '+files.length+' website files';
      }catch(e){failed=true;throw e}
     }
    };
    await Promise.all(Array.from({length:5},worker));
    entries.push({name:manifest,data:raw});
    note.textContent='Preparing offline ZIP…';
    await new Promise(resolve=>setTimeout(resolve,60));
    save('MISSY-website-update162.zip',new Blob([makeStoredZip(entries)],{type:'application/zip'}));
    note.textContent='ZIP ready · Extract it and run Start-MISSY.py';
   }catch(e){note.textContent='Download stopped · '+e.message+' · Use the local server and retry.'}
   finally{button.disabled=false}
 });
 button.id='site-download';button.title='Download the complete offline website (ZIP)';
 button.setAttribute('aria-label',button.title);
 button.innerHTML='<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 style.textContent+='#wheel #site-download{display:grid;place-items:center;position:absolute;right:max(1vw,12px);bottom:max(1.6vh,12px);z-index:5;width:clamp(48px,3.8vw,82px);aspect-ratio:1;padding:0;border:2px solid #ffc09c;background:#ffb477;color:#170e19;border-radius:50%}#wheel #site-download svg{width:55%;height:55%;pointer-events:none}#site-download-status:not(:empty){position:absolute;bottom:calc(max(1.6vh,12px) + clamp(48px,3.8vw,82px) + 10px);right:max(1vw,12px);padding:.6em 1em;color:white;background:#211628;max-width:min(26em,85vw);overflow-wrap:anywhere;border-radius:.6em;z-index:6}#wheel #site-download:focus-visible{outline:3px solid #88eee7;outline-offset:4px}@media(max-width:740px){#wheel #tools{padding-right:60px}}';
 wheel.append(note,button);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();

