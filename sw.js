const CACHE_VERSION = 'v3.2.2';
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

  const url = new URL(event.request.url);
  // No tocar terceros (gstatic/firebase/fonts) ni videos/rangos: evitan errores 206 y cache inflado.
  if (url.origin !== self.location.origin) return;
  if (event.request.headers.has('range') || url.pathname.startsWith('/videos/')) return;

  if (event.request.mode === 'navigate') {
    const isOutput = url.pathname === '/output' || url.pathname.startsWith('/obs/') || url.searchParams.get('mode') === 'output';
    // Output/OBS: nunca cachear la navegación (evita HTML viejo en Streamlabs y problemas de transparencia).
    if (isOutput) {
      event.respondWith(fetch(event.request, { cache: 'no-store' }).catch(() => caches.match('/index.html')));
      return;
    }
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);
          return cached || caches.match('/index.html');
        })
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});