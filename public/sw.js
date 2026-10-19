const CACHE_NAME = 'bakewise-v7'; // Bump version
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.svg',
  '/robots.txt'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Skip dev server/HMR/Vite requests
  if (
    url.hostname === 'localhost' || 
    url.hostname === '127.0.0.1' ||
    url.pathname.includes('@vite') ||
    url.pathname.includes('node_modules') ||
    url.search.includes('v=') ||
    url.search.includes('token=')
  ) {
    return;
  }

  // Bypass cache completely for Supabase & sales-history dynamic/API requests
  if (
    url.hostname.includes('supabase.co') || 
    url.pathname.includes('sales-history') || 
    url.href.includes('sales-history')
  ) {
    event.respondWith(
      fetch(event.request).catch(() => {
        // If navigation to sales-history fails while offline, serve cached SPA shell
        if (event.request.mode === 'navigate') {
          return caches.match('/index.html');
        }
        return new Response('Offline / Network error', { status: 503, statusText: 'Service Unavailable' });
      })
    );
    return;
  }

  // NETWORK FIRST for index.html and root to prevent caching old bundle links
  if (event.request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      fetch(event.request).then((response) => {
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return response;
      }).catch(() => {
        return caches.match(event.request).then(res => res || caches.match('/index.html'));
      })
    );
    return;
  }

  // CACHE FIRST for other assets
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;

      if (event.request.url.includes('sales-history') || event.request.url.includes('supabase.co')) {
        return fetch(event.request);
      }

      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }

        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return response;
      }).catch((err) => {
        console.warn('Fetch failed:', err);
        if (event.request.mode === 'navigate') {
          return caches.match('/index.html');
        }
        return new Response('Offline / Network error', { status: 503, statusText: 'Service Unavailable' });
      });
    })
  );
});
