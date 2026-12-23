import { createStore } from "./store.js";

const C = window.APP_CONFIG;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- тема от настройките ----------
for (const [k, v] of Object.entries(C.colors || {})) document.documentElement.style.setProperty(`--${k}`, v);
document.title = C.appName;

let store, role = null, data = { quests: [], rewards: [], redemptions: [] };
let currentTab = "missions", firstLoad = true, seen = new Set(JSON.parse(localStorage.getItem("umnikovi-seen") || "[]"));

// ---------- звук (синтезиран, без файлове) ----------
let audio;
function ctx() { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); return audio; }
function tone(freq, start, dur, type = "sawtooth", vol = .12) {
  const a = ctx(), o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
  f.type = "lowpass"; f.frequency.value = 2400;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, a.currentTime + start);
  g.gain.linearRampToValueAtTime(vol, a.currentTime + start + .02);
  g.gain.exponentialRampToValueAtTime(.001, a.currentTime + start + dur);
  o.connect(f).connect(g).connect(a.destination); o.start(a.currentTime + start); o.stop(a.currentTime + start + dur + .05);
}
function soundPassed() { [[262, 0], [330, .12], [392, .24], [523, .36]].forEach(([f, t]) => tone(f, t, .5)); tone(131, .36, 1.4, "square", .08); tone(659, .5, 1.2, "triangle", .1); tone(784, .5, 1.2, "triangle", .08); }
function soundFail() { [[392, 0], [330, .18], [262, .36]].forEach(([f, t]) => tone(f, t, .4, "square", .1)); }
function soundPing() { tone(880, 0, .15, "triangle", .1); tone(1320, .1, .25, "triangle", .08); }

// ---------- помощни ----------
const roleName = r => C.roles[r]?.name || r;
const stars = n => "★".repeat(n) + `<span class="off">${"★".repeat(5 - n)}</span>`;
const pointsFor = q => q.stars * C.pointsPerStar + (q.deadline && q.doneAt && q.doneAt <= new Date(q.deadline).getTime() ? C.onTimeBonus : 0);
const earned = () => data.quests.filter(q => q.status === "passed").reduce((s, q) => s + (q.points || 0), 0);
const spent = () => data.redemptions.filter(r => r.status !== "cancelled").reduce((s, r) => s + (r.cost || 0), 0);
const balance = () => earned() - spent();
function rankOf(p) { let r = C.ranks[0], next = null; for (const x of C.ranks) { if (p >= x.min) r = x; else { next = x; break; } } return { r, next }; }
function fmtDate(d) { if (!d) return ""; const x = new Date(d); return x.toLocaleDateString("bg-BG", { day: "2-digit", month: "2-digit" }) + " " + x.toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit" }); }
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.remove("hidden"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.add("hidden"), 2800); }
function img(el, src) { el.src = src; el.onerror = () => { el.onerror = null; el.style.visibility = "hidden"; }; }
function markSeen(id) { seen.add(id); localStorage.setItem("umnikovi-seen", JSON.stringify([...seen])); }

async function compressPhoto(file, max = 900) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .7);
}

// ---------- екрани ----------
function show(id) { document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id)); }

function setupIntro() {
  $("#introPoster").style.backgroundImage = `url("${C.images.poster}")`;
  img($("#introLogo"), C.images.logo);
  $("#introTagline").textContent = C.tagline.toUpperCase();
  $("#introTap").textContent = C.texts.introTap;
  $("#intro").addEventListener("click", async () => {
    try { ctx().resume(); tone(196, 0, .6, "triangle", .1); tone(392, .1, .8, "triangle", .08); } catch {}
    role = await store.currentRole();
    role ? enterMain() : showLogin();
  }, { once: true });
}

function showLogin() {
  img($("#loginLogo"), C.images.logo);
  const cloud = store.mode === "cloud";
  $("#loginCloud").classList.toggle("hidden", !cloud);
  $("#loginDemo").classList.toggle("hidden", cloud);
  $("#demoBoss").textContent = `Аз съм ${roleName("boss")}`;
  $("#demoAgent").textContent = `Аз съм ${roleName("agent")}`;
  document.querySelectorAll("#loginDemo [data-role]").forEach(b => b.onclick = async () => { await store.setRole(b.dataset.role); role = b.dataset.role; enterMain(); });
  $("#loginBtn").onclick = async () => {
    $("#loginErr").textContent = "";
    try {
      await store.signIn($("#loginEmail").value.trim(), $("#loginPass").value);
      role = await store.currentRole();
      if (!role) { $("#loginErr").textContent = "Този акаунт не е в настройките (config.js → accounts)."; await store.signOut(); return; }
      enterMain();
    } catch (e) { $("#loginErr").textContent = "Грешен имейл или парола."; }
  };
  show("login");
}

let unsub;
function enterMain() {
  show("main");
  img($("#hudAvatar"), C.roles[role].avatar);
  $("#hudName").textContent = roleName(role);
  $("#fab").classList.toggle("hidden", role !== "boss");
  document.querySelectorAll(".tab").forEach(t => t.onclick = () => switchTab(t.dataset.tab));
  $("#fab").onclick = () => currentTab === "rewards" ? openRewardForm() : openMissionForm();
  unsub?.();
  unsub = store.subscribe(d => { const prev = data; data = d; react(prev); render(); });
}

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === tab));
  document.querySelectorAll(".tab-body").forEach(b => b.classList.toggle("hidden", b.id !== `tab-${tab}`));
  $("#fab").classList.toggle("hidden", role !== "boss" || tab === "stats");
}

// Реакции на промени от другия телефон.
function react(prev) {
  if (firstLoad) { firstLoad = false; data.quests.forEach(q => { if (q.status !== "passed") markSeen(q.id + q.status); }); }
  for (const q of data.quests) {
    const key = q.id + q.status;
    if (seen.has(key)) continue;
    markSeen(key);
    if (role === "agent" && q.status === "new") { soundPing(); toast(`📍 Нова мисия: ${q.title}`); }
    if (role === "agent" && q.status === "passed") showPassed(q);
    if (role === "agent" && q.status === "accepted" && q.returnNote) { showFail(q); }
    if (role === "boss" && q.status === "accepted") { soundPing(); toast(`👍 ${roleName("agent")} прие: ${q.title}`); }
    if (role === "boss" && q.status === "review") { soundPing(); toast(`✅ Чака одобрение: ${q.title}`); }
  }
  for (const r of data.redemptions) {
    const key = "r" + r.id + r.status;
    if (seen.has(key)) continue;
    markSeen(key);
    if (role === "boss" && r.status === "pending") { soundPing(); toast(`🎁 ${roleName("agent")} купи: ${r.title}`); }
    if (role === "agent" && r.status === "done") { soundPing(); toast(`🎉 Наградата е изпълнена: ${r.title}`); }
  }
  const open = data.quests.filter(q => role === "boss" ? q.status === "review" : ["new", "accepted"].includes(q.status)).length;
  document.title = open ? `(${open}) ${C.appName}` : C.appName;
  if ("setAppBadge" in navigator) open ? navigator.setAppBadge(open).catch(() => {}) : navigator.clearAppBadge?.().catch(() => {});
}

// ---------- рисуване ----------
function render() {
  const e = earned(), { r, next } = rankOf(e);
  $("#hudPoints").textContent = balance().toLocaleString("bg-BG");
  $("#hudRank").textContent = r.name;
  renderMissions(); renderRewards(); renderStats(e, r, next);
}

function missionCard(q) {
  const late = q.deadline && q.status !== "passed" && Date.now() > new Date(q.deadline).getTime();
  const statusTxt = { new: "Нова", accepted: "В изпълнение", review: "Чака одобрение", passed: "Изпълнена" }[q.status];
  let actions = "";
  if (role === "agent" && q.status === "new") actions = `<button class="btn primary" data-act="accept" data-id="${q.id}">Приемам мисията</button>`;
  if (role === "agent" && q.status === "accepted") actions = `<button class="btn cyan" data-act="done" data-id="${q.id}">Готово ✓</button>`;
  if (role === "boss" && q.status === "review") actions = `<button class="btn primary" data-act="approve" data-id="${q.id}">Одобри</button><button class="btn" data-act="return" data-id="${q.id}">Върни</button>`;
  if (role === "boss" && ["new", "accepted"].includes(q.status)) actions = `<button class="btn small" data-act="delete" data-id="${q.id}">Отмени мисията</button>`;
  return `<div class="mission ${q.status}">
    <div class="m-top"><div><div class="status ${q.status}">${statusTxt}</div><div class="m-title">${esc(q.title)}</div></div><div class="m-stars">${stars(q.stars)}</div></div>
    <div class="m-meta">
      <span class="chip">★ ${q.points || q.stars * C.pointsPerStar}</span>
      ${q.reward ? `<span class="chip reward">🎁 ${esc(q.reward)}</span>` : ""}
      ${q.deadline ? `<span class="chip ${late ? "late" : ""}">⏱ ${fmtDate(q.deadline)}</span>` : ""}
    </div>
    ${q.note ? `<div class="m-note">${esc(q.note)}</div>` : ""}
    ${q.returnNote && q.status === "accepted" ? `<div class="m-note" style="color:var(--pink)">↩ ${esc(q.returnNote)}</div>` : ""}
    ${q.photo ? `<img class="m-photo" src="${q.photo}" alt="">` : ""}
    ${q.doneNote ? `<div class="m-note">💬 ${esc(q.doneNote)}</div>` : ""}
    ${actions ? `<div class="m-actions">${actions}</div>` : ""}
  </div>`;
}

function renderMissions() {
  const by = s => data.quests.filter(q => q.status === s).sort((a, b) => (a.deadline || "9").localeCompare(b.deadline || "9"));
  const active = role === "boss" ? [...by("review"), ...by("new"), ...by("accepted")] : [...by("new"), ...by("accepted"), ...by("review")];
  const done = data.quests.filter(q => q.status === "passed").sort((a, b) => (b.passedAt || 0) - (a.passedAt || 0)).slice(0, 15);
  $("#tab-missions").innerHTML =
    (active.length ? `<div class="section-title">Активни</div>${active.map(missionCard).join("")}` : `<div class="empty">${role === "boss" ? C.texts.emptyBoss : C.texts.emptyAgent}</div>`) +
    (done.length ? `<div class="section-title">Изпълнени</div>${done.map(missionCard).join("")}` : "");
  $("#tab-missions").querySelectorAll("[data-act]").forEach(b => b.onclick = () => missionAction(b.dataset.act, b.dataset.id));
}

function renderRewards() {
  const bal = balance();
  const items = data.rewards.sort((a, b) => a.cost - b.cost).map(r => `
    <div class="reward"><div class="reward-icon">${esc(r.icon || "🎁")}</div>
      <div class="reward-body"><div class="reward-title">${esc(r.title)}</div><div class="reward-cost">★ ${r.cost.toLocaleString("bg-BG")}</div></div>
      ${role === "agent" ? `<button class="btn small ${bal >= r.cost ? "primary" : ""}" data-buy="${r.id}" ${bal >= r.cost ? "" : "disabled style='opacity:.4'"}>Купи</button>`
                         : `<button class="btn small" data-delr="${r.id}">✕</button>`}
    </div>`).join("");
  const pend = data.redemptions.filter(r => r.status === "pending").map(r => `
    <div class="reward"><div class="reward-icon">⏳</div><div class="reward-body"><div class="reward-title">${esc(r.title)}</div><div class="reward-cost">★ ${r.cost}</div></div>
      ${role === "boss" ? `<button class="btn small primary" data-rdone="${r.id}">Изпълнено</button>` : ""}</div>`).join("");
  $("#tab-rewards").innerHTML =
    `<div class="section-title">${C.texts.rewardsTitle}</div>` +
    (items || `<div class="empty">${role === "boss" ? "Добави награди, за които да се събират точки." : "Още няма награди в магазина."}</div>`) +
    (pend ? `<div class="section-title">Чакат изпълнение</div>${pend}` : "");
  $("#tab-rewards").querySelectorAll("[data-buy]").forEach(b => b.onclick = () => buyReward(b.dataset.buy));
  $("#tab-rewards").querySelectorAll("[data-delr]").forEach(b => b.onclick = () => confirmBox("Да махна ли наградата?", () => store.rewards.remove(b.dataset.delr)));
  $("#tab-rewards").querySelectorAll("[data-rdone]").forEach(b => b.onclick = () => store.redemptions.update(b.dataset.rdone, { status: "done", doneAt: Date.now() }));
}

function renderStats(e, r, next) {
  const passed = data.quests.filter(q => q.status === "passed");
  const onTime = passed.filter(q => q.deadline && q.doneAt <= new Date(q.deadline).getTime()).length;
  const pct = next ? Math.round((e - r.min) / (next.min - r.min) * 100) : 100;
  $("#tab-stats").innerHTML = `
    <div class="section-title">${C.texts.statsTitle}: ${esc(roleName("agent"))}</div>
    <div class="stat"><div class="stat-lbl">Ранг</div><div class="stat-num">${esc(r.name)}</div>
      <div class="rank-bar"><div class="rank-fill" style="width:${pct}%"></div></div>
      <div class="stat-lbl" style="margin-top:6px">${next ? `${(next.min - e).toLocaleString("bg-BG")} до „${esc(next.name)}“` : "Максимален ранг"}</div></div>
    <div class="stat-grid" style="margin-top:10px">
      <div class="stat"><div class="stat-num">${passed.length}</div><div class="stat-lbl">изпълнени мисии</div></div>
      <div class="stat"><div class="stat-num">${onTime}</div><div class="stat-lbl">навреме</div></div>
      <div class="stat"><div class="stat-num">${e.toLocaleString("bg-BG")}</div><div class="stat-lbl">общо респект</div></div>
      <div class="stat"><div class="stat-num">${data.redemptions.length}</div><div class="stat-lbl">купени награди</div></div>
    </div>
    <div class="pet-card stat"><img src="${C.pet.image}" alt="" onerror="this.style.display='none'"><div><div class="stat-lbl">Талисман</div><div class="stat-num" style="font-size:20px">${esc(C.pet.name)}</div></div></div>
    <button class="btn" style="width:100%;margin-top:18px" id="logoutBtn">Изход / смяна на роля</button>
    <div class="muted" style="font-size:11px;text-align:center;margin-top:10px">${store.mode === "cloud" ? "Синхронизирано между двата телефона" : "Демо режим: данните са само на това устройство"}</div>`;
  $("#logoutBtn").onclick = async () => { await store.signOut(); unsub?.(); location.reload(); };
}

// ---------- действия ----------
function missionAction(act, id) {
  const q = data.quests.find(x => x.id === id); if (!q) return;
  if (act === "accept") { store.quests.update(id, { status: "accepted", acceptedAt: Date.now(), returnNote: "" }); markSeen(id + "accepted"); toast("Мисията е приета. Успех!"); }
  if (act === "done") openDoneForm(q);
  if (act === "approve") { const done = { ...q, doneAt: q.doneAt || Date.now() }; store.quests.update(id, { status: "passed", passedAt: Date.now(), points: pointsFor(done) }); markSeen(id + "passed"); soundPassed(); toast(`Одобрено: +${pointsFor(done)} респект`); }
  if (act === "return") openReturnForm(q);
  if (act === "delete") confirmBox("Да отменя ли мисията?", () => store.quests.remove(id));
}

function buyReward(id) {
  const r = data.rewards.find(x => x.id === id); if (!r || balance() < r.cost) return;
  confirmBox(`Да купиш ли „${r.title}“ за ★ ${r.cost}?`, () => { store.redemptions.add({ rewardId: id, title: r.title, cost: r.cost, status: "pending" }); soundPing(); toast("Купено! Шефката ще го изпълни."); });
}

// ---------- модални форми ----------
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

function openMissionForm() {
  let st = 2;
  modal(`<h3>${C.texts.newMission.toUpperCase()}</h3>
    <div class="quick">${C.quickMissions.map((q, i) => `<button data-q="${i}">${esc(q.title)}</button>`).join("")}</div>
    <input id="mTitle" placeholder="Какво трябва да се направи?" maxlength="120">
    <label class="lbl">Трудност</label>
    <div class="star-pick">${[1, 2, 3, 4, 5].map(n => `<button data-s="${n}">★</button>`).join("")}</div>
    <label class="lbl">Срок (по желание)</label>
    <input id="mDeadline" type="datetime-local">
    <input id="mReward" placeholder="Награда (напр. целувка, избираш филма)" maxlength="80">
    <textarea id="mNote" rows="3" placeholder="Подробности (по желание)"></textarea>
    <button class="btn primary" id="mSave">Изпрати мисията</button>`, m => {
    const paint = () => m.querySelectorAll("[data-s]").forEach(b => b.classList.toggle("on", +b.dataset.s <= st));
    m.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { st = +b.dataset.s; paint(); }); paint();
    m.querySelectorAll("[data-q]").forEach(b => b.onclick = () => { const q = C.quickMissions[b.dataset.q]; m.querySelector("#mTitle").value = q.title; st = q.stars; paint(); });
    m.querySelector("#mSave").onclick = () => {
      const title = m.querySelector("#mTitle").value.trim(); if (!title) return m.querySelector("#mTitle").focus();
      const deadline = m.querySelector("#mDeadline").value;
      store.quests.add({ title, stars: st, deadline: deadline ? new Date(deadline).toISOString() : "", reward: m.querySelector("#mReward").value.trim(), note: m.querySelector("#mNote").value.trim(), status: "new" });
      closeModal(); soundPing(); toast("Мисията е изпратена 📍");
    };
  });
}

function openDoneForm(q) {
  let photo = "";
  modal(`<h3>МИСИЯТА Е ГОТОВА?</h3><div class="muted">${esc(q.title)}</div>
    <label class="btn" style="text-align:center">📷 Добави снимка като доказателство<input id="dPhoto" type="file" accept="image/*" capture="environment" hidden></label>
    <img id="dPrev" class="m-photo hidden" alt="">
    <textarea id="dNote" rows="2" placeholder="Коментар (по желание)"></textarea>
    <button class="btn cyan" id="dSave">Изпрати за одобрение</button>`, m => {
    m.querySelector("#dPhoto").onchange = async e => { const f = e.target.files[0]; if (!f) return; photo = await compressPhoto(f); const p = m.querySelector("#dPrev"); p.src = photo; p.classList.remove("hidden"); };
    m.querySelector("#dSave").onclick = () => { store.quests.update(q.id, { status: "review", doneAt: Date.now(), photo, doneNote: m.querySelector("#dNote").value.trim() }); markSeen(q.id + "review"); closeModal(); toast("Изпратено на шефката ✅"); };
  });
}

function openReturnForm(q) {
  modal(`<h3>ВРЪЩАНЕ НА МИСИЯТА</h3><div class="muted">${esc(q.title)}</div>
    <textarea id="rNote" rows="3" placeholder="Какво не е наред?"></textarea>
    <button class="btn primary" id="rSave">Върни</button>`, m => {
    m.querySelector("#rSave").onclick = () => { store.quests.update(q.id, { status: "accepted", returnNote: m.querySelector("#rNote").value.trim() || "Опитай пак", photo: "", doneNote: "" }); markSeen(q.id + "accepted"); closeModal(); };
  });
}

function openRewardForm() {
  modal(`<h3>НОВА НАГРАДА</h3>
    <div class="row"><input id="wIcon" value="🎁" maxlength="4" style="flex:0 0 70px;text-align:center"><input id="wTitle" placeholder="напр. Вечер с приятели" maxlength="60"></div>
    <input id="wCost" type="number" inputmode="numeric" placeholder="Цена в респект (напр. 1000)">
    <button class="btn primary" id="wSave">Добави в магазина</button>`, m => {
    m.querySelector("#wSave").onclick = () => {
      const title = m.querySelector("#wTitle").value.trim(), cost = parseInt(m.querySelector("#wCost").value, 10);
      if (!title || !(cost > 0)) return;
      store.rewards.add({ title, cost, icon: m.querySelector("#wIcon").value.trim() || "🎁" }); closeModal();
    };
  });
}

// ---------- „Мисията е изпълнена“ ----------
function showPassed(q) {
  const p = $("#passed"); p.classList.remove("fail");
  $("#passedBg").style.backgroundImage = `url("${C.images.passed}")`;
  $("#passedTitle").textContent = C.texts.passedTitle;
  $("#passedMission").textContent = q.title;
  $("#passedPoints").textContent = `+${(q.points || 0).toLocaleString("bg-BG")} ${C.texts.passedSub}`;
  p.classList.remove("hidden"); try { soundPassed(); } catch {}
  navigator.vibrate?.([80, 60, 160]);
  const close = () => p.classList.add("hidden");
  p.onclick = close; setTimeout(close, 4500);
}
function showFail(q) {
  const p = $("#passed"); p.classList.add("fail");
  $("#passedBg").style.backgroundImage = `url("${C.images.passed}")`;
  $("#passedTitle").textContent = C.texts.failedTitle;
  $("#passedMission").textContent = q.returnNote || q.title;
  $("#passedPoints").textContent = "";
  p.classList.remove("hidden"); try { soundFail(); } catch {}
  p.onclick = () => p.classList.add("hidden"); setTimeout(() => p.classList.add("hidden"), 3500);
}

// ---------- старт ----------
(async () => {
  store = await createStore();
  setupIntro();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
