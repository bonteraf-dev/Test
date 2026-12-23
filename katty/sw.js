// Offline spelen: eerst het netwerk (zodat updates meteen werken), anders de bewaarde versie.
const CACHE = 'katty-1';
const FILES = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'fonts/bagel-fat-one.woff2', 'fonts/figtree.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', ...['main', 'ui', 'save', 'sim', 'stage', 'art', 'audio', 'daken', 'garments', 'rng'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('katty-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
