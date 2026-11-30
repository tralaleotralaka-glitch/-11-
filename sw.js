/* Aura service worker — offline shell, network-first with cache fallback. */
const CACHE = 'aura-shell-v1';

const FONTS = [
  'cyrillic-300', 'cyrillic-400', 'cyrillic-500', 'cyrillic-600', 'cyrillic-700', 'cyrillic-800',
  'latin-300', 'latin-400', 'latin-500', 'latin-600', 'latin-700', 'latin-800'
].map((name) => `./assets/fonts/manrope-${name}-normal.woff2`);

const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/main.css',
  './js/app.js',
  './js/home.js',
  './js/drawer.js',
  './js/feed.js',
  './js/search.js',
  './js/panels.js',
  './js/ui.js',
  './js/store.js',
  './js/data.js',
  './js/icons.js',
  './assets/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/wallpapers/aurora.jpg',
  './assets/wallpapers/dusk.jpg',
  './assets/wallpapers/paper.jpg',
  ...FONTS
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(SHELL.map((url) => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    try {
      const fresh = await fetch(request);
      if (fresh && fresh.ok) {
        const cache = await caches.open(CACHE);
        cache.put(request, fresh.clone());
      }
      return fresh;
    } catch {
      const cached = await caches.match(request, { ignoreSearch: request.mode === 'navigate' });
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const shell = await caches.match('./index.html');
        if (shell) return shell;
        return new Response('Аура работает офлайн после первого запуска.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
