// Офлайн кеш на приложението. При промяна на файловете вдигни версията.
const V = "umnikovi-v7";
const FILES = ["./", "index.html", "styles.css", "maps.css", "app.js", "store.js", "ledger.js", "config.js", "icons.js", "maps.js", "manifest.webmanifest", "assets/anna-avatar.webp", "assets/anna.webp", "assets/duo.webp", "assets/icon-180.png", "assets/icon-192.png", "assets/icon-512.png", "assets/icon-maskable-512.png", "assets/keyart.webp", "assets/logo.webp", "assets/radion-avatar.webp", "assets/radion.webp", "assets/art/baby.webp", "assets/art/cherry.webp", "assets/art/duo.webp", "assets/art/map.webp", "assets/art/missions.webp", "assets/art/sofia.webp", "assets/art/store.webp", "assets/art/cherry-solo.webp", "assets/art/sofia-night.webp", "assets/art/baby-here.webp", "assets/art/chapter3.webp", "assets/art/passed.webp", "assets/art/gabrovo.webp", "assets/art/burgas.webp"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // Мрежата първо (за да идват промените), кешът при липса на интернет.
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
