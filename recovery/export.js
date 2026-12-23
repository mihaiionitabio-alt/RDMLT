/* Write the installed copy out as real files — for a USB stick, a backup, or a
   second machine. Nothing is held in memory: bytes go straight to disk.

   Preferred: File System Access API — a real folder, exactly the layout the site
   has, which is what "repair from USB" needs. Chrome and Edge.
   Fallback: StreamSaver streams a ZIP to the download folder, so even a 300 MB
   archive never has to sit in the heap (the failure the old ZIP button risked). */
const CACHE = 'missy-site-v162';

export const canFolder = () => typeof window.showDirectoryPicker === 'function';

export async function toFolder(onProgress) {
  const root = await window.showDirectoryPicker({ mode: 'readwrite' });
  const cache = await caches.open(CACHE);
  const keys = await cache.keys();
  let done = 0, bytes = 0;
  for (const req of keys) {
    const rel = decodeURIComponent(new URL(req.url).pathname)
      .replace(/^.*\/RDMLT\//, '').replace(/^\/+/, '');
    if (!rel || rel.endsWith('/')) continue;
    const parts = rel.split('/');
    let dir = root;
    for (const seg of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(seg, { create: true });
    const fh = await dir.getFileHandle(parts.at(-1), { create: true });
    const w = await fh.createWritable();
    const res = await cache.match(req);
    await res.body.pipeTo(w);                 // streamed: never buffered whole
    const len = +res.headers.get('Content-Length') || 0;
    bytes += len; done++;
    onProgress && onProgress({ done, total: keys.length, bytes, file: rel });
  }
  return { files: done, bytes };
}

export async function toZip(onProgress) {
  const streamSaver = (await import('./StreamSaver.js')).default;
  const { createWriter } = await import('./zip-stream.js');
  const cache = await caches.open(CACHE);
  const keys = await cache.keys();
  const fileStream = streamSaver.createWriteStream('MISSY-offline.zip');
  const writer = fileStream.getWriter();
  let done = 0, bytes = 0;
  const zip = createWriter({
    async pull(ctrl) {
      if (done >= keys.length) return ctrl.close();
      const req = keys[done];
      const rel = decodeURIComponent(new URL(req.url).pathname)
        .replace(/^.*\/RDMLT\//, '').replace(/^\/+/, '');
      const res = await cache.match(req);
      ctrl.enqueue({ name: rel, stream: () => res.body });
      bytes += +res.headers.get('Content-Length') || 0;
      done++;
      onProgress && onProgress({ done, total: keys.length, bytes, file: rel });
    }
  });
  const reader = zip.getReader();
  for (;;) {
    const { value, done: fin } = await reader.read();
    if (fin) break;
    await writer.write(value);                // straight to disk, heap stays flat
  }
  await writer.close();
  return { files: done, bytes };
}
