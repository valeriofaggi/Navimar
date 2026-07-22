/* Rotta — service worker: mette in cache il guscio dell'app per l'avvio offline.
   Le TILE della mappa NON stanno qui: sono in IndexedDB (vedi index.html). */
const SHELL = 'rotta-shell-v3';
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
  const url = e.request.url;
  // Le tile mappa passano dalla rete/IndexedDB, non dal SW.
  if (url.includes('/tiles.openseamap.org/') || url.includes('tile.openstreetmap.org')) return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).catch(() =>
      caches.match('./index.html')
    ))
  );
});
