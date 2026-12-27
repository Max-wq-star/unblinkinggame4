// Network first, cache as a fallback, so the game still opens offline after one visit.
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return; e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open('unblinking').then(k => k.put(e.request, c)); return r; }).catch(() => caches.match(e.request))); });
