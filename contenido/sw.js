// El planeador ahora es la sección Marca personal del Hub: este archivo solo limpia la versión anterior.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("contenido-")).map(k => caches.delete(k)))).then(() => self.clients.claim()).then(() => self.registration.unregister())));
