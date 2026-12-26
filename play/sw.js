// Always asks for the newest game first, and keeps a copy so it still opens without a connection.
const KEEP = 'crosstown-play', FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(KEEP).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(async r => { if (r.ok) { const c = await caches.open(KEEP); await c.put(e.request, r.clone()); } return r; });
  const kept = () => caches.open(KEEP).then(c => c.match(e.request, { ignoreSearch: true }));
  const slow = new Promise(r => setTimeout(r, 4000)).then(kept); // a weak signal should not mean a blank screen
  e.respondWith(Promise.race([fresh, slow.then(r => r || fresh)]).catch(() => kept().then(r => r || Response.error())));
  e.waitUntil(fresh.catch(() => {}));
});
