// Транзакционните правила на наградите (Codex, 23.12: проверка на очакваната версия в базата,
// без двойно харчене). Всяка функция чете актуалния документ в транзакция и пише само ако
// състоянието е онова, което човекът е видял. При конфликт Firestore повтаря транзакцията,
// а проверката тогава отказва. Връщат { ok, reason, ... }.

const termsFrom = (o, role, now) => ({
  type: o.type,
  points: o.type === "voucher" ? 0 : (o.points || 0),
  voucher: o.type === "points" ? "" : (o.voucher || ""),
  rewardId: o.type === "points" ? "" : (o.rewardId || ""),
  v: o.v, acceptedBy: role, at: now
});
const isOpen = q => q && q.status === "new" && q.offerState === "open" && q.offer;

// Приемане: само другата страна и само точно версията, която е видяла.
export function acceptOfferTx(store, id, role, expectV) {
  return store.tx(async t => {
    const q = await t.get("quests", id);
    if (!isOpen(q)) return { ok: false, reason: "closed" };
    if (q.offer.v !== expectV) return { ok: false, reason: "changed", v: q.offer.v };
    if (q.offer.by === role) return { ok: false, reason: "own" };
    const now = Date.now(), terms = termsFrom(q.offer, role, now);
    t.update("quests", id, { terms, offerState: "accepted", status: "accepted", acceptedAt: now, returnNote: "" });
    return { ok: true, terms };
  });
}

// Контраоферта (или промяна на собственото предложение): само върху видяната версия.
export function counterTx(store, id, role, expectV, r, note = "") {
  return store.tx(async t => {
    const q = await t.get("quests", id);
    if (!isOpen(q)) return { ok: false, reason: "closed" };
    if (q.offer.v !== expectV) return { ok: false, reason: "changed", v: q.offer.v };
    const offer = { ...r, note, by: role, v: expectV + 1, at: Date.now() };
    t.update("quests", id, { offer, offerState: "open", offerHistory: [...(q.offerHistory || [q.offer]), offer] });
    return { ok: true, offer };
  });
}

// Одобрение: точките се записват в мисията веднъж (balance = сбор от изпълнените),
// ваучерът е документ с фиксиран номер mv-<мисия>, създава се само ако го няма.
// calc(q) → { pts, voucher, rewardId } по договореното (или старата формула).
export function approveTx(store, id, calc, moodId, extra = {}) {
  return store.tx(async t => {
    const q = await t.get("quests", id);
    if (!q || q.status !== "review" || q.credited) return { ok: false, reason: "done" };
    const { pts, voucher, rewardId } = calc(q);
    const vid = "mv-" + id, existing = voucher ? await t.get("redemptions", vid) : null;
    const now = Date.now();
    t.update("quests", id, { ...extra, status: "passed", passedAt: now, points: pts, credited: true, creditedAt: now, voucherId: voucher ? vid : "", moodAtPass: moodId });
    if (voucher && !existing) t.set("redemptions", vid, { source: "mission", questId: id, title: voucher, rewardId: rewardId || "", cost: 0, status: "pending", at: now });
    return { ok: true, pts, voucher };
  });
}

// Покупка в Ann Store без двойно харчене: meta/wallet.spent е броячът на похарченото.
// earned = спечелените точки (само растат, затова по-стара стойност е безопасна);
// spentNow = похарченото по ваучерите, ползва се само докато портфейлът още го няма.
export function buyTx(store, reward, earned, spentNow) {
  return store.tx(async t => {
    const w = await t.get("meta", "wallet");
    const spent = w ? (w.spent || 0) : spentNow;
    if (earned - spent < reward.cost) return { ok: false, reason: "funds", balance: earned - spent };
    const id = t.newId("redemptions"), now = Date.now();
    t.set("meta", "wallet", { spent: spent + reward.cost, n: (w?.n || 0) + 1, at: now });
    t.set("redemptions", id, { source: "shop", rewardId: reward.id, title: reward.title, cost: reward.cost, status: "pending", at: now });
    return { ok: true, id, balance: earned - spent - reward.cost };
  });
}

// Ваучер: pending → requested (Радион) → done (Анна). Всеки преход само от очакваното състояние.
export function voucherTx(store, id, from, to, extra = {}) {
  return store.tx(async t => {
    const r = await t.get("redemptions", id);
    if (!r || !from.includes(r.status)) return { ok: false, reason: "state", status: r?.status };
    t.update("redemptions", id, { status: to, ...extra });
    return { ok: true };
  });
}
