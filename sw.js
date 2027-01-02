const CACHE_NAME = 'haitang-shell-v15';
const CORE_ASSETS = ['/', '/index.html', '/styles.css', '/app.js', '/manifest.webmanifest', '/icon.svg', '/vendor/mammoth.browser.min.js', '/vendor/xlsx.full.min.js', '/vendor/pdf.min.mjs', '/vendor/pdf.worker.min.mjs'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;
  if (requestUrl.pathname === '/sw.js') return;
  requestUrl.search = '';
  const cacheRequest = new Request(requestUrl.href, { method: 'GET' });
  event.respondWith(caches.match(cacheRequest).then(cached => cached || fetch(event.request).then(response => {
    const copy = response.clone();
    caches.open(CACHE_NAME).then(cache => cache.put(cacheRequest, copy));
    return response;
  }).catch(() => caches.match('/index.html'))));
});
