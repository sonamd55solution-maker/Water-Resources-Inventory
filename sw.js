// Water Resources Inventory: keeps the app on the phone so it opens without internet
const APP = 'wri-app';
const EXTRA = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'favicon.ico'];
const good = r => r && r.ok && !r.redirected;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(APP).then(async c => {
    await c.add(new Request('./', { cache: 'reload' }));          // the app itself must be saved
    await Promise.all(EXTRA.map(u => c.add(u).catch(() => {})));  // icons are optional
  }));
});

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('wri2027')).map(n => caches.delete(n)))).then(() => clients.claim())
));

self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  e.respondWith(caches.open(APP).then(async c => {
    let hit = await c.match(q, { ignoreSearch: true });
    if (!hit && q.mode === 'navigate') hit = await c.match('./');
    // open from the phone at once, and refresh the saved copy when there is signal
    const net = fetch(q.url, { cache: 'no-cache' }).then(r => { if (good(r)) c.put(q.mode === 'navigate' ? './' : q, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
