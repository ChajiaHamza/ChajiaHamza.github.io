/* تكنو ستور — store #2 service worker.
   Network first, so a demo never shows a stale price; the cache is the
   fallback that keeps the store and the admin panel working offline.
   The admin is cached too: the owner opens it on a phone with no signal.
   */
const CACHE = "ts-shell-20261229a";
const CORE = [
  "./",
  "index.html", "app.js", "lens-tabs.js", "products.js", "styles.css", "theme.css", "themes.js", "manifest.webmanifest", "icon.svg",
  "admin.html", "admin.css", "admin.js", "admin-plus.js", "admin-picker.js", "admin-inventory.js", "admin-sales.js", "admin-users.js", "admin-log.js",
  "admin-photo.js", "admin-design.js",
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

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(networkFirst(req));
});
