/* ELECTRO TISSA — store #2 service worker.
   Network first, so a demo never shows a stale price; the cache is the
   fallback that keeps the store and the admin panel working offline.
   The admin is cached too: the owner opens it on a phone with no signal.
   The cut-out model and its WASM runtime under models/ are cache first:
   they never change, and a phone should download them once. */
const CACHE = "et3-shell-20261228m";
const CORE = [
  "./",
  "index.html", "app.js", "lens-tabs.js", "products.js", "styles.css", "manifest.webmanifest", "icon.svg",
  "admin.html", "admin.css", "admin.js", "admin-plus.js", "admin-picker.js", "admin-inventory.js", "admin-sales.js", "admin-users.js", "admin-log.js",
  "admin-matte.js", "matte-worker.js", "admin-photo.js",
  "manifest-admin.webmanifest", "icon-192.png", "icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map(url => cache.add(url).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function networkFirst(request){
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request, { cache: "no-store" });
    if (res && res.ok && res.type === "basic") cache.put(request, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    if (request.mode === "navigate") {
      const shell = await cache.match(/admin/i.test(new URL(request.url).pathname) ? "admin.html" : "index.html", { ignoreSearch: true });
      if (shell) return shell;
    }
    throw err;
  }
}

/* the model weights and the WASM runtime: downloaded once, kept for good */
async function cacheFirst(request){
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res && res.ok && res.type === "basic") cache.put(request, res.clone());
  return res;
}

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\/models\//.test(url.pathname)) {
    event.respondWith(cacheFirst(req));
    return;
  }
  event.respondWith(networkFirst(req));
});
