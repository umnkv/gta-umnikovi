// Данните: Firebase (двата телефона) или localStorage (демо на едно устройство).
// Един и същ интерфейс за двата режима.
//   колекции: quests, rewards, redemptions, messages, places (личните места – само в базата, никога в публичните файлове)
//   общ документ: meta/state (настроение, Чери, „Започна се!“ …)
const C = window.APP_CONFIG;
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const EMPTY = () => ({ quests: [], rewards: [], redemptions: [], messages: [], places: [], meta: {} });

// Дълбоко сливане за meta (като merge:true във Firestore).
function merge(a, b) {
  const o = { ...(a || {}) };
  for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) ? merge(o[k], v) : v;
  return o;
}

// ---------------------------------------------------------------- демо режим
function localStore() {
  const KEY = "umnikovi-data-v2";
  const load = () => ({ ...EMPTY(), ...JSON.parse(localStorage.getItem(KEY) || "{}") });
  const listeners = new Set();
  const save = d => { localStorage.setItem(KEY, JSON.stringify(d)); const x = load(); listeners.forEach(f => f(x)); };
  window.addEventListener("storage", e => { if (e.key === KEY) { const x = load(); listeners.forEach(f => f(x)); } });
  const coll = name => ({
    add: obj => { const d = load(); d[name].push({ id: uid(), createdAt: Date.now(), ...obj }); save(d); },
    update: (id, patch) => { const d = load(); const it = d[name].find(x => x.id === id); if (it) Object.assign(it, patch); save(d); },
    remove: id => { const d = load(); d[name] = d[name].filter(x => x.id !== id); save(d); },
    // Създава запис с фиксиран номер само ако още го няма (еднократно начисляване)
    createOnce: (id, obj) => { const d = load(); if (d[name].some(x => x.id === id)) return false; d[name].push({ id, createdAt: Date.now(), ...obj }); save(d); return true; }
  });
  return {
    mode: "local",
    async signIn() {},
    async signOut() { localStorage.removeItem("umnikovi-role"); },
    async currentRole() { return localStorage.getItem("umnikovi-role"); },
    async setRole(r) { localStorage.setItem("umnikovi-role", r); },
    subscribe(cb) { listeners.add(cb); cb(load()); return () => listeners.delete(cb); },
    setMeta: patch => { const d = load(); d.meta = merge(d.meta, patch); save(d); },
    // Транзакция (като във Firestore): чете актуалните данни, пише всичко наведнъж или нищо.
    // meta/<id> различно от state се пази в d.meta._docs.
    tx: async fn => {
      const d = load(), writes = [];
      const get = (c, id) => c === "meta" ? (id === "state" ? d.meta : d.meta._docs?.[id]) || null : d[c].find(x => x.id === id) || null;
      const t = {
        get: async (c, id) => { const x = get(c, id); return x ? JSON.parse(JSON.stringify(x)) : null; },
        newId: () => uid(),
        set: (c, id, obj) => writes.push(["set", c, id, obj]),
        update: (c, id, patch) => writes.push(["update", c, id, patch])
      };
      const res = await fn(t);
      if (!writes.length) return res;
      const d2 = load();       // нищо не се е сменило междувременно: localStorage е синхронен
      for (const [op, c, id, obj] of writes) {
        if (c === "meta") { d2.meta._docs = { ...(d2.meta._docs || {}), [id]: op === "set" ? obj : { ...(d2.meta._docs?.[id] || {}), ...obj } }; continue; }
        const it = d2[c].find(x => x.id === id);
        if (op === "update") { if (it) Object.assign(it, obj); }
        else if (it) Object.assign(it, obj); else d2[c].push({ id, createdAt: Date.now(), ...obj });
      }
      save(d2); return res;
    },
    quests: coll("quests"), rewards: coll("rewards"), redemptions: coll("redemptions"), messages: coll("messages"), places: coll("places")
  };
}

// ---------------------------------------------------------------- Firebase
async function firebaseStore() {
  const V = "10.12.2";
  const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
  const A = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
  const F = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
  const app = initializeApp(C.firebase);
  const auth = A.getAuth(app);
  await A.setPersistence(auth, A.browserLocalPersistence);
  const db = F.initializeFirestore(app, { localCache: F.persistentLocalCache() });
  let current = await new Promise(res => { const u = A.onAuthStateChanged(auth, x => { u(); res(x); }); });

  const roleFor = u => {
    if (!u) return null;
    if (u.uid === C.accounts.boss) return "boss";
    if (u.uid === C.accounts.agent) return "agent";
    return null;
  };
  const coll = name => ({
    add: obj => F.addDoc(F.collection(db, name), { createdAt: Date.now(), ...obj }),
    update: (id, patch) => F.updateDoc(F.doc(db, name, id), patch),
    remove: id => F.deleteDoc(F.doc(db, name, id)),
    // Транзакция: създава документа с фиксиран номер само ако още не съществува
    createOnce: (id, obj) => F.runTransaction(db, async t => { const ref = F.doc(db, name, id); if ((await t.get(ref)).exists()) return false; t.set(ref, { createdAt: Date.now(), ...obj }); return true; })
  });
  return {
    mode: "cloud",
    async signIn(email, pass) { const r = await A.signInWithEmailAndPassword(auth, email, pass); current = r.user; },
    async signOut() { await A.signOut(auth); current = null; },
    async currentRole() { return roleFor(current); },
    async setRole() {},
    // Push: абонаментът на този телефон в push/{uid} (ключ = част от адреса, за да има по един на телефон).
    savePush: sub => { const j = sub.toJSON(), k = btoa(j.endpoint).replace(/[^a-zA-Z0-9]/g, "").slice(-40); return F.setDoc(F.doc(db, "push", current.uid), { role: roleFor(current), subs: { [k]: j } }, { merge: true }); },
    subscribe(cb) {
      const data = EMPTY();
      const unsubs = ["quests", "rewards", "redemptions", "messages", "places"].map(n =>
        F.onSnapshot(F.collection(db, n), snap => { data[n] = snap.docs.map(d => ({ id: d.id, ...d.data() })); cb({ ...data }); }));
      unsubs.push(F.onSnapshot(F.doc(db, "meta", "state"), snap => { data.meta = snap.data() || {}; cb({ ...data }); }));
      return () => unsubs.forEach(u => u());
    },
    setMeta: patch => F.setDoc(F.doc(db, "meta", "state"), patch, { merge: true }),
    // Firestore транзакция: при едновременна промяна от другия телефон се повтаря с новите данни.
    tx: fn => F.runTransaction(db, async tr => {
      const t = {
        get: async (c, id) => { const s = await tr.get(F.doc(db, c, id)); return s.exists() ? { id: s.id, ...s.data() } : null; },
        newId: c => F.doc(F.collection(db, c)).id,
        set: (c, id, obj) => tr.set(F.doc(db, c, id), { createdAt: Date.now(), ...obj }),
        update: (c, id, patch) => tr.update(F.doc(db, c, id), patch)
      };
      return fn(t);
    }),
    quests: coll("quests"), rewards: coll("rewards"), redemptions: coll("redemptions"), messages: coll("messages"), places: coll("places")
  };
}

export async function createStore() {
  if (C.firebase && C.firebase.apiKey && !new URLSearchParams(location.search).has("demo")) {
    try { return await firebaseStore(); }
    catch (e) { console.error("Firebase не тръгна, минавам в демо режим", e); }
  }
  return localStore();
}
