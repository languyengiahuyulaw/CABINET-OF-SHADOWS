const CACHE_NAME = "noi-cac-bong-dem-v6-2-6";
const APP_SHELL = [
  "./", "./index.html", "./upgrade.js?v=6.2.6", "./manifest.json",
  "./icon-192.png", "./icon-512.png",
  "./audio/calm.m4a", "./audio/tension.mp3", "./audio/no-confidence.mp3"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(APP_SHELL.map(async path => {
      try { await cache.add(path); } catch (_) { /* optional asset may be absent */ }
    }));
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

  // Always ask the server for the newest patch first. This prevents a previous
  // misaligned upgrade.js from surviving in the service-worker cache.
  if (/\/upgrade\.js$/.test(url.pathname)) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(new Request(request, { cache: "no-store" }));
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put("./upgrade.js?v=6.2.6", fresh.clone());
        }
        return fresh;
      } catch (_) {
        return (await caches.match("./upgrade.js?v=6.2.6")) || Response.error();
      }
    })());
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        const cache = await caches.open(CACHE_NAME);
        await cache.put("./index.html", response.clone());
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
        await cache.put(request, response.clone());
      }
      return response;
    } catch (_) { return Response.error(); }
  })());
});
