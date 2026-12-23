// Данните: Firebase (двата телефона) или localStorage (демо на едно устройство).
// Един и същ интерфейс за двата режима, за да е лесно да се сменя.
const C = window.APP_CONFIG;
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// ---------------------------------------------------------------- демо режим
function localStore() {
  const KEY = "umnikovi-data-v1";
  const load = () => JSON.parse(localStorage.getItem(KEY) || '{"quests":[],"rewards":[],"redemptions":[]}');
  const save = d => { localStorage.setItem(KEY, JSON.stringify(d)); listeners.forEach(f => f(load())); };
  const listeners = new Set();
  window.addEventListener("storage", e => { if (e.key === KEY) listeners.forEach(f => f(load())); });
  const coll = name => ({
    add: obj => { const d = load(); d[name].push({ id: uid(), createdAt: Date.now(), ...obj }); save(d); },
    update: (id, patch) => { const d = load(); const it = d[name].find(x => x.id === id); if (it) Object.assign(it, patch); save(d); },
    remove: id => { const d = load(); d[name] = d[name].filter(x => x.id !== id); save(d); }
  });
  return {
    mode: "local",
    async signIn() {},
    async signOut() { localStorage.removeItem("umnikovi-role"); },
    async currentRole() { return localStorage.getItem("umnikovi-role"); },
    async setRole(r) { localStorage.setItem("umnikovi-role", r); },
    subscribe(cb) { listeners.add(cb); cb(load()); return () => listeners.delete(cb); },
    quests: coll("quests"), rewards: coll("rewards"), redemptions: coll("redemptions")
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
  const user = await new Promise(res => { const u = A.onAuthStateChanged(auth, x => { u(); res(x); }); });

  const roleFor = u => {
    if (!u) return null;
    if (u.uid === C.accounts.boss) return "boss";
    if (u.uid === C.accounts.agent) return "agent";
    return null;
  };
  const coll = name => ({
    add: obj => F.addDoc(F.collection(db, name), { createdAt: Date.now(), ...obj }),
    update: (id, patch) => F.updateDoc(F.doc(db, name, id), patch),
    remove: id => F.deleteDoc(F.doc(db, name, id))
  });
  let current = user;
  return {
    mode: "cloud",
    async signIn(email, pass) { const r = await A.signInWithEmailAndPassword(auth, email, pass); current = r.user; },
    async signOut() { await A.signOut(auth); current = null; },
    async currentRole() { return roleFor(current); },
    async setRole() {},
    subscribe(cb) {
      const data = { quests: [], rewards: [], redemptions: [] };
      const unsubs = ["quests", "rewards", "redemptions"].map(n =>
        F.onSnapshot(F.collection(db, n), snap => {
          data[n] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          cb({ ...data });
        }));
      return () => unsubs.forEach(u => u());
    },
    quests: coll("quests"), rewards: coll("rewards"), redemptions: coll("redemptions")
  };
}

export async function createStore() {
  if (C.firebase && C.firebase.apiKey) {
    try { return await firebaseStore(); }
    catch (e) { console.error("Firebase не тръгна, минавам в демо режим", e); }
  }
  return localStore();
}
