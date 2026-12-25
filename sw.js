// Офлайн кеш на приложението. При промяна на файловете вдигни версията.
const V = "umnikovi-v7h";
const FILES = ["./", "index.html", "styles.css", "maps.css", "app.js", "store.js", "ledger.js", "config.js", "icons.js", "maps.js", "manifest.webmanifest", "assets/anna-avatar.webp", "assets/anna.webp", "assets/duo.webp", "assets/icon-180.png", "assets/icon-192.png", "assets/icon-512.png", "assets/icon-maskable-512.png", "assets/keyart.webp", "assets/logo.webp", "assets/radion-avatar.webp", "assets/radion.webp", "assets/art/baby.webp", "assets/art/cherry.webp", "assets/art/duo.webp", "assets/art/map.webp", "assets/art/missions.webp", "assets/art/sofia.webp", "assets/art/store.webp", "assets/art/cherry-solo.webp", "assets/art/sofia-night.webp", "assets/art/baby-here.webp", "assets/art/chapter3.webp", "assets/art/passed.webp", "assets/art/gabrovo.webp", "assets/art/burgas.webp"];
// cache: "no-cache" – винаги пита сървъра (ETag), иначе GitHub Pages (max-age=600) дава до 10 мин старите файлове.
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "no-cache" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // Мрежата първо (за да идват промените), кешът при липса на интернет.
  // Заявка за самата страница (mode "navigate") не може да се копира с нови настройки – тогава по адреса.
  const req = e.request.mode === "navigate" ? new Request(e.request.url, { cache: "no-cache", credentials: "same-origin" }) : new Request(e.request, { cache: "no-cache" });
  e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});

// Push известия (v7b): функцията във Firebase праща { title, body, tag, url }.
// iOS иска всяко push да покаже известие, иначе спира разрешението.
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "GTA Umnikovi", {
    body: d.body || "", tag: d.tag || "gta", renotify: true, icon: "assets/icon-192.png", badge: "assets/icon-192.png", data: { url: d.url || "./" }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    const w = list.find(c => c.url.startsWith(self.registration.scope));
    return w ? w.focus() : self.clients.openWindow(url);
  }));
});
