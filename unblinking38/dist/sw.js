// Network first, cache as a fallback, so the game still opens offline after one visit. Each version keeps its own copy and throws the older ones away.
const C = 'unblinking-2.12.1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('unblinking') && n !== C).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return; e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.status === 200) { const c = r.clone(); caches.open(C).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.open(C).then(k => k.match(e.request)).then(r => r || Response.error()))); });
