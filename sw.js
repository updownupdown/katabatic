// Keeps a full copy on the phone, so the game opens with no signal.
// tools/build.mjs fills in VERSION and FILES for each release.
const VERSION = 'dev', FILES = [];
const CACHE = `katabatic-${VERSION}`;

self.addEventListener('install', e => {
  // Fetch every file fresh, as one set, so old and new code never mix.
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(async f => {
    const r = await fetch(`${f}?v=${VERSION}`, { cache: 'reload' });
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    await c.put(f, r);
  }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('katabatic-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const scope = new URL(self.registration.scope).pathname, path = u.pathname.slice(scope.length) || './';
  e.respondWith(caches.open(CACHE).then(c => c.match(path === 'index.html' ? './' : path)).then(r => r || fetch(e.request)));
});
