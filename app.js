import { createStore } from "./store.js";
import { icon, iconBody, REWARD_ICONS } from "./icons.js";
import { CITIES, mountMap } from "./maps.js";

const C = window.APP_CONFIG;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];
const HOUR = 3600e3, DAY = 24 * HOUR;

for (const [k, v] of Object.entries(C.colors || {})) document.documentElement.style.setProperty(`--${k}`, v);
document.title = C.appName;

let store, role = null, data = { quests: [], rewards: [], redemptions: [], messages: [], meta: {} };
let view = null, missionSeg = "active", firstLoad = true;
const seen = new Set(JSON.parse(localStorage.getItem("umnikovi-seen") || "[]"));
const markSeen = k => { seen.add(k); localStorage.setItem("umnikovi-seen", JSON.stringify([...seen].slice(-800))); };

// =====================================================================
// Звук (синтезиран, без файлове) и вибрация
// =====================================================================
let audio;
const actx = () => (audio = audio || new (window.AudioContext || window.webkitAudioContext)());
function tone(freq, start, dur, type = "sawtooth", vol = .12) {
  try {
    const a = actx(), o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 2600; o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, a.currentTime + start);
    g.gain.linearRampToValueAtTime(vol, a.currentTime + start + .02);
    g.gain.exponentialRampToValueAtTime(.001, a.currentTime + start + dur);
    o.connect(f).connect(g).connect(a.destination); o.start(a.currentTime + start); o.stop(a.currentTime + start + dur + .05);
  } catch {}
}
const sfx = {
  tap:    () => tone(660, 0, .06, "triangle", .05),
  ping:   () => { tone(880, 0, .15, "triangle", .1); tone(1320, .1, .25, "triangle", .08); },
  start:  () => { tone(110, 0, 1.2, "sawtooth", .08); tone(220, .05, 1, "square", .05); [330, 392, 494].forEach((f, i) => tone(f, .3 + i * .14, .35, "triangle", .08)); },
  passed: () => { [[262, 0], [330, .12], [392, .24], [523, .36]].forEach(([f, t]) => tone(f, t, .5)); tone(131, .36, 1.4, "square", .08); tone(659, .5, 1.2, "triangle", .1); tone(784, .5, 1.2, "triangle", .08); },
  fail:   () => [[392, 0], [330, .18], [262, .36]].forEach(([f, t]) => tone(f, t, .4, "square", .1)),
  urgent: () => [0, .25, .5].forEach(t => { tone(988, t, .18, "square", .12); tone(740, t + .12, .12, "square", .1); }),
  alarm:  () => [0, .5, 1, 1.5].forEach(t => { tone(1046, t, .25, "square", .16); tone(784, t + .25, .25, "square", .16); })
};
const buzz = p => navigator.vibrate?.(p);

// =====================================================================
// Изчисления
// =====================================================================
const roleName = r => C.roles[r]?.name || r;
const stars = n => "★".repeat(n) + `<span class="off">${"★".repeat(5 - n)}</span>`;
const cat = id => C.categories[id] || { label: "Друго", icon: "pin", skill: null };
const I = n => icon(n, "i-in");
const cityKeys = () => (C.cities || Object.keys(CITIES)).filter(k => CITIES[k]);
let mapCity = localStorage.getItem("umnikovi-city") || C.defaultCity || "sofia", mapSel = null;
const mood = () => C.moods.find(m => m.id === data.meta.mood) || C.moods[0];
const passedQ = () => data.quests.filter(q => q.status === "passed");
const earned = () => passedQ().reduce((s, q) => s + (q.points || 0), 0);
const spent = () => data.redemptions.filter(r => r.status !== "cancelled").reduce((s, r) => s + (r.cost || 0), 0);
const balance = () => earned() - spent();
function rankOf(p) { let r = C.ranks[0], next = null; for (const x of C.ranks) { if (p >= x.min) r = x; else { next = x; break; } } return { r, next }; }
const fmtDate = d => { if (!d) return ""; const x = new Date(d); return x.toLocaleDateString("bg-BG", { day: "2-digit", month: "2-digit" }) + " " + x.toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit" }); };
const fmtTime = t => new Date(t).toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit" });
const mmss = ms => { if (ms <= 0) return "00:00"; const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ":" : "") + String(m).padStart(2, "0") + ":" + String(ss).padStart(2, "0"); };
const onTime = q => q.deadline && q.doneAt && q.doneAt <= new Date(q.deadline).getTime();
const urgentOnTime = q => q.urgent && q.urgentUntil && q.doneAt && q.doneAt <= new Date(q.urgentUntil).getTime();

function pointsFor(q) {
  let p = q.stars * C.pointsPerStar;
  if (q.urgent) p *= C.urgentMultiplier;
  if (onTime(q)) p += C.onTimeBonus;
  return Math.round(p * mood().mult);
}

function skillLevels() {
  const xp = {}; Object.keys(C.skills).forEach(k => xp[k] = 0);
  passedQ().forEach(q => { const s = cat(q.category).skill; if (s) xp[s] += q.stars; });
  return Object.entries(xp).map(([k, v]) => ({ id: k, name: C.skills[k], level: Math.min(10, Math.floor(v / 5) + 1), prog: v >= 45 ? 1 : (v % 5) / 5 }));
}

function streak() {
  const days = new Set(passedQ().map(q => new Date(q.passedAt || q.doneAt || 0).toDateString()));
  let n = 0, d = new Date(); if (!days.has(d.toDateString())) d = new Date(Date.now() - DAY);
  while (days.has(d.toDateString())) { n++; d = new Date(d.getTime() - DAY); }
  return n;
}

function chapterState(ch) {
  return ch.steps.map((s, i) => {
    const qs = data.quests.filter(q => q.chapterId === ch.id && q.stepIndex === i);
    const status = qs.some(q => q.status === "passed") ? "done" : qs.length ? "active" : "todo";
    return { ...s, i, status };
  });
}

const ACHIEVEMENTS = {
  first:    () => passedQ().length >= 1,
  ten:      () => passedQ().length >= 10,
  fifty:    () => passedQ().length >= 50,
  ontime5:  () => passedQ().filter(onTime).length >= 5,
  urgent3:  () => passedQ().filter(q => q.urgent).length >= 3,
  romance5: () => passedQ().filter(q => q.category === "romance").length >= 5,
  chapter1: () => { const ch = C.chapters[0]; return ch && chapterState(ch).every(s => s.status === "done"); },
  cherry10: () => (data.meta.cherry?.walks || 0) >= 10,
  angry:    () => passedQ().some(q => q.moodAtPass === "angry"),
  streak3:  () => streak() >= 3
};
const gotAchievements = () => C.achievements.filter(a => ACHIEVEMENTS[a.id]?.());

function cherryState() {
  const c = data.meta.cherry || {}, now = Date.now();
  const lvl = (t, hrs) => t ? Math.max(0, Math.round(100 - (now - t) / (hrs * HOUR) * 100)) : 30;
  const food = lvl(c.fedAt, 12), walk = lvl(c.walkedAt, 8), play = lvl(c.playedAt, 6);
  const happy = Math.round((walk + play) / 2);
  let say = "Обичам ви!";
  if (food < 30) say = "Гладна съм..."; else if (walk < 30) say = "Хайде навън!"; else if (play < 30) say = "Скучно ми е..."; else if (happy > 80 && food > 80) say = "Най-щастливото куче!";
  return { food, walk, play, happy, say, needs: food < 30 || walk < 30 };
}

function babyState() {
  const due = new Date(C.baby.dueDate + "T12:00:00"), days = Math.ceil((due - Date.now()) / DAY);
  const week = Math.max(1, Math.min(42, 40 - Math.ceil(days / 7)));
  return { days, week, born: !!data.meta.babyBorn };
}

function toast(msg, ic) { const t = $("#toast"); t.innerHTML = (ic ? I(ic) : "") + `<span>${esc(msg)}</span>`; t.classList.remove("hidden"); t.style.animation = "none"; t.offsetHeight; t.style.animation = ""; clearTimeout(t._h); t._h = setTimeout(() => t.classList.add("hidden"), 3000); }

async function compressPhoto(file, max = 900) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .7);
}

// =====================================================================
// Екрани: интро, вход
// =====================================================================
function show(id) { document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id)); }

function setupIntro() {
  $("#introPoster").style.backgroundImage = `url("${C.images.poster}")`;
  $("#introTap").textContent = C.texts.introTap;
  $("#intro").addEventListener("click", async () => {
    try { actx().resume(); } catch {} sfx.start();
    role = await store.currentRole();
    role ? enterMain() : showLogin();
  }, { once: true });
}

function showLogin() {
  $("#loginBg").style.backgroundImage = `url("${C.images.poster}")`;
  const cloud = store.mode === "cloud";
  $("#loginCloud").classList.toggle("hidden", !cloud);
  $("#loginDemo").classList.toggle("hidden", cloud);
  $("#demoBoss").textContent = `Аз съм ${roleName("boss")} (${C.roles.boss.title})`;
  $("#demoAgent").textContent = `Аз съм ${roleName("agent")}`;
  $("#demoBoss").onclick = async () => { await store.setRole("boss"); role = "boss"; enterMain(); };
  $("#demoAgent").onclick = async () => { await store.setRole("agent"); role = "agent"; enterMain(); };
  $("#loginBtn").onclick = async () => {
    $("#loginErr").textContent = "";
    try {
      await store.signIn($("#loginEmail").value.trim(), $("#loginPass").value);
      role = await store.currentRole();
      if (!role) { $("#loginErr").textContent = "Този акаунт не е в настройките (config.js → accounts)."; await store.signOut(); return; }
      enterMain();
    } catch { $("#loginErr").textContent = "Грешно име или парола."; }
  };
  show("login");
}

let unsub;
function enterMain() {
  show("main");
  $("#wallpaper").style.backgroundImage = `url("${C.images.poster}")`;
  $("#backBtn").innerHTML = icon("back");
  $("#backBtn").onclick = () => { sfx.tap(); closeView(); };
  unsub?.();
  unsub = store.subscribe(d => { data = d; react(); render(); });
  setInterval(tick, 1000);
}

// =====================================================================
// Реакции на промени (от другия телефон)
// =====================================================================
function react() {
  if (firstLoad) {
    firstLoad = false;
    data.quests.forEach(q => markSeen(q.id + q.status));
    data.redemptions.forEach(r => markSeen("r" + r.id + r.status));
    data.messages.forEach(m => markSeen("m" + m.id));
  }
  for (const q of data.quests) {
    const key = q.id + q.status; if (seen.has(key)) continue; markSeen(key);
    if (role === "agent" && q.status === "new") { q.urgent ? (sfx.urgent(), buzz([200, 100, 200, 100, 400])) : sfx.ping(); toast(`${q.urgent ? "СПЕШНО" : "Нова мисия"}: ${q.title}`, q.urgent ? "siren" : "missions"); }
    if (role === "agent" && q.status === "passed") showPassed(q);
    if (role === "agent" && q.status === "accepted" && q.returnNote) showFail(q);
    if (role === "boss" && q.status === "accepted") { sfx.ping(); toast(`${roleName("agent")} прие: ${q.title}`, "check"); }
    if (role === "boss" && q.status === "review") { sfx.ping(); toast(`Чака одобрение: ${q.title}`, "star"); }
  }
  for (const r of data.redemptions) {
    const key = "r" + r.id + r.status; if (seen.has(key)) continue; markSeen(key);
    if (role === "boss" && r.status === "pending") { sfx.ping(); toast(`${roleName("agent")} купи: ${r.title}`, "gift"); }
    if (role === "agent" && r.status === "done") { sfx.ping(); toast(`Наградата е изпълнена: ${r.title}`, "gift"); }
  }
  for (const m of data.messages) {
    const key = "m" + m.id; if (seen.has(key)) continue; markSeen(key);
    if (m.from !== role && view !== "chat") { sfx.ping(); toast(`${roleName(m.from)}: ${m.text}`, m.type === "meet" ? "meet" : "chat"); }
  }
  const em = data.meta.emergency;
  if (em?.active) showAlarm(); else $("#alarm").classList.add("hidden");

  const open = data.quests.filter(q => role === "boss" ? q.status === "review" : ["new", "accepted"].includes(q.status)).length + unreadCount();
  document.title = open ? `(${open}) ${C.appName}` : C.appName;
  if ("setAppBadge" in navigator) open ? navigator.setAppBadge(open).catch(() => {}) : navigator.clearAppBadge?.().catch(() => {});
}

const lastRead = () => +localStorage.getItem("umnikovi-chat-read") || 0;
const unreadCount = () => data.messages.filter(m => m.from !== role && m.at > lastRead()).length;

// Таймери на спешните мисии и аларма, докато „Започна се!“ не е потвърдено.
let alarmTick = 0;
function tick() {
  document.querySelectorAll("[data-until]").forEach(el => {
    const left = new Date(el.dataset.until).getTime() - Date.now();
    el.innerHTML = I("hourglass") + (left > 0 ? mmss(left) : "Времето изтече");
  });
  const em = data.meta.emergency;
  if (em?.active && !em.ack && role === "agent" && ++alarmTick % 3 === 0) { sfx.alarm(); buzz([500, 200, 500]); }
}

// =====================================================================
// Начален екран
// =====================================================================
// Плочките са в цветовете на постера: залез, лавандула, праскова, неон.
const APPS = [
  { id: "missions", name: "Мисии",     icon: "missions", bg: "linear-gradient(160deg,#ff6fb5 0%,#ff9fb0 55%,#ffc29a 100%)" },
  { id: "story",    name: "История",   icon: "story",    bg: "linear-gradient(160deg,#9b7fd6 0%,#c6a8f0 60%,#f2b6d2 100%)" },
  { id: "chat",     name: "Съобщения", icon: "chat",     bg: "linear-gradient(160deg,#ff8fc4 0%,#c59be6 100%)" },
  { id: "map",      name: "Карта",     icon: "map",      bg: "linear-gradient(160deg,#8fb0f0 0%,#b9a6ee 55%,#f6b2c6 100%)" },
  { id: "rewards",  name: C.shopName || "Ann Store",   icon: "rewards",  bg: "linear-gradient(160deg,#ffc98f 0%,#ff9fb4 100%)" },
  { id: "cherry",   name: C.pet.name,  icon: "cherry",   bg: "linear-gradient(160deg,#ffcf9f 0%,#f5a88f 60%,#d98aa8 100%)" },
  { id: "baby",     name: "Бебе",      icon: "baby",     bg: "linear-gradient(160deg,#ffd0e6 0%,#ff9fcb 60%,#c9a7ef 100%)" },
  { id: "trophies", name: "Трофеи",    icon: "trophies", bg: "linear-gradient(160deg,#ffe29a 0%,#ffb38a 60%,#ff8fb4 100%)" },
  { id: "profile",  name: "Досие",     icon: "profile",  bg: "linear-gradient(160deg,#6a4c9c 0%,#9c7fd0 60%,#e6a6cf 100%)" }
];

function badgeFor(id) {
  if (id === "missions") return data.quests.filter(q => role === "boss" ? q.status === "review" : ["new", "accepted"].includes(q.status)).length;
  if (id === "chat") return unreadCount();
  if (id === "cherry") return cherryState().needs ? "!" : 0;
  if (id === "rewards") return role === "boss" ? data.redemptions.filter(r => r.status === "pending").length : 0;
  return 0;
}

function renderHome() {
  const me = C.roles[role], e = earned(), { r } = rankOf(e), m = mood(), b = babyState();
  $("#sbAvatar").src = me.avatar;
  $("#sbName").textContent = me.name;
  $("#sbRank").textContent = role === "boss" ? me.title : r.name;
  $("#sbPoints").textContent = balance().toLocaleString("bg-BG");
  $("#sbStar").innerHTML = I("star");

  $("#wMood").innerHTML = `<div class="w-lbl">Настроение</div><div class="w-emoji">${icon(m.icon)}</div><div class="w-sub">${esc(m.label)}${m.mult > 1 ? ` · ×${m.mult}` : ""}</div>`;
  $("#wMood").onclick = role === "boss" ? openMoodPicker : () => toast(`Шефката е: ${m.label}${m.mult > 1 ? ` – точките са ×${m.mult}` : ""}`, m.icon);
  $("#wBaby").innerHTML = b.born
    ? `<div class="w-lbl">${esc(C.baby.name)}</div><div class="w-big">${I(C.baby.icon || "baby")} Тук е!</div><div class="w-sub">Нова глава</div>`
    : `<div class="w-lbl">${esc(C.baby.name)} идва</div><div class="w-big">${b.days > 0 ? b.days + " дни" : "Всеки момент!"}</div><div class="w-sub">${b.week}-а седмица</div>`;
  $("#wBaby").onclick = () => openView("baby");

  const active = data.quests.filter(q => ["new", "accepted"].includes(q.status));
  const urgent = active.find(q => q.urgent);
  const line = role === "agent"
    ? (urgent ? pick(C.lines.urgent) : active.length ? `${active.length} ${active.length === 1 ? "активна мисия" : "активни мисии"}. ${pick(C.lines.newMission)}` : pick(C.lines.idle))
    : `${roleName("agent")}: ${active.length} активни · ${data.quests.filter(q => q.status === "review").length} чакат теб`;
  $("#wNext").innerHTML = `<img src="${role === "agent" ? C.roles.boss.avatar : C.roles.agent.avatar}" alt=""><div class="w-line">${esc(line)}</div>`;
  $("#wNext").onclick = () => openView("missions");

  $("#appGrid").innerHTML = APPS.map(a => { const n = badgeFor(a.id); return `<button class="app" data-app="${a.id}"><div class="app-icon" style="background:${a.bg}">${icon(a.icon)}</div><div class="app-name">${esc(a.name)}</div>${n ? `<span class="badge">${n}</span>` : ""}</button>`; }).join("");
  $("#appGrid").querySelectorAll("[data-app]").forEach(b => b.onclick = () => { sfx.tap(); openView(b.dataset.app, b.querySelector(".app-icon")); });

  const panic = $("#panicBtn");
  panic.classList.toggle("hidden", role !== "boss" || b.born);
  if (role === "boss" && !panic._wired) { wirePanic(panic); panic._wired = true; }
}

// Задържане 1,5 s, за да не се натисне случайно.
function wirePanic(btn) {
  let t, start;
  btn.innerHTML = `<div class="fill"></div>${I("siren")}<span style="position:relative">${esc(C.emergency.title)}</span>`;
  const fill = () => btn.querySelector(".fill");
  const stop = () => { clearInterval(t); fill().style.width = "0"; };
  const begin = e => {
    e.preventDefault(); start = Date.now(); buzz(30);
    t = setInterval(() => { const p = Math.min(1, (Date.now() - start) / 1500); fill().style.width = p * 100 + "%"; if (p >= 1) { stop(); triggerEmergency(); } }, 30);
  };
  btn.addEventListener("touchstart", begin, { passive: false }); btn.addEventListener("mousedown", begin);
  ["touchend", "touchcancel", "mouseup", "mouseleave"].forEach(ev => btn.addEventListener(ev, stop));
}

// =====================================================================
// Приложенията
// =====================================================================
const VIEWS = {};
function openView(id, from) {
  view = id;
  const v = $("#view"), r = from?.getBoundingClientRect();
  v.style.setProperty("--ox", r ? r.left + r.width / 2 + "px" : "50%");
  v.style.setProperty("--oy", r ? r.top + r.height / 2 + "px" : "50%");
  v.classList.remove("leave", "enter"); void v.offsetWidth; v.classList.add("enter");
  $("#home").classList.add("hidden"); v.classList.remove("hidden");
  const a = APPS.find(x => x.id === id);
  $("#viewTitle").textContent = a ? a.name : "";
  if (id === "chat") localStorage.setItem("umnikovi-chat-read", Date.now());
  renderView();
}
function closeView() {
  view = null; const v = $("#view");
  $("#home").classList.remove("hidden"); renderHome();
  v.classList.remove("enter"); v.classList.add("leave");
  setTimeout(() => { if (!view) { v.classList.add("hidden"); v.classList.remove("leave"); } }, 300);
}
function setAction(fn) { const b = $("#viewAction"); b.innerHTML = icon("plus"); b.classList.toggle("hidden", !fn); b.onclick = fn ? () => { sfx.tap(); fn(); } : null; }
function renderView() {
  if (!view) return;
  const body = $("#viewBody"), keep = body.scrollTop;
  setAction(null);
  VIEWS[view]?.(body);
  if (view !== "chat") body.scrollTop = keep;
  $("#view").classList.remove("enter");
}
function render() { renderHome(); renderView(); }

// ---------- Мисии ----------
function missionCard(q) {
  const late = q.deadline && q.status !== "passed" && Date.now() > new Date(q.deadline).getTime();
  const statusTxt = { new: "Нова", accepted: "В изпълнение", review: "Чака одобрение", passed: "Изпълнена" }[q.status];
  const c = cat(q.category), canTick = role === "agent" && q.status === "accepted";
  let actions = "";
  if (role === "agent" && q.status === "new") actions = `<button class="btn ${q.urgent ? "red" : "primary"}" data-act="accept" data-id="${q.id}">Приемам мисията</button>`;
  if (role === "agent" && q.status === "accepted") actions = `<button class="btn cyan" data-act="done" data-id="${q.id}">${I("check")} Готово</button>`;
  if (role === "boss" && q.status === "review") actions = `<button class="btn primary" data-act="approve" data-id="${q.id}">Одобри</button><button class="btn" data-act="return" data-id="${q.id}">Върни</button>`;
  if (role === "boss" && ["new", "accepted"].includes(q.status)) actions = `<button class="btn small" data-act="delete" data-id="${q.id}">Отмени мисията</button>`;
  if (q.location && q.status !== "passed") actions = `<a class="btn small" href="${navUrl(q)}" target="_blank" rel="noopener">${I("compass")} Навигирай</a>` + actions;
  if (q.pin?.lat && q.status !== "passed") actions = `<button class="btn small" data-act="onmap" data-id="${q.id}">${I("map")} На картата</button>` + actions;
  const items = (q.items || []).map((it, i) => `<button class="m-item ${it.done ? "done" : ""}" ${canTick ? `data-tick="${q.id}" data-i="${i}"` : "disabled"}><span class="box">${it.done ? "✓" : ""}</span>${esc(it.t)}</button>`).join("");
  return `<div class="mission ${q.status} ${q.urgent ? "urgent" : ""}">
    <div class="m-top"><div class="m-head"><div class="m-cat">${icon(c.icon)}</div><div><div class="status ${q.urgent && q.status !== "passed" ? "urg" : q.status}">${q.urgent && q.status !== "passed" ? "Спешно · " : ""}${statusTxt}</div><div class="m-title">${esc(q.title)}</div></div></div><div class="m-stars">${stars(q.stars)}</div></div>
    <div class="m-meta">
      <span class="chip pts">${I("star")} ${q.points || (q.stars * C.pointsPerStar * (q.urgent ? C.urgentMultiplier : 1))}</span>
      ${q.urgent && q.urgentUntil && q.status !== "passed" ? `<span class="chip timer" data-until="${q.urgentUntil}">${I("hourglass")}</span>` : ""}
      ${q.reward ? `<span class="chip reward">${I("gift")} ${esc(q.reward)}</span>` : ""}
      ${q.deadline ? `<span class="chip ${late ? "late" : ""}">${I("stopwatch")} ${fmtDate(q.deadline)}</span>` : ""}
      ${q.location || q.city ? `<span class="chip">${I("pin")} ${esc(q.location || "")}${q.city && CITIES[q.city] ? `${q.location ? " · " : ""}${CITIES[q.city].name}` : ""}</span>` : ""}
      ${q.chapterId ? `<span class="chip">${I("story")} Глава</span>` : ""}
    </div>
    ${q.note ? `<div class="m-note">${esc(q.note)}</div>` : ""}
    ${items ? `<div class="m-items">${items}</div>` : ""}
    ${q.returnNote && q.status === "accepted" ? `<div class="m-note" style="color:#ffc2e0">↩ ${esc(q.returnNote)}</div>` : ""}
    ${q.photo ? `<img class="m-photo" src="${q.photo}" alt="">` : ""}
    ${q.doneNote ? `<div class="m-note">${I("chat")} ${esc(q.doneNote)}</div>` : ""}
    ${actions ? `<div class="m-actions">${actions}</div>` : ""}
  </div>`;
}

VIEWS.missions = body => {
  if (role === "boss") setAction(() => openMissionForm());
  const sortActive = (a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || (a.deadline || "9").localeCompare(b.deadline || "9");
  const order = role === "boss" ? ["review", "new", "accepted"] : ["new", "accepted", "review"];
  const active = order.flatMap(s => data.quests.filter(q => q.status === s).sort(sortActive));
  const done = passedQ().sort((a, b) => (b.passedAt || 0) - (a.passedAt || 0)).slice(0, 30);
  body.innerHTML = `<div class="seg"><button data-seg="active" class="${missionSeg === "active" ? "on" : ""}">Активни (${active.length})</button><button data-seg="done" class="${missionSeg === "done" ? "on" : ""}">Изпълнени (${passedQ().length})</button></div>` +
    (missionSeg === "active"
      ? (active.length ? active.map(missionCard).join("") : `<div class="empty">${icon("palm")}${role === "boss" ? C.texts.emptyBoss : C.texts.emptyAgent}</div>`)
      : (done.length ? done.map(missionCard).join("") : `<div class="empty">Още няма изпълнени мисии.</div>`));
  body.querySelectorAll("[data-seg]").forEach(b => b.onclick = () => { missionSeg = b.dataset.seg; renderView(); });
  body.querySelectorAll("[data-act]").forEach(b => b.onclick = () => missionAction(b.dataset.act, b.dataset.id));
  body.querySelectorAll("[data-tick]").forEach(b => b.onclick = () => {
    const q = data.quests.find(x => x.id === b.dataset.tick); if (!q) return;
    const items = q.items.map((it, i) => i === +b.dataset.i ? { ...it, done: !it.done } : it);
    sfx.tap(); store.quests.update(q.id, { items });
  });
  tick();
};

function missionAction(act, id) {
  const q = data.quests.find(x => x.id === id); if (!q) return;
  if (act === "accept") {
    store.quests.update(id, { status: "accepted", acceptedAt: Date.now(), returnNote: "" }); markSeen(id + "accepted");
    showCine(q);
  }
  if (act === "done") openDoneForm(q);
  if (act === "onmap") { mapCity = q.city; mapSel = "q" + q.id; mapView[q.city] = null; openView("map"); setTimeout(() => mapCtl?.focus(q.pin.lat, q.pin.lon), 400); }
  if (act === "approve") {
    const done = { ...q, doneAt: q.doneAt || Date.now() }, pts = pointsFor(done);
    store.quests.update(id, { status: "passed", passedAt: Date.now(), points: pts, moodAtPass: mood().id }); markSeen(id + "passed");
    sfx.passed(); toast(`Одобрено: +${pts} респект`);
  }
  if (act === "return") openReturnForm(q);
  if (act === "delete") confirmBox("Да отменя ли мисията?", () => store.quests.remove(id));
}

// ---------- История (глави) ----------
VIEWS.story = body => {
  body.innerHTML = C.chapters.map(ch => {
    const st = chapterState(ch), done = st.filter(s => s.status === "done").length;
    return `<div class="section-title">${I(ch.icon)} ${esc(ch.title)}</div>
      <div class="card"><div class="m-meta" style="margin:0 0 6px"><span class="chip">${done} / ${st.length}</span></div><div class="bar"><div style="width:${done / st.length * 100}%"></div></div></div>
      ${st.map(s => `<div class="row-item ${s.status === "done" ? "done" : ""}">
        <div class="ri-icon">${icon(s.status === "done" ? "check" : s.status === "active" ? "hourglass" : cat(s.category).icon)}</div>
        <div class="ri-body"><div class="ri-title">${esc(s.title)}</div><div class="ri-sub">${stars(s.stars)} ${s.items ? `· ${s.items.length} неща` : ""}</div></div>
        ${role === "boss" && s.status === "todo" ? `<button class="btn small primary" data-ch="${ch.id}" data-i="${s.i}">Пусни</button>` : ""}
      </div>`).join("")}`;
  }).join("");
  body.querySelectorAll("[data-ch]").forEach(b => b.onclick = () => {
    const ch = C.chapters.find(c => c.id === b.dataset.ch), s = ch.steps[+b.dataset.i];
    openMissionForm({ ...s, chapterId: ch.id, stepIndex: +b.dataset.i });
  });
};

// ---------- Награди ----------
VIEWS.rewards = body => {
  if (role === "boss") setAction(openRewardForm);
  const bal = balance();
  const items = [...data.rewards].sort((a, b) => a.cost - b.cost).map(r => `
    <div class="row-item"><div class="ri-icon">${icon(r.icon || "gift")}</div>
      <div class="ri-body"><div class="ri-title">${esc(r.title)}</div><div class="cost">${I("star")} ${r.cost.toLocaleString("bg-BG")}</div></div>
      ${role === "agent" ? `<button class="btn small ${bal >= r.cost ? "primary" : ""}" data-buy="${r.id}" ${bal >= r.cost ? "" : "disabled"}>Купи</button>` : `<button class="btn small" data-delr="${r.id}" aria-label="Махни" style="width:44px;padding:8px">${icon("close")}</button>`}
    </div>`).join("");
  const pend = data.redemptions.filter(r => r.status === "pending").map(r => `
    <div class="row-item"><div class="ri-icon">${icon("hourglass")}</div><div class="ri-body"><div class="ri-title">${esc(r.title)}</div><div class="cost">${I("star")} ${r.cost}</div></div>
      ${role === "boss" ? `<button class="btn small primary" data-rdone="${r.id}">Изпълнено</button>` : ""}</div>`).join("");
  body.innerHTML = `<div class="card balance">${icon("star")}<div><div class="stat-lbl">Наличен респект</div><div class="stat-num">${bal.toLocaleString("bg-BG")}</div></div></div>` +
    `<div class="section-title">${esc(C.shopName || "Ann Store")}</div>` + (items || `<div class="empty">${icon("gift")}${role === "boss" ? "Добави награди с ＋ горе вдясно." : `Още няма награди в ${esc(C.shopName || "Ann Store")}.`}</div>`) +
    (pend ? `<div class="section-title">Чакат изпълнение</div>${pend}` : "");
  body.querySelectorAll("[data-buy]").forEach(b => b.onclick = () => {
    const r = data.rewards.find(x => x.id === b.dataset.buy); if (!r || balance() < r.cost) return;
    confirmBox(`Да купиш ли „${r.title}“ за ${r.cost} респект?`, () => { store.redemptions.add({ rewardId: r.id, title: r.title, cost: r.cost, status: "pending" }); sfx.ping(); toast("Купено! Шефката ще го изпълни.", "gift"); });
  });
  body.querySelectorAll("[data-delr]").forEach(b => b.onclick = () => confirmBox("Да махна ли наградата?", () => store.rewards.remove(b.dataset.delr)));
  body.querySelectorAll("[data-rdone]").forEach(b => b.onclick = () => store.redemptions.update(b.dataset.rdone, { status: "done", doneAt: Date.now() }));
};

// ---------- Съобщения ----------
VIEWS.chat = body => {
  localStorage.setItem("umnikovi-chat-read", Date.now());
  const msgs = [...data.messages].sort((a, b) => a.at - b.at).slice(-150);
  const quick = role === "boss" ? ["Къде си?", "Побързай! ⏳", "Обичам те ❤️", "Браво! 👏", "Купи и сладолед 🍦"] : ["На път съм 🚗", "5 минути ⏱️", "Готово ✅", "Обичам те ❤️", "Нещо друго? 🛒"];
  body.innerHTML = `<div class="chat">${msgs.map(m => m.type === "meet"
    ? `<div class="msg meet ${m.from === role ? "me" : "them"}"><div class="mt-head">${I("meet")} Среща</div><div class="mt-place">${esc(m.place || "")}</div>${m.meetAt ? `<div>${fmtDate(m.meetAt)}</div>` : ""}${typeof m.lat === "number" ? `<a class="btn small" href="https://maps.apple.com/?ll=${m.lat},${m.lon}&q=${encodeURIComponent(m.place || "")}" target="_blank" rel="noopener">${I("compass")} Навигирай</a>` : ""}<span class="time">${fmtTime(m.at)}</span></div>`
    : `<div class="msg ${m.from === role ? "me" : "them"}">${esc(m.text)}<span class="time">${fmtTime(m.at)}</span></div>`).join("") || `<div class="empty">${icon("chat")}Още няма съобщения.</div>`}</div>
    <div class="quick-replies">${quick.map(q => `<button data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>
    <div class="composer"><input id="chatIn" placeholder="Съобщение…" maxlength="300"><button class="btn primary" id="chatSend" aria-label="Изпрати">${icon("send")}</button></div>`;
  const send = t => { t = t.trim(); if (!t) return; store.messages.add({ from: role, text: t, at: Date.now() }); sfx.tap(); };
  body.querySelectorAll("[data-q]").forEach(b => b.onclick = () => send(b.dataset.q));
  $("#chatSend").onclick = () => { send($("#chatIn").value); $("#chatIn").value = ""; };
  $("#chatIn").onkeydown = e => { if (e.key === "Enter") { send(e.target.value); e.target.value = ""; } };
  body.scrollTop = body.scrollHeight;
};

// ---------- Карта ----------
// Реалните карти на София, Бургас и Габрово (OpenStreetMap, собствен стил, maps.js):
// избор на град, местене и приближаване, забележителности и карфици на мисиите.
const hasPin = q => q.pin && typeof q.pin.lat === "number";
function navUrl(q) {
  if (hasPin(q)) return `https://maps.apple.com/?ll=${q.pin.lat},${q.pin.lon}&q=${encodeURIComponent(q.landmark || q.location || q.title || "Мисия")}`;
  return `https://maps.apple.com/?q=${encodeURIComponent([q.location, CITIES[q.city]?.name].filter(Boolean).join(", "))}`;
}
const lmUrl = (city, l) => `https://maps.apple.com/?ll=${l.lat},${l.lon}&q=${encodeURIComponent(l.name + ", " + CITIES[city].name)}`;
const mapTools = `<div class="map-tools"><button data-z="in" aria-label="Приближи">+</button><button data-z="out" aria-label="Отдалечи">−</button><button data-z="all" aria-label="Целия център">⤢</button></div>
  <a class="map-attr" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>`;
const wireTools = (root, ctl) => root.querySelectorAll("[data-z]").forEach(b => b.onclick = e => { e.stopPropagation(); sfx.tap(); b.dataset.z === "in" ? ctl.zoom(1.6) : b.dataset.z === "out" ? ctl.zoom(1 / 1.6) : ctl.reset(); });
let mapCtl = null, mapView = {};
// Личните места (колекция places в базата; само двата профила ги виждат).
const PC = () => C.placeCategories || {};
const pcat = id => PC()[id] || { label: "Място", icon: "pin", color: "#ff3fa4" };
const placesIn = city => data.places.filter(p => p.city === city && typeof p.lat === "number");
const placeMarks = city => placesIn(city).map(p => ({ id: p.id, lat: p.lat, lon: p.lon, name: esc(p.name), color: pcat(p.cat).color, body: iconBody(pcat(p.cat).icon) }));
const placeUrl = p => `https://maps.apple.com/?ll=${p.lat},${p.lon}&q=${encodeURIComponent(p.name)}`;

VIEWS.map = body => {
  const keys = cityKeys(); if (!keys.includes(mapCity)) mapCity = keys[0];
  const c = CITIES[mapCity], active = data.quests.filter(q => ["new", "accepted"].includes(q.status));
  const here = active.filter(q => q.city === mapCity && hasPin(q));
  const selPlace = mapSel?.startsWith("p:") ? data.places.find(p => "p:" + p.id === mapSel) : null;
  const sel = !selPlace && mapSel && (c.landmarks.find(l => l.id === mapSel) || here.find(q => "q" + q.id === mapSel));
  const mine = placesIn(mapCity);
  const places = [["Супермаркет", "shop"], ["Аптека", "pharmacy"], ["Болница", "hospital"], ["Бензиностанция", "fuel"]];
  const withLoc = active.filter(q => q.location || hasPin(q));
  body.innerHTML = `<div class="city-tabs">${keys.map(k => `<button data-city="${k}" class="${k === mapCity ? "on" : ""}">${esc(CITIES[k].name)}</button>`).join("")}</div>
    <div class="map-wrap"><div class="map-stage" id="mapStage"></div><div class="map-city">${esc(c.name)}</div>${mapTools}${role === "boss" ? `<button class="map-add" id="addPlace">${I("plus")} Място</button>` : ""}</div>
    <div class="map-hint">${here.length ? `${here.length} ${here.length === 1 ? "мисия" : "мисии"} на картата · ` : ""}Влачи, щипни или докосни място</div>
    ${selPlace ? `<div class="card lm-card"><div class="pl-head"><div class="pl-ic" style="border-color:${pcat(selPlace.cat).color}">${icon(pcat(selPlace.cat).icon)}</div><div><div class="lm-name">${esc(selPlace.name)}</div><div class="lm-desc" style="margin:0">${esc(pcat(selPlace.cat).label)}${selPlace.note ? " · " + esc(selPlace.note) : ""}</div></div></div>
      <div class="pl-actions">${role === "boss" ? `<button class="btn small primary" id="plMission">${I("missions")} Мисия тук</button>` : ""}<button class="btn small ${role === "boss" ? "" : "primary"}" id="plMeet">${I("meet")} Среща тук</button><a class="btn small" href="${placeUrl(selPlace)}" target="_blank" rel="noopener">${I("compass")} Навигирай</a>${role === "boss" ? `<button class="btn small" id="plEdit">Редактирай</button>` : ""}</div></div>` : ""}
    ${sel ? (sel.title !== undefined
      ? `<div class="card lm-card"><div class="lm-name">${esc(sel.title)}</div><div class="lm-desc">${esc(sel.landmark || sel.location || "")}${sel.urgent ? " · спешно" : ""}</div><div class="row"><a class="btn small primary" href="${navUrl(sel)}" target="_blank" rel="noopener">${I("compass")} Навигирай</a><button class="btn small" id="toMissions">${I("missions")} Към мисията</button></div></div>`
      : `<div class="card lm-card"><div class="lm-name">${esc(sel.name)}</div><div class="lm-desc">${esc(sel.desc)}</div><div class="row"><a class="btn small primary" href="${lmUrl(mapCity, sel)}" target="_blank" rel="noopener">${I("compass")} Навигирай</a>${role === "boss" ? `<button class="btn small" id="lmMission">${I("plus")} Мисия тук</button>` : ""}</div></div>`) : ""}
    ${mine.length ? `<div class="section-title">Нашите места · ${esc(c.name)}</div>${Object.keys(PC()).filter(k => mine.some(p => p.cat === k)).map(k => `<div class="pl-group"><div class="pl-glabel">${I(pcat(k).icon)} ${esc(pcat(k).label)}</div><div class="chips">${mine.filter(p => p.cat === k).map(p => `<button data-pl="${p.id}">${esc(p.name)}</button>`).join("")}</div></div>`).join("")}` : (role === "boss" ? `<div class="map-hint">Добави вашите места с „＋ Място“: магазини, заведения, домове, работа, места за среща.</div>` : "")}
    <div class="section-title">Мисии с място</div>` +
    (withLoc.length ? withLoc.map(q => `<div class="row-item"><div class="ri-icon">${icon(q.urgent ? "siren" : "pin")}</div><div class="ri-body"><div class="ri-title">${esc(q.title)}</div><div class="ri-sub">${esc([q.landmark || q.location, CITIES[q.city]?.name].filter(Boolean).join(" · "))}</div></div>${hasPin(q) ? `<button class="btn small" data-show="${q.id}" aria-label="Покажи на картата" style="width:48px;padding:6px">${icon("map")}</button>` : ""}<a class="btn small primary" href="${navUrl(q)}" target="_blank" rel="noopener" aria-label="Навигирай" style="width:48px;padding:6px">${icon("compass")}</a></div>`).join("")
      : `<div class="empty">${icon("map")}Няма активни мисии с място. ${role === "boss" ? "Сложи карфица, когато даваш мисия." : "Шефката може да сложи карфица към мисия."}</div>`) +
    `<div class="section-title">Най-близо до мен</div>` +
    places.map(([p, ic]) => `<a class="row-item" href="https://maps.apple.com/?q=${encodeURIComponent(p)}" target="_blank" rel="noopener"><div class="ri-icon">${icon(ic)}</div><div class="ri-body"><div class="ri-title">${p}</div><div class="ri-sub">Отвори в Карти</div></div></a>`).join("");

  mapCtl?.destroy();
  const focusQ = sel && sel.title !== undefined ? sel : null;
  mountMap($("#mapStage"), mapCity, {
    pins: here.map(q => ({ id: q.id, lat: q.pin.lat, lon: q.pin.lon, urgent: q.urgent })),
    places: placeMarks(mapCity),
    sel: sel && sel.title === undefined ? sel.id : null,
    view: mapView[mapCity],
    onView: v => { mapView[mapCity] = v; },
    onTap: hit => { sfx.tap(); mapSel = hit.pin ? "q" + hit.pin : hit.place ? "p:" + hit.place : hit.lm || null; renderView(); }
  }).then(ctl => { mapCtl = ctl; if (!ctl) return; wireTools(body, ctl); if (body._focus) { ctl.focus(body._focus.lat, body._focus.lon); body._focus = null; } });
  body.querySelectorAll("[data-city]").forEach(b => b.onclick = () => { if (b.dataset.city === mapCity) return; sfx.tap(); mapCity = b.dataset.city; mapSel = null; localStorage.setItem("umnikovi-city", mapCity); renderView(); });
  body.querySelectorAll("[data-show]").forEach(b => b.onclick = () => { const q = data.quests.find(x => x.id === b.dataset.show); if (!q) return; mapCity = q.city; mapSel = "q" + q.id; body._focus = q.pin; renderView(); body.scrollTop = 0; });
  $("#toMissions")?.addEventListener("click", () => openView("missions"));
  $("#addPlace")?.addEventListener("click", () => openPlaceForm({ city: mapCity }));
  body.querySelectorAll("[data-pl]").forEach(b => b.onclick = () => { const p = data.places.find(x => x.id === b.dataset.pl); if (!p) return; mapSel = "p:" + p.id; body._focus = p; renderView(); body.scrollTop = 0; });
  if (selPlace) {
    $("#plMission")?.addEventListener("click", () => openMissionForm({ location: selPlace.name, city: selPlace.city, pin: { lat: selPlace.lat, lon: selPlace.lon }, landmark: selPlace.name, category: selPlace.cat === "market" || selPlace.cat === "mall" ? "shop" : undefined }));
    $("#plMeet").onclick = () => openMeetForm(selPlace);
    $("#plEdit")?.addEventListener("click", () => openPlaceForm(selPlace));
  }
  $("#lmMission")?.addEventListener("click", () => openMissionForm({ location: sel.name, city: mapCity, pin: { lat: sel.lat, lon: sel.lon }, landmark: sel.name }));
};

// Избор на място върху реалната карта (в „Нова мисия“). Отваря се над формата и я връща.
function openPinPicker(cur, done, title = "Къде е мисията?") {
  const card = $("#modalCard"), formNodes = [...card.childNodes];
  let city = cur?.city || mapCity, pt = cur?.pin && typeof cur.pin.lat === "number" ? cur.pin : null, landmark = cur?.landmark || "", ctl = null, view = null;
  const back = () => { ctl?.destroy(); card.replaceChildren(...formNodes); };
  const draw = () => {
    card.innerHTML = `<h3>${esc(title)}</h3>
      <div class="city-tabs">${cityKeys().map(k => `<button data-pc="${k}" class="${k === city ? "on" : ""}">${esc(CITIES[k].name)}</button>`).join("")}</div>
      <div class="map-wrap pick"><div class="map-stage" id="pickStage"></div>${mapTools}</div>
      <div class="map-hint" style="margin-top:0">${pt ? (landmark ? `Избрано: ${esc(landmark)}` : "Карфицата е поставена") : "Докосни улица или забележителност"}</div>
      <div class="row"><button class="btn" id="ppBack">Назад</button><button class="btn primary" id="ppOk" ${pt ? "" : "disabled"}>Готово</button></div>`;
    ctl?.destroy();
    mountMap(card.querySelector("#pickStage"), city, {
      pick: pt, view, sel: CITIES[city].landmarks.find(l => l.name === landmark)?.id, places: placeMarks(city),
      onView: v => { view = v; },
      onTap: hit => {
        if (hit.lm) { const l = CITIES[city].landmarks.find(x => x.id === hit.lm); pt = { lat: l.lat, lon: l.lon }; landmark = l.name; }
        else if (hit.place) { const p = data.places.find(x => x.id === hit.place); if (!p) return; pt = { lat: p.lat, lon: p.lon }; landmark = p.name; }
        else if (hit.lat) { pt = { lat: hit.lat, lon: hit.lon }; landmark = ""; } else return;
        sfx.tap(); buzz(15); draw();
      }
    }).then(c => { ctl = c; if (c) wireTools(card, c); });
    card.querySelectorAll("[data-pc]").forEach(b => b.onclick = () => { if (b.dataset.pc === city) return; city = b.dataset.pc; pt = null; landmark = ""; view = null; draw(); });
    card.querySelector("#ppBack").onclick = back;
    card.querySelector("#ppOk").onclick = () => { back(); done({ city, pin: pt, landmark }); };
  };
  draw();
}

// ---------- Лично място: добавяне / редактиране ----------
function openPlaceForm(p = {}) {
  const editing = !!p.id;
  let cat = p.cat || "market", place = typeof p.lat === "number" ? { city: p.city, pin: { lat: p.lat, lon: p.lon } } : null;
  const city = () => place?.city || p.city || mapCity;
  modal(`<h3>${editing ? "Редактирай място" : "Ново място"}</h3>
    <label class="lbl">Категория</label>
    <div class="chips" id="pCats">${Object.entries(PC()).map(([k, c]) => `<button data-pc="${k}">${I(c.icon)} ${esc(c.label)}</button>`).join("")}</div>
    <input id="pName" placeholder="Име (напр. Лидл до нас, У мама)" maxlength="50" value="${esc(p.name || "")}">
    <input id="pNote" placeholder="Бележка (по желание)" maxlength="80" value="${esc(p.note || "")}">
    <div class="loc-pick"><button class="btn small" id="pPin" type="button">${I("map")} ${place ? "Премести пина" : "Постави пин на картата"}</button><span class="loc-val" id="pPinVal"></span></div>
    <div class="muted" style="font-size:13px">Вижда се само от двата профила. Не се записва адрес, само точката на картата.</div>
    <button class="btn primary" id="pSave">Запази</button>
    ${editing ? `<button class="btn" id="pDel">Изтрий мястото</button>` : ""}`, m => {
    const paint = () => { m.querySelectorAll("[data-pc]").forEach(b => b.classList.toggle("on", b.dataset.pc === cat)); m.querySelector("#pPinVal").textContent = place ? CITIES[place.city].name + " · пинът е поставен" : CITIES[city()]?.name || ""; };
    m.querySelectorAll("[data-pc]").forEach(b => b.onclick = () => { cat = b.dataset.pc; paint(); });
    m.querySelector("#pPin").onclick = () => openPinPicker(place || { city: city() }, r => { place = { city: r.city, pin: r.pin }; paint(); }, "Къде е мястото?");
    m.querySelector("#pSave").onclick = () => {
      const name = m.querySelector("#pName").value.trim(); if (!name) return m.querySelector("#pName").focus();
      if (!place?.pin) return toast("Постави пин на картата", "pin");
      const rec = { cat, name, note: m.querySelector("#pNote").value.trim(), city: place.city, lat: place.pin.lat, lon: place.pin.lon };
      if (editing) store.places.update(p.id, rec); else store.places.add({ ...rec, by: role });
      mapCity = place.city; closeModal(); sfx.ping(); toast(editing ? "Мястото е обновено" : "Мястото е запазено", pcat(cat).icon);
    };
    m.querySelector("#pDel")?.addEventListener("click", () => confirmBox(`Да изтрия ли „${p.name}“?`, () => { store.places.remove(p.id); mapSel = null; }));
    paint();
  });
}

// ---------- Среща тук: съобщение с мястото и часа ----------
function openMeetForm(p) {
  const d = new Date(Date.now() + 3600e3); d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
  const local = new Date(d - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
  modal(`<h3>Среща тук</h3><div class="muted">${esc(p.name)} · ${esc(CITIES[p.city]?.name || "")}</div>
    <label class="lbl">Кога</label><input id="mtAt" type="datetime-local" value="${local}">
    <input id="mtNote" placeholder="Бележка (по желание)" maxlength="80">
    <button class="btn primary" id="mtSave">${I("meet")} Изпрати поканата</button>`, m => {
    m.querySelector("#mtSave").onclick = () => {
      const at = m.querySelector("#mtAt").value, note = m.querySelector("#mtNote").value.trim();
      const when = at ? new Date(at) : null;
      store.messages.add({ from: role, at: Date.now(), type: "meet", placeId: p.id, place: p.name, lat: p.lat, lon: p.lon, meetAt: when ? when.toISOString() : "", text: `Среща: ${p.name}${when ? " · " + fmtDate(when) : ""}${note ? " – " + note : ""}` });
      closeModal(); sfx.ping(); toast("Поканата е изпратена", "meet");
    };
  });
}

// ---------- Чери ----------
VIEWS.cherry = body => {
  const s = cherryState(), c = data.meta.cherry || {};
  const meter = (lbl, v, cls) => `<div class="meter"><div class="m-lbl"><span>${lbl}</span><span>${v}%</span></div><div class="bar ${cls}"><div style="width:${v}%"></div></div></div>`;
  body.innerHTML = `<div class="pet-hero"><img src="${C.pet.image}" alt=""><div class="ph-name">${esc(C.pet.name)}</div><div class="muted" style="font-size:12px">${esc(C.pet.breed)} · талисман на дома</div><div class="pet-say">${esc(s.say)}</div></div>
    <div class="card" style="margin-top:16px">${meter(I("bone") + "Ситост", s.food, "green")}${meter(I("leash") + "Разходка", s.walk, "cyan")}${meter(I("ball") + "Игра", s.play, "")}</div>
    <div class="pet-actions"><button class="btn" data-pet="fed">${I("bone")}Нахрани</button><button class="btn" data-pet="walked">${I("leash")}Разходка</button><button class="btn" data-pet="played">${I("ball")}Игра</button></div>
    <div class="stat-grid" style="margin-top:12px"><div class="stat"><div class="stat-num">${c.walks || 0}</div><div class="stat-lbl">разходки общо</div></div><div class="stat"><div class="stat-num">${c.fedAt ? fmtTime(c.fedAt) : "–"}</div><div class="stat-lbl">последно хранене</div></div></div>
    ${role === "boss" ? `<button class="btn primary" style="width:100%;margin-top:12px" id="petMission">Дай мисия за ${esc(C.pet.name)}</button>` : ""}`;
  body.querySelectorAll("[data-pet]").forEach(b => b.onclick = () => {
    const k = b.dataset.pet, patch = { cherry: { [k + "At"]: Date.now() } };
    if (k === "walked") patch.cherry.walks = (c.walks || 0) + 1;
    store.setMeta(patch); sfx.ping(); buzz(40);
    toast({ fed: "Ням-ням!", walked: "Ура, навън!", played: "Още, още!" }[k], k);
  });
  $("#petMission")?.addEventListener("click", () => openMissionForm({ title: `Разходка на ${C.pet.name}`, stars: 1, category: "pet" }));
};

// ---------- Бебе ----------
VIEWS.baby = body => {
  const b = babyState(), ch = C.chapters[0], st = ch ? chapterState(ch) : [], done = st.filter(s => s.status === "done").length;
  body.innerHTML = (b.born
    ? `<div class="baby-count"><div class="bc-num">${icon(C.baby.icon || "baby")}</div><div class="bc-lbl">${esc(C.baby.name)} е тук!</div></div>`
    : `<div class="baby-count"><div class="bc-num">${Math.max(0, b.days)}</div><div class="bc-lbl">дни до срока · ${new Date(C.baby.dueDate).toLocaleDateString("bg-BG")}</div></div>
       <div class="card"><div class="m-lbl" style="display:flex;justify-content:space-between;font-weight:700;font-size:13px"><span>${b.week}-а седмица</span><span>${Math.round(b.week / 40 * 100)}%</span></div><div class="bar"><div style="width:${Math.min(100, b.week / 40 * 100)}%"></div></div></div>`) +
    (ch ? `<div class="section-title">${I(ch.icon)} ${esc(ch.title)}</div><div class="card"><div class="stat-lbl">Готовност</div><div class="stat-num">${done} / ${st.length}</div><div class="bar green"><div style="width:${done / st.length * 100}%"></div></div><button class="btn" style="width:100%;margin-top:12px" id="toStory">Към главата</button></div>` : "") +
    `<div class="section-title">${esc(C.emergency.title)}</div><div class="card"><div class="m-note" style="margin:0">${role === "boss" ? "Когато започне, задръж червения бутон на началния екран 1,5 секунди. На телефона на Радион тръгва аларма с чеклист, а при теб се отваря готов SMS до него." : "Когато Анна натисне бутона, телефонът ти включва аларма и чеклист. Дръж приложението отворено и звука включен."}</div>
     <div class="m-items">${C.emergency.checklist.map(t => `<div class="m-item"><span class="box"></span>${esc(t)}</div>`).join("")}</div></div>` +
    (role === "boss" ? `<button class="btn ${b.born ? "" : "primary"}" style="width:100%;margin-top:6px" id="bornBtn">${b.born ? "Скрий „бебето е тук“" : `${I(C.baby.icon || "baby")} Бебето се роди!`}</button>` : "");
  $("#toStory")?.addEventListener("click", () => openView("story"));
  $("#bornBtn")?.addEventListener("click", () => confirmBox(b.born ? "Да върна ли отброяването?" : "Бебето се роди?", () => { store.setMeta({ babyBorn: !b.born }); if (!b.born) { sfx.passed(); buzz([100, 50, 100, 50, 300]); } }));
};

// ---------- Трофеи ----------
VIEWS.trophies = body => {
  const got = new Set(gotAchievements().map(a => a.id));
  body.innerHTML = `<div class="card"><div class="stat-lbl">Отключени</div><div class="stat-num">${got.size} / ${C.achievements.length}</div><div class="bar"><div style="width:${got.size / C.achievements.length * 100}%"></div></div></div>
    <div class="trophies">${C.achievements.map(a => `<div class="trophy ${got.has(a.id) ? "got" : "locked"}"><div class="t-icon">${icon(a.icon)}</div><div class="t-title">${esc(a.title)}</div><div class="t-desc">${esc(a.desc)}</div></div>`).join("")}</div>`;
};

// ---------- Досие ----------
VIEWS.profile = body => {
  const e = earned(), { r, next } = rankOf(e), pct = next ? Math.round((e - r.min) / (next.min - r.min) * 100) : 100;
  const p = passedQ(), ag = C.roles.agent;
  body.innerHTML = `<div class="card profile-hero"><img src="${ag.avatar}" alt=""><div style="flex:1"><div class="ph-name">${esc(ag.name)}</div><div class="ph-title">${esc(r.name)}</div>
      <div class="bar"><div style="width:${pct}%"></div></div><div class="stat-lbl" style="margin-top:4px">${next ? `${(next.min - e).toLocaleString("bg-BG")} до „${esc(next.name)}“` : "Максимален ранг"}</div></div></div>
    <div class="section-title">Умения</div>
    <div class="card">${skillLevels().map(s => `<div class="skill"><span>${esc(s.name)}</span><div class="bar"><div style="width:${s.prog * 100}%"></div></div><span class="lv">${s.level}</span></div>`).join("")}</div>
    <div class="section-title">Статистика</div>
    <div class="stat-grid">
      <div class="stat"><div class="stat-num">${p.length}</div><div class="stat-lbl">изпълнени мисии</div></div>
      <div class="stat"><div class="stat-num">${p.filter(onTime).length}</div><div class="stat-lbl">навреме</div></div>
      <div class="stat"><div class="stat-num">${p.filter(q => q.urgent).length}</div><div class="stat-lbl">спешни</div></div>
      <div class="stat"><div class="stat-num">${I("flame")} ${streak()}</div><div class="stat-lbl">поредни дни</div></div>
      <div class="stat"><div class="stat-num">${e.toLocaleString("bg-BG")}</div><div class="stat-lbl">общо респект</div></div>
      <div class="stat"><div class="stat-num">${gotAchievements().length}</div><div class="stat-lbl">трофеи</div></div>
    </div>
    ${role === "boss" ? `<div class="section-title">Настройки на шефката</div>
      <div class="card"><label class="lbl">Телефон на ${esc(roleName("agent"))} (за SMS при „${esc(C.emergency.title)}“)</label><div style="height:10px"></div>
      <div class="row"><input id="agentPhone" type="tel" placeholder="+359…" value="${esc(localStorage.getItem("umnikovi-agent-phone") || "")}"><button class="btn primary" id="savePhone" style="flex:0 0 auto">Запази</button></div>
      <div class="stat-lbl" style="margin-top:6px">Пази се само на този телефон.</div></div>` : ""}
    <button class="btn" style="width:100%;margin-top:18px" id="logoutBtn">Изход</button>
    <div class="muted" style="font-size:11px;text-align:center;margin-top:10px">${store.mode === "cloud" ? "Синхронизирано между двата телефона" : "Демо режим: данните са само на това устройство"}</div>`;
  $("#savePhone")?.addEventListener("click", () => { localStorage.setItem("umnikovi-agent-phone", $("#agentPhone").value.trim()); toast("Запазено", "check"); });
  $("#logoutBtn").onclick = () => confirmBox("Да изляза ли?", async () => { await store.signOut(); location.reload(); });
};

// =====================================================================
// Модални форми
// =====================================================================
function modal(html, bind) {
  $("#modalCard").innerHTML = html; $("#modal").classList.remove("hidden");
  $("#modal").onclick = e => { if (e.target.id === "modal") closeModal(); };
  bind?.($("#modalCard"));
}
function closeModal() { $("#modal").classList.add("hidden"); $("#modalCard").innerHTML = ""; }
function confirmBox(text, yes) {
  modal(`<h3>${esc(text)}</h3><div class="row"><button class="btn" id="cNo">Не</button><button class="btn primary" id="cYes">Да</button></div>`,
    m => { m.querySelector("#cNo").onclick = closeModal; m.querySelector("#cYes").onclick = () => { closeModal(); yes(); }; });
}

function openMoodPicker() {
  modal(`<h3>КАК СИ ДНЕС?</h3><div class="muted" style="font-size:13px">Настроението ти умножава точките на ${esc(roleName("agent"))}.</div>
    ${C.moods.map(m => `<button class="row-item ${data.meta.mood === m.id ? "sel" : ""}" data-mood="${m.id}" style="margin:0;text-align:left"><div class="ri-icon">${icon(m.icon)}</div><div class="ri-body"><div class="ri-title">${esc(m.label)}</div><div class="ri-sub">${m.mult > 1 ? `точките ×${m.mult}` : "нормални точки"}</div></div>${data.meta.mood === m.id ? `<div class="ri-icon" style="width:34px;height:34px">${icon("check")}</div>` : ""}</button>`).join("")}`,
    md => md.querySelectorAll("[data-mood]").forEach(b => b.onclick = () => { store.setMeta({ mood: b.dataset.mood, moodAt: Date.now() }); closeModal(); sfx.ping(); }));
}

function openMissionForm(pre = {}) {
  let st = pre.stars || 2, category = pre.category || "shop", urgent = !!pre.urgent, mins = 60, place = pre.pin ? { city: pre.city, pin: pre.pin, landmark: pre.landmark || "" } : null;
  modal(`<h3>${pre.chapterId ? "МИСИЯ ОТ ГЛАВАТА" : "НОВА МИСИЯ"}</h3>
    ${pre.chapterId ? "" : `<div class="chips">${C.quickMissions.map((q, i) => `<button data-q="${i}">${I(cat(q.category).icon)} ${esc(q.title)}</button>`).join("")}</div>`}
    <input id="mTitle" placeholder="Какво трябва да се направи?" maxlength="120" value="${esc(pre.title || "")}">
    <label class="lbl">Категория</label>
    <div class="chips" id="mCats">${Object.entries(C.categories).map(([k, c]) => `<button data-c="${k}">${I(c.icon)} ${esc(c.label)}</button>`).join("")}</div>
    <label class="lbl">Трудност</label>
    <div class="star-pick">${[1, 2, 3, 4, 5].map(n => `<button data-s="${n}">★</button>`).join("")}</div>
    <div class="toggle" id="mUrgent"><span>${I("siren")} Спешно (×${C.urgentMultiplier} точки)</span><span class="sw"></span></div>
    <div class="chips hidden" id="mMins">${[15, 30, 60, 120].map(m => `<button data-m="${m}">${m < 60 ? m + " мин" : m / 60 + " ч"}</button>`).join("")}</div>
    <label class="lbl">Списък (по един на ред, по желание)</label>
    <textarea id="mItems" rows="3" placeholder="Мляко&#10;Хляб&#10;Банани">${esc((pre.items || []).join("\n"))}</textarea>
    <input id="mReward" placeholder="Награда (по желание)" maxlength="80">
    <label class="lbl">Място (по желание)</label>
    <input id="mLoc" placeholder="напр. Лидл до нас" maxlength="80" value="${esc(pre.location || "")}">
    <div class="loc-pick"><button class="btn small" id="mPinBtn" type="button">${I("map")} Сложи на картата</button><span class="loc-val" id="mPinVal"></span></div>
    <label class="lbl">Срок (по желание)</label>
    <input id="mDeadline" type="datetime-local">
    <textarea id="mNote" rows="2" placeholder="Подробности (по желание)"></textarea>
    <button class="btn primary" id="mSave">Изпрати мисията</button>`, m => {
    const paint = () => {
      m.querySelectorAll("[data-s]").forEach(b => b.classList.toggle("on", +b.dataset.s <= st));
      m.querySelectorAll("[data-c]").forEach(b => b.classList.toggle("on", b.dataset.c === category));
      m.querySelector("#mUrgent").classList.toggle("on", urgent);
      m.querySelector("#mMins").classList.toggle("hidden", !urgent);
      m.querySelectorAll("[data-m]").forEach(b => b.classList.toggle("on", +b.dataset.m === mins));
    };
    m.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { st = +b.dataset.s; paint(); });
    m.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { category = b.dataset.c; paint(); });
    m.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { mins = +b.dataset.m; paint(); });
    m.querySelector("#mUrgent").onclick = () => { urgent = !urgent; paint(); };
    m.querySelectorAll("[data-q]").forEach(b => b.onclick = () => {
      const q = C.quickMissions[b.dataset.q];
      m.querySelector("#mTitle").value = q.title; st = q.stars; category = q.category; urgent = !!q.urgent;
      m.querySelector("#mItems").value = (q.items || []).join("\n"); paint();
    });
    const showPin = () => { m.querySelector("#mPinVal").textContent = place ? `${CITIES[place.city]?.name || ""}${place.landmark ? " · " + place.landmark : " · отбелязано"}` : ""; };
    showPin();
    m.querySelector("#mPinBtn").onclick = () => openPinPicker(place, p => { place = p; showPin(); if (p.landmark && !m.querySelector("#mLoc").value.trim()) m.querySelector("#mLoc").value = p.landmark; });
    paint();
    m.querySelector("#mSave").onclick = () => {
      const title = m.querySelector("#mTitle").value.trim(); if (!title) return m.querySelector("#mTitle").focus();
      const deadline = m.querySelector("#mDeadline").value;
      const items = m.querySelector("#mItems").value.split("\n").map(s => s.trim()).filter(Boolean).map(t => ({ t, done: false }));
      const q = { title, stars: st, category, urgent, items, status: "new",
        deadline: deadline ? new Date(deadline).toISOString() : "",
        reward: m.querySelector("#mReward").value.trim(), location: m.querySelector("#mLoc").value.trim(), note: m.querySelector("#mNote").value.trim() };
      if (urgent) q.urgentUntil = new Date(Date.now() + mins * 60e3).toISOString();
      if (pre.chapterId) { q.chapterId = pre.chapterId; q.stepIndex = pre.stepIndex; }
      if (place) { q.city = place.city; q.pin = place.pin; q.landmark = place.landmark || ""; }
      store.quests.add(q); closeModal(); urgent ? sfx.urgent() : sfx.ping(); toast(urgent ? "Спешната мисия е изпратена" : "Мисията е изпратена", urgent ? "siren" : "send");
    };
  });
}

function openDoneForm(q) {
  let photo = "";
  const left = (q.items || []).filter(i => !i.done).length;
  modal(`<h3>МИСИЯТА Е ГОТОВА?</h3><div class="muted">${esc(q.title)}</div>
    ${left ? `<div class="m-note" style="color:var(--yellow)">${left} неща от списъка не са отметнати.</div>` : ""}
    <label class="btn" style="text-align:center">${I("camera")} Снимка като доказателство<input id="dPhoto" type="file" accept="image/*" capture="environment" hidden></label>
    <img id="dPrev" class="m-photo hidden" alt="">
    <textarea id="dNote" rows="2" placeholder="Коментар (по желание)"></textarea>
    <button class="btn cyan" id="dSave">Изпрати за одобрение</button>`, m => {
    m.querySelector("#dPhoto").onchange = async e => { const f = e.target.files[0]; if (!f) return; photo = await compressPhoto(f); const p = m.querySelector("#dPrev"); p.src = photo; p.classList.remove("hidden"); };
    m.querySelector("#dSave").onclick = () => { store.quests.update(q.id, { status: "review", doneAt: Date.now(), photo, doneNote: m.querySelector("#dNote").value.trim() }); markSeen(q.id + "review"); closeModal(); sfx.ping(); toast("Изпратено на шефката", "check"); };
  });
}

function openReturnForm(q) {
  modal(`<h3>ВРЪЩАНЕ НА МИСИЯТА</h3><div class="muted">${esc(q.title)}</div>
    <textarea id="rNote" rows="3" placeholder="Какво не е наред?"></textarea>
    <button class="btn primary" id="rSave">Върни</button>`, m => {
    m.querySelector("#rSave").onclick = () => { store.quests.update(q.id, { status: "accepted", returnNote: m.querySelector("#rNote").value.trim() || pick(C.lines.returned), photo: "", doneNote: "" }); markSeen(q.id + "accepted"); closeModal(); };
  });
}

function openRewardForm() {
  modal(`<h3>НОВА НАГРАДА</h3>
    <input id="wTitle" placeholder="напр. Вечер с приятели" maxlength="60">
    <label class="lbl">Икона</label>
    <div class="icon-pick">${REWARD_ICONS.map(n => `<button data-ic="${n}" class="${n === "gift" ? "on" : ""}">${icon(n)}</button>`).join("")}</div>
    <input id="wCost" type="number" inputmode="numeric" placeholder="Цена в респект (напр. 1000)">
    <button class="btn primary" id="wSave">Добави в ${esc(C.shopName || "Ann Store")}</button>`, m => {
    let ic = "gift";
    m.querySelectorAll("[data-ic]").forEach(b => b.onclick = () => { ic = b.dataset.ic; m.querySelectorAll("[data-ic]").forEach(x => x.classList.toggle("on", x === b)); });
    m.querySelector("#wSave").onclick = () => {
      const title = m.querySelector("#wTitle").value.trim(), cost = parseInt(m.querySelector("#wCost").value, 10);
      if (!title || !(cost > 0)) return;
      store.rewards.add({ title, cost, icon: ic }); closeModal();
    };
  });
}

// =====================================================================
// Кинематографични екрани
// =====================================================================
function showCine(q) {
  $("#cinePortrait").src = C.roles.boss.avatar;
  $("#cineLabel").innerHTML = q.urgent ? I("siren") + "СПЕШНА МИСИЯ" : esc(C.texts.missionStart);
  $("#cineTitle").textContent = q.title;
  $("#cineLine").textContent = q.urgent ? pick(C.lines.urgent) : pick(C.lines.newMission);
  const el = $("#cine"); el.classList.remove("hidden");
  [...el.querySelectorAll("*")].forEach(n => { n.style.animation = "none"; n.offsetHeight; n.style.animation = ""; });
  sfx.start(); buzz([60, 40, 120]);
  const close = () => el.classList.add("hidden");
  el.onclick = close; setTimeout(close, 3800);
}

function showPassed(q) {
  const p = $("#passed"); p.classList.remove("fail");
  $("#passedBg").style.backgroundImage = `url("${C.images.passed}")`;
  $("#passedTitle").textContent = C.texts.passedTitle;
  $("#passedMission").textContent = q.title;
  $("#passedPoints").textContent = `+${(q.points || 0).toLocaleString("bg-BG")} ${C.texts.passedSub}`;
  $("#passedLine").textContent = `${roleName("boss")}: „${pick(C.lines.passed)}“`;
  p.classList.remove("hidden"); sfx.passed(); buzz([80, 60, 160]);
  const close = () => p.classList.add("hidden");
  p.onclick = close; setTimeout(close, 5000);
}
function showFail(q) {
  const p = $("#passed"); p.classList.add("fail");
  $("#passedBg").style.backgroundImage = `url("${C.images.passed}")`;
  $("#passedTitle").textContent = C.texts.failedTitle;
  $("#passedMission").textContent = q.title;
  $("#passedPoints").textContent = "";
  $("#passedLine").textContent = `${roleName("boss")}: „${q.returnNote || pick(C.lines.returned)}“`;
  p.classList.remove("hidden"); sfx.fail();
  p.onclick = () => p.classList.add("hidden"); setTimeout(() => p.classList.add("hidden"), 4000);
}

// =====================================================================
// „Започна се!“
// =====================================================================
function triggerEmergency() {
  buzz([300, 100, 300]); sfx.alarm();
  store.setMeta({ emergency: { active: true, startedAt: Date.now(), ack: false, ackAt: 0, checks: {} } });
  const phone = localStorage.getItem("umnikovi-agent-phone");
  if (phone) location.href = `sms:${phone}&body=${encodeURIComponent(C.emergency.smsText)}`;
  else toast(`Сложи телефона на ${roleName("agent")} в Досие → Настройки, за да тръгва и SMS.`, "phone");
}

function showAlarm() {
  const em = data.meta.emergency, el = $("#alarm"), card = $("#alarmCard");
  el.classList.remove("hidden");
  const checks = em.checks || {}, phone = localStorage.getItem("umnikovi-agent-phone");
  const since = em.startedAt ? fmtTime(em.startedAt) : "";
  if (role === "agent") {
    card.innerHTML = `<div class="alarm-title">${I("siren")} ${esc(C.emergency.title)}</div>
      <div class="alarm-sub">${esc(roleName("boss"))} натисна бутона в ${since}. ${em.ack ? "Тя знае, че идваш." : "Потвърди, че тръгваш!"}</div>
      <div class="m-items">${C.emergency.checklist.map((t, i) => `<button class="m-item ${checks[i] ? "done" : ""}" data-ec="${i}"><span class="box">${checks[i] ? "✓" : ""}</span>${esc(t)}</button>`).join("")}</div>
      ${em.ack ? "" : `<button class="btn red" id="emAck">${I("car")} ТРЪГВАМ!</button>`}
      <button class="btn" id="emEnd">Пристигнахме / край</button>`;
  } else {
    card.innerHTML = `<div class="alarm-title">${I("siren")} ${esc(C.emergency.title)}</div>
      <div class="alarm-sub">${em.ack ? `${esc(roleName("agent"))} потвърди, че тръгва (${fmtTime(em.ackAt)}).` : `Чакаме ${esc(roleName("agent"))} да потвърди… (от ${since})`}</div>
      <div class="m-items">${C.emergency.checklist.map((t, i) => `<div class="m-item ${checks[i] ? "done" : ""}"><span class="box">${checks[i] ? "✓" : ""}</span>${esc(t)}</div>`).join("")}</div>
      ${phone ? `<a class="btn red" href="tel:${esc(phone)}">${I("phone")} Обади се на ${esc(roleName("agent"))}</a><a class="btn" href="sms:${esc(phone)}&body=${encodeURIComponent(C.emergency.smsText)}">${I("chat")} Прати SMS пак</a>` : ""}
      <button class="btn" id="emEnd">Отмени / край</button>`;
  }
  card.querySelectorAll("[data-ec]").forEach(b => b.onclick = () => { sfx.tap(); store.setMeta({ emergency: { checks: { [b.dataset.ec]: !checks[b.dataset.ec] } } }); });
  card.querySelector("#emAck")?.addEventListener("click", () => { store.setMeta({ emergency: { ack: true, ackAt: Date.now() } }); buzz(100); });
  card.querySelector("#emEnd").onclick = () => confirmBox("Да спра ли тревогата?", () => store.setMeta({ emergency: { active: false } }));
}

// =====================================================================
// Старт
// =====================================================================
(async () => {
  store = await createStore();
  setupIntro();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
