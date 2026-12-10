const CACHE = 'el-sheikh-v13';
const SHELL = ['/', '/styles.css?v=13', '/app.js?v=13', '/sheikh-256.webp'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/')) return; // orders and auth always go to the network

  const isDoc = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (isDoc) {
    // network first: never serve a stale build while the server is awake
    e.respondWith((async () => {
      try {
        const fresh = await Promise.race([
          fetch(req),
          new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 4000))
        ]);
        const c = await caches.open(CACHE);
        c.put('/', fresh.clone());
        return fresh;
      } catch (err) {
        const hit = await caches.match('/');
        return hit || new Response('<h1>EL SHEIKH</h1><p>مش متصل</p>', { headers: { 'content-type': 'text/html; charset=utf-8' }, status: 200 });
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) {
      fetch(req).then((r) => { if (r.ok) caches.open(CACHE).then((c) => c.put(req, r)); }).catch(() => {});
      return hit;
    }
    try {
      const r = await fetch(req);
      if (r.ok) { const c = await caches.open(CACHE); c.put(req, r.clone()); }
      return r;
    } catch (err) {
      return new Response('', { status: 504 });
    }
  })());
});
