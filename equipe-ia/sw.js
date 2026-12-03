// Ancienne adresse : le service est retiré, l'application est maintenant dans /grc-ai/.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("equipe-ia")).map(n => caches.delete(n)))).then(() => self.registration.unregister())));
