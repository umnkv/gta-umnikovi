import { createStore } from "./store.js";
import { icon, iconBody, REWARD_ICONS } from "./icons.js";
import { CITIES, mountMap } from "./maps.js";
import { acceptOfferTx, counterTx, approveTx, buyTx, voucherTx } from "./ledger.js";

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
const markSeen = k => { seen.add(k); localStorage.setItem("umnikovi-seen", JSON.stringify([...seen].slice(-4000))); };

// Настройки на този телефон (Настройки → пазят се само тук).
const PREFS_KEY = "umnikovi-prefs";
const prefs = { sound: true, vibe: true, labels: true, text: 0, intro: true, theme: "leonida", ...JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") };
// Палитрите (v7, Радион 23.12: три, всички отключени; изборът е за този телефон). Цветовете са в styles.css → body[data-theme].
const THEMES = [["leonida", "Леонида", "#0d0c1a"], ["zalez", "Залез", "#231533"], ["nosht", "Нощ в София", "#08080c"]];
const savePrefs = () => { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); applyPrefs(); };
function applyPrefs() {
  document.body.classList.toggle("fs-1", prefs.text === 1);
  document.body.classList.toggle("fs-2", prefs.text === 2);
  document.body.classList.toggle("no-labels", !prefs.labels);
  const th = THEMES.find(t => t[0] === prefs.theme) || THEMES[0];
  document.body.dataset.theme = th[0];
  document.querySelector("meta[name=theme-color]")?.setAttribute("content", th[2]);
}

// Валутата: точки любов (вместо „респект“).
const CUR = C.currency || { name: "точки любов", icon: "heart" };
const LP = n => `${(n || 0).toLocaleString("bg-BG")} ${CUR.name}`;

// =====================================================================
// Звук (синтезиран, без файлове) и вибрация
// =====================================================================
let audio;
const actx = () => (audio = audio || new (window.AudioContext || window.webkitAudioContext)());
function tone(freq, start, dur, type = "sawtooth", vol = .12) {
  if (!prefs.sound) return;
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
  siren:  () => [0, .3, .6, .9].forEach(t => { tone(740, t, .15, "sawtooth", .07); tone(988, t + .15, .15, "sawtooth", .07); }),
  alarm:  () => [0, .5, 1, 1.5].forEach(t => { tone(1046, t, .25, "square", .16); tone(784, t + .25, .25, "square", .16); })
};
const buzz = p => prefs.vibe && navigator.vibrate?.(p);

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

// ---------- Наградата на мисията: оферта → контраоферти → една приета версия ----------
// q.offer = { type: points|voucher|both, points, voucher, rewardId, note, by, v, at } – последното предложение
// q.offerHistory = всички предложения подред; q.offerState = open|accepted; q.terms = приетата версия.
// Приема само страната, която НЕ е направила последното предложение.
// Стари мисии без оферта: точки по старата формула при одобрение + ваучер от полето „Награда“, ако има.
const REWARD_TYPES = { points: "Точки любов", voucher: "Ваучер", both: "Точки + ваучер" };
const suggestPoints = (st, urgent) => Math.round(st * C.pointsPerStar * (urgent ? C.urgentMultiplier : 1) * mood().mult / 10) * 10;
const offerOpen = q => !!q.offer && q.offerState === "open" && q.status === "new";
function termsOf(q) {
  if (q.terms) return q.terms;
  if (!q.offer) return { type: q.reward ? "both" : "points", points: null, voucher: q.reward || "", legacy: true };
  return null;
}
const dealTxt = o => !o ? "" : [o.type !== "voucher" ? (o.points == null ? `${CUR.name} по формулата` : LP(o.points)) : "", o.type !== "points" && o.voucher ? `ваучер „${o.voucher}“` : ""].filter(Boolean).join(" + ");
const busy = new Set();   // защита от двойно натискане на този телефон (базата пази и между телефоните)
async function once(key, fn) { if (busy.has(key)) return; busy.add(key); try { await fn(); } catch (e) { console.error(e); toast("Няма връзка с базата. Опитай пак.", "close"); } finally { busy.delete(key); } }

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

async function setupIntro() {
  $("#introPoster").style.backgroundImage = `url("${C.images.keyart}")`;
  $("#introTap").textContent = C.texts.introTap;
  const go = async () => { role = await store.currentRole(); role ? enterMain() : showLogin(); };
  // Интрото може да се изключи (Настройки); тогава влиза направо, ако вече е влязъл.
  if (!prefs.intro && await store.currentRole()) return go();
  $("#intro").addEventListener("click", () => { try { actx().resume(); } catch {} sfx.start(); go(); }, { once: true });
}

function showLogin() {
  $("#loginBg").style.backgroundImage = `url("${C.images.keyart}")`;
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
  $("#wallpaper").style.backgroundImage = `url("${C.images.keyart}")`;
  $("#backBtn").innerHTML = icon("back");
  $("#backBtn").onclick = () => { sfx.tap(); closeView(); };
  unsub?.();
  if (!enterMain._wired) { wireSwipe(); enterMain._wired = true; }
  enterAt = Date.now(); freshDevice = seen.size === 0;
  unsub = store.subscribe(d => { data = d; react(); render(); checkUnlocks(); });
  clearInterval(enterMain._tick); enterMain._tick = setInterval(tick, 1000);
  // Абонаментът може да се смени: при всяко влизане с разрешени известия го записваме наново.
  if (store.mode === "cloud" && pushOK() && Notification.permission === "granted") enablePush(false);
}

// =====================================================================
// Реакции на промени (от другия телефон)
// =====================================================================
// Прозорецът след влизане: събитията от него са станали, докато приложението е било затворено.
// Не звънят едно по едно, а влизат в „Докато те нямаше“ (v7). Нов телефон без история: само се маркират.
const AWAY_MS = 4000;
let enterAt = 0, freshDevice = false, missedBuf = [], passedBuf = [], recapT = 0;
const inAway = () => Date.now() - enterAt < AWAY_MS;
function react() {
  const away = inAway();
  if (away && freshDevice) {
    data.quests.forEach(q => { markSeen(q.id + q.status); if (q.offer) markSeen(q.id + "o" + q.offer.v + q.offerState); });
    data.redemptions.forEach(r => markSeen("r" + r.id + r.status));
    data.messages.forEach(m => markSeen("m" + m.id));
    if (data.meta.babyBorn) markSeen("baby-born");
    const w0 = data.meta.wanted; if (w0?.at) markSeen("w" + w0.at); if (w0?.clearedAt) markSeen("wc" + w0.clearedAt); if (w0?.paidAt) markSeen("wp" + w0.paidAt);
  } else {
    const recent = t => !away || (t || 0) > Date.now() - 7 * DAY;
    // fire: на живо – звук и известие; в прозореца – в списъка „Докато те нямаше“
    const fire = (txt, ic, live, when) => { if (!recent(when)) return; if (away) missedBuf.push({ txt, ic }); else live(); };
    let msgs = 0;
    for (const q of data.quests) {
      if (q.offer) {
        const ok = q.id + "o" + q.offer.v + q.offerState;
        if (!seen.has(ok)) {
          markSeen(ok);
          if (q.offerState === "open" && q.offer.v > 1 && q.offer.by !== role) fire(`Контраоферта от ${roleName(q.offer.by)}: ${dealTxt(q.offer)}`, "offer", () => { sfx.ping(); buzz(60); toast(`Контраоферта от ${roleName(q.offer.by)}: ${dealTxt(q.offer)}`, "offer"); }, q.offer.at);
          if (q.offerState === "accepted" && q.terms?.acceptedBy && q.terms.acceptedBy !== role) fire(`${roleName(q.terms.acceptedBy)} прие: ${dealTxt(q.terms)}`, "check", () => { sfx.ping(); toast(`${roleName(q.terms.acceptedBy)} прие: ${dealTxt(q.terms)}`, "check"); }, q.terms.at);
        }
      }
      const key = q.id + q.status; if (seen.has(key)) continue; markSeen(key);
      if (role === "agent" && q.status === "new") fire(`${q.urgent ? "СПЕШНО" : "Нова мисия"}: ${q.title}`, q.urgent ? "siren" : "missions", () => showNewQuest(q), q.createdAt);
      if (role === "agent" && q.status === "passed") { if (!away) showPassed(q); else if (recent(q.passedAt)) { passedBuf.push(q); missedBuf.push({ txt: `Изпълнена: ${q.title}${q.points ? ` · +${LP(q.points)}` : ""}`, ic: CUR.icon }); } }
      if (role === "agent" && q.status === "accepted" && q.returnNote) fire(`Върната: ${q.title} – „${q.returnNote}“`, "close", () => showFail(q), q.acceptedAt || q.doneAt);
      if (role === "boss" && q.status === "accepted" && q.terms?.acceptedBy !== "boss") fire(`${roleName("agent")} прие: ${q.title}`, "check", () => { sfx.ping(); toast(`${roleName("agent")} прие: ${q.title}`, "check"); }, q.acceptedAt);
      if (role === "boss" && q.status === "review") { const tx = q.surprise ? `Изненада от ${roleName("agent")}: ${q.title}` : `Чака одобрение: ${q.title}`; fire(tx, q.surprise ? "gift" : "star", () => { sfx.ping(); toast(tx, q.surprise ? "gift" : "star"); }, q.doneAt); }
    }
    for (const r of data.redemptions) {
      const key = "r" + r.id + r.status; if (seen.has(key)) continue; markSeen(key);
      if (role === "boss" && r.status === "pending" && r.source !== "mission") fire(`${roleName("agent")} купи ваучер: ${r.title}`, "voucher", () => { sfx.ping(); toast(`${roleName("agent")} купи ваучер: ${r.title}`, "voucher"); }, r.at);
      if (role === "boss" && r.status === "requested") fire(`${roleName("agent")} използва ваучер: ${r.title}`, "voucher", () => { sfx.ping(); buzz(80); toast(`${roleName("agent")} използва ваучер: ${r.title}`, "voucher"); }, r.requestedAt);
      if (role === "agent" && r.status === "done") fire(`Ваучерът е изпълнен: ${r.title}`, "voucher", () => { sfx.ping(); toast(`Ваучерът е изпълнен: ${r.title}`, "voucher"); }, r.doneAt);
    }
    for (const m of data.messages) {
      const key = "m" + m.id; if (seen.has(key)) continue; markSeen(key);
      if (m.from === role || view === "chat") continue;
      if (away) { if (recent(m.at)) msgs++; } else { sfx.ping(); toast(`${roleName(m.from)}: ${m.text}`, m.type === "meet" ? "meet" : "chat"); }
    }
    if (msgs) missedBuf.push({ txt: `${msgs} ${msgs === 1 ? "ново съобщение" : "нови съобщения"} от ${roleName(role === "boss" ? "agent" : "boss")}`, ic: "chat", app: "chat" });
    // Издирване: Агентът вижда нова звезда / край; Шефката – че той казва „Платих откупа“.
    const w = wantedState();
    if (w.at && !seen.has("w" + w.at)) { markSeen("w" + w.at);
      if (role === "agent" && w.level) fire(`${w.title} ${starTxt(w.level)} · откуп: ${w.ransom || "–"}`, "siren", showWanted, w.at); }
    if (w.clearedAt && !seen.has("wc" + w.clearedAt)) { markSeen("wc" + w.clearedAt);
      if (role === "agent" && !w.level) fire(`${C.wanted.clearedTitle}`, "check", showWantedCleared, w.clearedAt); }
    if (w.paidAt && !seen.has("wp" + w.paidAt)) { markSeen("wp" + w.paidAt);
      if (role === "boss" && w.paid && w.level) fire(`${roleName("agent")} казва, че е платил откупа: ${w.ransom}`, "check", () => { sfx.ping(); buzz(80); toast(`${roleName("agent")} казва, че е платил откупа: ${w.ransom}`, "check"); }, w.paidAt); }
    if (data.meta.babyBorn && !seen.has("baby-born")) { markSeen("baby-born"); away ? setTimeout(showBorn, AWAY_MS) : showBorn(); }
    if (away && (missedBuf.length || passedBuf.length)) { clearTimeout(recapT); recapT = setTimeout(flushRecap, 900); }
  }
  const em = data.meta.emergency;
  if (em?.active) showAlarm(); else $("#alarm").classList.add("hidden");

  const open = badgeFor("missions") + unreadCount();
  document.title = open ? `(${open}) ${C.appName}` : C.appName;
  if ("setAppBadge" in navigator) open ? navigator.setAppBadge(open).catch(() => {}) : navigator.clearAppBadge?.().catch(() => {});
}

// „Докато те нямаше“: първо „Мисията е изпълнена“ за последната одобрена, после списъкът.
function flushRecap() {
  const list = missedBuf.splice(0), passed = passedBuf.splice(0);
  const showList = () => { if (!list.length) return; sfx.ping(); modal(`<h3>ДОКАТО ТЕ НЯМАШЕ</h3>
    <div class="recap">${list.map(x => `<div class="recap-row">${I(x.ic)}<span>${esc(x.txt)}</span></div>`).join("")}</div>
    <div class="row"><button class="btn" id="rcClose">Добре</button><button class="btn primary" id="rcGo">${list.some(x => x.app === "chat") && list.length === 1 ? "Към съобщенията" : "Към мисиите"}</button></div>`, m => {
      m.querySelector("#rcClose").onclick = closeModal;
      m.querySelector("#rcGo").onclick = () => { closeModal(); openView(list.length === 1 && list[0].app === "chat" ? "chat" : "missions"); };
    }); };
  if (passed.length) { passed.sort((a, b) => (b.passedAt || 0) - (a.passedAt || 0)); showPassed(passed[0], { more: passed.length - 1, onClose: list.length > 1 ? showList : null }); }
  else showList();
}

// Трофеи и ранг: момент при отключване (v7). Помни се на този телефон; първия път само се записва.
const UNL_KEY = "umnikovi-unlocked";
let unlockQ = [], unlockBusy = false;
function checkUnlocks() {
  if (inAway()) { clearTimeout(checkUnlocks._t); checkUnlocks._t = setTimeout(checkUnlocks, AWAY_MS + 600); return; }
  const got = gotAchievements().map(a => a.id), rank = rankOf(earned()).r.name;
  const prev = JSON.parse(localStorage.getItem(UNL_KEY) || "null");
  localStorage.setItem(UNL_KEY, JSON.stringify({ a: got, rank }));
  if (!prev) return;
  got.filter(id => !prev.a.includes(id)).forEach(id => { const a = C.achievements.find(x => x.id === id); unlockQ.push({ lbl: "Трофей отключен", title: a.title, sub: a.desc, ic: a.icon }); });
  if (rank !== prev.rank && C.ranks.findIndex(x => x.name === rank) > C.ranks.findIndex(x => x.name === prev.rank)) unlockQ.push({ lbl: `Нов ранг за ${roleName("agent")}`, title: rank, sub: "", ic: "star" });
  playUnlocks();
}
function playUnlocks() {
  if (unlockBusy || !unlockQ.length) return;
  if (!$("#passed").classList.contains("hidden") || !$("#cine").classList.contains("hidden")) { setTimeout(playUnlocks, 1200); return; }
  unlockBusy = true; const u = unlockQ.shift();
  let el = $("#unlock"); if (!el) { el = document.createElement("div"); el.id = "unlock"; el.className = "unlock hidden"; document.body.appendChild(el); }
  el.innerHTML = `<div class="u-ic">${icon(u.ic)}</div><div class="u-txt"><div class="u-lbl">${esc(u.lbl)}</div><div class="u-title">${esc(u.title)}</div>${u.sub ? `<div class="u-sub">${esc(u.sub)}</div>` : ""}</div>`;
  el.classList.remove("hidden"); el.style.animation = "none"; el.offsetHeight; el.style.animation = "";
  sfx.ping(); buzz([40, 30, 80]);
  const done = () => { el.classList.add("hidden"); unlockBusy = false; setTimeout(playUnlocks, 300); };
  el.onclick = done; setTimeout(() => { if (!el.classList.contains("hidden")) done(); }, 3600);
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
// Колажът на началния екран (като ключовия арт на играта): панели с рисуван арт, тънки тъмни рамки.
// art: картинките са в config.js → images.art; size: big/span2 (два реда), wide2 (две колони).
const ART = () => C.images.art || {};
const APPS = [
  { id: "missions", name: "Мисии",     icon: "missions", size: "span2 big" },
  { id: "map",      name: "Карта",     icon: "map" },
  { id: "cherry",   name: C.pet.name,  icon: "cherry" },
  { id: "rewards",  name: C.shopName || "Ann Store", icon: "rewards" },
  { id: "baby",     name: "Бебе",      icon: "baby", size: "span2" },
  { id: "profile",  name: "Досие",     icon: "profile" },
  { id: "story",    name: "История",   icon: "story", size: "wide2" },
  { id: "chat",     name: "Съобщения", icon: "chat", size: "wide2" },
  // малките плочки отдолу
  { id: "trophies", name: "Трофеи",    icon: "trophies", quick: "vi" },
  { id: "hero-boss",  name: C.roles.boss.name,  img: C.roles.boss.avatar, quick: 1 },
  { id: "hero-agent", name: C.roles.agent.name, img: C.roles.agent.avatar, quick: 1 },
  { id: "settings", name: "Настройки", icon: "settings", quick: "vi2" }
];
// Картината на плочката: Карта = картичката на избрания град, Бебе = „Бебето е тук“ след раждането (v7).
const tileArt = id => id === "map" ? (C.images.cityArt?.[mapCity] || ART().map) : id === "baby" && data.meta.babyBorn ? (C.images.babyBorn || ART().baby) : ART()[id];
// Глава с after: "born" се отключва, когато бебето се роди.
const chLocked = ch => ch.after === "born" && !data.meta.babyBorn;
// Горната лента с раздели (плъзгане наляво/надясно сменя раздела).
const TABS = [["map", "Карта"], ["missions", "Мисии"], ["album", "Албум"], ["story", "История"], ["rewards", C.shopName || "Ann Store"], ["profile", "Досие"], ["settings", "Настройки"]];

function badgeFor(id) {
  if (id === "missions") return data.quests.filter(q => role === "boss"
    ? q.status === "review" || (offerOpen(q) && q.offer.by === "agent")
    : (q.status === "new" && (!offerOpen(q) || q.offer.by === "boss")) || q.status === "accepted").length;
  if (id === "chat") return unreadCount();
  if (id === "cherry") return cherryState().needs ? "!" : 0;
  if (id === "rewards") return role === "boss" ? data.redemptions.filter(r => r.status === "requested").length : data.redemptions.filter(r => r.status === "pending").length;
  return 0;
}

// Подзаглавие на плочката: живи данни
function tileSub(id) {
  const active = data.quests.filter(q => ["new", "accepted"].includes(q.status)), b = babyState();
  switch (id) {
    case "missions": return role === "boss" ? `${active.length} активни · ${data.quests.filter(q => q.status === "review").length} за одобрение` : active.length ? `${active.length} ${active.length === 1 ? "активна" : "активни"}` : "Свободен си";
    case "map": return cityKeys().map(k => CITIES[k].name).join(" · ");
    case "cherry": return cherryState().say;
    case "rewards": return wantedState().level ? "Заключен · издирван" : `${balance().toLocaleString("bg-BG")} ♥ за харчене`;
    case "baby": return b.born ? `${C.baby.name} е тук!` : b.days > 0 ? `${b.days} дни · ${b.week}-а седмица` : "Всеки момент!";
    case "profile": return `${roleName("boss")} & ${roleName("agent")}`;
    case "story": { const ch = C.chapters.find(c => !chLocked(c) && chapterState(c).some(s => s.status !== "done")) || C.chapters[0]; return ch ? ch.title : ""; }
    case "chat": { const n = unreadCount(), last = data.messages[data.messages.length - 1]; return n ? `${n} ново` : last ? `${roleName(last.from)}: ${last.text || ""}` : "Пиши на другия телефон"; }
  }
  return "";
}

// „Звездите за издирване“ (v7): само Шефката ги вдига; откупът ги сваля всички.
const STAR = (on, c) => `<svg viewBox="0 0 24 24"${on ? ' class="lit"' : ""}><path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4 6.1 20.7l1.3-6.6L2.5 9.5l6.6-.8z" fill="${on ? c : "rgba(14,9,20,.55)"}" stroke="${on ? "#fff" : "rgba(255,255,255,.35)"}" stroke-width="1.4" stroke-linejoin="round"/></svg>`;

function renderHome() {
  const me = C.roles[role], e = earned(), { r, next } = rankOf(e), m = mood(), b = babyState();
  $("#sbAvatar").src = me.avatar;
  $("#sbName").textContent = me.name;
  $("#sbRank").textContent = role === "boss" ? me.title : r.name;
  $("#sbPoints").textContent = balance().toLocaleString("bg-BG");
  $("#sbStar").innerHTML = I(CUR.icon);
  $("#sbLabel").textContent = CUR.name;
  const w = wantedState(), sb = $("#sbStars");
  sb.innerHTML = Array.from({ length: 5 }, (_, i) => STAR(i < w.level, "#fff")).join("");
  sb.classList.toggle("on", w.level > 0);
  sb.onclick = () => { sfx.tap(); openWanted(); };
  const wb = $("#wantedBar");
  wb.classList.toggle("hidden", !w.level);
  if (w.level) {
    wb.innerHTML = `<span class="wb-stars">${"★".repeat(w.level)}</span><span class="wb-txt"><b>${esc(w.title)}</b><small>${w.paid ? (role === "boss" ? `${esc(roleName("agent"))} казва, че е платил откупа` : `Чака ${esc(roleName("boss"))} да приеме откупа`) : `Откуп: ${esc(w.ransom || "чака " + roleName("boss"))}`}</small></span>`;
    wb.classList.toggle("paid", !!w.paid);
    wb.onclick = () => { sfx.tap(); openWanted(); };
  }
  // Лентите: настроение (розово) и до бебето / до следващия ранг (виолетово)
  const moodPct = Math.round(Math.min(1, m.mult / 1.5) * 100);
  const second = b.born ? { ic: "star", pct: next ? Math.round((e - r.min) / (next.min - r.min) * 100) : 100 } : { ic: "baby", pct: Math.round(Math.min(40, b.week) / 40 * 100) };
  $("#hudBars").innerHTML = `<button class="hud-bar" id="hbMood" aria-label="Настроение: ${esc(m.label)}"><span class="hb-ic">${icon(m.icon)}</span><span class="hb-track"><span class="hb-fill" style="width:${moodPct}%;display:block"></span></span></button>
    <button class="hud-bar focus" id="hbBaby" aria-label="Бебето"><span class="hb-ic">${icon(second.ic)}</span><span class="hb-track"><span class="hb-fill" style="width:${second.pct}%;display:block"></span></span></button>`;
  $("#hbMood").onclick = role === "boss" ? openMoodPicker : () => toast(`Шефката е: ${m.label}${m.mult > 1 ? ` – точките са ×${m.mult}` : ""}`, m.icon);
  $("#hbBaby").onclick = () => openView("baby");

  // Субтитър като в играта
  const active = data.quests.filter(q => ["new", "accepted"].includes(q.status));
  const urgent = active.find(q => q.urgent);
  const line = role === "agent"
    ? (urgent ? `<em>${esc(roleName("boss"))}:</em> ${esc(pick(C.lines.urgent))}` : active.length ? `<em>${active.length} ${active.length === 1 ? "активна мисия" : "активни мисии"}.</em> ${esc(pick(C.lines.newMission))}` : esc(pick(C.lines.idle)))
    : `${esc(roleName("agent"))}: <em>${active.length} активни</em> · <em>${data.quests.filter(q => q.status === "review").length} чакат теб</em>`;
  $("#wNext").innerHTML = line;
  $("#wNext").onclick = () => openView("missions");

  // къде са лицата във всяка картина (вертикално), за да не се режат главите в плочката
  const ART_POS = { missions: "28%", map: "55%", cherry: "30%", rewards: "15%", baby: b.born ? "30%" : "38%", profile: "6%", story: "42%", chat: "55%" };
  const tile = a => { const n = badgeFor(a.id), art = tileArt(a.id); return `<button class="tile ${a.size || ""}" data-app="${a.id}" style="background-image:url('${art}');background-position:center ${ART_POS[a.id] || "40%"}"><span class="t-txt"><span class="t-name">${esc(a.name)}</span><span class="t-sub">${esc(tileSub(a.id))}</span></span>${n ? `<span class="badge">${n}</span>` : ""}</button>`; };
  const quick = a => { const n = badgeFor(a.id); return `<button class="qt ${typeof a.quick === "string" ? a.quick : ""}" data-app="${a.id}">${a.img ? `<img src="${a.img}" alt="">` : `<span class="qt-ic">${icon(a.icon)}</span>`}<span class="qt-name">${esc(a.name)}</span>${n ? `<span class="badge">${n}</span>` : ""}</button>`; };
  $("#appGrid").innerHTML = APPS.filter(a => !a.quick).map(tile).join("");
  $("#quickGrid").innerHTML = APPS.filter(a => a.quick).map(quick).join("");
  document.querySelectorAll("#appGrid [data-app], #quickGrid [data-app]").forEach(b => b.onclick = () => { sfx.tap(); openView(b.dataset.app, b); });

  const panic = $("#panicBtn");
  panic.classList.toggle("hidden", role !== "boss" || b.born);
  // Предупреждения, без които „Започна се!“ може да не стигне до него (v7)
  const warn = $("#emWarn");
  const wTxt = b.born ? "" : role === "boss" && !localStorage.getItem("umnikovi-agent-phone") ? `Въведи телефона на ${roleName("agent")} в Настройки, иначе SMS-ът при „${C.emergency.title}“ няма да тръгне.`
    : role === "agent" && !prefs.sound ? `Звукът е изключен: тревогата „${C.emergency.title}“ няма да се чуе.` : "";
  const pTxt = !wTxt && store.mode === "cloud" && pushOK() && Notification.permission === "default" ? "Включи известията: мисиите и съобщенията ще идват и при затворено приложение." : "";
  warn.classList.toggle("hidden", !wTxt && !pTxt); warn.innerHTML = wTxt ? I("siren") + `<span>${esc(wTxt)}</span>` : pTxt ? I("chat") + `<span>${esc(pTxt)}</span>` : "";
  warn.onclick = () => { if (!wTxt && pTxt) return enablePush(true); setSel = role === "boss" ? "phone" : "sound"; openView("settings"); };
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
// Менютата (Досие, Настройки, героите, Ann Store) са на размития залез (menu-dusk).
const DUSK_VIEWS = new Set(["profile", "settings", "hero-boss", "hero-agent", "rewards"]);
function openView(id, from, quiet) {
  view = id;
  const v = $("#view"), r = from?.getBoundingClientRect?.();
  v.style.setProperty("--ox", r ? r.left + r.width / 2 + "px" : "50%");
  v.style.setProperty("--oy", r ? r.top + r.height / 2 + "px" : "50%");
  v.classList.remove("leave", "enter"); void v.offsetWidth; if (!quiet) v.classList.add("enter");
  v.classList.toggle("dusk", DUSK_VIEWS.has(id));
  v.classList.toggle("mapmode", id === "map");
  const art = ART()[id] || { "hero-boss": ART().rewards, "hero-agent": ART().missions, trophies: ART().profile, chat: ART().chat }[id] || C.images.keyart;
  v.style.setProperty("--art", `url("${art}")`);
  $("#home").classList.add("hidden"); v.classList.remove("hidden");
  const a = APPS.find(x => x.id === id);
  $("#viewTitle").textContent = a ? a.name : (TABS.find(t => t[0] === id)?.[1] || "");
  if (id === "chat") localStorage.setItem("umnikovi-chat-read", Date.now());
  renderTabs();
  if (quiet) $("#viewBody").scrollTop = 0;
  renderView();
}
function renderTabs() {
  const el = $("#viewTabs"), on = TABS.some(t => t[0] === view);
  el.classList.toggle("hidden", !on); if (!on) return;
  el.innerHTML = `<span class="tab-hint">‹</span><div class="tab-strip">${TABS.map(([k, n]) => `<button data-tab="${k}" class="${k === view ? "on" : ""}">${esc(n)}</button>`).join("")}</div><span class="tab-hint">›</span>`;
  el.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => switchTab(b.dataset.tab));
  const strip = el.querySelector(".tab-strip"), cur = el.querySelector(".on");
  if (cur) strip.scrollLeft = cur.offsetLeft - (strip.clientWidth - cur.offsetWidth) / 2;
}
function switchTab(id) { if (id === view) return; sfx.tap(); buzz(10); openView(id, null, true); }
function wireSwipe() {
  const b = $("#viewBody"); let sx = 0, sy = 0, ok = false;
  b.addEventListener("touchstart", e => { const t = e.touches[0]; ok = e.touches.length === 1 && !e.target.closest(".map-wrap, .mapx, input, textarea, select, .chips, .tab-strip"); sx = t.clientX; sy = t.clientY; }, { passive: true });
  b.addEventListener("touchend", e => {
    if (!ok) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 45) return;
    const i = TABS.findIndex(x => x[0] === view); if (i < 0) return;
    const j = TABS[i + (dx < 0 ? 1 : -1)]; if (j) switchTab(j[0]);
  }, { passive: true });
}
function closeView() {
  view = null; const v = $("#view");
  $("#home").classList.remove("hidden"); renderHome();
  v.classList.remove("enter"); v.classList.add("leave");
  setTimeout(() => { if (!view) { v.classList.add("hidden"); v.classList.remove("leave"); } }, 300);
}
function setAction(fn) { const b = $("#viewAction"); b.innerHTML = icon("plus"); b.classList.toggle("hidden", !fn); b.onclick = fn ? () => { sfx.tap(); fn(); } : null; }
// При прерисуване на същия екран написаното в полетата и курсорът се пазят (v7: чатът губеше текста,
// когато другият телефон промени нещо).
function renderView() {
  if (!view) return;
  const body = $("#viewBody"), keep = body.scrollTop, same = body.dataset.v === view;
  const vals = same ? [...body.querySelectorAll("input[id], textarea[id]")].filter(e => e.type !== "file").map(e => [e.id, e.value]) : [];
  const act = same && body.contains(document.activeElement) ? document.activeElement : null;
  let sel = null; try { sel = act && act.id ? [act.id, act.selectionStart, act.selectionEnd] : null; } catch {}
  setAction(null);
  VIEWS[view]?.(body);
  body.dataset.v = view;
  for (const [id, v] of vals) { const e = body.querySelector("#" + CSS.escape(id)); if (e && v && !e.value) e.value = v; }
  if (sel) { const e = body.querySelector("#" + CSS.escape(sel[0])); if (e) { e.focus({ preventScroll: true }); try { e.setSelectionRange(sel[1], sel[2]); } catch {} } }
  if (view !== "chat") body.scrollTop = keep;
  $("#view").classList.remove("enter");
}
// Картата се зарежда наново само ако се е сменило нещо, което се вижда на нея.
let lastMapSig = "";
const mapSig = () => JSON.stringify([role, mapCity, mapSel, mapSheetOpen, data.quests.filter(q => ["new", "accepted"].includes(q.status)).map(q => [q.id, q.title, q.city, q.pin, q.urgent, q.location, q.landmark]), data.places]);
function render() { renderHome(); if (view === "map" && mapSig() === lastMapSig) return; renderView(); }

// ---------- Мисии ----------
function dealBlock(q) {
  const t = termsOf(q), o = q.offer, hist = q.offerHistory || (o ? [o] : []);
  if (offerOpen(q)) {
    const mine = o.by === role, other = role === "boss" ? "agent" : "boss";
    return `<div class="deal open"><div class="deal-head">${I("offer")} ${o.v > 1 ? `Контраоферта · версия ${o.v}` : "Оферта"} от ${esc(roleName(o.by))}</div>
      <div class="deal-what">${esc(dealTxt(o))}</div>${o.note ? `<div class="deal-note">„${esc(o.note)}“</div>` : ""}
      ${hist.length > 1 ? `<details class="deal-hist"><summary>Преговори (${hist.length})</summary>${hist.map(h => `<div>v${h.v} · ${esc(roleName(h.by))}: ${esc(dealTxt(h))}${h.note ? ` – „${esc(h.note)}“` : ""}</div>`).join("")}</details>` : ""}
      <div class="deal-wait">${mine ? `Чакаш отговор от ${esc(roleName(other))}.` : `${esc(roleName(o.by))} чака твоя отговор.`}</div></div>`;
  }
  if (t && !t.legacy) return `<div class="deal"><div class="deal-head">${I("check")} Договорено${t.v > 1 ? ` · версия ${t.v}` : ""}</div><div class="deal-what">${esc(dealTxt(t))}</div></div>`;
  return "";
}

function missionCard(q) {
  const late = q.deadline && q.status !== "passed" && Date.now() > new Date(q.deadline).getTime();
  const statusTxt = q.surprise && q.status === "review" ? `Изненада от ${roleName("agent")}` : { new: offerOpen(q) ? "Преговори" : "Нова", accepted: "В изпълнение", review: "Чака одобрение", passed: q.surprise ? "Изненада · изпълнена" : "Изпълнена" }[q.status];
  const c = cat(q.category), canTick = role === "agent" && q.status === "accepted", open = offerOpen(q);
  let actions = "";
  if (open && q.offer.by !== role) actions = `<button class="btn ${q.urgent ? "red" : "primary"}" data-act="acceptOffer" data-id="${q.id}">${role === "agent" ? "Приемам мисията" : "Приемам"}</button><button class="btn" data-act="counter" data-id="${q.id}">${I("offer")} Контраоферта</button>`;
  else if (open) actions = `<button class="btn small" data-act="counter" data-id="${q.id}">Промени предложението</button>`;
  else if (role === "agent" && q.status === "new") actions = `<button class="btn ${q.urgent ? "red" : "primary"}" data-act="accept" data-id="${q.id}">Приемам мисията</button>`;
  if (role === "agent" && q.status === "accepted") actions = `<button class="btn cyan" data-act="done" data-id="${q.id}">${I("check")} Готово</button>`;
  if (role === "boss" && q.status === "review") actions = q.surprise ? `<button class="btn primary" data-act="approve" data-id="${q.id}">${I("star")} Оцени изненадата</button>` : `<button class="btn primary" data-act="approve" data-id="${q.id}">Одобри</button><button class="btn" data-act="return" data-id="${q.id}">Върни</button>`;
  if (q.status === "passed" && q.photo) actions = `<button class="btn small" data-act="card" data-id="${q.id}">${I("send")} Картичка</button>`;
  if (role === "boss" && ["new", "accepted"].includes(q.status)) actions += `<button class="btn small" data-act="delete" data-id="${q.id}">Отмени мисията</button>`;
  if (q.location && q.status !== "passed") actions = `<a class="btn small" href="${navUrl(q)}" target="_blank" rel="noopener">${I("compass")} Навигирай</a>` + actions;
  if (q.pin?.lat && q.status !== "passed") actions = `<button class="btn small" data-act="onmap" data-id="${q.id}">${I("map")} На картата</button>` + actions;
  const items = (q.items || []).map((it, i) => `<button class="m-item ${it.done ? "done" : ""}" ${canTick ? `data-tick="${q.id}" data-i="${i}"` : "disabled"}><span class="box">${it.done ? "✓" : ""}</span>${esc(it.t)}</button>`).join("");
  const t = q.surprise ? null : termsOf(q);
  const ptsChip = q.status === "passed" ? (q.points ? `<span class="chip pts">${I(CUR.icon)} ${LP(q.points)}</span>${q.tip ? `<span class="chip tip">${I("gift")} бакшиш +${q.tip}</span>` : ""}` : "")
    : t && t.type !== "voucher" ? `<span class="chip pts">${I(CUR.icon)} ${t.points == null ? (q.stars * C.pointsPerStar * (q.urgent ? C.urgentMultiplier : 1)).toLocaleString("bg-BG") : t.points.toLocaleString("bg-BG")}</span>` : "";
  const vChip = t && t.type !== "points" && t.voucher ? `<span class="chip reward">${I("voucher")} ${esc(t.voucher)}</span>` : "";
  return `<div class="mission ${q.status} ${q.urgent ? "urgent" : ""} ${open ? "nego" : ""}">
    <div class="m-top"><div class="m-head"><div class="m-cat">${icon(c.icon)}</div><div><div class="status ${q.urgent && q.status !== "passed" ? "urg" : q.status}">${q.urgent && q.status !== "passed" ? "Спешно · " : ""}${statusTxt}</div><div class="m-title">${esc(q.title)}</div></div></div><div class="m-stars">${q.surprise && q.status === "review" ? I("gift") : stars(q.stars || 0)}</div></div>
    <div class="m-meta">
      ${ptsChip}${vChip}
      ${q.urgent && q.urgentUntil && q.status !== "passed" ? `<span class="chip timer" data-until="${q.urgentUntil}">${I("hourglass")}</span>` : ""}
      ${q.deadline ? `<span class="chip ${late ? "late" : ""}">${I("stopwatch")} ${fmtDate(q.deadline)}</span>` : ""}
      ${q.location || q.city ? `<span class="chip">${I("pin")} ${esc(q.location || "")}${q.city && CITIES[q.city] ? `${q.location ? " · " : ""}${CITIES[q.city].name}` : ""}</span>` : ""}
      ${q.chapterId ? `<span class="chip">${I("story")} Глава</span>` : ""}
    </div>
    ${q.status === "new" || q.status === "accepted" ? dealBlock(q) : ""}
    ${q.note ? `<div class="m-note">${esc(q.note)}</div>` : ""}
    ${items ? `<div class="m-items">${items}</div>` : ""}
    ${q.returnNote && q.status === "accepted" ? `<div class="m-note" style="color:#ffc2e0">↩ ${esc(q.returnNote)}</div>` : ""}
    ${q.photo ? `<img class="m-photo" src="${q.photo}" alt="">` : ""}
    ${q.doneNote ? `<div class="m-note">${I("chat")} ${esc(q.doneNote)}</div>` : ""}
    ${q.tipNote ? `<div class="m-note tipnote">${esc(roleName("boss"))}: „${esc(q.tipNote)}“</div>` : ""}
    ${actions ? `<div class="m-actions">${actions}</div>` : ""}
  </div>`;
}

VIEWS.missions = body => {
  setAction(role === "boss" ? () => openMissionForm() : openSurpriseForm);
  const sortActive = (a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || (a.deadline || "9").localeCompare(b.deadline || "9");
  const order = role === "boss" ? ["review", "new", "accepted"] : ["new", "accepted", "review"];
  const active = order.flatMap(s => data.quests.filter(q => q.status === s).sort(sortActive));
  const done = passedQ().sort((a, b) => (b.passedAt || 0) - (a.passedAt || 0)).slice(0, 30);
  body.innerHTML = `<div class="seg"><button data-seg="active" class="${missionSeg === "active" ? "on" : ""}">Активни (${active.length})</button><button data-seg="done" class="${missionSeg === "done" ? "on" : ""}">Изпълнени (${passedQ().length})</button></div>` +
    (missionSeg === "active"
      ? (active.length ? active.map(missionCard).join("") : `<div class="empty">${icon("palm")}${role === "boss" ? C.texts.emptyBoss : C.texts.emptyAgent}</div>`)
      : (done.length ? `<button class="btn small album-link" id="toAlbum">${I("camera")} Албум със снимките</button>` + done.map(missionCard).join("") : `<div class="empty">Още няма изпълнени мисии.</div>`)) +
    (role === "agent" && missionSeg === "active" ? `<button class="surprise-cta" id="surpriseCta">${I("gift")}<span><b>Изненада</b><small>Направи нещо, без да е поискано, и прати снимка. ${esc(roleName("boss"))} го оценява.</small></span></button>` : "");
  body.querySelector("#toAlbum")?.addEventListener("click", () => switchTab("album"));
  body.querySelector("#surpriseCta")?.addEventListener("click", openSurpriseForm);
  body.querySelectorAll("[data-seg]").forEach(b => b.onclick = () => { missionSeg = b.dataset.seg; renderView(); });
  body.querySelectorAll("[data-act]").forEach(b => b.onclick = () => missionAction(b.dataset.act, b.dataset.id));
  body.querySelectorAll("[data-tick]").forEach(b => b.onclick = () => {
    const q = data.quests.find(x => x.id === b.dataset.tick); if (!q) return;
    const items = q.items.map((it, i) => i === +b.dataset.i ? { ...it, done: !it.done } : it);
    sfx.tap(); store.quests.update(q.id, { items });
  });
  tick();
};

// Приемане на последното предложение: само от другата страна; заключва договорената версия.
// Приемане на последното предложение: транзакция върху версията, която човекът вижда.
function acceptOffer(q) {
  if (!offerOpen(q) || q.offer.by === role) return;
  const v = q.offer.v;
  once("q" + q.id, async () => {
    const r = await acceptOfferTx(store, q.id, role, v);
    if (!r.ok) return toast(r.reason === "changed" ? `Офертата междувременно стана версия ${r.v}. Виж я пак.` : "Офертата вече не е отворена.", "offer");
    markSeen(q.id + "accepted"); markSeen(q.id + "o" + v + "accepted");
    if (role === "agent") showCine(q); else { sfx.ping(); toast(`Договорено: ${dealTxt(r.terms)}`, "check"); }
  });
}

function missionAction(act, id) {
  const q = data.quests.find(x => x.id === id); if (!q) return;
  if (act === "accept") {
    store.quests.update(id, { status: "accepted", acceptedAt: Date.now(), returnNote: "" }); markSeen(id + "accepted");
    showCine(q);
  }
  if (act === "acceptOffer") acceptOffer(q);
  if (act === "counter") openOfferForm(q);
  if (act === "done") openDoneForm(q);
  if (act === "onmap") { mapCity = q.city; mapSel = "q" + q.id; mapView[q.city] = null; openView("map"); setTimeout(() => mapCtl?.focus(q.pin.lat, q.pin.lon), 400); }
  if (act === "approve") openApproveForm(q);
  if (act === "card") shareCard(q);
  if (act === "return") openReturnForm(q);
  if (act === "delete") confirmBox("Да отменя ли мисията?", () => store.quests.remove(id));
}

// Еднократно начисляване: транзакция; точките се записват в мисията веднъж, ваучерът mv-<мисия> – само ако го няма.
// v7h: при одобрение Анна може да даде бакшиш (+ точки и реплика); изненадата (q.surprise) се оценява със звезди.
const TIPS = [0, 25, 50, 100];
const surprisePts = st => Math.round(st * C.pointsPerStar * mood().mult);
function openApproveForm(q) {
  if (q.status !== "review" || q.credited) return;
  let st = 3, tip = 0;
  modal(`<h3>${q.surprise ? "ИЗНЕНАДА!" : "ОДОБРЯВАШ ЛИ?"}</h3><div class="muted">${esc(q.title)}</div>
    ${q.photo ? `<img class="m-photo" src="${q.photo}" alt="">` : ""}${q.doneNote ? `<div class="m-note">${I("chat")} ${esc(q.doneNote)}</div>` : ""}
    ${q.surprise ? `<label class="lbl">Колко ти хареса?</label><div class="rate" id="apRate">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-st="${i}" aria-label="${i} звезди">★</button>`).join("")}</div><div class="muted" id="apPts"></div>` : ""}
    <label class="lbl">Бакшиш</label><div class="chips" id="apTip">${TIPS.map(v => `<button type="button" data-tip="${v}">${v ? "+" + v : "Без"}</button>`).join("")}</div>
    <input id="apNote" placeholder="Реплика (по желание), напр. Браво, агент!" maxlength="80">
    <button class="btn primary" id="apSave">${q.surprise ? "Изпрати оценката" : "Одобри"}</button>`, m => {
    const paint = () => {
      m.querySelectorAll("[data-st]").forEach(b => b.classList.toggle("on", +b.dataset.st <= st));
      m.querySelectorAll("[data-tip]").forEach(b => b.classList.toggle("on", +b.dataset.tip === tip));
      const p = m.querySelector("#apPts"); if (p) p.textContent = `${LP(surprisePts(st) + tip)}${tip ? ` (с бакшиш +${tip})` : ""}`;
    };
    m.querySelectorAll("[data-st]").forEach(b => b.onclick = () => { st = +b.dataset.st; sfx.tap(); paint(); });
    m.querySelectorAll("[data-tip]").forEach(b => b.onclick = () => { tip = +b.dataset.tip; sfx.tap(); paint(); });
    paint();
    m.querySelector("#apSave").onclick = () => { const tipNote = m.querySelector("#apNote").value.trim(); closeModal(); approveMission(q, { stars: st, tip, tipNote }); };
  });
}
function approveMission(q, opt = {}) {
  if (q.status !== "review" || q.credited) return;
  const tip = opt.tip || 0;
  const calc = x => {
    if (x.surprise) return { pts: surprisePts(opt.stars || 3) + tip, voucher: "", rewardId: "" };
    const t = termsOf(x) || { type: "points", points: null, voucher: "" };
    return { pts: (t.type === "voucher" ? 0 : (t.points == null ? pointsFor({ ...x, doneAt: x.doneAt || Date.now() }) : t.points)) + tip, voucher: t.type !== "points" && t.voucher ? t.voucher : "", rewardId: t.rewardId || "" };
  };
  const extra = { tip, tipNote: opt.tipNote || "" }; if (q.surprise) extra.stars = opt.stars || 3;
  once("q" + q.id, async () => {
    const r = await approveTx(store, q.id, calc, mood().id, extra);
    if (!r.ok) return toast("Мисията вече е одобрена.", "check");
    markSeen(q.id + "passed");
    showPassed({ ...q, ...extra, points: r.pts, voucherId: r.voucher ? "mv-" + q.id : "", terms: q.terms || (r.voucher ? { type: r.pts ? "both" : "voucher", voucher: r.voucher } : null) }, { boss: true });
  });
}

// ---------- Избор на награда (Анна при новата мисия; и двамата при контраоферта) ----------
function rewardPickerHtml(o) {
  return `<label class="lbl">Награда</label>
    <div class="chips rw-type">${Object.entries(REWARD_TYPES).map(([k, n]) => `<button type="button" data-rt="${k}" class="${o.type === k ? "on" : ""}">${I(k === "voucher" ? "voucher" : k === "both" ? "gift" : CUR.icon)} ${n}</button>`).join("")}</div>
    <div class="rw-pts"><span class="lbl2">${I(CUR.icon)} ${esc(CUR.name)}</span><div class="stepper"><button type="button" data-pt="-50" aria-label="По-малко">−</button><input id="rwPts" type="number" inputmode="numeric" min="0" step="10" value="${o.points ?? 0}"><button type="button" data-pt="50" aria-label="Повече">+</button></div></div>
    <div class="rw-v"><span class="lbl2">${I("voucher")} Ваучер</span>
      ${data.rewards.length ? `<div class="chips">${[...data.rewards].sort((a, b) => a.cost - b.cost).map(r => `<button type="button" data-rv="${r.id}" class="${o.rewardId === r.id ? "on" : ""}">${I(r.icon || "gift")} ${esc(r.title)}</button>`).join("")}</div>` : ""}
      <input id="rwV" placeholder="или напиши ваучер (напр. Масаж 30 мин)" maxlength="60" value="${esc(o.voucher || "")}"></div>`;
}
function bindRewardPicker(m, o, onPts) {
  const paint = () => {
    m.querySelectorAll("[data-rt]").forEach(b => b.classList.toggle("on", b.dataset.rt === o.type));
    m.querySelector(".rw-pts").classList.toggle("hidden", o.type === "voucher");
    m.querySelector(".rw-v").classList.toggle("hidden", o.type === "points");
    m.querySelectorAll("[data-rv]").forEach(b => b.classList.toggle("on", b.dataset.rv === o.rewardId));
  };
  m.querySelectorAll("[data-rt]").forEach(b => b.onclick = () => { o.type = b.dataset.rt; sfx.tap(); paint(); });
  m.querySelectorAll("[data-pt]").forEach(b => b.onclick = () => { const i = m.querySelector("#rwPts"); i.value = Math.max(0, (parseInt(i.value, 10) || 0) + +b.dataset.pt); onPts?.(); sfx.tap(); });
  m.querySelector("#rwPts").oninput = () => onPts?.();
  m.querySelectorAll("[data-rv]").forEach(b => b.onclick = () => { const r = data.rewards.find(x => x.id === b.dataset.rv); if (!r) return; o.rewardId = r.id; m.querySelector("#rwV").value = r.title; sfx.tap(); paint(); });
  m.querySelector("#rwV").oninput = e => { const r = data.rewards.find(x => x.id === o.rewardId); if (!r || r.title !== e.target.value) { o.rewardId = ""; paint(); } };
  paint();
  // Връща предложението или текст на грешката
  return () => {
    const points = Math.max(0, parseInt(m.querySelector("#rwPts").value, 10) || 0), voucher = m.querySelector("#rwV").value.trim();
    if (o.type !== "voucher" && !points) return "Сложи точки любов (или избери „Ваучер“).";
    if (o.type !== "points" && !voucher) return "Избери или напиши ваучер.";
    return { type: o.type, points: o.type === "voucher" ? 0 : points, voucher: o.type === "points" ? "" : voucher, rewardId: o.type === "points" ? "" : (o.rewardId || "") };
  };
}

// Контраоферта (или промяна на собственото последно предложение).
function openOfferForm(q) {
  if (!offerOpen(q)) return;
  const cur = q.offer, o = { type: cur.type, points: cur.points, voucher: cur.voucher, rewardId: cur.rewardId || "" };
  modal(`<h3>${cur.by === role ? "Промени предложението" : "Контраоферта"}</h3><div class="muted">${esc(q.title)}</div>
    <div class="deal open" style="margin:0"><div class="deal-head">Сега: v${cur.v} от ${esc(roleName(cur.by))}</div><div class="deal-what">${esc(dealTxt(cur))}</div></div>
    ${rewardPickerHtml(o)}
    <input id="ofNote" placeholder="Бележка (по желание)" maxlength="80">
    <button class="btn primary" id="ofSave">${I("offer")} Изпрати</button>`, m => {
    const read = bindRewardPicker(m, o);
    m.querySelector("#ofSave").onclick = () => {
      const r = read(); if (typeof r === "string") return toast(r, "offer");
      if (r.type === cur.type && r.points === cur.points && r.voucher === cur.voucher) return toast("Това е същото предложение. Приеми го или го промени.", "offer");
      once("q" + q.id, async () => {
        const x = await counterTx(store, q.id, role, cur.v, r, m.querySelector("#ofNote").value.trim());
        closeModal();
        if (!x.ok) return toast(x.reason === "changed" ? `Междувременно офертата стана версия ${x.v}. Виж новата.` : "Офертата вече не е отворена.", "offer");
        markSeen(q.id + "o" + x.offer.v + "open");
        sfx.ping(); toast(`Изпратено: ${dealTxt(x.offer)}`, "offer");
      });
    };
  });
}

// ---------- История (глави) ----------
VIEWS.story = body => {
  body.innerHTML = C.chapters.map(ch => {
    const st = chapterState(ch), done = st.filter(s => s.status === "done").length;
    if (chLocked(ch)) return `<div class="section-title">${I(ch.icon)} ${esc(ch.title)}</div>
      <div class="ch-art locked" style="background-image:url('${ch.art || ""}')"><span>${I("baby")} Отключва се, когато бебето се роди</span></div>`;
    return `<div class="section-title">${I(ch.icon)} ${esc(ch.title)}</div>${ch.art ? `<div class="ch-art" style="background-image:url('${ch.art}')"></div>` : ""}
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

// ---------- Ann Store: точки любов, каталог и ваучери ----------
// Ваучер = покупка от каталога (струва точки) или награда от мисия (mv-…, 0 точки).
// pending = активен у Радион → „Използвай“ → requested → Анна: „Изпълнено“ → done.
VIEWS.rewards = body => {
  if (role === "boss") setAction(openRewardForm);
  const bal = balance(), wl = wantedState().level, locked = role === "agent" && wl > 0;
  const items = [...data.rewards].sort((a, b) => a.cost - b.cost).map(r => `
    <div class="row-item"><div class="ri-icon">${icon(r.icon || "gift")}</div>
      <div class="ri-body"><div class="ri-title">${esc(r.title)}</div><div class="cost">${I(CUR.icon)} ${r.cost.toLocaleString("bg-BG")}</div></div>
      ${role === "agent" ? `<button class="btn small ${bal >= r.cost && !locked ? "primary" : ""}" data-buy="${r.id}" ${bal >= r.cost && !locked ? "" : "disabled"}>${locked ? "Заключено" : "Купи"}</button>` : `<button class="btn small" data-delr="${r.id}" aria-label="Махни" style="width:44px;padding:8px">${icon("close")}</button>`}
    </div>`).join("");
  const qTitle = id => data.quests.find(q => q.id === id)?.title || "";
  const vSub = r => r.source === "mission" ? `от мисия${qTitle(r.questId) ? ` „${esc(qTitle(r.questId))}“` : ""}` : `купен за ${LP(r.cost)}`;
  const active = data.redemptions.filter(r => r.status === "pending" || r.status === "requested").sort((a, b) => (a.status === "requested" ? -1 : 0) - (b.status === "requested" ? -1 : 0) || (b.at || b.createdAt || 0) - (a.at || a.createdAt || 0));
  const used = data.redemptions.filter(r => r.status === "done").sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 8);
  const vCard = r => `<div class="voucher ${r.status}"><div class="v-ic">${icon("voucher")}</div><div class="v-body"><div class="v-title">${esc(r.title)}</div><div class="v-sub">${vSub(r)}</div>
      <div class="v-state">${r.status === "requested" ? `${esc(roleName("agent"))} го използва сега` : r.status === "done" ? `Изпълнен ${r.doneAt ? fmtDate(r.doneAt) : ""}` : "Активен"}</div></div>
      ${r.status === "done" ? "" : role === "agent"
        ? (r.status === "pending" ? `<button class="btn small primary" data-use="${r.id}">Използвай</button>` : `<span class="chip">Чака ${esc(roleName("boss"))}</span>`)
        : `<button class="btn small ${r.status === "requested" ? "primary" : ""}" data-rdone="${r.id}">Изпълнено</button>`}</div>`;
  body.innerHTML = `<div class="card balance">${icon(CUR.icon)}<div><div class="stat-lbl">Налични ${esc(CUR.name)}</div><div class="stat-num">${bal.toLocaleString("bg-BG")}</div></div></div>` +
    `<div class="section-title">${I("voucher")} Ваучери${active.length ? ` (${active.length})` : ""}</div>` +
    (active.length ? active.map(vCard).join("") : `<div class="empty">${icon("voucher")}${role === "agent" ? "Още нямаш ваучери. Купи от каталога или ги спечели с мисии." : `${esc(roleName("agent"))} още няма ваучери.`}</div>`) +
    `<div class="section-title">${esc(C.shopName || "Ann Store")}</div>` +
    (wl ? `<button class="store-lock" id="storeLock"><span class="wb-stars">${starTxt(wl)}</span><span>${role === "agent" ? esc(C.wanted.storeLocked) : `${esc(roleName("agent"))} е издирван: магазинът не му продава.`}</span></button>` : "") + (items || `<div class="empty">${icon("gift")}${role === "boss" ? "Добави награди с ＋ горе вдясно." : `Още няма награди в ${esc(C.shopName || "Ann Store")}.`}</div>`) +
    (used.length ? `<div class="section-title">Използвани</div>${used.map(vCard).join("")}` : "");
  body.querySelector("#storeLock")?.addEventListener("click", openWanted);
  body.querySelectorAll("[data-buy]").forEach(b => b.onclick = () => {
    const r = data.rewards.find(x => x.id === b.dataset.buy); if (!r || balance() < r.cost) return;
    if (wantedState().level) return toast(C.wanted.storeLocked, "siren");
    confirmBox(`Да купиш ли ваучер „${r.title}“ за ${LP(r.cost)}?`, () => once("buy", async () => {
      const x = await buyTx(store, r, earned(), spent());
      if (!x.ok) return toast(`Не стигат ${CUR.name} (налични ${x.balance.toLocaleString("bg-BG")}).`, CUR.icon);
      sfx.ping(); toast("Купено! Ваучерът е при теб.", "voucher");
    }));
  });
  body.querySelectorAll("[data-use]").forEach(b => b.onclick = () => {
    const r = data.redemptions.find(x => x.id === b.dataset.use); if (!r || r.status !== "pending") return;
    confirmBox(`Да използваш ли „${r.title}“ сега?`, () => once("r" + r.id, async () => {
      const x = await voucherTx(store, r.id, ["pending"], "requested", { requestedAt: Date.now() });
      x.ok ? (sfx.ping(), toast(`${roleName("boss")} ще го изпълни.`, "voucher")) : toast("Ваучерът вече е използван.", "voucher");
    }));
  });
  body.querySelectorAll("[data-delr]").forEach(b => b.onclick = () => confirmBox("Да махна ли наградата?", () => store.rewards.remove(b.dataset.delr)));
  body.querySelectorAll("[data-rdone]").forEach(b => b.onclick = () => once("r" + b.dataset.rdone, async () => { const x = await voucherTx(store, b.dataset.rdone, ["pending", "requested"], "done", { doneAt: Date.now() }); x.ok ? (sfx.ping(), toast("Ваучерът е изпълнен", "voucher")) : toast("Ваучерът вече е изпълнен.", "voucher"); }));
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
  // полето се чисти преди записа: записът прерисува екрана веднага
  const sendInput = () => { const i = $("#chatIn"), t = i.value; i.value = ""; send(t); $("#chatIn")?.focus(); };
  body.querySelectorAll("[data-q]").forEach(b => b.onclick = () => send(b.dataset.q));
  $("#chatSend").onclick = sendInput;
  $("#chatIn").onkeydown = e => { if (e.key === "Enter") sendInput(); };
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
const mapTools = `<div class="map-tools"><button data-z="in" aria-label="Приближи">+</button><button data-z="out" aria-label="Отдалечи">−</button><button data-z="all" aria-label="Целия град">⤢</button></div>
  <a class="map-attr" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · OpenFreeMap</a>`;
const wireTools = (root, ctl) => root.querySelectorAll("[data-z]").forEach(b => b.onclick = e => { e.stopPropagation(); sfx.tap(); b.dataset.z === "in" ? ctl.zoom(1.6) : b.dataset.z === "out" ? ctl.zoom(1 / 1.6) : ctl.reset(); });
let mapCtl = null, mapView = {};
// Личните места (колекция places в базата; само двата профила ги виждат).
const PC = () => C.placeCategories || {};
const pcat = id => PC()[id] || { label: "Място", icon: "pin", color: "#ff3fa4" };
const placesIn = city => data.places.filter(p => p.city === city && typeof p.lat === "number");
const placeMarks = city => placesIn(city).map(p => ({ id: p.id, lat: p.lat, lon: p.lon, name: esc(p.name), color: pcat(p.cat).color, body: iconBody(pcat(p.cat).icon) }));
const placeUrl = p => `https://maps.apple.com/?ll=${p.lat},${p.lon}&q=${encodeURIComponent(p.name)}`;

// Картата на цял екран (концепт design/mockups/karta-gabrovo-nb3.png, 23.12): графитена компактна лента с градовете,
// активният с розова черта, картата от край до край, малки маркери, надпис само за избрания, долен панел.
let mapSheetOpen = false;
VIEWS.map = body => {
  const keys = cityKeys(); if (!keys.includes(mapCity)) mapCity = keys[0];
  const c = CITIES[mapCity], active = data.quests.filter(q => ["new", "accepted"].includes(q.status));
  const here = active.filter(q => q.city === mapCity && hasPin(q));
  const selPlace = mapSel?.startsWith("p:") ? data.places.find(p => "p:" + p.id === mapSel) : null;
  const sel = !selPlace && mapSel && (c.landmarks.find(l => l.id === mapSel) || here.find(q => "q" + q.id === mapSel));
  const selQ = sel && sel.title !== undefined ? sel : null, selLm = sel && !selQ ? sel : null;
  const mine = placesIn(mapCity), withLoc = active.filter(q => q.location || hasPin(q));
  const nearby = [["Супермаркет", "shop"], ["Аптека", "pharmacy"], ["Болница", "hospital"], ["Бензиностанция", "fuel"]];
  const btn = (cls, attrs, inner) => `<button class="mx-btn ${cls}" ${attrs}>${inner}</button>`;
  const link = (cls, href, inner) => `<a class="mx-btn ${cls}" href="${href}" target="_blank" rel="noopener">${inner}</a>`;
  let sheet;
  if (selPlace) sheet = `<div class="mx-sel"><div class="mx-title">${esc(selPlace.name)}</div><div class="mx-sub">${esc(pcat(selPlace.cat).label)}${selPlace.note ? " · " + esc(selPlace.note) : ""}</div>
      <div class="mx-row">${role === "boss" ? btn("pink", 'id="plMission"', "Мисия тук") : ""}${btn(role === "boss" ? "line" : "pink", 'id="plMeet"', "Среща тук")}</div>
      <div class="mx-row small">${link("ghost", placeUrl(selPlace), `${I("compass")} Навигирай`)}${btn("ghost", 'id="plEdit"', "Редактирай")}</div></div>`;
  else if (selQ) sheet = `<div class="mx-sel"><div class="mx-title">${esc(selQ.title)}</div><div class="mx-sub">Мисия${selQ.urgent ? " · спешно" : ""}${selQ.landmark || selQ.location ? " · " + esc(selQ.landmark || selQ.location) : ""}</div>
      <div class="mx-row">${link("pink", navUrl(selQ), "Навигирай")}${btn("line", 'id="toMissions"', "Към мисията")}</div></div>`;
  else if (selLm) sheet = `<div class="mx-sel"><div class="mx-title">${esc(selLm.name)}</div><div class="mx-sub">${esc(selLm.desc)}</div>
      <div class="mx-row">${role === "boss" ? btn("pink", 'id="lmMission"', "Мисия тук") : ""}${link(role === "boss" ? "line" : "pink", lmUrl(mapCity, selLm), "Навигирай")}</div></div>`;
  else sheet = `<button class="mx-peek" id="mxPeek"><span class="mx-title sm">${esc(c.name)}</span><span class="mx-sub">${mine.length} ${mine.length === 1 ? "място" : "места"} · ${here.length} ${here.length === 1 ? "мисия" : "мисии"} · ${mapSheetOpen ? "скрий" : "списък"}</span></button>
      ${mapSheetOpen ? `<div class="mx-list">
        ${mine.length ? Object.keys(PC()).filter(k => mine.some(p => p.cat === k)).map(k => `<div class="mx-glabel" style="--c:${pcat(k).color}">${esc(pcat(k).label)}</div>${mine.filter(p => p.cat === k).map(p => `<button class="mx-item" data-pl="${p.id}"><span class="mx-dot" style="--c:${pcat(k).color}">${icon(pcat(k).icon)}</span>${esc(p.name)}</button>`).join("")}`).join("") : `<div class="mx-empty">Добави вашите места с „＋ Място“.</div>`}
        <div class="mx-glabel">Мисии с място</div>
        ${withLoc.length ? withLoc.map(q => `<div class="mx-item"><span class="mx-dot" style="--c:#ff3fa4">${icon(q.urgent ? "siren" : "pin")}</span><span class="mx-it">${esc(q.title)}<small>${esc([q.landmark || q.location, CITIES[q.city]?.name].filter(Boolean).join(" · "))}</small></span>${hasPin(q) ? `<button class="mx-ic" data-show="${q.id}" aria-label="Покажи на картата">${icon("map")}</button>` : ""}<a class="mx-ic" href="${navUrl(q)}" target="_blank" rel="noopener" aria-label="Навигирай">${icon("compass")}</a></div>`).join("") : `<div class="mx-empty">Няма активни мисии с място.</div>`}
        <div class="mx-glabel">Най-близо до мен</div>
        ${nearby.map(([p, ic]) => `<a class="mx-item" href="https://maps.apple.com/?q=${encodeURIComponent(p)}" target="_blank" rel="noopener"><span class="mx-dot" style="--c:#7b5cd6">${icon(ic)}</span>${p}</a>`).join("")}
      </div>` : ""}`;
  body.innerHTML = `<div class="mapx">
    <div class="mx-bar"><button class="mx-back" id="mxBack" aria-label="Назад">${icon("back")}</button><div class="mx-cities">${keys.map(k => `<button data-city="${k}" class="${k === mapCity ? "on" : ""}">${esc(CITIES[k].name)}</button>`).join("")}</div></div>
    <div class="mx-stage map-stage" id="mapStage"></div>
    <div class="mx-tools"><button data-z="in" aria-label="Приближи">+</button><button data-z="out" aria-label="Отдалечи">−</button><button data-z="all" aria-label="Целия град">⤢</button></div>
    <button class="mx-add" id="addPlace">＋ Място</button>
    <div class="mx-sheet ${sel || selPlace || mapSheetOpen ? "open" : ""}"><div class="mx-handle"></div>${sel || selPlace ? `<button class="mx-close" id="mxClose" aria-label="Затвори">${icon("close")}</button>` : ""}${sheet}
      <a class="mx-attr" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · OpenFreeMap</a></div>
  </div>`;

  lastMapSig = mapSig();
  mapCtl?.destroy();
  mountMap($("#mapStage"), mapCity, {
    pins: here.map(q => ({ id: q.id, lat: q.pin.lat, lon: q.pin.lon, urgent: q.urgent })),
    places: placeMarks(mapCity), markScale: .62,
    sel: selLm ? selLm.id : null, selPlace: selPlace?.id, selPin: selQ?.id,
    view: mapView[mapCity],
    onView: v => { mapView[mapCity] = v; },
    onTap: hit => { sfx.tap(); mapSel = hit.pin ? "q" + hit.pin : hit.place ? "p:" + hit.place : hit.lm || null; if (mapSel) mapSheetOpen = false; renderView(); }
  }).then(ctl => { mapCtl = ctl; if (!ctl) return; wireTools(body, ctl); if (body._focus) { ctl.focus(body._focus.lat, body._focus.lon); body._focus = null; } });
  $("#mxBack").onclick = () => { sfx.tap(); closeView(); };
  $("#mxClose")?.addEventListener("click", () => { mapSel = null; renderView(); });
  $("#mxPeek")?.addEventListener("click", () => { mapSheetOpen = !mapSheetOpen; sfx.tap(); renderView(); });
  body.querySelectorAll("[data-city]").forEach(b => b.onclick = () => { if (b.dataset.city === mapCity) return; sfx.tap(); mapCity = b.dataset.city; mapSel = null; localStorage.setItem("umnikovi-city", mapCity); renderView(); });
  body.querySelectorAll("[data-show]").forEach(b => b.onclick = () => { const q = data.quests.find(x => x.id === b.dataset.show); if (!q) return; mapCity = q.city; mapSel = "q" + q.id; mapSheetOpen = false; body._focus = q.pin; renderView(); });
  body.querySelectorAll("[data-pl]").forEach(b => b.onclick = () => { const p = data.places.find(x => x.id === b.dataset.pl); if (!p) return; mapSel = "p:" + p.id; mapSheetOpen = false; body._focus = p; renderView(); });
  $("#toMissions")?.addEventListener("click", () => openView("missions"));
  $("#addPlace")?.addEventListener("click", () => openPlaceForm({ city: mapCity }));
  if (selPlace) {
    $("#plMission")?.addEventListener("click", () => openMissionForm({ location: selPlace.name, city: selPlace.city, pin: { lat: selPlace.lat, lon: selPlace.lon }, landmark: selPlace.name, category: selPlace.cat === "market" || selPlace.cat === "mall" ? "shop" : undefined }));
    $("#plMeet").onclick = () => openMeetForm(selPlace);
    $("#plEdit")?.addEventListener("click", () => openPlaceForm(selPlace));
  }
  $("#lmMission")?.addEventListener("click", () => openMissionForm({ location: selLm.name, city: mapCity, pin: { lat: selLm.lat, lon: selLm.lon }, landmark: selLm.name }));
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
  body.innerHTML = `<div class="pet-hero"><img src="${ART().cherry || C.pet.image}" alt=""><div class="ph-name">${esc(C.pet.name)}</div><div class="muted" style="font-size:12px">${esc(C.pet.breed)} · талисман на дома</div><div class="pet-say">${esc(s.say)}</div></div>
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
  const b = babyState(), ch = (b.born && C.chapters.find(c => c.after === "born")) || C.chapters[0], st = ch ? chapterState(ch) : [], done = st.filter(s => s.status === "done").length;
  const hero = tileArt("baby");
  body.innerHTML = (hero ? `<div class="baby-hero" style="background-image:url('${hero}')"></div>` : "") + (b.born
    ? `<div class="baby-count"><div class="bc-num">${icon(C.baby.icon || "baby")}</div><div class="bc-lbl">${esc(C.baby.name)} е тук!</div></div>`
    : `<div class="baby-count"><div class="bc-num">${Math.max(0, b.days)}</div><div class="bc-lbl">дни до срока · ${new Date(C.baby.dueDate).toLocaleDateString("bg-BG")}</div></div>
       <div class="card"><div class="m-lbl" style="display:flex;justify-content:space-between;font-weight:700;font-size:13px"><span>${b.week}-а седмица</span><span>${Math.round(b.week / 40 * 100)}%</span></div><div class="bar"><div style="width:${Math.min(100, b.week / 40 * 100)}%"></div></div></div>`) +
    (ch ? `<div class="section-title">${I(ch.icon)} ${esc(ch.title)}</div><div class="card"><div class="stat-lbl">Готовност</div><div class="stat-num">${done} / ${st.length}</div><div class="bar green"><div style="width:${done / st.length * 100}%"></div></div><button class="btn" style="width:100%;margin-top:12px" id="toStory">Към главата</button></div>` : "") +
    `<div class="section-title">${esc(C.emergency.title)}</div><div class="card"><div class="m-note" style="margin:0">${role === "boss" ? "Когато започне, задръж червения бутон на началния екран 1,5 секунди. На телефона на Радион тръгва аларма с чеклист, а при теб се отваря готов SMS до него." : "Когато Анна натисне бутона, телефонът ти включва аларма и чеклист. Дръж приложението отворено и звука включен."}</div>
     <div class="m-items">${C.emergency.checklist.map(t => `<div class="m-item"><span class="box"></span>${esc(t)}</div>`).join("")}</div></div>` +
    (role === "boss" ? `<button class="btn ${b.born ? "" : "primary"}" style="width:100%;margin-top:6px" id="bornBtn">${b.born ? "Скрий „бебето е тук“" : `${I(C.baby.icon || "baby")} Бебето се роди!`}</button>` : "");
  $("#toStory")?.addEventListener("click", () => openView("story"));
  $("#bornBtn")?.addEventListener("click", () => confirmBox(b.born ? "Да върна ли отброяването?" : "Бебето се роди?", () => store.setMeta({ babyBorn: !b.born, bornAt: b.born ? 0 : Date.now() })));
};

// ---------- Трофеи ----------
VIEWS.trophies = body => {
  const got = new Set(gotAchievements().map(a => a.id));
  body.innerHTML = `<div class="card"><div class="stat-lbl">Отключени</div><div class="stat-num">${got.size} / ${C.achievements.length}</div><div class="bar"><div style="width:${got.size / C.achievements.length * 100}%"></div></div></div>
    <div class="trophies">${C.achievements.map(a => `<div class="trophy ${got.has(a.id) ? "got" : "locked"}"><div class="t-icon">${icon(a.icon)}</div><div class="t-title">${esc(a.title)}</div><div class="t-desc">${esc(a.desc)}</div></div>`).join("")}</div>`;
};

// ---------- Досие: двамата, показатели и картата „Анна & Радион“ ----------
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const clamp = v => Math.max(0, Math.min(100, Math.round(v)));
function duoStats() {
  const p = passedQ(), given = data.quests.length, withDl = p.filter(q => q.deadline);
  const meets = data.messages.filter(m => m.type === "meet").length;
  const romance = p.filter(q => q.category === "romance").length;
  const chSteps = C.chapters.reduce((s, ch) => s + chapterState(ch).filter(x => x.status === "done").length, 0);
  const vouchersDone = data.redemptions.filter(r => r.status === "done").length;
  const onTimePct = withDl.length ? pct(withDl.filter(onTime).length, withDl.length) : 100;
  const trust = clamp(35 + Math.min(1, p.length / 20) * 35 + onTimePct * .3);
  const love = clamp(30 + romance * 9 + meets * 5 + vouchersDone * 4);
  const team = clamp(30 + chSteps * 6 + p.length * 2);
  const fav = {}; data.redemptions.forEach(r => fav[r.title] = (fav[r.title] || 0) + 1);
  return { p, given, approvedPct: pct(p.length, given), onTimePct, meets, romance, trust, love, team, link: Math.round((trust + love + team) / 3),
    fav: Object.entries(fav).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]),
    nego: data.quests.filter(offerOpen).length };
}
const meterRow = (lbl, v, txt) => `<div class="pm"><div class="pm-top"><span>${esc(lbl)}</span><b>${txt ?? v + "%"}</b></div><div class="pm-bar"><div style="width:${clamp(v)}%"></div></div></div>`;
const topLine = () => { const b = babyState(), d = new Date(); return `<div class="dossier-top"><div><div class="dt-time">${d.toLocaleDateString("bg-BG", { weekday: "short", day: "2-digit", month: "2-digit" })} · ${fmtTime(d)}</div><div class="dt-sub">${b.born ? `${esc(C.baby.name)} е тук` : b.days > 0 ? `${b.days} дни до бебето` : "Всеки момент!"}</div></div><img src="assets/logo.webp" alt="GTA Umnikovi"></div>`; };

VIEWS.profile = body => {
  const e = earned(), { r, next } = rankOf(e), s = duoStats(), m = mood(), sk = skillLevels().sort((a, b) => b.level - a.level || b.prog - a.prog);
  body.innerHTML = topLine() + `
    <div class="duo-stage"><img src="${C.images.duo}" alt="${esc(C.roles.boss.name)} и ${esc(C.roles.agent.name)}">
      <button class="duo-tag left" data-hero="boss">${esc(C.roles.boss.name)}<small>${esc(C.roles.boss.title)}</small></button>
      <button class="duo-tag right" data-hero="agent">${esc(C.roles.agent.name)}<small>${esc(r.name)}</small></button></div>
    <div class="duo-panels">
      <button class="pp" data-hero="boss"><div class="pp-h">${esc(C.roles.boss.name)}</div>
        ${meterRow("Настроение", Math.min(100, m.mult / 1.5 * 100), esc(m.label))}
        ${meterRow("Раздадени мисии", Math.min(100, s.given * 5), s.given)}
        ${meterRow("Одобрени", s.approvedPct)}
        <div class="pp-fav">${s.fav.length ? `${I("voucher")} ${s.fav.map(esc).join(" · ")}` : "Любимите награди ще се появят тук"}</div></button>
      <button class="pp" data-hero="agent"><div class="pp-h">${esc(C.roles.agent.name)}</div>
        ${meterRow("Ранг", next ? pct(e - r.min, next.min - r.min) : 100, esc(r.name))}
        ${meterRow("Навреме", s.onTimePct)}
        ${sk.slice(0, 2).map(x => meterRow(x.name, x.level * 10, "ниво " + x.level)).join("")}</button>
    </div>
    <div class="duo-card"><div class="dc-heart">${icon("heart")}<span>${s.link}%</span></div><div class="dc-name">${esc(C.roles.boss.name)} &amp; ${esc(C.roles.agent.name)}</div>
      ${meterRow("Доверие", s.trust)}${meterRow("Любов", s.love)}${meterRow("Екип", s.team)}</div>
    <div class="section-title">Статистика</div>
    <div class="stat-grid">
      <div class="stat"><div class="stat-num">${s.p.length}</div><div class="stat-lbl">изпълнени мисии</div></div>
      <div class="stat"><div class="stat-num">${s.p.filter(onTime).length}</div><div class="stat-lbl">навреме</div></div>
      <div class="stat"><div class="stat-num">${s.meets}</div><div class="stat-lbl">срещи</div></div>
      <div class="stat"><div class="stat-num">${I("flame")} ${streak()}</div><div class="stat-lbl">поредни дни</div></div>
      <div class="stat"><div class="stat-num">${e.toLocaleString("bg-BG")}</div><div class="stat-lbl">${esc(CUR.name)} общо</div></div>
      <div class="stat"><div class="stat-num">${gotAchievements().length}</div><div class="stat-lbl">трофеи</div></div>
    </div>
    <div class="muted" style="font-size:12px;text-align:center;margin-top:12px">${store.mode === "cloud" ? "Синхронизирано между двата телефона" : "Демо режим: данните са само на това устройство"}</div>`;
  body.querySelectorAll("[data-hero]").forEach(b => b.onclick = () => { sfx.tap(); openView("hero-" + b.dataset.hero, b); });
};

// ---------- Отделните герои ----------
function heroView(body, who) {
  const R = C.roles[who], s = duoStats(), e = earned(), { r, next } = rankOf(e), m = mood();
  const head = `<div class="hero-stage ${who}"><img src="${R.hero}" alt="${esc(R.name)}"><div class="hero-name"><div class="hn">${esc(R.name)}</div><div class="ht">${esc(who === "boss" ? R.title : r.name)}</div></div></div>`;
  if (who === "boss") {
    body.innerHTML = head + `<div class="hero-panel">
        ${meterRow("Настроение", Math.min(100, m.mult / 1.5 * 100), esc(m.label) + (m.mult > 1 ? ` · ×${m.mult}` : ""))}
        ${meterRow("Раздадени мисии", Math.min(100, s.given * 5), s.given)}
        ${meterRow("Одобрени", s.approvedPct)}
        ${meterRow("Отворени преговори", Math.min(100, s.nego * 25), s.nego)}
        ${meterRow("Награди в " + (C.shopName || "Ann Store"), Math.min(100, data.rewards.length * 10), data.rewards.length)}</div>
      <div class="section-title">${I("voucher")} Любими награди</div>
      <div class="card">${s.fav.length ? s.fav.map((t, i) => `<div class="fav-row"><b>${i + 1}</b> ${esc(t)}</div>`).join("") : `<div class="muted">Още няма използвани ваучери.</div>`}</div>
      ${role === "boss" ? `<button class="btn primary" style="width:100%" id="heroMood">${icon(m.icon, "i-in")} Смени настроението</button>` : ""}`;
    $("#heroMood")?.addEventListener("click", openMoodPicker);
  } else {
    const p = s.p, act = data.redemptions.filter(x => x.status === "pending" || x.status === "requested").length;
    body.innerHTML = head + `<div class="hero-panel">
        ${meterRow("Ранг", next ? pct(e - r.min, next.min - r.min) : 100, next ? `${(next.min - e).toLocaleString("bg-BG")} до „${esc(next.name)}“` : "Максимален")}
        ${meterRow("Навреме", s.onTimePct)}
        ${meterRow("Спешни мисии", Math.min(100, p.filter(q => q.urgent).length * 10), p.filter(q => q.urgent).length)}
        ${meterRow(CUR.name[0].toUpperCase() + CUR.name.slice(1), Math.min(100, balance() / 50), balance().toLocaleString("bg-BG"))}
        ${meterRow("Активни ваучери", Math.min(100, act * 20), act)}</div>
      <div class="section-title">Умения</div>
      <div class="hero-panel">${skillLevels().map(x => meterRow(x.name, x.level * 10 + x.prog * 10, "ниво " + x.level)).join("")}</div>`;
  }
}
VIEWS["hero-boss"] = body => heroView(body, "boss");
VIEWS["hero-agent"] = body => heroView(body, "agent");

// ---------- Настройки (етикет вляво, стойност вдясно; избраният ред е светла лента) ----------
let setSel = null;
function settingRows() {
  const keys = cityKeys(), sizes = ["Нормален", "Голям", "Много голям"];
  const rows = [
    { sec: "Известия" },
    { id: "push", label: "Push известия", value: () => pushLabel(), action: () => enablePush(true) },
    { sec: "Звук и вибрация" },
    { id: "sound", label: "Звук", toggle: () => prefs.sound, set: v => { prefs.sound = v; savePrefs(); } },
    { id: "vibe", label: "Вибрация", toggle: () => prefs.vibe, set: v => { prefs.vibe = v; savePrefs(); buzz(40); } },
    { sec: "Карта" },
    { id: "city", label: "Град по подразбиране", opts: keys.map(k => CITIES[k].name), idx: () => Math.max(0, keys.indexOf(prefs.city || C.defaultCity)), set: i => { prefs.city = keys[i]; mapCity = keys[i]; localStorage.setItem("umnikovi-city", mapCity); savePrefs(); } },
    { id: "labels", label: "Надписи на картата", toggle: () => prefs.labels, set: v => { prefs.labels = v; savePrefs(); } },
    { sec: "Екран" },
    { id: "theme", label: "Палитра", opts: THEMES.map(t => t[1]), idx: () => Math.max(0, THEMES.findIndex(t => t[0] === prefs.theme)), set: i => { prefs.theme = THEMES[i][0]; savePrefs(); } },
    { id: "text", label: "Размер на текста", opts: sizes, idx: () => prefs.text, set: i => { prefs.text = i; savePrefs(); } },
    { id: "intro", label: "Интро при отваряне", toggle: () => prefs.intro, set: v => { prefs.intro = v; savePrefs(); } }
  ];
  if (role === "boss") rows.push(
    { sec: C.roles.boss.title },
    { id: "mood", label: "Настроение", opts: C.moods.map(m => m.label + (m.mult > 1 ? ` ×${m.mult}` : "")), idx: () => Math.max(0, C.moods.findIndex(m => m.id === mood().id)), set: i => store.setMeta({ mood: C.moods[i].id, moodAt: Date.now() }) },
    { id: "phone", label: `Телефон на ${roleName("agent")}`, phone: true },
    { id: "drill", label: "Проба на тревогата", action: () => confirmBox(`Да пусна ли проба на „${C.emergency.title}“ на телефона на ${roleName("agent")}? Без SMS.`, () => { store.setMeta({ emergency: { active: true, test: true, startedAt: Date.now(), ack: false, ackAt: 0, checks: {} } }); toast("Пробата тръгна. Виж дали звъни при него.", "siren"); }) }
  );
  if (role === "agent") rows.push(
    { sec: C.emergency.title },
    { id: "alarmtest", label: "Проба на звука на тревогата", action: () => { const was = prefs.sound; prefs.sound = true; try { actx().resume(); } catch {} sfx.alarm(); prefs.sound = was; buzz([500, 200, 500]); toast(was ? "Така ще звъни. Дръж звука включен." : "Звукът е изключен в Настройки: тревогата няма да се чуе!", "siren"); } }
  );
  rows.push({ sec: "Профил" }, { id: "logout", label: "Изход", action: () => confirmBox("Да изляза ли?", async () => { await store.signOut(); location.reload(); }) });
  return rows;
}
VIEWS.settings = body => {
  const rows = settingRows();
  body.innerHTML = `<div class="set-list">${rows.map(r => r.sec ? `<div class="set-sec">${esc(r.sec)}</div>` : `
    <div class="set-row ${setSel === r.id ? "sel" : ""}" data-row="${r.id}" role="button" tabindex="0"><span class="set-lbl">${esc(r.label)}</span>
      ${r.toggle ? `<span class="set-sw ${r.toggle() ? "on" : ""}" aria-label="${r.toggle() ? "Вкл." : "Изкл."}"></span>`
      : r.opts ? `<span class="set-val"><span class="sv-txt">${esc(r.opts[r.idx()])}</span><span class="sv-n">${r.idx() + 1} / ${r.opts.length}</span><button data-step="-1" aria-label="Предишна">‹</button><button data-step="1" aria-label="Следваща">›</button></span>`
      : r.phone ? `<span class="set-val"><span class="sv-txt">${esc(localStorage.getItem("umnikovi-agent-phone") || "не е въведен")}</span></span>`
      : r.value ? `<span class="set-val"><span class="sv-txt">${esc(r.value())}</span> ›</span>` : `<span class="set-val">›</span>`}</div>
    ${r.phone && setSel === "phone" ? `<div class="set-edit"><input id="agentPhone" type="tel" placeholder="+359…" value="${esc(localStorage.getItem("umnikovi-agent-phone") || "")}"><button class="btn primary small" id="savePhone">Запази</button><div class="stat-lbl" style="width:100%">За SMS при „${esc(C.emergency.title)}“. Пази се само на този телефон.</div></div>` : ""}`).join("")}</div>
    <div class="set-hints"><span>‹ › смяна</span><span>докосни: избери</span></div>
    <div class="muted" style="font-size:12px;text-align:center;margin-top:10px">Настройките са само за този телефон. ${store.mode === "cloud" ? "Данните се синхронизират между двата телефона." : "Демо режим."}</div>`;
  const find = id => rows.find(r => r.id === id);
  body.querySelectorAll("[data-row]").forEach(el => el.onclick = e => {
    const r = find(el.dataset.row); if (!r) return; sfx.tap();
    const st = e.target.closest("[data-step]");
    if (st && r.opts) { const n = r.opts.length; r.set((r.idx() + +st.dataset.step + n) % n); }
    else if (r.toggle) r.set(!r.toggle());
    else if (r.opts) r.set((r.idx() + 1) % r.opts.length);
    else if (r.action) r.action();
    setSel = r.id; renderView();
  });
  $("#savePhone")?.addEventListener("click", () => { localStorage.setItem("umnikovi-agent-phone", $("#agentPhone").value.trim()); setSel = null; toast("Запазено", "check"); renderView(); });
};

// =====================================================================
// Модални форми
// =====================================================================
// v7h: всеки прозорец има ✕ (дългите форми покриват целия екран и няма къде да се докосне отвън).
function modal(html, bind) {
  $("#modalCard").innerHTML = `<button type="button" class="m-close" aria-label="Затвори">${icon("close")}</button>` + html; $("#modal").classList.remove("hidden");
  $("#modal").onclick = e => { if (e.target.id === "modal" || e.target.closest(".m-close")) { sfx.tap(); closeModal(); } };
  bind?.($("#modalCard"));
}
// Нова мисия при отворено приложение (v7g): iOS не показва push банер за отвореното приложение,
// затова прозорец, който стои до докосване (не кратък toast). Ако вече е отворен друг прозорец – toast, за да не се губи въведеното.
function showNewQuest(q) {
  const head = q.urgent ? "🚨 СПЕШНО" : "НОВА МИСИЯ";
  q.urgent ? (sfx.urgent(), buzz([200, 100, 200, 100, 400])) : (sfx.ping(), buzz([80, 60, 160]));
  if (!$("#modal").classList.contains("hidden")) return toast(`${head}: ${q.title}`, q.urgent ? "siren" : "missions");
  modal(`<h3>${head}</h3><div class="m-note" style="font-size:18px">${esc(q.title)}</div><div class="muted">от ${esc(roleName("boss"))}</div>
    <div class="row"><button class="btn" id="nqLater">По-късно</button><button class="btn primary" id="nqOpen">Виж мисиите</button></div>`,
    m => { m.querySelector("#nqLater").onclick = closeModal; m.querySelector("#nqOpen").onclick = () => { closeModal(); openView("missions"); }; });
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
  const rw = { type: "points", points: suggestPoints(st, urgent), voucher: "", rewardId: "" };
  let ptsTouched = false;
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
    ${rewardPickerHtml(rw)}
    <div class="muted" style="font-size:13px">${esc(roleName("agent"))} може да приеме или да върне контраоферта. Точките и ваучерът се дават веднъж, при одобрение.</div>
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
      if (!ptsTouched) m.querySelector("#rwPts").value = suggestPoints(st, urgent);
    };
    const readReward = bindRewardPicker(m, rw, () => { ptsTouched = true; });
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
      const r = readReward(); if (typeof r === "string") return toast(r, "offer");
      const offer = { ...r, note: "", by: role, v: 1, at: Date.now() };
      const deadline = m.querySelector("#mDeadline").value;
      const items = m.querySelector("#mItems").value.split("\n").map(s => s.trim()).filter(Boolean).map(t => ({ t, done: false }));
      const q = { title, stars: st, category, urgent, items, status: "new",
        deadline: deadline ? new Date(deadline).toISOString() : "",
        offer, offerState: "open", offerHistory: [offer], location: m.querySelector("#mLoc").value.trim(), note: m.querySelector("#mNote").value.trim() };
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

// v7h: Изненада – Агентът сам прави нещо непоискано и праща снимка; отива направо за оценка при Шефката.
function openSurpriseForm() {
  let photo = "", category = "";
  modal(`<h3>${I("gift")} ИЗНЕНАДА</h3><div class="muted">Направи нещо, без да е поискано. ${esc(roleName("boss"))} го оценява от 1 до 5 звезди.</div>
    <input id="sTitle" placeholder="Какво направи? (напр. Сготвих вечеря)" maxlength="60">
    <div class="chips" id="sCat">${Object.entries(C.categories).map(([k, c]) => `<button type="button" data-c="${k}">${I(c.icon)} ${esc(c.label)}</button>`).join("")}</div>
    <label class="btn" style="text-align:center">${I("camera")} Снимка<input id="sPhoto" type="file" accept="image/*" capture="environment" hidden></label>
    <img id="sPrev" class="m-photo hidden" alt="">
    <textarea id="sNote" rows="2" placeholder="Бележка (по желание)"></textarea>
    <button class="btn primary" id="sSave">${I("send")} Изпрати изненадата</button>`, m => {
    m.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { category = category === b.dataset.c ? "" : b.dataset.c; sfx.tap(); m.querySelectorAll("[data-c]").forEach(x => x.classList.toggle("on", x.dataset.c === category)); });
    m.querySelector("#sPhoto").onchange = async e => { const f = e.target.files[0]; if (!f) return; photo = await compressPhoto(f); const p = m.querySelector("#sPrev"); p.src = photo; p.classList.remove("hidden"); };
    m.querySelector("#sSave").onclick = () => {
      const title = m.querySelector("#sTitle").value.trim(); if (!title) return m.querySelector("#sTitle").focus();
      store.quests.add({ title, category, stars: 0, surprise: true, by: "agent", items: [], status: "review", doneAt: Date.now(), photo, doneNote: m.querySelector("#sNote").value.trim() });
      closeModal(); sfx.ping(); toast(`Изненадата е при ${roleName("boss")}`, "gift");
    };
  });
}

// v7h: Картичка от снимката-доказателство: заглавие, звезди, дата, печат „ИЗПЪЛНЕНА“; споделя се през iOS.
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function makeCard(q) {
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  try { await Promise.all([document.fonts.load('700 90px "Oswald"'), document.fonts.load('600 40px "Oswald"')]); } catch {}
  const ph = await loadImg(q.photo), s = Math.max(W / ph.width, H / ph.height);
  g.drawImage(ph, (W - ph.width * s) / 2, (H - ph.height * s) / 2, ph.width * s, ph.height * s);
  let gr = g.createLinearGradient(0, H * .45, 0, H); gr.addColorStop(0, "rgba(10,5,16,0)"); gr.addColorStop(1, "rgba(10,5,16,.92)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  gr = g.createLinearGradient(0, 0, 0, 260); gr.addColorStop(0, "rgba(10,5,16,.7)"); gr.addColorStop(1, "rgba(10,5,16,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, 260);
  try { const lg = await loadImg("assets/logo.webp"), lw = 330; g.drawImage(lg, 40, 34, lw, lw * lg.height / lg.width); } catch {}
  const st = q.stars || 0;
  g.font = '700 54px "Oswald", sans-serif'; g.textAlign = "right"; g.textBaseline = "top";
  for (let i = 0; i < 5; i++) { g.fillStyle = i < 5 - st ? "rgba(255,255,255,.28)" : "#fff"; g.fillText("★", W - 40 - i * 56, 44); }
  // печат
  g.save(); g.translate(W - 250, H * .5); g.rotate(-.18);
  g.strokeStyle = "#ff6fb1"; g.lineWidth = 10; g.fillStyle = "#ff6fb1"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = '700 74px "Oswald", sans-serif'; const label = q.surprise ? "ИЗНЕНАДА" : "ИЗПЪЛНЕНА", tw = g.measureText(label).width + 60;
  g.strokeRect(-tw / 2, -62, tw, 124); g.fillText(label, 0, 4); g.restore();
  // текстът отдолу
  g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = "#fff";
  const words = String(q.title).toUpperCase().split(/\s+/), lines = []; let ln = "";
  g.font = '700 92px "Oswald", sans-serif';
  for (const w of words) { const t = ln ? ln + " " + w : w; if (g.measureText(t).width > W - 100 && ln) { lines.push(ln); ln = w; } else ln = t; }
  if (ln) lines.push(ln);
  const shown = lines.slice(0, 3); let y = H - 150 - (shown.length - 1) * 100;
  for (const l of shown) { g.fillText(l, 50, y); y += 100; }
  g.font = '600 40px "Oswald", sans-serif'; g.fillStyle = "#ff9fcf";
  const d = new Date(q.passedAt || q.doneAt || Date.now()).toLocaleDateString("bg-BG", { day: "numeric", month: "long", year: "numeric" });
  g.fillText([q.points ? `+${q.points.toLocaleString("bg-BG")} ${CUR.name.toUpperCase()}` : "", d.toUpperCase()].filter(Boolean).join("  ·  "), 50, H - 64);
  return new Promise(ok => c.toBlob(ok, "image/jpeg", .9));
}
async function shareCard(q) {
  if (!q.photo) return;
  sfx.tap();
  try {
    const blob = await makeCard(q), file = new File([blob], `gta-umnikovi-${q.id}.jpg`, { type: "image/jpeg" });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: q.title }); } catch {} return; }
    const url = URL.createObjectURL(blob);
    modal(`<h3>КАРТИЧКА</h3><img class="card-prev" src="${url}" alt=""><div class="muted">Задръж върху снимката, за да я запазиш.</div><a class="btn primary" href="${url}" download="gta-umnikovi.jpg">Изтегли</a>`);
  } catch (e) { console.error("card", e); toast("Не успях да направя картичката.", "close"); }
}

// v7h: Албум – всички снимки от изпълнените мисии по месеци; „на този ден“; филтър по категория.
let albumCat = "all";
VIEWS.album = body => {
  const all = passedQ().filter(q => q.photo).sort((a, b) => (b.passedAt || 0) - (a.passedAt || 0));
  const cats = [...new Set(all.map(q => q.category).filter(k => C.categories[k]))];
  const list = all.filter(q => albumCat === "all" || (albumCat === "surprise" ? q.surprise : q.category === albumCat));
  const now = new Date(), od = all.filter(q => { const d = new Date(q.passedAt || 0); return d.getDate() === now.getDate() && (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()); });
  const ago = q => { const d = new Date(q.passedAt), m = (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth(); return m >= 12 && m % 12 === 0 ? `Преди ${m / 12} ${m === 12 ? "година" : "години"}` : `Преди ${m} ${m === 1 ? "месец" : "месеца"}`; };
  const ph = q => `<button class="al-ph" data-ph="${q.id}"><img src="${q.photo}" alt="${esc(q.title)}" loading="lazy">${q.surprise ? `<span class="al-badge">${I("gift")}</span>` : ""}</button>`;
  const groups = []; for (const q of list) { const k = new Date(q.passedAt || 0).toLocaleDateString("bg-BG", { month: "long", year: "numeric" }); const g = groups.find(x => x.k === k); g ? g.q.push(q) : groups.push({ k, q: [q] }); }
  body.innerHTML = !all.length ? `<div class="empty">${icon("camera")}Още няма снимки. Всяка изпълнена мисия със снимка влиза тук.</div>` :
    (od.length ? `<div class="section-title">${I("clock")} На този ден</div><div class="al-otd">${od.map(q => `<button class="al-otd-i" data-ph="${q.id}"><img src="${q.photo}" alt=""><span><b>${esc(q.title)}</b><small>${ago(q)}</small></span></button>`).join("")}</div>` : "") +
    `<div class="chips al-cats"><button data-ac="all" class="${albumCat === "all" ? "on" : ""}">Всички (${all.length})</button>${all.some(q => q.surprise) ? `<button data-ac="surprise" class="${albumCat === "surprise" ? "on" : ""}">${I("gift")} Изненади</button>` : ""}${cats.map(k => `<button data-ac="${k}" class="${albumCat === k ? "on" : ""}">${I(C.categories[k].icon)} ${esc(C.categories[k].label)}</button>`).join("")}</div>` +
    (groups.map(g => `<div class="section-title">${esc(g.k)} · ${g.q.length}</div><div class="al-grid">${g.q.map(ph).join("")}</div>`).join("") || `<div class="empty">Няма снимки в тази категория.</div>`);
  body.querySelectorAll("[data-ac]").forEach(b => b.onclick = () => { albumCat = b.dataset.ac; sfx.tap(); renderView(); });
  body.querySelectorAll("[data-ph]").forEach(b => b.onclick = () => openPhoto(data.quests.find(q => q.id === b.dataset.ph)));
};
function openPhoto(q) {
  if (!q) return;
  modal(`<img class="card-prev" src="${q.photo}" alt=""><h3>${esc(q.title)}</h3>
    <div class="m-meta" style="margin:0">${q.stars ? `<span class="chip">${stars(q.stars)}</span>` : ""}${q.points ? `<span class="chip pts">${I(CUR.icon)} ${LP(q.points)}</span>` : ""}<span class="chip">${I("clock")} ${fmtDate(q.passedAt)}</span></div>
    ${q.doneNote ? `<div class="m-note">${I("chat")} ${esc(q.doneNote)}</div>` : ""}${q.tipNote ? `<div class="m-note tipnote">${esc(roleName("boss"))}: „${esc(q.tipNote)}“</div>` : ""}
    <button class="btn primary" id="phCard">${I("send")} Картичка</button>`, m => { m.querySelector("#phCard").onclick = () => { closeModal(); shareCard(q); }; });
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
    <input id="wCost" type="number" inputmode="numeric" placeholder="Цена в ${esc(CUR.name)} (напр. 1000)">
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

// Собствена композиция за „Мисията е изпълнена“ (v7: отделен фон, images.passed).
function setPassedBg(url) { const el = $("#passedBg"); el.style.backgroundImage = `url("${url || C.images.passed || ART().profile}")`; }
// opts: more – още одобрени мисии; onClose; boss – екранът на Анна със снимката-доказателство.
function showPassed(q, opts = {}) {
  const p = $("#passed"); p.classList.remove("wanted", "w5", "cleared"); p.classList.remove("fail", "born");
  p.classList.toggle("proof", !!(opts.boss && q.photo));
  setPassedBg(opts.boss && q.photo ? q.photo : null);
  $("#passedTitle").textContent = q.surprise ? "ИЗНЕНАДАТА Е ОЦЕНЕНА" : C.texts.passedTitle;
  $("#passedMission").textContent = q.title;
  const t = termsOf(q), vt = t?.type !== "points" ? (t?.voucher || "") : "", v = q.voucherId || (vt ? 1 : 0);
  $("#passedPoints").textContent = [q.points ? `+${q.points.toLocaleString("bg-BG")} ${C.texts.passedSub}${q.tip ? ` · БАКШИШ +${q.tip}` : ""}` : "", v && vt ? `+ ВАУЧЕР „${vt}“` : ""].filter(Boolean).join("  ");
  $("#passedLine").textContent = opts.boss
    ? (q.doneNote ? `${roleName("agent")}: „${q.doneNote}“` : `${roleName("agent")} си заслужи наградата.`)
    : `${roleName("boss")}: „${q.tipNote || pick(C.lines.passed)}“` + (opts.more > 0 ? ` · и още ${opts.more} изпълнени` : "");
  bigOpen(p, 5000, opts.onClose); sfx.passed(); buzz([80, 60, 160]);
}
function showFail(q) {
  const p = $("#passed"); p.classList.remove("wanted", "w5", "cleared"); p.classList.remove("born", "proof"); p.classList.add("fail");
  setPassedBg();
  $("#passedTitle").textContent = C.texts.failedTitle;
  $("#passedMission").textContent = q.title;
  $("#passedPoints").textContent = "";
  $("#passedLine").textContent = `${roleName("boss")}: „${q.returnNote || pick(C.lines.returned)}“`;
  bigOpen(p, 4000); sfx.fail();
}
// „Бебето е тук!“ – на двата телефона, когато Анна отбележи раждането (v7).
function showBorn() {
  const p = $("#passed"); p.classList.remove("wanted", "w5", "cleared"); p.classList.remove("fail", "proof"); p.classList.add("born");
  setPassedBg(C.images.babyBorn || ART().baby);
  $("#passedTitle").textContent = C.texts.bornTitle || "БЕБЕТО Е ТУК!";
  $("#passedMission").textContent = `Добре дошъл в бандата, ${C.baby.name.toLowerCase()}`;
  $("#passedPoints").textContent = "Глава 3 е отключена";
  $("#passedLine").textContent = `${roleName("boss")} & ${roleName("agent")} · ${new Date().toLocaleDateString("bg-BG")}`;
  bigOpen(p, 7000); sfx.passed(); buzz([100, 50, 100, 50, 300]);
}
function bigOpen(p, ms, onClose) {
  clearTimeout(p._t); p.classList.remove("hidden");
  [...p.querySelectorAll("*")].forEach(n => { n.style.animation = "none"; n.offsetHeight; n.style.animation = ""; });
  const close = () => { if (p.classList.contains("hidden")) return; clearTimeout(p._t); p.classList.add("hidden"); onClose?.(); setTimeout(playUnlocks, 300); };
  p.onclick = close; p._t = setTimeout(close, ms);
}

// =====================================================================
// Издирване (v7): Шефката вдига звезди и пише откупа; откупът сваля всички;
// докато има звезди, Ann Store не продава. meta.wanted = { level, ransom, reason, at, paid, paidAt, clearedAt, lastRansom }
// =====================================================================
const WL = () => C.wanted.levels;
function wantedState() {
  const w = data.meta.wanted || {}, level = Math.max(0, Math.min(5, +w.level || 0));
  return { ...w, level, title: (level === 5 && WL()[4].title) || C.wanted.title, ransom: w.ransom || "" };
}
const starTxt = n => "★".repeat(n);
function openWanted() {
  const w = wantedState(), boss = role === "boss";
  const head = w.level ? `<div class="wanted-head"><div class="wh-stars">${starTxt(w.level)}<span>${starTxt(5 - w.level)}</span></div><div class="wh-title">${esc(w.title)}</div>
    ${w.reason ? `<div class="wh-reason">За: ${esc(w.reason)}</div>` : ""}<div class="wh-ransom">Откуп: <b>${esc(w.ransom || `${roleName("boss")} ще каже`)}</b></div></div>` : "";
  if (!boss) {
    modal(w.level ? `${head}<div class="muted" style="font-size:13px">${esc(C.wanted.storeLocked)}</div>
      ${w.paid ? `<div class="chip" style="align-self:center">Чака ${esc(roleName("boss"))} да приеме откупа</div><button class="btn" id="wClose">Добре</button>`
        : `<div class="row"><button class="btn" id="wClose">Затвори</button><button class="btn primary" id="wPaid">Платих откупа</button></div>`}`
      : `<h3>ЧИСТ СИ</h3><div class="muted">Нула звезди. Засега.</div><button class="btn" id="wClose">Добре</button>`, m => {
      m.querySelector("#wClose").onclick = closeModal;
      m.querySelector("#wPaid")?.addEventListener("click", () => { store.setMeta({ wanted: { paid: true, paidAt: Date.now() } }); closeModal(); sfx.ping(); toast(`${roleName("boss")} ще види и ще реши.`, "check"); });
    });
    return;
  }
  const next = Math.min(5, w.level + 1), canUp = w.level < 5;
  const pre = canUp ? (WL()[next - 1].ransom || "") : w.ransom;
  modal(`${w.level ? head : `<h3>ИЗДИРВАНЕ</h3><div class="muted" style="font-size:13px">${esc(roleName("agent"))} е чист. Звезда вдигаш само ти, с откуп по твой избор.</div>`}
    ${w.paid ? `<div class="wanted-paid">${I("check")}<span>${esc(roleName("agent"))} казва, че е платил: <b>${esc(w.ransom)}</b></span></div>
      <div class="row"><button class="btn" id="wNo">Още не</button><button class="btn primary" id="wOk">Приемам откупа</button></div>` : ""}
    <label class="lbl">${canUp ? `Откуп при ${starTxt(next)}` : "Откуп"}</label>
    <input id="wRansom" maxlength="80" placeholder="${canUp && next === 5 ? "Ти решаваш…" : "Цвете, шоколад…"}" value="${esc(pre)}">
    <div class="chips">${C.wanted.ideas.map(x => `<button type="button" data-wi="${esc(x)}">${esc(x)}</button>`).join("")}</div>
    ${canUp ? `<label class="lbl">За какво (по желание)</label><input id="wReason" maxlength="80" placeholder="Например: забрави боклука">` : ""}
    <div class="row">${w.level ? `<button class="btn" id="wSet">Само смени откупа</button>` : `<button class="btn" id="wClose">Затвори</button>`}${canUp ? `<button class="btn primary" id="wUp">Вдигни на ${starTxt(next)}</button>` : ""}</div>
    ${w.level ? `<button class="btn small" id="wClear">Свали всички звезди</button>` : ""}`, m => {
    const inp = m.querySelector("#wRansom");
    m.querySelectorAll("[data-wi]").forEach(b => b.onclick = () => { inp.value = b.dataset.wi; sfx.tap(); });
    m.querySelector("#wClose")?.addEventListener("click", closeModal);
    m.querySelector("#wUp")?.addEventListener("click", () => {
      const ransom = inp.value.trim(); if (!ransom) { inp.focus(); return toast("Напиши откупа.", "star"); }
      store.setMeta({ wanted: { level: next, ransom, reason: m.querySelector("#wReason")?.value.trim() || "", at: Date.now(), paid: false } });
      closeModal(); sfx.siren(); buzz([120, 80, 120]); toast(`${roleName("agent")} е издирван: ${starTxt(next)}`, "siren");
    });
    m.querySelector("#wSet")?.addEventListener("click", () => { const ransom = inp.value.trim(); if (!ransom) return inp.focus(); store.setMeta({ wanted: { ransom, at: Date.now() } }); closeModal(); toast(`Новият откуп: ${ransom}`, "check"); });
    const clear = () => { store.setMeta({ wanted: { level: 0, paid: false, clearedAt: Date.now(), lastRansom: w.ransom || "", ransom: "", reason: "" } }); closeModal(); sfx.passed(); toast("Издирването приключи.", "check"); };
    m.querySelector("#wOk")?.addEventListener("click", clear);
    m.querySelector("#wNo")?.addEventListener("click", () => { store.setMeta({ wanted: { paid: false } }); closeModal(); toast(`${roleName("agent")} ще види, че още не е.`, "close"); });
    m.querySelector("#wClear")?.addEventListener("click", () => confirmBox("Да сваля ли всички звезди без откуп?", clear));
  });
}
// Големият екран при нова звезда / край на издирването (на телефона на Агента).
function showWanted() {
  const w = wantedState(); if (!w.level) return;
  const p = $("#passed"); p.classList.remove("fail", "born", "proof", "cleared"); p.classList.add("wanted"); p.classList.toggle("w5", w.level === 5);
  setPassedBg(ART().missions);
  $("#passedTitle").textContent = w.title;
  $("#passedMission").innerHTML = `<span class="ws-on">${starTxt(w.level)}</span><span class="ws-off">${starTxt(5 - w.level)}</span>`;
  $("#passedPoints").textContent = `Откуп: ${w.ransom || `${roleName("boss")} ще каже`}`;
  $("#passedLine").textContent = w.reason ? `${roleName("boss")}: „${w.reason}“` : C.wanted.storeLocked;
  bigOpen(p, 6000); sfx.siren(); buzz([200, 100, 200, 100, 200]);
}
function showWantedCleared() {
  const w = wantedState();
  const p = $("#passed"); p.classList.remove("fail", "born", "proof", "wanted", "w5"); p.classList.add("cleared");
  setPassedBg(null);
  $("#passedTitle").textContent = C.wanted.clearedTitle;
  $("#passedMission").textContent = w.lastRansom ? `Откупът „${w.lastRansom}“ е приет` : "Чист си";
  $("#passedPoints").textContent = `${C.shopName || "Ann Store"} отново работи`;
  $("#passedLine").textContent = `${roleName("boss")}: „${pick(C.lines.passed)}“`;
  bigOpen(p, 4500); sfx.passed(); buzz([80, 60, 160]);
}

// =====================================================================
// Push известия (v7b): абонамент на този телефон → push/{uid}; функцията във Firebase праща.
// iOS: само от иконата на началния екран (16.4+), разрешението се иска с докосване.
// =====================================================================
const pushOK = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const b64u = s => { const b = atob((s + "=".repeat((4 - s.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, c => c.charCodeAt(0)); };
function pushLabel() {
  if (store.mode !== "cloud") return "демо";
  if (!pushOK()) return standalone() ? "не се поддържат" : "от иконата";
  return { granted: "включени", denied: "забранени", default: "изключени" }[Notification.permission] || "–";
}
async function enablePush(manual) {
  if (store.mode !== "cloud") return manual && toast("В демо режим известията не се пращат.", "close");
  if (!pushOK()) return manual && toast(standalone() ? "Този телефон не поддържа известия (трябва iOS 16.4 или по-нов)." : "Отвори приложението от иконата на началния екран и пробвай пак.", "close");
  if (Notification.permission === "denied") return manual && toast("Известията са забранени: iPhone Настройки → Известия → GTA Umnikovi.", "close");
  try {
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(C.push.vapidPublic) }));
      await store.savePush(sub);
      if (manual) { sfx.ping(); toast("Известията са включени.", "check"); }
    }
  } catch (e) { console.error("push", e); if (manual) toast("Не успях да включа известията: " + (e.message || e), "close"); }
  if (view === "settings") renderView();
  renderHome();
}

// =====================================================================
// „Започна се!“
// =====================================================================
function triggerEmergency() {
  buzz([300, 100, 300]); sfx.alarm();
  store.setMeta({ emergency: { active: true, test: false, startedAt: Date.now(), ack: false, ackAt: 0, checks: {} } });
  const phone = localStorage.getItem("umnikovi-agent-phone");
  if (phone) location.href = `sms:${phone}&body=${encodeURIComponent(C.emergency.smsText)}`;
  else toast(`Сложи телефона на ${roleName("agent")} в Настройки, за да тръгва и SMS.`, "phone");
}

function showAlarm() {
  const em = data.meta.emergency, el = $("#alarm"), card = $("#alarmCard");
  el.classList.remove("hidden");
  const checks = em.checks || {}, phone = localStorage.getItem("umnikovi-agent-phone");
  const since = em.startedAt ? fmtTime(em.startedAt) : "";
  const drill = em.test ? `<div class="alarm-test">ПРОБА – не е истинско</div>` : "";
  if (role === "agent") {
    card.innerHTML = `${drill}<div class="alarm-title">${I("siren")} ${esc(C.emergency.title)}</div>
      <div class="alarm-sub">${esc(roleName("boss"))} натисна бутона в ${since}. ${em.ack ? "Тя знае, че идваш." : "Потвърди, че тръгваш!"}</div>
      <div class="m-items">${C.emergency.checklist.map((t, i) => `<button class="m-item ${checks[i] ? "done" : ""}" data-ec="${i}"><span class="box">${checks[i] ? "✓" : ""}</span>${esc(t)}</button>`).join("")}</div>
      ${em.ack ? "" : `<button class="btn red" id="emAck">${I("car")} ТРЪГВАМ!</button>`}
      <button class="btn" id="emEnd">Пристигнахме / край</button>`;
  } else {
    card.innerHTML = `${drill}<div class="alarm-title">${I("siren")} ${esc(C.emergency.title)}</div>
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
  applyPrefs();
  store = await createStore();
  setupIntro();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
