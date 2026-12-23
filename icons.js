// =====================================================================
//  Рисувани икони в стила на постера (пастелен залез, лилави сенки,
//  розов неон). Всичко е SVG: контур в тъмно лилаво, леко „ръчно“
//  трептене и твърда лилава сянка (филтър #hand в index.html).
//  icon("map") → <svg>…</svg>. Нова икона = нов ред в G.
// =====================================================================
const P = "#3a2350";                       // контур
const K = { cream: "#fff4ea", pink: "#ff8fc4", neon: "#ff3fa4", peach: "#ffb38a", lav: "#c6a8f0",
  gold: "#ffd27a", brown: "#a85a32", tan: "#c97a48", green: "#9fd8a8", sky: "#9fc9ff", plum: P, red: "#ff6b81" };

const face = (inner, skin = K.peach) => `<circle cx="32" cy="33" r="23" fill="${skin}"/><circle cx="19" cy="39" r="4" fill="${K.pink}" stroke="none" opacity=".7"/><circle cx="45" cy="39" r="4" fill="${K.pink}" stroke="none" opacity=".7"/>${inner}`;
const heart = (x, y, s = 1, f = K.neon) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6 C-9 0 -8 -7 -3.5 -7 C-1 -7 0 -4.5 0 -4.5 C0 -4.5 1 -7 3.5 -7 C8 -7 9 0 0 6Z" fill="${f}"/>`;

const G = {
  missions: `<circle cx="30" cy="34" r="22" fill="${K.cream}"/><circle cx="30" cy="34" r="15" fill="${K.pink}"/><circle cx="30" cy="34" r="8" fill="${K.cream}"/><circle cx="30" cy="34" r="3" fill="${K.neon}"/><path d="M30 34 L52 12" fill="none"/><path d="M47 8 L56 8 L56 17 L52 12Z" fill="${K.peach}"/>`,
  story: `<path d="M7 18 Q19 12 32 19 Q45 12 57 18 V49 Q45 43 32 50 Q19 43 7 49Z" fill="${K.cream}"/><path d="M32 19V50" fill="none"/><path d="M13 27 Q19 25 26 28 M13 34 Q19 32 26 35 M38 28 Q45 25 51 27 M38 35 Q45 32 51 34" fill="none" stroke="${K.lav}" stroke-width="2.4"/>`,
  chat: `<path d="M12 12 H52 A6 6 0 0 1 58 18 V40 A6 6 0 0 1 52 46 H30 L17 56 V46 H12 A6 6 0 0 1 6 40 V18 A6 6 0 0 1 12 12Z" fill="${K.cream}"/>${heart(32, 30, 1.5)}`,
  map: `<path d="M7 17 L21 11 L42 17 L57 11 V47 L42 53 L21 47 L7 53Z" fill="${K.cream}"/><path d="M21 11V47 M42 17V53" fill="none" stroke-width="2"/><path d="M11 42 Q20 31 29 37 T50 27" fill="none" stroke="${K.pink}" stroke-width="3" stroke-dasharray="3 4"/><path d="M45 5 A8 8 0 0 1 53 13 C53 19 45 27 45 27 C45 27 37 19 37 13 A8 8 0 0 1 45 5Z" fill="${K.neon}"/><circle cx="45" cy="13" r="3" fill="${K.cream}"/>`,
  rewards: `<rect x="12" y="27" width="40" height="28" rx="3" fill="${K.pink}"/><rect x="9" y="19" width="46" height="10" rx="3" fill="${K.peach}"/><rect x="28.5" y="19" width="7" height="36" fill="${K.cream}"/><path d="M32 19 C23 6 12 12 21 19Z M32 19 C41 6 52 12 43 19Z" fill="${K.neon}"/>`,
  cherry: `<circle cx="15" cy="35" r="9" fill="${K.brown}"/><circle cx="49" cy="35" r="9" fill="${K.brown}"/><circle cx="23" cy="16" r="7" fill="${K.brown}"/><circle cx="32" cy="12" r="8" fill="${K.brown}"/><circle cx="41" cy="16" r="7" fill="${K.brown}"/><ellipse cx="32" cy="35" rx="14" ry="15" fill="${K.tan}"/><circle cx="26" cy="32" r="2.6" fill="${P}" stroke="none"/><circle cx="38" cy="32" r="2.6" fill="${P}" stroke="none"/><ellipse cx="32" cy="39.5" rx="3.6" ry="2.6" fill="${P}"/><path d="M29.5 44 Q32 51 34.5 44Z" fill="${K.pink}"/>`,
  baby: `<path d="M27 17 Q27 6 32 6 Q37 6 37 17Z" fill="${K.peach}"/><rect x="20" y="16" width="24" height="8" rx="3" fill="${K.pink}"/><rect x="22" y="23" width="20" height="33" rx="7" fill="${K.cream}"/><path d="M23 38 H41 V49 A6 6 0 0 1 35 55 H29 A6 6 0 0 1 23 49Z" fill="${K.lav}" stroke="none"/><path d="M22 23 H42 V49 A7 7 0 0 1 35 56 H29 A7 7 0 0 1 22 49Z" fill="none"/><path d="M36 30 H42 M38 36 H42" fill="none" stroke-width="2"/>`,
  trophies: `<path d="M20 11 H44 V24 A12 12 0 0 1 20 24Z" fill="${K.gold}"/><path d="M20 15 H13 A6.5 6.5 0 0 0 20 29 M44 15 H51 A6.5 6.5 0 0 1 44 29" fill="none"/><rect x="29" y="35" width="6" height="8" fill="${K.gold}"/><rect x="20" y="43" width="24" height="9" rx="2" fill="${K.pink}"/><path d="M32 15 L34 20 L39 20 L35 23 L36.5 28 L32 25 L27.5 28 L29 23 L25 20 L30 20Z" fill="${K.cream}" stroke-width="1.6"/>`,
  profile: `<rect x="7" y="13" width="50" height="38" rx="5" fill="${K.cream}"/><rect x="12" y="19" width="17" height="21" rx="3" fill="${K.lav}"/><circle cx="20.5" cy="26" r="4.5" fill="${K.peach}"/><path d="M13.5 40 Q20.5 30 27.5 40" fill="${K.peach}"/><path d="M34 23 H51 M34 30 H47 M34 37 H50" fill="none" stroke="${K.pink}" stroke-width="3"/><rect x="12" y="44" width="40" height="3" rx="1.5" fill="${K.neon}" stroke="none"/>`,

  // категории
  shop: `<path d="M6 13 H14 L21 41 H48 L55 21 H17" fill="none"/><path d="M18 21 H55 L48 41 H22Z" fill="${K.peach}"/><circle cx="25" cy="17" r="5" fill="${K.green}"/><circle cx="34" cy="15" r="6" fill="${K.red}"/><rect x="40" y="9" width="7" height="12" rx="2" fill="${K.cream}"/><circle cx="25" cy="49" r="4.5" fill="${K.cream}"/><circle cx="44" cy="49" r="4.5" fill="${K.cream}"/>`,
  home: `<path d="M15 29 V55 H49 V29 L32 13Z" fill="${K.cream}"/><path d="M8 32 L32 10 L56 32" fill="none" stroke-width="4"/><rect x="26.5" y="39" width="11" height="16" rx="2" fill="${K.pink}"/>${heart(32, 28, 1.1)}`,
  romance: `<path d="M32 34 V58" fill="none" stroke-width="3"/><path d="M32 47 Q19 46 17 36 Q28 36 32 47Z" fill="${K.green}"/><path d="M32 52 Q44 50 47 41 Q36 41 32 52Z" fill="${K.green}"/><path d="M19 21 A13 13 0 0 0 45 21 Q45 7 32 7 Q19 7 19 21Z" fill="${K.neon}"/><path d="M32 12 Q25 16 31 20 Q38 24 31 28" fill="none" stroke-width="2"/><path d="M19 21 Q25 26 32 22 Q39 26 45 21" fill="none" stroke-width="2"/>`,
  pet: `<path d="M20 45 Q32 26 44 45 Q46 54 38 53 Q32 50 26 53 Q18 54 20 45Z" fill="${K.brown}"/><ellipse cx="16" cy="31" rx="5" ry="6.5" fill="${K.brown}"/><ellipse cx="26" cy="20" rx="5.5" ry="7" fill="${K.brown}"/><ellipse cx="38" cy="20" rx="5.5" ry="7" fill="${K.brown}"/><ellipse cx="48" cy="31" rx="5" ry="6.5" fill="${K.brown}"/>`,
  food: `<path d="M42 41 L58 54" fill="none" stroke-width="7"/><path d="M42 41 L58 54" fill="none" stroke="${K.lav}" stroke-width="3"/><circle cx="28" cy="32" r="19" fill="${K.lav}"/><path d="M15 32 Q14 20 26 20 Q37 19 40 28 Q43 41 29 43 Q16 44 15 32Z" fill="${K.cream}"/><circle cx="28" cy="31" r="6" fill="${K.gold}"/>`,

  // настроения
  happy: face(`<path d="M21 28 Q24 24 27 28 M37 28 Q40 24 43 28" fill="none"/><path d="M21 38 Q32 50 43 38Z" fill="${K.cream}"/>`),
  love: face(`${heart(24, 28, 1, K.neon)}${heart(40, 28, 1, K.neon)}<path d="M23 40 Q32 48 41 40" fill="none"/>`),
  tired: face(`<path d="M20 30 H28 M36 30 H44" fill="none"/><ellipse cx="32" cy="42" rx="4" ry="3" fill="${K.cream}"/><path d="M46 6 H54 L46 14 H54 M38 2 H43 L38 7 H43" fill="none" stroke="${K.lav}" stroke-width="2.6"/>`),
  angry: face(`<path d="M19 23 L28 27 M45 23 L36 27" fill="none" stroke-width="3"/><circle cx="24" cy="31" r="2.5" fill="${P}" stroke="none"/><circle cx="40" cy="31" r="2.5" fill="${P}" stroke="none"/><path d="M23 45 Q32 37 41 45" fill="none"/>`, "#ff9e8f"),
  sweet: face(`<path d="M21 28 Q24 24 27 28 M37 28 Q40 24 43 28" fill="none"/><path d="M25 39 Q32 45 39 39" fill="none"/><rect x="40" y="38" width="16" height="20" rx="2" transform="rotate(18 48 48)" fill="${K.brown}"/><path d="M42 44 L55 48 M40 50 L53 54" fill="none" stroke="${K.tan}" stroke-width="2" transform="rotate(18 48 48)"/>`),

  // трофеи
  ten: `<path d="M32 4 L39 14 L51 12 L50 24 L60 32 L50 40 L51 52 L39 50 L32 60 L25 50 L13 52 L14 40 L4 32 L14 24 L13 12 L25 14Z" fill="${K.gold}"/><text x="32" y="39" text-anchor="middle" font-family="Russo One, sans-serif" font-size="19" fill="${P}" stroke="none">10</text>`,
  stopwatch: `<rect x="27" y="5" width="10" height="6" rx="2" fill="${K.pink}"/><path d="M32 11 V15" fill="none"/><circle cx="32" cy="36" r="21" fill="${K.cream}"/><circle cx="32" cy="36" r="16" fill="none" stroke="${K.lav}" stroke-width="2"/><path d="M32 36 V24 M32 36 L41 41" fill="none" stroke-width="3"/><circle cx="32" cy="36" r="2.5" fill="${K.neon}"/>`,
  siren: `<path d="M8 14 L14 19 M56 14 L50 19 M32 3 V10" fill="none" stroke="${K.gold}" stroke-width="3.4"/><path d="M18 45 V32 A14 14 0 0 1 46 32 V45Z" fill="${K.neon}"/><path d="M25 31 A7 7 0 0 1 32 24" fill="none" stroke="${K.cream}" stroke-width="3"/><rect x="11" y="45" width="42" height="9" rx="2.5" fill="${K.lav}"/>`,
  flame: `<path d="M32 5 C43 19 51 28 47 42 A15 15 0 0 1 17 42 C15 32 22 27 25 19 C29 26 33 25 32 5Z" fill="${K.peach}"/><path d="M32 30 C38 37 40 41 38 47 A6.5 6.5 0 0 1 26 47 C25 42 29 39 32 30Z" fill="${K.gold}"/>`,

  // лични места на картата
  cafe: `<path d="M12 24 H44 V40 A14 14 0 0 1 30 54 H26 A14 14 0 0 1 12 40Z" fill="${K.cream}"/><path d="M44 28 H48 A6 6 0 0 1 48 40 H43" fill="none" stroke-width="3.4"/><path d="M14 30 H42 V40 A12 12 0 0 1 30 52 H26 A12 12 0 0 1 14 40Z" fill="${K.brown}" stroke="none" opacity=".85"/><path d="M22 18 Q18 13 22 9 M30 18 Q26 13 30 8 M38 18 Q34 13 38 9" fill="none" stroke="${K.lav}" stroke-width="2.6"/>${heart(28, 40, .9, K.pink)}`,
  mall: `<path d="M12 22 H52 L48 56 H16Z" fill="${K.pink}"/><path d="M22 26 V18 A10 10 0 0 1 42 18 V26" fill="none" stroke-width="3.4"/><circle cx="22" cy="27" r="2.6" fill="${K.cream}"/><circle cx="42" cy="27" r="2.6" fill="${K.cream}"/><path d="M24 40 L29 45 L40 34" fill="none" stroke="${K.cream}" stroke-width="3.4"/>`,
  work: `<rect x="8" y="22" width="48" height="32" rx="5" fill="${K.lav}"/><path d="M24 22 V16 A4 4 0 0 1 28 12 H36 A4 4 0 0 1 40 16 V22" fill="none" stroke-width="3.4"/><path d="M8 34 H56" fill="none"/><rect x="28" y="30" width="8" height="8" rx="2" fill="${K.gold}"/>`,
  special: `<path d="M32 4 L37 22 L56 22 L41 33 L47 52 L32 41 L17 52 L23 33 L8 22 L27 22Z" fill="${K.gold}"/>${heart(32, 30, 1.25, K.neon)}<path d="M52 6 L54 11 L59 12 L54 14 L52 19 L50 14 L45 12 L50 11Z" fill="${K.cream}" stroke-width="1.6"/>`,
  meet: `<path d="M16 58 V8" fill="none" stroke-width="3.6"/><path d="M16 9 Q28 3 36 9 T56 9 V31 Q48 37 36 31 T16 31Z" fill="${K.neon}"/>${heart(30, 20, 1, K.cream)}${heart(42, 21, .8, K.cream)}<ellipse cx="16" cy="58" rx="9" ry="3" fill="${K.lav}"/>`,
  // разни
  pin: `<path d="M32 4 A16 16 0 0 1 48 20 C48 33 32 58 32 58 C32 58 16 33 16 20 A16 16 0 0 1 32 4Z" fill="${K.neon}"/><circle cx="32" cy="20" r="6.5" fill="${K.cream}"/>`,
  compass: `<circle cx="32" cy="32" r="24" fill="${K.cream}"/><circle cx="32" cy="32" r="18" fill="none" stroke="${K.lav}" stroke-width="2"/><path d="M32 12 L38 32 L32 52 L26 32Z" fill="${K.pink}"/><path d="M32 12 L38 32 H26Z" fill="${K.neon}"/><circle cx="32" cy="32" r="3" fill="${K.cream}"/>`,
  hourglass: `<path d="M16 6 H48 M16 58 H48" fill="none" stroke-width="4"/><path d="M19 7 Q19 24 32 32 Q45 24 45 7Z M19 57 Q19 40 32 32 Q45 40 45 57Z" fill="${K.cream}"/><path d="M24 14 H40 Q38 22 32 26 Q26 22 24 14Z M22 56 Q24 46 32 44 Q40 46 42 56Z" fill="${K.peach}" stroke="none"/>`,
  check: `<circle cx="32" cy="32" r="23" fill="${K.green}"/><path d="M20 33 L28 41 L45 23" fill="none" stroke="${K.cream}" stroke-width="6"/><path d="M20 33 L28 41 L45 23" fill="none" stroke-width="2"/>`,
  star: `<path d="M32 5 L39.5 22 L58 23.5 L44 36 L48.5 54.5 L32 44.5 L15.5 54.5 L20 36 L6 23.5 L24.5 22Z" fill="${K.gold}"/><path d="M24 26 L30 25" fill="none" stroke="${K.cream}" stroke-width="3"/>`,
  phone: `<rect x="17" y="5" width="30" height="54" rx="7" fill="${K.lav}"/><rect x="21" y="12" width="22" height="36" rx="3" fill="${K.cream}"/><circle cx="32" cy="53" r="2.5" fill="${K.cream}"/>${heart(32, 31, 1.2)}`,
  camera: `<rect x="6" y="18" width="52" height="34" rx="6" fill="${K.lav}"/><path d="M21 18 L25 11 H39 L43 18" fill="${K.pink}"/><circle cx="32" cy="35" r="11" fill="${K.cream}"/><circle cx="32" cy="35" r="6" fill="${K.neon}"/><circle cx="49" cy="25" r="2.5" fill="${K.cream}"/>`,
  crown: `<path d="M8 22 L20 34 L32 14 L44 34 L56 22 L51 50 H13Z" fill="${K.gold}"/><rect x="13" y="47" width="38" height="7" rx="2" fill="${K.pink}"/><circle cx="32" cy="38" r="4" fill="${K.neon}"/><circle cx="8" cy="20" r="3.5" fill="${K.pink}"/><circle cx="32" cy="11" r="3.5" fill="${K.pink}"/><circle cx="56" cy="20" r="3.5" fill="${K.pink}"/>`,
  heart: heart(32, 34, 3.4),
  car: `<path d="M6 40 V33 Q6 29 11 28 L18 18 Q21 15 26 15 H40 Q45 15 48 19 L54 28 Q58 29 58 33 V40Z" fill="${K.lav}"/><path d="M21 27 L25 20 H31 V27Z M35 27 V20 H40 Q43 20 45 23 L47 27Z" fill="${K.sky}"/><circle cx="18" cy="41" r="7" fill="${P}"/><circle cx="18" cy="41" r="3" fill="${K.cream}"/><circle cx="46" cy="41" r="7" fill="${P}"/><circle cx="46" cy="41" r="3" fill="${K.cream}"/><path d="M53 32 H58" fill="none" stroke="${K.gold}" stroke-width="3"/>`,
  cart: "", // попълва се отдолу
  pharmacy: `<rect x="8" y="8" width="48" height="48" rx="10" fill="${K.cream}"/><path d="M26 16 H38 V26 H48 V38 H38 V48 H26 V38 H16 V26 H26Z" fill="${K.green}"/>`,
  hospital: `<path d="M10 56 V22 H54 V56Z" fill="${K.cream}"/><rect x="22" y="8" width="20" height="14" fill="${K.pink}"/><path d="M28 10 V20 M36 10 V20 M28 15 H36" fill="none" stroke="${K.cream}" stroke-width="2.6"/><path d="M16 30 H24 M16 38 H24 M40 30 H48 M40 38 H48" fill="none" stroke="${K.sky}" stroke-width="4"/><rect x="27" y="42" width="10" height="14" fill="${K.lav}"/>`,
  fuel: `<rect x="12" y="10" width="26" height="46" rx="4" fill="${K.peach}"/><rect x="17" y="16" width="16" height="12" rx="2" fill="${K.cream}"/><path d="M38 22 H44 Q48 22 48 26 V44 Q48 48 52 48 Q55 48 55 44 V20 L49 14" fill="none" stroke-width="3"/><rect x="8" y="54" width="34" height="5" rx="2" fill="${K.lav}"/>`,
  bone: `<path d="M18 22 A6 6 0 1 1 22 14 L42 34 A6 6 0 1 1 50 38 A6 6 0 1 1 42 46 L22 26 A6 6 0 1 1 14 22 A6 6 0 0 1 18 22Z" fill="${K.cream}"/>`,
  leash: `<circle cx="20" cy="18" r="10" fill="none" stroke="${K.neon}" stroke-width="5"/><circle cx="20" cy="18" r="10" fill="none"/><path d="M26 26 Q40 34 36 46" fill="none" stroke-width="3"/><ellipse cx="38" cy="50" rx="13" ry="8" fill="${K.brown}"/><circle cx="48" cy="44" r="6" fill="${K.brown}"/>`,
  ball: `<circle cx="32" cy="34" r="20" fill="#d9f27a"/><path d="M15 24 Q32 34 15 46 M49 22 Q32 34 49 46" fill="none" stroke="${K.cream}" stroke-width="3"/><path d="M15 24 Q32 34 15 46 M49 22 Q32 34 49 46" fill="none" stroke-width="1.6"/>`,
  candle: `<rect x="22" y="28" width="20" height="28" rx="3" fill="${K.cream}"/><path d="M32 6 C38 14 38 20 32 24 C26 20 26 14 32 6Z" fill="${K.gold}"/><path d="M32 24 V28" fill="none"/><path d="M22 36 Q32 40 42 36" fill="none" stroke="${K.pink}" stroke-width="3"/>`,
  movie: `<rect x="8" y="24" width="48" height="30" rx="3" fill="${K.lav}"/><path d="M8 14 L54 8 L56 18 L10 24Z" fill="${K.cream}"/><path d="M18 13 L23 22 M30 11.5 L35 20.5 M42 10 L47 19" fill="none" stroke-width="2.4"/>${heart(32, 40, 1.3)}`,
  send: `<path d="M6 30 L58 8 L44 56 L32 38Z" fill="${K.cream}"/><path d="M32 38 L58 8" fill="none"/><path d="M32 38 L30 52 L38 44" fill="${K.pink}"/>`,
  back: `<path d="M40 10 L18 32 L40 54" fill="none" stroke="${K.cream}" stroke-width="9"/><path d="M40 10 L18 32 L40 54" fill="none" stroke-width="2.4"/>`,
  plus: `<path d="M32 10 V54 M10 32 H54" fill="none" stroke="${K.cream}" stroke-width="10"/><path d="M32 10 V54 M10 32 H54" fill="none" stroke-width="2.4"/>`,
  close: `<path d="M14 14 L50 50 M50 14 L14 50" fill="none" stroke="${K.cream}" stroke-width="9"/><path d="M14 14 L50 50 M50 14 L14 50" fill="none" stroke-width="2.4"/>`,
  palm: `<path d="M30 60 Q33 40 30 22" fill="none" stroke="${K.brown}" stroke-width="5"/><path d="M30 22 Q16 12 4 20 Q18 18 30 22 Q22 6 8 6 Q24 10 30 22 Q36 4 52 6 Q38 12 30 22 Q46 12 60 22 Q44 18 30 22Z" fill="${K.lav}"/>`,
  lock: `<rect x="14" y="28" width="36" height="28" rx="5" fill="${K.lav}"/><path d="M22 28 V20 A10 10 0 0 1 42 20 V28" fill="none" stroke-width="4"/><circle cx="32" cy="41" r="4" fill="${K.cream}"/>`,
  // v5: настройки, ваучер, контраоферта, точки любов
  settings: `<path d="M28 6 H36 L37.5 13 L43 15.5 L49 11.5 L54.5 17 L50.5 23 L53 28.5 L60 30 V38 L53 39.5 L50.5 45 L54.5 51 L49 56.5 L43 52.5 L37.5 55 L36 62 H28 L26.5 55 L21 52.5 L15 56.5 L9.5 51 L13.5 45 L11 39.5 L4 38 V30 L11 28.5 L13.5 23 L9.5 17 L15 11.5 L21 15.5 L26.5 13Z" fill="${K.lav}"/><circle cx="32" cy="34" r="10" fill="${K.cream}"/>${heart(32, 35, 1.1)}`,
  voucher: `<path d="M6 18 H58 V28 A5 5 0 0 0 58 38 V48 H6 V38 A5 5 0 0 0 6 28Z" fill="${K.cream}"/><path d="M42 19 V47" fill="none" stroke="${K.pink}" stroke-width="2.4" stroke-dasharray="3 3"/>${heart(24, 34, 1.8)}<path d="M48 27 H53 M48 33 H53 M48 39 H53" fill="none" stroke="${K.lav}" stroke-width="2.4"/>`,
  offer: `<rect x="4" y="8" width="38" height="26" rx="7" fill="${K.cream}"/>${heart(23, 22, 1.5)}<rect x="22" y="30" width="38" height="26" rx="7" fill="${K.pink}"/><circle cx="41" cy="43" r="7" fill="${K.gold}"/><path d="M48 14 Q56 16 55 25 M52 22 L55 26 L58 21" fill="none" stroke-width="3"/>`
};
G.lovepts = G.heart;
G.cart = G.shop;
G.first = G.missions; G.fifty = G.trophies; G.ontime5 = G.stopwatch; G.urgent3 = G.siren; G.romance5 = G.romance;
G.chapter1 = G.baby; G.cherry10 = G.pet; G.streak3 = G.flame;
G.gift = G.rewards; G.book = G.story; G.urgent = G.siren; G.timer = G.hourglass; G.clock = G.stopwatch; G.sms = G.chat;
G.fed = G.bone; G.walked = G.leash; G.played = G.ball; G.spa = G.candle;

export const ICON_NAMES = Object.keys(G);
export const REWARD_ICONS = ["gift", "heart", "crown", "romance", "food", "spa", "movie", "car", "star", "bone"];

export const iconBody = name => G[name] ? `<g filter="url(#hand)" stroke="${P}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${G[name]}</g>` : "";

export function icon(name, cls = "ico") {
  const g = G[name];
  if (!g) return `<span class="${cls} txt">${name ?? ""}</span>`;   // стари емоджита от базата
  return `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true"><g filter="url(#hand)" stroke="${P}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${g}</g></svg>`;
}
