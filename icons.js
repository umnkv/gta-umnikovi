// =====================================================================
//  Икони в езика на HUD-а на GTA VI: чисти едноцветни глифове като
//  blip-овете на картата. Всичко е SVG 64×64 само с currentColor –
//  цветът идва от CSS (color), без филтри, сенки и вградени цветове.
//  Линия 4.5 със заоблени краища; плътни силуети (F), където се четат
//  по-добре (сърце, звезда, пин, корона, сирена, пламък, палма).
//  icon("map") → <svg>…</svg>. Нова икона = нов ред в G.
// =====================================================================
const A = `fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"`;
const F = `fill="currentColor"`;                    // плътно, с контур (заобля ъглите)
const FN = `fill="currentColor" stroke="none"`;     // плътно, без контур

const heart = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 9 C-8 3 -11 -1 -11 -5 A5.5 5.5 0 0 1 0 -6 A5.5 5.5 0 0 1 11 -5 C11 -1 8 3 0 9Z" ${FN}/>`;
const face = (inner, cx = 32, cy = 32, r = 24) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>${inner}`;

const G = {
  missions: `<circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="12"/><circle cx="32" cy="32" r="4" ${FN}/>`,
  story: `<path d="M32 18 C26 12 16 11 7 13 V47 C16 45 26 46 32 52 C38 46 48 45 57 47 V13 C48 11 38 12 32 18Z M32 18 V52"/>`,
  chat: `<path d="M14 9 H50 A8 8 0 0 1 58 17 V37 A8 8 0 0 1 50 45 H31 L17 57 V45 H14 A8 8 0 0 1 6 37 V17 A8 8 0 0 1 14 9Z"/><circle cx="21" cy="27" r="3.4" ${FN}/><circle cx="32" cy="27" r="3.4" ${FN}/><circle cx="43" cy="27" r="3.4" ${FN}/>`,
  map: `<path d="M7 16 L23 10 L41 16 L57 10 V48 L41 54 L23 48 L7 54Z M23 10 V48 M41 16 V54"/>`,
  rewards: `<rect x="7" y="21" width="50" height="11" rx="3"/><path d="M13 32 V56 H51 V32 M32 21 V56"/><path d="M32 21 C25 6 12 9 17 17 C19 20 26 21 32 21 C38 21 45 20 47 17 C52 9 39 6 32 21Z"/>`,
  cherry: `<path d="M21 12 H43 A7 7 0 0 1 50 19 V36 A18 18 0 0 1 14 36 V19 A7 7 0 0 1 21 12Z"/><path d="M15 13 C6 13 4 22 5 33 C6 39 13 39 14 33Z M49 13 C58 13 60 22 59 33 C58 39 51 39 50 33Z" ${F}/><circle cx="25" cy="29" r="3" ${FN}/><circle cx="39" cy="29" r="3" ${FN}/><path d="M27.5 39 H36.5 L32 44.5Z" ${F}/>`,
  baby: `<path d="M26 15 V12 A6 6 0 0 1 38 12 V15"/><rect x="19" y="16" width="26" height="8" rx="3" ${F}/><path d="M22 26 V50 A8 8 0 0 0 30 58 H34 A8 8 0 0 0 42 50 V26"/><path d="M33 36 H42 M33 45 H42"/>`,
  trophies: `<path d="M20 9 H44 V24 A12 12 0 0 1 20 24Z" ${F}/><path d="M19 14 H10 V17 A10 10 0 0 0 20 27 M45 14 H54 V17 A10 10 0 0 1 44 27"/><path d="M32 36 V46 M20 55 H44 M25 55 V51 A5 5 0 0 1 30 46 H34 A5 5 0 0 1 39 51 V55"/>`,
  profile: `<circle cx="32" cy="20" r="10.5" ${F}/><path d="M11 55 A21 19 0 0 1 53 55Z" ${F}/>`,

  // категории
  shop: `<path d="M5 11 H13 L20 41 H48 L55 20 H16"/><circle cx="24" cy="52" r="5" ${FN}/><circle cx="45" cy="52" r="5" ${FN}/>`,
  home: `<path d="M6 31 L32 8 L58 31 M14 26 V56 H26 V41 H38 V56 H50 V26"/>`,
  romance: `<path d="M32 36 V59 M32 51 C24 51 19 47 18 41 M32 55 C40 55 45 51 46 45"/><path d="M18 12 C22 12 25 14 27 17 C28 12 30 8 32 6 C34 8 36 12 37 17 C39 14 42 12 46 12 V20 A14 14 0 0 1 18 20Z" ${F}/>`,
  pet: `<path d="M32 31 C22 31 15 42 17 49 C19 56 27 54 32 54 C37 54 45 56 47 49 C49 42 42 31 32 31Z" ${FN}/><ellipse cx="12.5" cy="30" rx="5.5" ry="7" ${FN}/><ellipse cx="24" cy="17" rx="6" ry="7.5" ${FN}/><ellipse cx="40" cy="17" rx="6" ry="7.5" ${FN}/><ellipse cx="51.5" cy="30" rx="5.5" ry="7" ${FN}/>`,
  food: `<path d="M15 8 V20 A7.5 7.5 0 0 0 30 20 V8 M22.5 8 V57"/><path d="M43 57 V8 C51 12 54 24 52 35 H43"/>`,

  // настроения
  happy: face(`<circle cx="23" cy="26" r="3.4" ${FN}/><circle cx="41" cy="26" r="3.4" ${FN}/><path d="M19 37 Q32 51 45 37"/>`),
  love: face(`${heart(22.5, 27, .68)}${heart(41.5, 27, .68)}<path d="M22 40 Q32 48 42 40"/>`),
  tired: face(`<path d="M15 34 Q19.5 38 24 34 M32 34 Q36.5 38 41 34 M23 47 H33"/><path d="M45 5 H58 L45 19 H58"/>`, 28, 37, 22),
  angry: face(`<path d="M17 21 L27 26 M47 21 L37 26"/><circle cx="24" cy="31" r="3.2" ${FN}/><circle cx="40" cy="31" r="3.2" ${FN}/><path d="M22 46 Q32 37 42 46"/>`),
  sweet: face(`<path d="M17 28 Q22 22 27 28 M37 28 Q42 22 47 28 M19 37 H45"/><path d="M26 37 H38 V43 A6 6 0 0 1 26 43Z" ${F}/>`),

  // трофеи
  ten: `<circle cx="32" cy="32" r="25"/><path d="M19 25 L25 21 V43"/><rect x="33" y="21" width="13" height="22" rx="6.5"/>`,
  stopwatch: `<circle cx="32" cy="36" r="21"/><path d="M26 5 H38 M32 5 V15 M49 17 L53 13 M32 36 L40 27"/>`,
  siren: `<path d="M32 4 V10 M9 13 L14 18 M55 13 L50 18"/><path d="M19 42 V32 A13 13 0 0 1 45 32 V42Z" ${F}/><rect x="9" y="49" width="46" height="9" rx="3" ${FN}/>`,
  flame: `<path d="M33 5 C45 17 52 28 48 42 A16 16 0 0 1 16 42 C14 33 19 27 23 20 C26 25 30 26 32 22 C34 17 34 11 33 5Z" ${F}/>`,

  // лични места на картата
  cafe: `<path d="M9 25 H44 V38 A16 16 0 0 1 28 54 H25 A16 16 0 0 1 9 38Z"/><path d="M44 29 H48 A7 7 0 0 1 48 43 H43"/><path d="M20 16 Q17 12 20 7 M33 16 Q30 12 33 7"/>`,
  mall: `<path d="M10 22 H54 L51 57 H13Z"/><path d="M22 31 V18 A10 10 0 0 1 42 18 V31"/>`,
  work: `<rect x="6" y="20" width="52" height="35" rx="6"/><path d="M23 20 V15 A5 5 0 0 1 28 10 H36 A5 5 0 0 1 41 15 V20 M6 36 H58"/>`,
  special: `<path d="M25 7 C27 21 31 25 45 27 C31 29 27 33 25 47 C23 33 19 29 5 27 C19 25 23 21 25 7Z" ${F}/><path d="M47 35 C48 42 50 44 57 45 C50 46 48 48 47 55 C46 48 44 46 37 45 C44 44 46 42 47 35Z" ${F}/>`,
  meet: `<path d="M14 58 V7"/><path d="M14 9 H53 L43 22 L53 35 H14Z" ${F}/>`,
  // разни
  pin: `<path fill-rule="evenodd" d="M32 4 A19 19 0 0 1 51 23 C51 37 32 60 32 60 C32 60 13 37 13 23 A19 19 0 0 1 32 4Z M32 15.5 A7.5 7.5 0 1 0 32 30.5 A7.5 7.5 0 1 0 32 15.5Z" ${FN}/>`,
  compass: `<circle cx="32" cy="32" r="25"/><path d="M43 21 L36.5 36.5 L21 43 L27.5 27.5Z" ${F}/>`,
  hourglass: `<path d="M14 7 H50 M14 57 H50 M19 7 V14 C19 24 32 26 32 32 C32 38 19 40 19 50 V57 M45 7 V14 C45 24 32 26 32 32 C32 38 45 40 45 50 V57"/>`,
  check: `<path d="M10 34 L25 49 L54 16" stroke-width="6"/>`,
  star: `<path d="M32 6 L39.5 22.5 L57.5 24.5 L44 36.5 L48 54.5 L32 45.5 L16 54.5 L20 36.5 L6.5 24.5 L24.5 22.5Z" ${F}/>`,
  phone: `<rect x="15" y="5" width="34" height="54" rx="8"/><path d="M28 49 H36"/>`,
  camera: `<path d="M6 22 A5 5 0 0 1 11 17 H19 L24 10 H40 L45 17 H53 A5 5 0 0 1 58 22 V48 A5 5 0 0 1 53 53 H11 A5 5 0 0 1 6 48Z"/><circle cx="32" cy="34" r="9.5"/>`,
  crown: `<path d="M8 19 L20 31 L32 11 L44 31 L56 19 L51 45 H13Z" ${F}/><path d="M14 54 H50"/>`,
  heart: heart(32, 33, 2.4),
  car: `<path d="M5 43 V35 Q5 30 10 29 L17 18 Q20 14 26 14 H39 Q45 14 48 18 L55 29 Q59 30 59 35 V43Z"/><path d="M12 29 H52"/><circle cx="18" cy="45" r="6.5" ${FN}/><circle cx="46" cy="45" r="6.5" ${FN}/>`,
  cart: "", // попълва се отдолу
  pharmacy: `<path d="M24 8 H40 V24 H56 V40 H40 V56 H24 V40 H8 V24 H24Z" ${F}/>`,
  hospital: `<rect x="8" y="8" width="48" height="48" rx="10"/><path d="M32 20 V44 M20 32 H44" stroke-width="7"/>`,
  fuel: `<path d="M10 56 V14 A5 5 0 0 1 15 9 H31 A5 5 0 0 1 36 14 V56 M5 56 H41 M10 28 H36"/><path d="M36 33 H41 A4 4 0 0 1 45 37 V45 A4.5 4.5 0 0 0 54 45 V23 L47 16"/>`,
  bone: `<g transform="rotate(-45 32 32)"><rect x="13" y="25.5" width="38" height="13" ${FN}/><circle cx="12" cy="24" r="8.5" ${FN}/><circle cx="12" cy="40" r="8.5" ${FN}/><circle cx="52" cy="24" r="8.5" ${FN}/><circle cx="52" cy="40" r="8.5" ${FN}/></g>`,
  leash: `<path d="M39 39 C29 29 7 27 7 15 A9.5 9.5 0 0 1 26 13 C28 23 33 31 39 39 L44 44"/><circle cx="50" cy="50" r="7.5"/>`,
  ball: `<circle cx="32" cy="32" r="25"/><path d="M14 15 Q30 32 14 49 M50 15 Q34 32 50 49"/>`,
  candle: `<rect x="16" y="31" width="32" height="27" rx="5"/><path d="M32 24 V31"/><path d="M32 5 C39 13 39 19 32 23 C25 19 25 13 32 5Z" ${F}/>`,
  movie: `<path d="M8 15 L52 6 L54 15 L10 24Z" ${F}/><rect x="7" y="29" width="50" height="28" rx="5"/><path d="M28 37 L38 43 L28 49Z" ${F}/>`,
  send: `<path d="M57 7 L6 28 L27 37 L36 58Z M27 37 L57 7"/>`,
  back: `<path d="M40 10 L18 32 L40 54" stroke-width="6"/>`,
  plus: `<path d="M32 10 V54 M10 32 H54" stroke-width="6"/>`,
  close: `<path d="M14 14 L50 50 M50 14 L14 50" stroke-width="6"/>`,
  palm: `<path d="M30 60 C33 47 33 35 30 24" stroke-width="6"/><path d="M30 23 Q16 12 4 21 Q18 18 30 23 Q22 6 8 6 Q24 10 30 23 Q36 4 53 6 Q38 12 30 23 Q46 12 60 23 Q44 18 30 23Z" ${F}/>`,
  lock: `<rect x="12" y="29" width="40" height="28" rx="6" ${F}/><path d="M21 28 V20 A11 11 0 0 1 43 20 V28"/>`,
  // v5: настройки, ваучер, контраоферта, точки любов
  settings: `<circle cx="32" cy="32" r="14" stroke-width="9"/><path d="M49 32 H57 M7 32 H15 M32 7 V15 M32 49 V57 M44 44 L49.7 49.7 M20 20 L14.3 14.3 M44 20 L49.7 14.3 M20 44 L14.3 49.7" stroke-width="9" stroke-linecap="butt"/>`,
  voucher: `<path d="M6 15 H58 V26 A6 6 0 0 0 58 38 V49 H6 V38 A6 6 0 0 0 6 26Z"/><path d="M41 24 V41" stroke-dasharray="0.1 8.5"/>${heart(23, 32.5, .75)}`,
  offer: `<path d="M9 21 H54 M43 10 L54 21 L43 32 M55 43 H10 M21 32 L10 43 L21 54"/>`
};
G.lovepts = G.heart;
G.cart = G.shop;
G.first = G.missions; G.fifty = G.trophies; G.ontime5 = G.stopwatch; G.urgent3 = G.siren; G.romance5 = G.romance;
G.chapter1 = G.baby; G.cherry10 = G.pet; G.streak3 = G.flame;
G.gift = G.rewards; G.book = G.story; G.urgent = G.siren; G.timer = G.hourglass; G.clock = G.stopwatch; G.sms = G.chat;
G.fed = G.bone; G.walked = G.leash; G.played = G.ball; G.spa = G.candle;

export const ICON_NAMES = Object.keys(G);
export const REWARD_ICONS = ["gift", "heart", "crown", "romance", "food", "spa", "movie", "car", "star", "bone"];

export const iconBody = name => G[name] ? `<g ${A}>${G[name]}</g>` : "";

export function icon(name, cls = "ico") {
  const g = G[name];
  if (!g) return `<span class="${cls} txt">${name ?? ""}</span>`;   // стари емоджита от базата
  return `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true" ${A}>${g}</svg>`;
}
