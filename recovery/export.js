/* Check each file before handing a self-contained backup to the browser.
   Folder export streams. ZIP export requires space for one uncompressed archive. */
import {shell} from './install.js';
const scope = new URL('../',import.meta.url);
const CACHE = 'missy-site-v162-p10l:' + scope.pathname;
async function verified(){
  const meta=await caches.open('missy-control-v162-p10l:'+scope.pathname);
  const rescue=await caches.open('missy-rescue-v162-p10l:'+scope.pathname);
  const commit=new URL('recovery/manifest.json',scope);
  const marker=await meta.match(commit)||await rescue.match(commit);
  if(!marker)throw Error('Finish installation before export.');
  const man=await marker.clone().json(),cache=await caches.open(CACHE);
  const keys=[...new Set([...man.profiles[marker.headers.get('X-Missy-Profile')],...shell,'recovery/manifest.json'])];
  async function read(rel){
    if(rel==='recovery/manifest.json')return marker;
    const url=new URL(rel,scope);
    const r=await cache.match(url) || (shell.includes(rel) && (await meta.match(url)||await rescue.match(url)));
    if(!r)throw Error('Missing '+rel+'. Run Repair before export.');
    const buf=await r.arrayBuffer();
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),v=>v.toString(16).padStart(2,'0')).join('');
    if(hash!==man.files[rel][2])throw Error('Damaged '+rel+'. Run Repair before export.');
    return new Response(buf,{headers:{'Content-Length':String(buf.byteLength)}});
  }
  return {keys,read};
}

export const canFolder = () => typeof window.showDirectoryPicker === 'function';

export async function toFolder(onProgress) {
  const root = await window.showDirectoryPicker({ mode: 'readwrite' });
  const {keys,read} = await verified();
  let done = 0, bytes = 0;
  for (const rel of keys) {
    const res=await read(rel);
    const parts = rel.split('/');
    let dir = root;
    for (const seg of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(seg, { create: true });
    const fh = await dir.getFileHandle(parts.at(-1), { create: true });
    const w = await fh.createWritable();
    await res.body.pipeTo(w);                 // streamed: never buffered whole
    const len = +res.headers.get('Content-Length') || 0;
    bytes += len; done++;
    onProgress && onProgress({ done, total: keys.length, bytes, file: rel });
  }
  return { files: done, bytes };
}

export async function toZip(onProgress) {
  const {createWriter}=await import('./zip-stream.js');
  const {keys,read}=await verified();
  let done = 0, bytes = 0;
  const zip = createWriter({
    async pull(ctrl) {
      if (done >= keys.length) return ctrl.close();
      const rel=keys[done],res=await read(rel);
      ctrl.enqueue({ name: rel, stream: () => res.body });
      bytes += +res.headers.get('Content-Length') || 0;
      done++;
      onProgress && onProgress({ done, total: keys.length, bytes, file: rel });
    }
  });
  // The earlier helper expected a separate download service worker. This
  // works offline on the same origin and never offers a partially checked ZIP.
  const blob=await new Response(zip,{headers:{'Content-Type':'application/zip'}}).blob();
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download='MISSY-offline.zip';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),120000);
  return {files:done,bytes};
}
