// Red primero (para recibir mejoras), caché si no hay conexión.
const CACHE = "hub-v78";
const FILES = ["./", "index.html", "styles.css", "app.js", "lib/marca-datos.js", "lib/enlace.js", "alma/ruta.js", "manifest.webmanifest", "config.js", "lib/supabase.js", "icons/icon-32.png", "icons/icon-64.png",
  "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
  "lib/event-calendar.min.js", "lib/event-calendar.min.css", "lib/MindElixir.js", "lib/MindElixir.css",
  "lib/chart.umd.min.js", "lib/chess/chess.js", "lib/Sortable.min.js", "lib/sinonimos.txt",
  "lib/leaflet/leaflet.js", "lib/leaflet/leaflet.css", "lib/leaflet/images/marker-icon.png", "lib/leaflet/images/layers.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("hub-") && k !== CACHE && k !== MAPAS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Mapas: lo que ya viste queda guardado para usarlo sin datos (máx. ~1500 cuadros).
const MAPAS = "hub-mapas";
async function cuadro(req) {
  const c = await caches.open(MAPAS), hit = await c.match(req);
  if (hit) return hit;
  try { const r = await fetch(req); if (r.ok || r.type === "opaque") { c.put(req, r.clone()); c.keys().then(ks => { if (ks.length > 1500) ks.slice(0, ks.length - 1500).forEach(k => c.delete(k)); }); } return r; }
  catch { return new Response("", {status: 504}); }
}
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (/basemaps\.cartocdn\.com/.test(e.request.url)) return e.respondWith(cuadro(e.request));
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && new URL(e.request.url).origin === location.origin) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});
