// Офлайн кеш на приложението. При промяна на файловете вдигни версията.
const V = "umnikovi-v4";
const FILES = ["./", "index.html", "styles.css", "app.js", "store.js", "config.js", "icons.js", "maps.js", "maps/sofia.svg", "maps/burgas.svg", "maps/gabrovo.svg", "manifest.webmanifest"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // Мрежата първо (за да идват промените), кешът при липса на интернет.
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
