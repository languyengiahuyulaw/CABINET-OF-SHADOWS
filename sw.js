/* NỘI CÁC BÓNG ĐÊM — Service Worker V6.2 PATCH-ONLY
   Giữ nguyên index.html. Cache cả hai dạng URL upgrade.js để tương thích
   với trang đang gọi ./upgrade.js hoặc ./upgrade.js?v=6.2.
*/
const CACHE_NAME = "noi-cac-bong-dem-v6-2-patch-only";
const APP_SHELL = [
  "./",
  "./index.html",
  "./upgrade.js",
  "./upgrade.js?v=6.2",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./audio/calm.m4a",
  "./audio/tension.mp3",
  "./audio/no-confidence.mp3"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith("noi-cac-bong-dem-") && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put("./index.html", response.clone());
        }
        return response;
      } catch (_) {
        return (await caches.match("./index.html")) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch (_) {
      return Response.error();
    }
  })());
});
