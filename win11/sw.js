/* Offline shell for Win11 Launcher. Everything is same-origin and versioned. */
const VERSION = 'win11-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/main.css',
  './js/app.js',
  './js/icons.js',
  './js/data.js',
  './js/store.js',
  './js/ui.js',
  './js/windows.js',
  './js/desktop.js',
  './js/taskbar.js',
  './js/start.js',
  './js/search.js',
  './js/panels.js',
  './js/apps/files.js',
  './js/apps/settings.js',
  './js/apps/notes.js',
  './js/apps/media.js',
  './js/apps/tools.js',
  './assets/favicon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/fonts/manrope-cyrillic-400-normal.woff2',
  './assets/fonts/manrope-cyrillic-600-normal.woff2',
  './assets/fonts/manrope-cyrillic-700-normal.woff2',
  './assets/fonts/manrope-latin-400-normal.woff2',
  './assets/fonts/manrope-latin-600-normal.woff2',
  './assets/fonts/manrope-latin-700-normal.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  const code = /\.(?:js|css|html|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/win11/');
  if (code) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      const copy = response.clone();
      caches.open(VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
      return response;
    }))
  );
});
