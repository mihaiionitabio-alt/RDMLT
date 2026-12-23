/* MISSY offline service worker. Lives at the site ROOT so its scope covers the
   whole site: a worker under /recovery/ could only ever control /recovery/.
   Once a copy is installed, the ordinary site URLs are served from it, so there
   is no folder to choose and nothing to "open" afterwards. */
const CACHE = 'missy-site-v162';

self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // ignore cache-busting query strings when matching the installed copy
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch (err) {
      // offline and not installed: say so in the page's own language
      if (req.mode === 'navigate') {
        return new Response(
          '<meta charset="utf-8"><body style="background:#05070c;color:#d8e2ec;'
          + 'font:16px system-ui;padding:3rem">'
          + '<h1>Offline</h1><p>This page is not in the installed copy.</p>'
          + '<p><a style="color:#cc8a1e" href="recovery/">Open install &amp; repair</a></p>',
          { headers: { 'Content-Type': 'text/html' } });
      }
      throw err;
    }
  })());
});

self.addEventListener('message', async e => {
  if (e.data === 'count') {
    const c = await caches.open(CACHE);
    e.source.postMessage({ installed: (await c.keys()).length });
  }
});
