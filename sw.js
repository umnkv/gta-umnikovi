// Офлайн кеш на приложението. При промяна на файловете вдигни версията.
const V = "umnikovi-v5";
const FILES = ["./", "index.html", "styles.css", "app.js", "store.js", "ledger.js", "config.js", "icons.js", "maps.js", "maps/sofia.svg", "maps/burgas.svg", "maps/gabrovo.svg", "manifest.webmanifest", "assets/intro.jpg", "assets/duo.webp", "assets/anna.webp", "assets/radion.webp", "assets/menu-dusk.webp", "assets/logo-poster.webp", "assets/icon-180.png", "assets/icon-192.png", "assets/icon-512.png", "assets/anna-avatar.webp", "assets/radion-avatar.webp", "assets/icon-maskable-512.png", "assets/cherry.webp"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // Мрежата първо (за да идват промените), кешът при липса на интернет.
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
