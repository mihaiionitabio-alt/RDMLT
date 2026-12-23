/* MISSY browser installer — no Python, no terminal, no extraction.
   Fetches and verifies the site into Cache Storage so it survives a closed
   browser, a reboot and a dropped link, and resumes at the point it stopped.

   Policy, and why:
     - files <= BIG are fetched whole, with gzip. Cheap to retry, 33% fewer bytes.
     - files >  BIG are fetched in RANGE chunks. A range request forces identity
       encoding, so it costs more bytes, but a drop at 90% of a 28 MB document
       would otherwise throw all of it away. Resumability wins on a slow link.
*/
export const BIG = 2 * 1024 * 1024;
export const CHUNK = 1024 * 1024;
const CACHE = 'missy-site-v162';
const PART  = 'missy-part-v162';

const sha256 = async buf => {
  const d = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

export class Installer extends EventTarget {
  constructor({ base = '../', manifest = 'manifest.json', profile = 'runtime', parallel = 2 } = {}) {
    super();
    Object.assign(this, { base, manifestUrl: manifest, profile, parallel });
    this.state = {
      phase: 'idle', filesDone: 0, filesTotal: 0, bytesDone: 0, bytesTotal: 0,
      rate: 0, etaSec: null, current: '', retries: 0, verified: 0, errors: 0, note: ''
    };
    this._stop = false; this._marks = [];
  }

  _emit(patch = {}) {
    Object.assign(this.state, patch);
    this.dispatchEvent(new CustomEvent('progress', { detail: { ...this.state } }));
  }

  // exponentially-weighted rate over the last ~20 s, so the figure reacts but does not jitter
  _mark(bytes) {
    const now = performance.now();
    this._marks.push([now, bytes]);
    while (this._marks.length > 2 && now - this._marks[0][0] > 20000) this._marks.shift();
    const span = (now - this._marks[0][0]) / 1000;
    if (span > 0.5) {
      const sum = this._marks.reduce((s, m) => s + m[1], 0) - this._marks[0][1];
      const rate = sum / span;
      const left = this.state.bytesTotal - this.state.bytesDone;
      this._emit({ rate, etaSec: rate > 0 ? Math.round(left / rate) : null });
    }
  }

  async _fetch(url, init, label) {
    let wait = 1000;
    for (let attempt = 0; attempt < 5; attempt++) {
      if (this._stop) throw new Error('paused');
      try {
        const r = await fetch(url, init);
        if (!r.ok && r.status !== 206) throw new Error('HTTP ' + r.status);
        return r;
      } catch (err) {
        if (attempt === 4) throw err;
        this._emit({ retries: this.state.retries + 1, note: `retry ${attempt + 1} · ${label}` });
        await sleep(wait); wait = Math.min(wait * 2, 20000);
      }
    }
  }

  async _whole(path, want) {
    const r = await this._fetch(this.base + path, { cache: 'no-store' }, path);
    const buf = await r.arrayBuffer();
    if (await sha256(buf) !== want) throw new Error('checksum mismatch');
    this._mark(buf.byteLength);
    return buf;
  }

  // Ranged, resumable. Partial bytes live in their own cache, so a reload keeps them.
  async _ranged(path, want, size) {
    const part = await caches.open(PART);
    const key = new Request(this.base + path + '#part');
    let have = new Uint8Array(0);
    const prev = await part.match(key);
    if (prev) have = new Uint8Array(await prev.arrayBuffer());
    if (have.byteLength > size) have = new Uint8Array(0);

    while (have.byteLength < size) {
      if (this._stop) throw new Error('paused');
      const from = have.byteLength, to = Math.min(from + CHUNK, size) - 1;
      this._emit({ note: `${path} · ${(from / 1048576).toFixed(1)}/${(size / 1048576).toFixed(1)} MB` });
      const r = await this._fetch(this.base + path,
        { headers: { Range: `bytes=${from}-${to}` }, cache: 'no-store' }, path);
      if (r.status !== 206) throw new Error('server ignored Range');
      const chunk = new Uint8Array(await r.arrayBuffer());
      const merged = new Uint8Array(from + chunk.byteLength);
      merged.set(have); merged.set(chunk, from);
      have = merged;
      this._mark(chunk.byteLength);
      this._emit({ bytesDone: this.state.bytesDone + chunk.byteLength });
      await part.put(key, new Response(have));          // survives reload / reboot
    }
    const buf = have.buffer;
    if (await sha256(buf) !== want) { await part.delete(key); throw new Error('checksum mismatch'); }
    await part.delete(key);
    return buf;
  }

  async start() {
    this._stop = false;
    this._emit({ phase: 'manifest', note: 'reading the file list' });
    const man = await (await this._fetch(this.manifestUrl, { cache: 'no-store' }, 'manifest')).json();
    const list = man.profiles[this.profile];
    const cache = await caches.open(CACHE);

    // what is already here? resume means never re-downloading these.
    let done = 0, bytesDone = 0, wire = 0;
    const todo = [];
    for (const p of list) {
      const [size, gz] = man.files[p];
      wire += gz;
      if (await cache.match(new Request(this.base + p))) { done++; bytesDone += gz; }
      else todo.push(p);
    }
    this._emit({
      phase: 'downloading', filesTotal: list.length, filesDone: done,
      bytesTotal: wire, bytesDone,
      note: done ? `resuming — ${done} of ${list.length} files already here` : 'starting'
    });

    const queue = todo.slice();
    const worker = async () => {
      while (queue.length && !this._stop) {
        const p = queue.shift();
        const [size, gz, want] = man.files[p];
        this._emit({ current: p });
        try {
          const buf = size > BIG ? await this._ranged(p, want, size) : await this._whole(p, want);
          await cache.put(new Request(this.base + p),
            new Response(buf, { headers: { 'Content-Length': String(size) } }));
          this._emit({
            filesDone: this.state.filesDone + 1, verified: this.state.verified + 1,
            bytesDone: size > BIG ? this.state.bytesDone : this.state.bytesDone + gz
          });
        } catch (err) {
          if (err.message === 'paused') { queue.unshift(p); return; }
          this._emit({ errors: this.state.errors + 1, note: `${p}: ${err.message}` });
          queue.push(p);                                  // try again after the rest
          if (this.state.errors > list.length) throw err;
        }
      }
    };
    await Promise.all(Array.from({ length: this.parallel }, worker));
    if (this._stop) { this._emit({ phase: 'paused', note: 'paused — progress is kept' }); return; }
    this._emit({ phase: 'done', current: '', note: 'installed and verified' });
  }

  pause() { this._stop = true; }

  async verify(onEach) {
    this._emit({ phase: 'verifying', note: 're-hashing every file' });
    const man = await (await fetch(this.manifestUrl, { cache: 'no-store' })).json();
    const cache = await caches.open(CACHE);
    let ok = 0, bad = [], missing = [];
    for (const p of man.profiles[this.profile]) {
      const hit = await cache.match(new Request(this.base + p));
      if (!hit) { missing.push(p); continue; }
      const h = await sha256(await hit.arrayBuffer());
      if (h === man.files[p][2]) ok++; else bad.push(p);
      onEach && onEach(ok + bad.length + missing.length);
    }
    this._emit({ phase: 'done', note: `verified ${ok} · damaged ${bad.length} · missing ${missing.length}` });
    return { ok, bad, missing };
  }

  async repair() {                                        // re-fetch only what failed
    const { bad, missing } = await this.verify();
    const cache = await caches.open(CACHE);
    for (const p of [...bad, ...missing]) await cache.delete(new Request(this.base + p));
    return this.start();
  }

  static async installed() {
    const c = await caches.open(CACHE);
    return (await c.keys()).length;
  }
  static async remove() {
    await caches.delete(CACHE); await caches.delete(PART);
  }
}
