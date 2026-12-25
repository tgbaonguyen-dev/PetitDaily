const CACHE_NAME = "petit-planet-daily-v2";
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/styles.css",
  "/icons.js",
  "/neighbors.js",
  "/fx.js",
  "/app.js",
  "/site.webmanifest",
  "/favicon.svg",
  "/favicon.ico",
  "/favicon-16x16.png",
  "/favicon-32x32.png",
  "/apple-touch-icon.png",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/assets/tasks/list.webp",
  "/assets/tasks/phone.webp",
  "/assets/tasks/planet.webp",
  "/assets/tasks/nb.webp",
  "/assets/tasks/time.webp",
  "/assets/tasks/anchor.webp",
  "/assets/tasks/foot.webp",
  "/assets/tasks/event.webp",
  "/assets/tasks/dash.webp",
  "/assets/tasks/water.webp",
  "/assets/tasks/wood.webp",
  "/assets/tasks/star.webp",
  "/assets/tasks/snow.webp",
  "/assets/tasks/sail.webp",
  "/assets/tasks/jelly.webp",
  "/assets/tasks/cook.webp",
  "/assets/tasks/quiz.webp",
  "/assets/neighbors/yunguo.webp",
  "/assets/neighbors/isaki.webp",
  "/assets/neighbors/manna.webp",
  "/assets/neighbors/dorjelang.webp",
  "/assets/neighbors/heyu.webp",
  "/assets/neighbors/tika.webp",
  "/assets/neighbors/msafiri.webp",
  "/assets/neighbors/harpeno.webp",
  "/assets/neighbors/medowlyn.webp",
  "/assets/neighbors/rebella.webp",
  "/assets/neighbors/nerina.webp",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (/\.(html|css|js|webmanifest)$/.test(url.pathname) || url.pathname === "/") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
