/* Rotta — service worker v9
   HTML: rete per prima (aggiornamenti immediati), cache come riserva offline.
   Le TILE della mappa restano in IndexedDB, non passano di qui. */
const SHELL = 'rotta-shell-v14';
const SHELL_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(SHELL).then(c =>
      Promise.allSettled(SHELL_FILES.map(f => c.add(new Request(f, {mode:'cors'}))))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== SHELL).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request, url = req.url;

  // tile mappa: gestite da IndexedDB nell'app
  if (url.includes('/tiles.openseamap.org/') || url.includes('tile.openstreetmap.org')) return;

  const isHTML = req.mode === 'navigate' || url.endsWith('.html') || url.endsWith('/');

  if (isHTML) {
    // RETE PER PRIMA: così una nuova versione si vede subito
    e.respondWith(
      fetch(req).then(r => {
        const copy = r.clone();
        caches.open(SHELL).then(c => c.put('./index.html', copy)).catch(()=>{});
        return r;
      }).catch(() => caches.match('./index.html').then(h => h || caches.match('./')))
    );
    return;
  }

  // resto: cache per prima
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
