// ====================================================================
// HomeVet - Service Worker PWA (sw.js)
// Soporte offline y caché de recursos estáticos para Cliente y Admin
// ====================================================================

const CACHE_NAME = 'homevet-cache-v2.0.0';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './admin.html',
  './styles.css',
  './app.js',
  './admin.js',
  './db.js',
  './manifest.json',
  './manifest-admin.json',
  './assets/logo.png',
  './assets/hero_pets.jpg',
  './assets/pet-dog.png',
  './assets/pet-cat.png',
  './assets/pet-both.png'
];

// Instalación del Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch((err) => {
        console.warn('[Service Worker] Error parcial al cachear archivos iniciales:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// Activación y limpieza de cachés antiguas
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME && name.startsWith('homevet-cache-')) {
            return caches.delete(name);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Estrategia Network First con fallback a Caché
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) {
    return;
  }

  if (event.request.url.includes('wa.me') || event.request.url.includes('google.com/maps')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cachedResponse = await caches.match(event.request);
        if (cachedResponse) {
          return cachedResponse;
        }

        if (event.request.mode === 'navigate') {
          const targetFallback = event.request.url.includes('admin.html')
            ? './admin.html'
            : './index.html';
          const fallback = await caches.match(targetFallback);
          if (fallback) return fallback;
        }

        return new Response(
          'Sin conexión a internet. La aplicación HomeVet está disponible en modo offline con datos previamente sincronizados.',
          {
            status: 503,
            statusText: 'Service Unavailable',
            headers: new Headers({ 'Content-Type': 'text/plain; charset=utf-8' })
          }
        );
      })
  );
});
