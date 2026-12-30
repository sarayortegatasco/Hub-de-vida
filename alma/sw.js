// Red primero (para recibir mejoras), caché si no hay conexión.
const CACHE = "alma-v2";
const FILES = ["./", "index.html", "styles.css", "app.js", "dibujos.js", "datos.js", "ruta.js", "sync.js", "../lib/enlace.js", "manifest.webmanifest", "lib/Sortable.min.js", "../config.js", "../lib/supabase.js",
  "fonts/dm-sans.woff2", "fonts/instrument-serif.woff2", "fonts/instrument-serif-italic.woff2", "icons/icon-64.png", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("alma-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match("index.html"))));
});
