/* Nutritional Counter service worker.
 * Caches only immutable static assets and media. HTML and API responses are
 * always fetched from the network so authenticated content is never stored. */
const VERSION = "v2";
const STATIC_CACHE = `nc-static-${VERSION}`;

const CACHEABLE_PREFIXES = ["/_next/static/", "/icons/", "/exercise-media/"];

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => offlineResponse()));
    return;
  }

  if (CACHEABLE_PREFIXES.some((p) => url.pathname.startsWith(p))) {
    event.respondWith(cacheFirst(request));
  }
});

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

function offlineResponse() {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Offline</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#f5f7fb;color:#111318;text-align:center;padding:24px}h1{font-weight:500;font-size:28px;letter-spacing:-0.02em}p{font-size:16px;color:#656b78;max-width:36ch}@media(prefers-color-scheme:dark){body{background:#0f1218;color:#f3f4f7}p{color:#9aa0ad}}</style></head><body><div><h1>You are offline</h1><p>Nutritional Counter needs a connection to load. Your saved data is safe on the server.</p></div></body></html>`,
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}

// Web Push arrives in Phase 5. Safari revokes subscriptions after silent pushes,
// so every push event must show a notification.
self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: "Nutritional Counter", body: event.data ? event.data.text() : "" };
  }
  const title = payload.title || "Nutritional Counter";
  const options = { body: payload.body || "", icon: "/icons/icon-192.png", data: { url: payload.url || "/today" } };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/today";
  event.waitUntil(self.clients.openWindow(url));
});
