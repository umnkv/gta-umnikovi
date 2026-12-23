// =====================================================================
//  Карти на градовете: реалната улична мрежа от OpenStreetMap
//  (© OpenStreetMap contributors, ODbL), изтеглена веднъж и превърната
//  в собствен векторен стил Umnikovi: файловете са в maps/<град>.svg.
//  Тук: градовете, забележителностите (рисувани значки), карфиците,
//  местене и приближаване. Нов град = нов запис в CITIES + нов SVG
//  (скриптът за изграждане е описан в README).
// =====================================================================
const P = "#3a2350";
const K = { cream: "#fff4ea", pink: "#ff8fc4", neon: "#ff3fa4", peach: "#ffb38a", lav: "#c6a8f0", gold: "#ffd27a",
  brown: "#a85a32", green: "#9fd8a8", sky: "#9fc9ff", red: "#ff8fa6", stone: "#e4d2b8" };
const tree = (x, y, r = 7, f = "#8fcf9f") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${P}" stroke-width="1.8"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .35}" fill="#c8f0cf" stroke="none" opacity=".8"/>`;

// ---------- рисуваните значки на забележителностите (около 0,0) ----------
const LM = {
  nevski: `<rect x="-20" y="-4" width="40" height="18" fill="${K.cream}"/><path d="M-22 -4 Q-17 -15 -12 -4Z M12 -4 Q17 -15 22 -4Z" fill="${K.gold}"/><rect x="-11" y="-10" width="22" height="8" fill="${K.cream}"/><path d="M-11 -10 Q0 -30 11 -10Z" fill="${K.gold}"/><path d="M0 -26 V-33 M-3 -30 H3" fill="none"/><rect x="15" y="-24" width="7" height="20" fill="${K.cream}"/><path d="M15 -24 Q18.5 -33 22 -24Z" fill="${K.gold}"/><path d="M-14 4 V10 M-6 4 V10 M2 4 V10 M10 4 V10" fill="none" stroke="${K.lav}" stroke-width="3"/>`,
  teatar: `<rect x="-20" y="-6" width="40" height="20" fill="#ff9fb4"/><path d="M-23 -6 L0 -20 L23 -6Z" fill="${K.cream}"/><path d="M-13 -3 V14 M-4.5 -3 V14 M4.5 -3 V14 M13 -3 V14" fill="none" stroke="${K.cream}" stroke-width="3.4"/><path d="M-6 -14 L0 -17 L6 -14" fill="none" stroke="${K.gold}" stroke-width="2"/>`,
  ndk: `<ellipse cx="0" cy="18" rx="22" ry="5" fill="${K.sky}"/><path d="M-26 12 L-17 -12 H17 L26 12Z" fill="${K.lav}"/><path d="M-19 0 H19 M-22 6 H22 M-15 -6 H15" fill="none" stroke="${K.cream}" stroke-width="2"/><path d="M-3 18 V12 M3 18 V12 M0 18 V9" fill="none" stroke="${K.cream}" stroke-width="2"/>`,
  nedelya: `<rect x="-12" y="-2" width="24" height="16" fill="${K.cream}"/><rect x="-7" y="-9" width="14" height="8" fill="${K.cream}"/><path d="M-7 -9 Q0 -24 7 -9Z" fill="${K.sky}"/><path d="M0 -20 V-27 M-3 -24 H3" fill="none"/><path d="M-4 14 V6 A4 4 0 0 1 4 6 V14" fill="${K.pink}"/>`,
  borisova: `${tree(-12, 2, 9)}${tree(10, -2, 11)}${tree(0, 10, 8, "#7fc492")}<path d="M-6 -14 Q0 -20 6 -14" fill="none" stroke="${K.cream}" stroke-width="0"/>`,
  vitosha: `<path d="M-14 8 L0 -14 L14 8Z" fill="${K.stone}"/><path d="M0 -14 V-24" fill="none"/><path d="M0 -24 L10 -20 L0 -16Z" fill="${K.neon}"/>`,
  // Бургас
  most: `<rect x="-11" y="-5" width="22" height="10" fill="${K.cream}"/><path d="M-13 -5 L0 -15 L13 -5Z" fill="${K.pink}"/><path d="M-7 5 V12 M7 5 V12" fill="none"/>`,
  casino: `<rect x="-19" y="-5" width="38" height="18" fill="${K.cream}"/><path d="M-10 -5 Q0 -18 10 -5Z" fill="${K.sky}"/><path d="M-13 -1 V13 M-6 -1 V13 M6 -1 V13 M13 -1 V13" fill="none" stroke="${K.lav}" stroke-width="2.6"/>`,
  katedrala: `<rect x="-15" y="-3" width="30" height="17" fill="${K.cream}"/><path d="M-18 -3 Q-14 -11 -10 -3Z M10 -3 Q14 -11 18 -3Z" fill="${K.gold}"/><rect x="-7" y="-10" width="14" height="8" fill="${K.cream}"/><path d="M-7 -10 Q0 -26 7 -10Z" fill="${K.gold}"/><path d="M0 -22 V-29 M-3 -26 H3" fill="none"/>`,
  anastasia: `<path d="M-22 10 Q-14 -6 0 -6 Q16 -6 22 10Z" fill="#8fcf9f"/><rect x="-10" y="-14" width="12" height="9" fill="${K.cream}"/><path d="M-11 -14 L-4 -20 L3 -14Z" fill="${K.pink}"/><rect x="8" y="-22" width="6" height="16" fill="${K.cream}"/><path d="M8 -17 H14 M8 -12 H14" fill="none" stroke="${K.neon}" stroke-width="2.6"/><path d="M7 -22 L11 -27 L15 -22Z" fill="${K.neon}"/>`,
  flamingo: `<path d="M-2 -2 Q-14 -4 -12 6 Q-6 12 4 6 Q8 0 -2 -2Z" fill="${K.pink}"/><path d="M2 0 Q8 -8 4 -16 Q2 -22 7 -24 L12 -22" fill="none" stroke="${K.pink}" stroke-width="3.4"/><path d="M2 0 Q8 -8 4 -16 Q2 -22 7 -24 L12 -22" fill="none" stroke-width="1"/><path d="M-4 8 V20 M0 8 L2 14 L-2 20" fill="none" stroke-width="1.8"/>`,
  port: `<path d="M-20 10 H20 L16 18 H-16Z" fill="${K.lav}"/><path d="M-12 10 V-18 H12 M-12 -18 L-2 -8 M-12 -10 H-4" fill="none" stroke="${K.neon}" stroke-width="3"/><path d="M8 -18 V-6" fill="none" stroke-width="1.6"/><rect x="4" y="-6" width="8" height="6" fill="${K.gold}"/>`,
  gradina: `${tree(-10, 0, 8)}${tree(8, -4, 9)}${tree(2, 8, 7, "#7fc492")}`,
  // Габрово
  racho: `<path d="M-15 14 Q-13 1 0 -1 Q13 1 15 14Z" fill="#a993c9"/><rect x="-3.5" y="-22" width="7" height="21" rx="2" fill="#9a86bd"/><circle cx="0" cy="-26" r="4.5" fill="#9a86bd"/><path d="M3 -16 L10 -24" fill="none" stroke-width="2.4"/><rect x="7" y="-28" width="7" height="5" fill="#9a86bd"/>`,
  humor: `<rect x="-19" y="-10" width="38" height="24" rx="2" fill="${K.gold}"/><path d="M-22 -10 L0 -22 L22 -10Z" fill="${K.pink}"/><circle cx="-7" cy="-1" r="2.6" fill="${P}" stroke="none"/><circle cx="7" cy="-1" r="2.6" fill="${P}" stroke="none"/><path d="M-9 5 Q0 13 9 5" fill="none" stroke-width="2.4"/>`,
  kula: `<rect x="-6" y="-24" width="12" height="36" fill="${K.cream}"/><path d="M-8 -24 L0 -36 L8 -24Z" fill="${K.pink}"/><circle cx="0" cy="-14" r="4.6" fill="${K.cream}"/><path d="M0 -14 V-17 M0 -14 H2.5" fill="none" stroke-width="1.4"/><rect x="-3" y="4" width="6" height="8" fill="${K.lav}"/>`,
  etar: `<rect x="-2" y="-8" width="22" height="18" fill="${K.cream}"/><path d="M-5 -8 L9 -18 L23 -8Z" fill="${K.brown}"/><rect x="5" y="0" width="6" height="10" fill="${K.brown}"/><circle cx="-12" cy="4" r="11" fill="${K.peach}"/><path d="M-12 -7 V15 M-23 4 H-1 M-20 -4 L-4 12 M-20 12 L-4 -4" fill="none" stroke-width="1.8"/><circle cx="-12" cy="4" r="3" fill="${K.cream}"/>`,
  zhenski: `<path d="M-22 -2 L-14 -12 H14 L22 -2Z" fill="${K.cream}"/><path d="M-22 -2 L-14 -12 H-6 L-11 -2Z M-1 -2 L2 -12 H10 L11 -2Z" fill="${K.neon}" stroke="none"/><path d="M-22 -2 L-14 -12 H14 L22 -2Z" fill="none"/><rect x="-19" y="-2" width="38" height="14" fill="${K.lav}"/><circle cx="-11" cy="2" r="3.4" fill="${K.red}"/><circle cx="-3" cy="3" r="3.4" fill="${K.gold}"/><circle cx="5" cy="2" r="3.4" fill="${K.green}"/><circle cx="12" cy="3" r="3.4" fill="${K.peach}"/>`,
  lavov: `<path d="M-24 6 H24 V12 H-24Z" fill="${K.stone}"/><path d="M-16 12 A16 12 0 0 1 16 12" fill="${K.sky}"/><path d="M-24 6 H24" fill="none"/><path d="M-22 6 V-4 Q-22 -10 -16 -10 Q-12 -10 -12 -4 V6Z M12 6 V-4 Q12 -10 16 -10 Q22 -10 22 -4 V6Z" fill="${K.gold}"/><circle cx="-17" cy="-6" r="1.4" fill="${P}" stroke="none"/><circle cx="17" cy="-6" r="1.4" fill="${P}" stroke="none"/>`,
  aprilov: `<rect x="-22" y="-4" width="44" height="18" fill="${K.cream}"/><path d="M-25 -4 L0 -18 L25 -4Z" fill="${K.gold}"/><path d="M-15 -1 V14 M-7 -1 V14 M7 -1 V14 M15 -1 V14" fill="none" stroke="${K.lav}" stroke-width="3"/><rect x="-3" y="4" width="6" height="10" fill="${K.pink}"/>`,
  uzana: `<path d="M-4 14 L-2 -14 H2 L4 14Z" fill="${K.stone}"/><path d="M-6 14 H6" fill="none" stroke-width="3"/>${tree(15, 4, 8)}${tree(-15, 6, 6)}`,
  shipka: `<path d="M-18 14 L0 2 L18 14Z" fill="${K.lav}"/><path d="M-6 6 L-4 -20 H4 L6 6Z" fill="${K.stone}"/><path d="M-6 -20 H6 V-24 H-6Z" fill="${K.stone}"/><path d="M-2 -10 H2" fill="none" stroke-width="2"/>`
};

LM.plaj = `<path d="M-18 12 Q0 4 18 12Z" fill="#f3dcaa"/><path d="M0 12 V-10" fill="none" stroke-width="2.4"/><path d="M-16 -8 Q0 -24 16 -8 Q8 -12 0 -8 Q-8 -12 -16 -8Z" fill="${K.neon}"/><path d="M-8 -11 Q0 -20 8 -11" fill="none" stroke="${K.cream}" stroke-width="2"/>`;

// ---------- градовете (рамка и забележителности с реални координати от OSM) ----------
export const CITIES = {
  sofia: { name: "София", s: 42.675, w: 23.303, n: 42.707, e: 23.347, W: 3600, H: 3538, kx: 81822.55, ky: 110574,
    landmarks: [
      { id: "nevski", name: "Ал. Невски", desc: "Златните куполи. Сборен пункт за всяка романтична мисия.", lat: 42.69581, lon: 23.33282 },
      { id: "nedelya", name: "Св. Неделя", desc: "Сърцето на центъра.", lat: 42.69669, lon: 23.32153 },
      { id: "teatar", name: "Народен театър", desc: "Фонтаните и градинката пред театъра.", lat: 42.69420, lon: 23.32651 },
      { id: "ndk", name: "НДК", desc: "Разходка с количката по алеята.", lat: 42.68490, lon: 23.31892 },
      { id: "borisova", name: "Борисова градина", desc: "Най-добрата разходка за Чери.", lat: 42.6880, lon: 23.3405 },
      { id: "zhenski", name: "Женски пазар", desc: "Плодове, зеленчуци и всичко за пазарната мисия.", lat: 42.6994, lon: 23.3168 },
      { id: "lavov", name: "Лъвов мост", desc: "Четирите лъва над реката.", lat: 42.7046, lon: 23.3239 }
    ] },
  burgas: { name: "Бургас", s: 42.482, w: 27.455, n: 42.512, e: 27.497, W: 3447, H: 3317, kx: 82077.651, ky: 110574,
    landmarks: [
      { id: "most", name: "Мостът", desc: "Залезът над морето. Задължителна разходка.", lat: 42.4937, lon: 27.4872 },
      { id: "casino", name: "Морско казино", desc: "Входът на Морската градина.", lat: 42.49472, lon: 27.48262 },
      { id: "gradina", name: "Морска градина", desc: "Алеите покрай морето. Рай за Чери.", lat: 42.4995, lon: 27.4830 },
      { id: "plaj", name: "Централен плаж", desc: "Пясък, море и мисия „сладолед“.", lat: 42.49180, lon: 27.48360 },
      { id: "katedrala", name: "Катедралата", desc: "Св. св. Кирил и Методий.", lat: 42.49620, lon: 27.47410 },
      { id: "port", name: "Морска гара", desc: "Пристанището и корабите.", lat: 42.48489, lon: 27.48264 }
    ] },
  gabrovo: { name: "Габрово", s: 42.860, w: 25.300, n: 42.888, e: 25.336, W: 2937, H: 3096, kx: 81581.054, ky: 110574,
    landmarks: [
      { id: "humor", name: "Дом на хумора", desc: "Единствената мисия, при която се смееш задължително.", lat: 42.87955, lon: 25.31813 },
      { id: "racho", name: "Рачо Ковача", desc: "Основателят, на камъка в Янтра.", lat: 42.87395, lon: 25.31835 },
      { id: "kula", name: "Часовниковата кула", desc: "Срещата в центъра.", lat: 42.87335, lon: 25.31965 },
      { id: "aprilov", name: "Априловската гимназия", desc: "Първото светско училище. Мисия за знания.", lat: 42.86945, lon: 25.31742 }
    ] }
};

export const proj = (k, lat, lon) => { const c = CITIES[k]; return { x: (lon - c.w) * c.kx, y: (c.n - lat) * c.ky }; };
export const unproj = (k, x, y) => { const c = CITIES[k]; return { lat: +(c.n - y / c.ky).toFixed(6), lon: +(c.w + x / c.kx).toFixed(6) }; };
export const inCity = (k, lat, lon) => { const c = CITIES[k]; return lat >= c.s && lat <= c.n && lon >= c.w && lon <= c.e; };
export const cityOf = (lat, lon) => Object.keys(CITIES).find(k => inCity(k, lat, lon));

const svgCache = {};
async function loadSvg(k) { return svgCache[k] ??= fetch(`maps/${k}.svg`).then(r => { if (!r.ok) throw new Error("map " + r.status); return r.text(); }); }

const badge = l => `<g class="lm" data-lm="${l.id}"><circle r="27" fill="${K.cream}" stroke="${K.neon}" stroke-width="3.5"/><g transform="scale(.82)" stroke="${P}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${LM[l.id] || ""}</g><text class="lm-lbl" y="44" text-anchor="middle">${l.name}</text></g>`;
const pin = (attrs, cls = "") => `<g class="mpin ${cls}" ${attrs}><ellipse cy="2" rx="9" ry="3.4" fill="${P}" opacity=".35"/><g class="mpin-b"><path d="M0 0 C0 0 -16 -20 -16 -30 A16 16 0 0 1 16 -30 C16 -20 0 0 0 0Z" fill="${K.neon}" stroke="#fff" stroke-width="3"/><circle cy="-30" r="6" fill="#fff"/></g></g>`;

// Монтира картата в el. opts: { pins:[{id,lat,lon,urgent}], places:[{id,lat,lon,name,color,body}], pick:{lat,lon}|null,
//   sel (забележителност), selPlace, selPin, markScale, onTap(hit) }
// hit = { lm } | { pin } | { place } | { lat, lon }. Връща { zoom(f), reset(), destroy() }.
export async function mountMap(el, k, opts = {}) {
  const c = CITIES[k];
  el.innerHTML = `<div class="map-loading">Зареждам картата…</div>`;
  let text; try { text = await loadSvg(k); } catch { el.innerHTML = `<div class="map-loading">Картата не се зареди. Провери интернета.</div>`; return null; }
  el.innerHTML = text;
  const svg = el.querySelector("svg"); svg.classList.add("osm");
  const ov = document.createElementNS("http://www.w3.org/2000/svg", "g"); ov.setAttribute("class", "ov"); svg.appendChild(ov);
  const marks = [];
  const place = (html, lat, lon, extra = "") => { const p = proj(k, lat, lon); ov.insertAdjacentHTML("beforeend", `<g class="mk ${extra}" data-x="${p.x}" data-y="${p.y}">${html}</g>`); marks.push(ov.lastElementChild); };
  c.landmarks.forEach(l => place(badge(l), l.lat, l.lon, l.id === opts.sel ? "sel" : ""));
  (opts.places || []).forEach(p => place(`<g class="pl" data-place="${p.id}"><path d="M0 0 C-6 -10 -24 -18 -24 -34 A24 24 0 0 1 24 -34 C24 -18 6 -10 0 0Z" fill="#fff" stroke="${p.color}" stroke-width="5"/><svg x="-17" y="-51" width="34" height="34" viewBox="0 0 64 64">${p.body}</svg><text class="pl-lbl" y="18" text-anchor="middle">${p.name}</text></g>`, p.lat, p.lon, `pinmk plmk${p.id === opts.selPlace ? " sel" : ""}`));
  (opts.pins || []).forEach(q => place(pin(`data-pin="${q.id}"`, q.urgent ? "urgent" : ""), q.lat, q.lon, `pinmk${q.id === opts.selPin ? " sel" : ""}`));
  if (opts.pick) place(pin(`data-pick="1"`), opts.pick.lat, opts.pick.lon, "pinmk");
  ov.querySelectorAll(".mk.sel").forEach(m => ov.appendChild(m));

  // изглед: [x, y, w, h] в метри
  const full = [0, 0, c.W, c.H], minW = 260;
  let vb = opts.view ? opts.view.slice() : (() => { const pts = c.landmarks.map(l => proj(k, l.lat, l.lon)); const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cy = pts.reduce((a, p) => a + p.y, 0) / pts.length; const w = c.W / 2.2, h = w * (el.clientHeight || 1) / (el.clientWidth || 1); return [cx - w / 2, cy - h / 2, w, h]; })();
  const clamp = () => { const ar = el.clientHeight / el.clientWidth || 1; vb[2] = Math.max(minW, Math.min(c.W * 1.05, vb[2])); vb[3] = vb[2] * ar;
    vb[0] = Math.max(-vb[2] * .3, Math.min(c.W - vb[2] * .7, vb[0])); vb[1] = Math.max(-vb[3] * .3, Math.min(c.H - vb[3] * .7, vb[1])); };
  const apply = () => { if (!el.isConnected || !el.clientWidth || !el.clientHeight) return; clamp(); svg.setAttribute("viewBox", vb.map(v => v.toFixed(1)).join(" "));
    const s = vb[2] / el.clientWidth; // метри на пиксел
    // opts.markScale: размер на маркерите (картата на цял екран ги иска по-малки); избраният е по-голям
    const ms = opts.markScale || 1;
    marks.forEach(m => m.setAttribute("transform", `translate(${m.dataset.x} ${m.dataset.y}) scale(${(s * ms * (m.classList.contains("pinmk") ? 1 : .8) * (m.classList.contains("sel") ? 1.3 : 1)).toFixed(3)})`));
    svg.classList.toggle("z-far", s > 4.2); svg.classList.toggle("z-near", s < 1.6); opts.onView?.(vb.slice()); };
  const toMap = (cx, cy) => { const r = svg.getBoundingClientRect(); return [vb[0] + (cx - r.left) / r.width * vb[2], vb[1] + (cy - r.top) / r.height * vb[3]]; };
  const zoomAt = (f, cx, cy) => { const [mx, my] = toMap(cx, cy); const nw = Math.max(minW, Math.min(c.W * 1.05, vb[2] / f)); const r = nw / vb[2]; vb = [mx - (mx - vb[0]) * r, my - (my - vb[1]) * r, nw, vb[3] * r]; apply(); };

  // жестове: влачене, щипване, колелце, двойно докосване, докосване
  const pts = new Map(); let start = null, moved = false, lastTap = 0, pinch = null;
  svg.addEventListener("pointerdown", e => { svg.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { start = { x: e.clientX, y: e.clientY, vb: vb.slice() }; moved = false; }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), vb: vb.slice(), cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2 }; moved = true; } });
  svg.addEventListener("pointermove", e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); const r = svg.getBoundingClientRect();
    if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; const dd = Math.hypot(a[0] - b[0], a[1] - b[1]); vb = pinch.vb.slice(); const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
      vb[0] -= (cx - pinch.cx) / r.width * vb[2]; vb[1] -= (cy - pinch.cy) / r.height * vb[3]; zoomAt(dd / pinch.d, cx, cy); return; }
    if (pts.size === 1 && start) { const dx = e.clientX - start.x, dy = e.clientY - start.y; if (Math.hypot(dx, dy) > 6) moved = true;
      if (moved) { vb = [start.vb[0] - dx / r.width * start.vb[2], start.vb[1] - dy / r.height * start.vb[3], start.vb[2], start.vb[3]]; apply(); } } });
  const up = e => { const was = pts.size; pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    if (was === 1 && !moved && e.type === "pointerup") {
      const now = Date.now();
      if (now - lastTap < 300) { zoomAt(2, e.clientX, e.clientY); lastTap = 0; return; }
      lastTap = now;
      const t = document.elementFromPoint(e.clientX, e.clientY), lm = t?.closest?.("[data-lm]"), pn = t?.closest?.("[data-pin]"), pl = t?.closest?.("[data-place]");
      if (pn) return opts.onTap?.({ pin: pn.dataset.pin });
      if (pl) return opts.onTap?.({ place: pl.dataset.place });
      if (lm) return opts.onTap?.({ lm: lm.dataset.lm });
      const [mx, my] = toMap(e.clientX, e.clientY); opts.onTap?.(unproj(k, mx, my)); }
    if (pts.size === 1) { const [p] = [...pts.values()]; start = { x: p[0], y: p[1], vb: vb.slice() }; } };
  svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
  svg.addEventListener("wheel", e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.25 : .8, e.clientX, e.clientY); }, { passive: false });
  const ro = new ResizeObserver(() => apply()); ro.observe(el);
  apply();
  const centre = () => { const r = svg.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  return {
    zoom: f => zoomAt(f, ...centre()),
    reset: () => { vb = full.slice(); apply(); },
    focus: (lat, lon, w = 700) => { const p = proj(k, lat, lon); const h = w * el.clientHeight / el.clientWidth; vb = [p.x - w / 2, p.y - h / 2, w, h]; apply(); },
    destroy: () => ro.disconnect()
  };
}
