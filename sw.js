// Red primero (para recibir mejoras), caché si no hay conexión.
const CACHE = "hub-v10";
const FILES = ["./", "index.html", "styles.css", "app.js", "manifest.webmanifest", "config.js", "lib/supabase.js", "icons/icon-32.png", "icons/icon-64.png",
  "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
  "lib/event-calendar.min.js", "lib/event-calendar.min.css", "lib/MindElixir.js", "lib/MindElixir.css",
  "lib/chart.umd.min.js", "lib/Sortable.min.js", "lib/sinonimos.txt"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && new URL(e.request.url).origin === location.origin) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});
