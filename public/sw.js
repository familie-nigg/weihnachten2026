// Service Worker: App-Shell offline verfügbar. Medien (/media) und API werden nie zwischengespeichert.
const V = 'xmas26-v47';
const SHELL = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'story.json', 'icons/icon.svg', 'icons/icon-192.png',
  'js/app.js', 'js/net.js', 'js/engine.js', 'js/defaults.js', 'js/fx.js', 'js/audio.js', 'js/qr.js', 'js/ui.js', 'js/tv.js', 'js/host.js', 'js/phone.js', 'js/content.js', 'js/game.js', 'js/escape.js', 'js/tv-game.js', 'js/tv-escape.js', 'js/tv-extra.js', 'js/cert.js', 'js/relay.js', 'js/filmload.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.includes('/api/') || u.pathname.includes('/media/')) return;
  // Netzwerk zuerst (immer aktuell), Cache als Rückfall ohne Verbindung
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok && u.origin === location.origin) { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request).then((m) => m || caches.match('index.html'))));
});
