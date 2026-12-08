/* Service worker: cache dell'app shell, rete solo per Supabase/CDN. */
const CACHE = "ondazero-v1";

const ASSETS = [
  "./",
  "./index.html",
  "./gioca.html",
  "./missioni.html",
  "./missione.html",
  "./negozio.html",
  "./inventario.html",
  "./accedi.html",
  "./404.html",
  "./manifest.webmanifest",
  "./assets/css/style.css",
  "./assets/js/config.js",
  "./assets/js/store.js",
  "./assets/js/store-demo.js",
  "./assets/js/store-live.js",
  "./assets/js/seed.js",
  "./assets/js/ui.js",
  "./assets/js/pwa.js",
  "./assets/js/pagina-home.js",
  "./assets/js/pagina-missioni.js",
  "./assets/js/pagina-missione.js",
  "./assets/js/pagina-negozio.js",
  "./assets/js/pagina-inventario.js",
  "./assets/js/pagina-accedi.js",
  "./assets/js/game.js",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  /* Supabase, CDN e altri host: sempre rete, mai cache */
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) {
        /* aggiorna in background */
        fetch(req)
          .then((res) => {
            if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
          })
          .catch(() => {});
        return hit;
      }
      return fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match("./index.html"));
    })
  );
});
