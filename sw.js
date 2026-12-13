const CACHE_VERSION = 'v3.2.0';
const CACHE_NAME = `futbol-broadcast-${CACHE_VERSION}`;
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/control',
  '/output',
  '/firebase-config.js',
  '/manifest.json',
  '/css/base.css',
  '/css/animations.css',
  '/css/themes.css',
  '/js/state.js',
  '/js/clock.js',
  '/js/image-compressor.js',
  '/js/render-scorebug.js',
  '/js/render-pitch.js',
  '/js/video-engine.js',
  '/js/app.js',
  '/logos/el-lente-del-futbol.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url)))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});