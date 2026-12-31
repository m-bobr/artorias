/* Artorias PWA Service Worker — Offline-First App Shell */
const CACHE_NAME = 'artorias-pwa-v1.3.0';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './pwa.js',
  './vendor/tailwindcss.min.js',
  './css/tokens.css',
  './css/layout.css',
  './css/components.css',
  './js/app.js',
  './js/data/foods.js',
  './js/core/constants.js',
  './js/core/icons.js',
  './js/core/clinical.js',
  './js/core/storage.js',
  './js/core/state.js',
  './js/core/i18n.js',
  './js/core/analytics.js',
  './js/core/food-api.js',
  './js/components/charts.js',
  './js/components/header.js',
  './js/components/dock.js',
  './js/components/timeline.js',
  './js/components/forms.js',
  './js/components/v2-characters.js',
  './js/components/v32-physics.js',
  './js/components/modals.js',
  './js/views/dashboard.js',
  './js/views/day.js',
  './js/views/calendar.js',
  './js/views/analytics.js',
  './js/views/profile.js',
  './js/views/settings.js',
  './js/views/advanced-settings.js',
  './js/views/achievements.js',
  './js/actions/controller.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        APP_SHELL.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // External APIs (e.g. Open Food Facts): network-only with clean offline fallback
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(request).catch(() => new Response(JSON.stringify({ offline: true, products: [] }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }))
    );
    return;
  }

  // Navigation requests: network-first, fall back to cached app shell when offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-cache' }))
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Code & manifest assets: network-first so updates appear immediately while staying offline-safe
  const isCodeAsset = /\.(html|js|mjs|css|webmanifest)$/i.test(url.pathname) &&
    !url.pathname.includes('/vendor/');
  if (isCodeAsset) {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-cache' }))
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(request, { ignoreSearch: true }))
    );
    return;
  }

  // Binary/static assets (icons, vendor libs): cache-first, populate on miss
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, copy));
        }
        return res;
      });
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
