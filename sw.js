/* Service worker: cache dell'app shell, rete solo per Supabase/CDN. */
const CACHE = "ondazero-v10";

const ASSETS = [
  "./",
  "./index.html",
  "./gioca.html",
  "./missioni.html",
  "./missione.html",
  "./negozio.html",
  "./inventario.html",
  "./gilda.html",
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
  "./assets/js/rete.js",
  "./assets/js/pagina-gilda.js",
  "./assets/js/mappe-stile.js",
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

  /* Rete prima, cache solo come riserva offline: così un aggiornamento del
     codice (o della config.js con le chiavi Supabase) arriva subito. */
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => hit || caches.match("./index.html"))
      )
  );
});
