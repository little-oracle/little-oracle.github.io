/* Only the app's own static files are cached, never songs or external requests. */
const CACHE_PREFIX = 'na-vsyakiy-sluchay-2027-';
const CACHE_NAME = CACHE_PREFIX + '7d96773cdb5c6edd';
const ASSETS = [
  './index.html', './pwa.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  ...["./music/style.css","./music/index.html","./music/01.html","./music/02.html","./music/03.html","./music/04.html","./music/05.html","./music/06.html","./music/07.html","./music/08.html","./music/09.html","./music/10.html","./music/11.html","./music/12.html","./music/13.html","./music/14.html","./music/15.html","./music/16.html","./music/17.html","./music/18.html","./music/19.html","./music/20.html","./music/21.html","./music/22.html","./music/23.html","./music/24.html"]
];
const scope = self.registration.scope;
const shell = new URL('./index.html', scope).href;
const musicIndex = new URL('./music/index.html', scope).href;
const musicDir = new URL('./music/', scope).href;
const known = new Set(ASSETS.map((asset) => new URL(asset, scope).href));

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(ASSETS.map((asset) => new Request(new URL(asset, scope), {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const key = url.origin + url.pathname;
  const cachedKey = key === scope ? shell : key === musicDir ? musicIndex : key;
  if (request.mode === 'navigate' && known.has(cachedKey)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) return response;
      } catch { /* Offline: use the installed app shell. */ }
      return (await (await caches.open(CACHE_NAME)).match(cachedKey)) || Response.error();
    })());
  } else if (known.has(key)) {
    event.respondWith((async () => (await (await caches.open(CACHE_NAME)).match(key)) || fetch(request))());
  }
});
