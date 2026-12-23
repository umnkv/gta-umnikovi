// =====================================================================
//  Карти на градовете: целият град (и отвъд него), свободно местене и
//  приближаване. Двигател: MapLibre GL JS (зарежда се от CDN при първата
//  карта) + векторните плочки на OpenFreeMap (без ключ; данни
//  © OpenStreetMap contributors, ODbL). Стилът е наш (STYLE по-долу):
//  тъмна графитено-синя карта като мини-картата в GTA VI.
//  Тук: градовете, забележителностите (рисувани значки), маркерите.
//  Нов град = нов запис в CITIES. Видът на маркерите е в maps.css.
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

// ---------- градовете: рамка на целия град (с кварталите), начален изглед, забележителности ----------
export const CITIES = {
  sofia: { name: "София", s: 42.60, w: 23.18, n: 42.78, e: 23.48, center: [23.3245, 42.6945], zoom: 13,
    landmarks: [
      { id: "nevski", name: "Ал. Невски", desc: "Златните куполи. Сборен пункт за всяка романтична мисия.", lat: 42.69581, lon: 23.33282 },
      { id: "nedelya", name: "Св. Неделя", desc: "Сърцето на центъра.", lat: 42.69669, lon: 23.32153 },
      { id: "teatar", name: "Народен театър", desc: "Фонтаните и градинката пред театъра.", lat: 42.69420, lon: 23.32651 },
      { id: "ndk", name: "НДК", desc: "Разходка с количката по алеята.", lat: 42.68490, lon: 23.31892 },
      { id: "borisova", name: "Борисова градина", desc: "Най-добрата разходка за Чери.", lat: 42.6880, lon: 23.3405 },
      { id: "zhenski", name: "Женски пазар", desc: "Плодове, зеленчуци и всичко за пазарната мисия.", lat: 42.6994, lon: 23.3168 },
      { id: "lavov", name: "Лъвов мост", desc: "Четирите лъва над реката.", lat: 42.7046, lon: 23.3239 }
    ] },
  burgas: { name: "Бургас", s: 42.44, w: 27.36, n: 42.57, e: 27.56, center: [27.4790, 42.4945], zoom: 13.4,
    landmarks: [
      { id: "most", name: "Мостът", desc: "Залезът над морето. Задължителна разходка.", lat: 42.4937, lon: 27.4872 },
      { id: "casino", name: "Морско казино", desc: "Входът на Морската градина.", lat: 42.49472, lon: 27.48262 },
      { id: "gradina", name: "Морска градина", desc: "Алеите покрай морето. Рай за Чери.", lat: 42.4995, lon: 27.4830 },
      { id: "plaj", name: "Централен плаж", desc: "Пясък, море и мисия „сладолед“.", lat: 42.49180, lon: 27.48360 },
      { id: "katedrala", name: "Катедралата", desc: "Св. св. Кирил и Методий.", lat: 42.49620, lon: 27.47410 },
      { id: "port", name: "Морска гара", desc: "Пристанището и корабите.", lat: 42.48489, lon: 27.48264 }
    ] },
  gabrovo: { name: "Габрово", s: 42.83, w: 25.27, n: 42.92, e: 25.36, center: [25.3185, 42.8745], zoom: 13.7,
    landmarks: [
      { id: "humor", name: "Дом на хумора", desc: "Единствената мисия, при която се смееш задължително.", lat: 42.87955, lon: 25.31813 },
      { id: "racho", name: "Рачо Ковача", desc: "Основателят, на камъка в Янтра.", lat: 42.87395, lon: 25.31835 },
      { id: "kula", name: "Часовниковата кула", desc: "Срещата в центъра.", lat: 42.87335, lon: 25.31965 },
      { id: "aprilov", name: "Априловската гимназия", desc: "Първото светско училище. Мисия за знания.", lat: 42.86945, lon: 25.31742 }
    ] }
};

export const inCity = (k, lat, lon) => { const c = CITIES[k]; return lat >= c.s && lat <= c.n && lon >= c.w && lon <= c.e; };
export const cityOf = (lat, lon) => Object.keys(CITIES).find(k => inCity(k, lat, lon));

// ---------- стилът на картата (схема OpenMapTiles; цветовете са на едно място) ----------
// Светлата карта на GTA VI (v7, Радион 23.12 със снимка от играта): тюркоазена вода, светлосива суша,
// бели пътища с тънък кант, зелени паркове, пясъчни плажове; градовете с бели надписи и тъмен контур.
const M = { land: "#e3e7ef", resid: "#dce1eb", block: "#d4dae6", green: "#6cc184", grass: "#86cd91", water: "#3fb6e6", shore: "#9fdcf3", sand: "#f1dfa4",
  r0: "#f6f7fa", r1: "#ffffff", r2: "#ffffff", r3: "#ffffff", r4: "#ffffff", r5: "#ffffff", casing: "#b3bccd", rail: "#a7b0c3",
  bld: "#c4ccdc", bldLine: "#b1bbcf", bldShade: "#aab4c8", street: "#4f566b", streetHalo: "#ffffff", place: "#ffffff", halo: "#1e2238", wname: "#ffffff", whalo: "#1f78a8" };
const cls = ["get", "class"], NAME = ["coalesce", ["get", "name:bg"], ["get", "name"]], isLine = ["==", ["geometry-type"], "LineString"];
const inCls = (...a) => ["match", cls, a, true, false];
const byCls = (mw, tr, pr, se, te, mi, sv) => ["match", cls, "motorway", mw, "trunk", tr, "primary", pr, "secondary", se, "tertiary", te, "minor", mi, sv];
// ширина на пътя по мащаб (px); add = колко по-широк е контурът под него
const roadW = (add = 0) => ["interpolate", ["exponential", 1.5], ["zoom"], ...[[9, [1.4, 1.1, .9, .5, .3, .2, .1]], [12, [3, 2.4, 2.1, 1.5, 1.1, .6, .3]], [14, [5, 4.3, 4, 3, 2.4, 1.5, .8]],
  [16, [11, 10, 9, 7.5, 6.5, 5, 2.6]], [18, [27, 25, 23, 19, 17, 14, 8]], [20, [72, 66, 62, 52, 46, 38, 22]]].flatMap(([z, w]) => [z, add ? ["+", byCls(...w), add] : byCls(...w)])];
const ROADS = ["motorway", "trunk", "primary", "secondary", "tertiary", "minor"];
const road = { "line-cap": "round", "line-join": "round" }, tunnel = ["case", ["==", ["get", "brunnel"], "tunnel"], .45, 1];
const txt = (size, bold, extra = {}) => ({ "text-field": NAME, "text-font": [bold ? "Noto Sans Bold" : "Noto Sans Regular"], "text-size": size, ...extra });
const ink = (color, halo = M.halo, w = 1.4) => ({ "text-color": color, "text-halo-color": halo, "text-halo-width": w });
const L = (id, type, layer, o = {}) => ({ id, type, source: "omt", "source-layer": layer, ...o });
const STYLE = {
  version: 8, glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: { omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
  layers: [
    { id: "bg", type: "background", paint: { "background-color": M.land } },
    L("park", "fill", "park", { paint: { "fill-color": M.green, "fill-opacity": .3 } }),
    L("landuse", "fill", "landuse", { filter: inCls("residential", "commercial", "retail", "industrial", "railway", "school", "university", "college", "hospital", "cemetery", "stadium", "pitch", "playground", "track"),
      paint: { "fill-color": ["match", cls, "residential", M.resid, ["cemetery"], "#a9d6b2", ["stadium", "pitch", "playground", "track"], "#8fd09c", M.block] } }),
    L("landcover", "fill", "landcover", { filter: inCls("wood", "grass", "sand", "wetland", "rock", "ice"),
      paint: { "fill-color": ["match", cls, "wood", M.green, "grass", M.grass, "sand", M.sand, "wetland", "#86ccb8", "rock", "#cfd4dd", "#d4dae6"], "fill-opacity": ["interpolate", ["linear"], ["zoom"], 7, .7, 11, 1] } }),
    L("water", "fill", "water", { paint: { "fill-color": M.water } }),
    L("shore", "line", "water", { minzoom: 9, paint: { "line-color": M.shore, "line-opacity": .6, "line-width": ["interpolate", ["linear"], ["zoom"], 9, .6, 15, 1.4] } }),
    L("waterway", "line", "waterway", { filter: ["step", ["zoom"], ["==", cls, "river"], 12.5, true], layout: road, paint: { "line-color": M.water, "line-opacity": ["interpolate", ["linear"], ["zoom"], 9, .55, 13, 1], "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 9, ["match", cls, "river", 1, .4], 14, ["match", cls, "river", 4, 1.4], 18, ["match", cls, "river", 12, 5]] } }),
    L("aero-area", "fill", "aeroway", { minzoom: 11, filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": "#d0d6e1" } }),
    L("aero-line", "line", "aeroway", { minzoom: 11, filter: isLine, paint: { "line-color": "#b8c0cf", "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 11, ["match", cls, "runway", 2, .6], 15, ["match", cls, "runway", 22, 6]] } }),
    L("road-area", "fill", "transportation", { minzoom: 13, filter: ["all", ["==", ["geometry-type"], "Polygon"], ["!=", ["get", "brunnel"], "tunnel"]], paint: { "fill-color": "#f6f7fa" } }),
    L("bld-shade", "fill", "building", { minzoom: 15, paint: { "fill-color": M.bldShade, "fill-opacity": .75, "fill-translate": ["interpolate", ["linear"], ["zoom"], 15, ["literal", [1, 1]], 18, ["literal", [4, 4]]] } }),
    L("path", "line", "transportation", { minzoom: 14.5, filter: ["all", isLine, inCls("path", "track")], layout: road, paint: { "line-color": "#aeb7c8", "line-width": ["interpolate", ["linear"], ["zoom"], 14.5, .7, 18, 2.4], "line-dasharray": [2, 1.6] } }),
    L("road-service", "line", "transportation", { minzoom: 13.5, filter: ["all", isLine, inCls("service", "busway", "raceway")], layout: road, paint: { "line-color": M.r0, "line-width": roadW(), "line-opacity": tunnel } }),
    L("road-casing", "line", "transportation", { minzoom: 10, filter: ["all", isLine, inCls(...ROADS)], layout: road, paint: { "line-color": M.casing, "line-width": roadW(1.6), "line-opacity": ["interpolate", ["linear"], ["zoom"], 10, 0, 12, .7] } }),
    L("road", "line", "transportation", { filter: ["all", isLine, inCls(...ROADS)], layout: { ...road, "line-sort-key": byCls(6, 5, 4, 3, 2, 1, 0) },
      paint: { "line-color": byCls(M.r5, M.r4, M.r4, M.r3, M.r2, M.r1, M.r0), "line-width": roadW(), "line-opacity": tunnel } }),
    L("rail", "line", "transportation", { minzoom: 10, filter: ["all", isLine, inCls("rail")], paint: { "line-color": M.rail, "line-opacity": .8, "line-width": ["interpolate", ["linear"], ["zoom"], 10, .6, 16, 1.6], "line-dasharray": [4, 3] } }),
    L("bld", "fill", "building", { minzoom: 13.5, paint: { "fill-color": M.bld, "fill-outline-color": M.bldLine, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13.5, 0, 14.5, 1] } }),
    L("border", "line", "boundary", { filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]], paint: { "line-color": "#7a8299", "line-opacity": .6, "line-width": 1, "line-dasharray": [3, 2] } }),
    L("water-name", "symbol", "water_name", { minzoom: 9, filter: ["!", isLine], layout: txt(["interpolate", ["linear"], ["zoom"], 9, 11, 15, 14], false, { "text-letter-spacing": .08, "text-max-width": 7 }), paint: ink(M.wname, M.whalo, 1) }),
    L("water-line", "symbol", "water_name", { minzoom: 12, filter: isLine, layout: txt(12, false, { "text-letter-spacing": .08, "symbol-placement": "line" }), paint: ink(M.wname, M.whalo, 1) }),
    L("street-minor", "symbol", "transportation_name", { minzoom: 15, filter: inCls("minor", "service", "path", "track"), layout: txt(["interpolate", ["linear"], ["zoom"], 15, 10, 18, 13], false, { "symbol-placement": "line", "symbol-spacing": 300, "text-letter-spacing": .02 }), paint: ink(M.street, M.streetHalo, 1.3) }),
    L("street", "symbol", "transportation_name", { minzoom: 13, filter: inCls("motorway", "trunk", "primary", "secondary", "tertiary"), layout: txt(["interpolate", ["linear"], ["zoom"], 13, 10.5, 18, 14.5], false, { "symbol-placement": "line", "symbol-spacing": 320, "text-letter-spacing": .02 }), paint: ink(M.street, M.streetHalo, 1.4) }),
    L("station", "symbol", "poi", { minzoom: 14, filter: ["all", ["==", cls, "railway"], ["==", ["get", "subclass"], "station"]], layout: txt(11, false, { "text-max-width": 8 }), paint: ink(M.street, M.streetHalo) }),
    L("airport", "symbol", "aerodrome_label", { minzoom: 10, layout: txt(11, true, { "text-transform": "uppercase", "text-letter-spacing": .1, "text-max-width": 8 }), paint: ink("#fff", M.halo, 1.5) }),
    L("place-hood", "symbol", "place", { minzoom: 11.5, filter: inCls("suburb", "quarter", "neighbourhood"), layout: txt(["interpolate", ["linear"], ["zoom"], 11.5, 10, 16, 13.5], true, { "text-transform": "uppercase", "text-letter-spacing": .14, "text-max-width": 7, "symbol-sort-key": ["coalesce", ["get", "rank"], 20] }),
      paint: { ...ink(M.place, M.halo, 1.5), "text-opacity": .9 } }),
    L("place-town", "symbol", "place", { minzoom: 7, filter: inCls("town", "village", "hamlet"), layout: txt(["interpolate", ["linear"], ["zoom"], 7, ["match", cls, "town", 11, 9.5], 14, ["match", cls, "town", 16, 13]], true, { "text-transform": "uppercase", "text-letter-spacing": .12, "text-max-width": 7, "symbol-sort-key": ["coalesce", ["get", "rank"], 20] }), paint: ink(M.place, M.halo, 1.5) }),
    L("place-city", "symbol", "place", { maxzoom: 14, filter: inCls("city"), layout: txt(["interpolate", ["linear"], ["zoom"], 4, 11, 12, 21], true, { "text-transform": "uppercase", "text-letter-spacing": .16, "symbol-sort-key": ["coalesce", ["get", "rank"], 20] }), paint: ink(M.place, M.halo, 1.8) }),
    L("place-country", "symbol", "place", { maxzoom: 7, filter: inCls("country"), layout: txt(13, true, { "text-transform": "uppercase", "text-letter-spacing": .22, "text-max-width": 6 }), paint: ink("#fff", M.halo, 1.5) })
  ]
};

// ---------- MapLibre: зарежда се веднъж, при първата карта ----------
const GL = "https://unpkg.com/maplibre-gl@5/dist/maplibre-gl";
let glP = null;
const loadGL = () => glP ??= new Promise((ok, no) => {
  if (window.maplibregl) return ok();
  const css = Object.assign(document.createElement("link"), { rel: "stylesheet", href: GL + ".css" });
  const js = Object.assign(document.createElement("script"), { src: GL + ".js", async: true });
  const t = setTimeout(() => no(new Error("map timeout")), 15000);
  js.onload = () => { clearTimeout(t); window.maplibregl ? ok() : no(new Error("map lib")); };
  js.onerror = () => { clearTimeout(t); js.remove(); css.remove(); no(new Error("map load")); };
  document.head.prepend(css); document.head.append(js);   // CSS-ът на MapLibre преди нашия maps.css
}).catch(e => { glP = null; throw e; });

// ---------- маркерите (HTML; видът е в maps.css) ----------
// Всички маркери са капки като в GTA VI (v7): цветен пълнеж, тъмен кант, бял символ в главата.
const PIN = (fill, inner, ring) => `${ring ? `<i class="gmk-ring"></i>` : ""}<svg class="gmk-t" viewBox="-19 -49 38 51" aria-hidden="true"><path d="M0 0 C0 0 -16 -19 -16 -30 A16 16 0 0 1 16 -30 C16 -19 0 0 0 0Z" fill="${fill}" stroke="#1e2238" stroke-width="2.4"/>${inner}</svg>`;
const badge = l => PIN("#9b7fe0", `<circle cy="-30" r="12.5" fill="#fff"/><g transform="translate(0 -28.5) scale(.42)" stroke="${P}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${LM[l.id] || ""}</g>`) + `<b class="gmk-lbl">${l.name}</b>`;
const blip = p => PIN(p.color, `<g transform="translate(-11.5 -41.5) scale(.36)" style="color:#fff">${(p.body || "").replace('stroke-width="4.5"', 'stroke-width="6.5"')}</g>`) + `<b class="gmk-lbl">${p.name}</b>`;
const drop = (dot, ring) => PIN("#ff4fa0", `<circle cy="-30" r="${dot ? 6.5 : 5}" fill="${dot ? "#fff" : "none"}" stroke="#fff" stroke-width="${dot ? 0 : 3}"/>`, ring);

// Картите се пазят и се използват повторно: приложението пречертава екрана при всяко докосване,
// а нова WebGL карта всеки път би примигвала. destroy() само освобождава картата.
const pool = [];
const release = r => { r.marks.forEach(m => m.remove()); r.marks = []; r.opts = {}; r.busy = false;
  if (pool.filter(x => !x.busy).length > 2) { pool.splice(pool.indexOf(r), 1); r.map.remove(); } };
function makeRec() {
  const box = document.createElement("div"); box.className = "gmap";
  const map = new maplibregl.Map({ container: box, style: STYLE, center: [25.3, 42.7], zoom: 6, minZoom: 4, maxZoom: 19, maxPitch: 0,
    attributionControl: false, dragRotate: false, touchPitch: false, pitchWithRotate: false, fadeDuration: 150 });
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
  const r = { map, box, k: null, opts: {}, marks: [], busy: false };
  const near = () => box.classList.toggle("z-lbl", map.getZoom() >= 14);
  map.on("click", e => r.opts.onTap?.({ lat: +e.lngLat.lat.toFixed(6), lon: +e.lngLat.lng.toFixed(6) }));
  map.on("move", () => { const c = map.getCenter(); r.opts.onView?.({ center: [c.lng, c.lat], zoom: map.getZoom() }); });
  map.on("zoom", near); r.near = near;
  pool.push(r); return r;
}

// Монтира картата в el. opts: { pins:[{id,lat,lon,urgent}], places:[{id,lat,lon,name,color,body}], pick:{lat,lon}|null,
//   sel (забележителност), selPlace, selPin, markScale, onTap(hit), onView(view), view }
// hit = { lm } | { pin } | { place } | { lat, lon }. view = { center:[lon,lat], zoom } (каквото е дал onView).
// Връща { zoom(f), reset(), focus(lat,lon), destroy() } или null, ако картата не се зареди.
export async function mountMap(el, k, opts = {}) {
  const c = CITIES[k], fail = () => { el.innerHTML = `<div class="map-loading">Картата не се зареди. Провери интернета.</div>`; return null; };
  if (!window.maplibregl) { el.innerHTML = `<div class="map-loading">Зареждам картата…</div>`; try { await loadGL(); } catch { return fail(); } }
  if (!el.isConnected) return null;
  pool.forEach(r => { if (r.busy && !r.box.isConnected) release(r); });   // забравена карта от предишен екран
  let r; try { r = pool.find(x => !x.busy) || makeRec(); } catch { return fail(); }
  const { map, box } = r; r.busy = true; r.opts = opts;
  el.replaceChildren(box); map.resize();
  // изглед: върнатият от onView; иначе карфицата (ако има) или центърът на града
  const v = opts.view?.center ? opts.view : opts.pick ? { center: [opts.pick.lon, opts.pick.lat], zoom: 15 } : { center: c.center, zoom: c.zoom };
  const at = map.getCenter(), same = r.k === k && Math.abs(at.lng - v.center[0]) < 1e-7 && Math.abs(at.lat - v.center[1]) < 1e-7 && Math.abs(map.getZoom() - v.zoom) < 1e-4;
  r.k = k; if (!same) map.jumpTo(v);   // същият изглед: не пипаме (не прекъсваме текущо приближаване)
  r.near();

  const ms = Math.max(.8, opts.markScale || 1);   // най-малко 24 px диск, за да се уцелва с пръст
  const mark = (html, lat, lon, kind, hit, on, anchor = "center") => {
    const e = document.createElement("div"); e.className = `gmk ${kind}${on ? " sel" : ""}`; e.style.setProperty("--s", ms); e.innerHTML = html;
    if (hit) { let dn = null;
      e.addEventListener("pointerdown", ev => { dn = [ev.clientX, ev.clientY]; });
      e.addEventListener("click", ev => { ev.stopPropagation(); if (dn && Math.hypot(ev.clientX - dn[0], ev.clientY - dn[1]) > 8) return; r.opts.onTap?.(hit); }); }
    r.marks.push(new maplibregl.Marker({ element: e, anchor }).setLngLat([lon, lat]).addTo(map));
  };
  c.landmarks.forEach(l => mark(badge(l), l.lat, l.lon, "gmk-lm", { lm: l.id }, l.id === opts.sel, "bottom"));
  (opts.places || []).forEach(p => mark(blip(p), p.lat, p.lon, "gmk-pl", { place: p.id }, p.id === opts.selPlace, "bottom"));
  (opts.pins || []).forEach(q => mark(drop(false, q.urgent), q.lat, q.lon, `gmk-pin${q.urgent ? " urgent" : ""}`, { pin: q.id }, q.id === opts.selPin, "bottom"));
  if (opts.pick) mark(drop(true), opts.pick.lat, opts.pick.lon, "gmk-pin gmk-pick", null, false, "bottom");

  const live = () => r.busy && r.opts === opts;
  return {
    zoom: f => live() && map.easeTo({ zoom: map.getZoom() + Math.log2(f), duration: 260 }),
    reset: () => live() && map.fitBounds([[c.w, c.s], [c.e, c.n]], { padding: 16, duration: 600 }),
    focus: (lat, lon) => live() && map.flyTo({ center: [lon, lat], zoom: Math.max(16, map.getZoom()), duration: 700 }),
    destroy: () => { if (live()) release(r); }
  };
}
