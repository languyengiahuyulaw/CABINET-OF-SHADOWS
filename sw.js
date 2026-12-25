const CACHE_NAME = 'noi-cac-v6.1';
const ASSETS = ['./','./index.html','./upgrade.js','./manifest.json','./icon-192.png','./icon-512.png','./arrest-10s.mp3',
  './audio/calm.m4a','./audio/tension.mp3','./audio/no-confidence.mp3'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => Promise.allSettled(ASSETS.map(a => c.add(a)))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE_NAME).map(n => caches.delete(n)))));
  self.clients.claim();
});
// Ưu tiên mạng để bản cập nhật hiện ngay; mất mạng thì dùng cache.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.status === 200 || res.type === 'opaque') {
      const copy = res.clone();
      caches.open(CACHE_NAME).then(c => c.put(e.request, copy));
    }
    return res;
  }).catch(() => caches.match(e.request)));
});
