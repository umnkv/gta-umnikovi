// =====================================================================
//  Рисувани карти на градовете (собствени илюстрации в стила на постера).
//  Не са точни карти: схема с разпознаваемите места. Координатите са в
//  рамка 360 × 480 (север горе). Нов град = нов запис в CITIES.
// =====================================================================
const P = "#3a2350";
const K = { cream: "#fff4ea", pink: "#ff8fc4", neon: "#ff3fa4", peach: "#ffb38a", lav: "#c6a8f0", gold: "#ffd27a",
  brown: "#a85a32", green: "#9fd8a8", sky: "#9fc9ff", red: "#ff8fa6", stone: "#e4d2b8" };

const lbl = (x, y, t, s = 11) => `<text class="mlbl" x="${x}" y="${y}" font-size="${s}" text-anchor="middle">${t}</text>`;
const tree = (x, y, r = 7, f = "#8fcf9f") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${P}" stroke-width="1.8"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .35}" fill="#c8f0cf" stroke="none" opacity=".8"/>`;
const road = d => `<path d="${d}" class="rd-under"/><path d="${d}" class="rd"/>`;
const street = (x, y, t, rot = 0) => `<text class="mstreet" x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})" text-anchor="middle">${t}</text>`;
const waves = pts => pts.map(([x, y]) => `<path d="M${x} ${y} q5 -4 10 0 t10 0" class="wave"/>`).join("");

function defs(id) {
  return `<defs>
    <linearGradient id="${id}-land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9d9e2"/><stop offset=".55" stop-color="#f8e3d2"/><stop offset="1" stop-color="#f3d3dd"/></linearGradient>
    <linearGradient id="${id}-water" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a9c3f5"/><stop offset="1" stop-color="#c3aef0"/></linearGradient>
    <linearGradient id="${id}-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3a6e6"/><stop offset="1" stop-color="#8e70be"/></linearGradient>
    <linearGradient id="${id}-salt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc0da"/><stop offset="1" stop-color="#f58fc0"/></linearGradient>
    <radialGradient id="${id}-glow" cx=".85" cy="0" r="1"><stop offset="0" stop-color="#ffb38a" stop-opacity=".55"/><stop offset=".45" stop-color="#ff8fc4" stop-opacity=".18"/><stop offset="1" stop-color="#ff8fc4" stop-opacity="0"/></radialGradient>
  </defs>`;
}
const frame = (id, title) => `<rect width="360" height="480" fill="url(#${id}-glow)" pointer-events="none"/>
  <g class="m-title"><text x="18" y="38" class="mcity">${title}</text></g>
  <g transform="translate(326 34)" class="m-compass"><circle r="15" fill="${K.cream}" stroke="${P}" stroke-width="2"/><path d="M0 -12 L4 0 L0 12 L-4 0Z" fill="${K.pink}" stroke="${P}" stroke-width="1.6"/><path d="M0 -12 L4 0 H-4Z" fill="${K.neon}"/><text y="-17" text-anchor="middle" class="mstreet" style="font-size:9px">С</text></g>`;

// ---------- забележителности (рисунки около 0,0) ----------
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

// ---------- градовете ----------
export const CITIES = {
  sofia: {
    name: "София",
    landmarks: [
      { id: "nevski", name: "Ал. Невски", desc: "Златните куполи. Сборен пункт за всяка романтична мисия.", x: 236, y: 162, q: "Храм-паметник Свети Александър Невски, София" },
      { id: "nedelya", name: "Св. Неделя", desc: "Сърцето на центъра.", x: 132, y: 196, q: "Катедрала Света Неделя, София" },
      { id: "teatar", name: "Народен театър", desc: "Фонтаните и градинката пред театъра.", x: 212, y: 238, q: "Народен театър Иван Вазов, София" },
      { id: "ndk", name: "НДК", desc: "Разходка с количката по алеята.", x: 160, y: 318, q: "НДК, София" },
      { id: "borisova", name: "Борисова градина", desc: "Най-добрата разходка за Чери.", x: 288, y: 268, q: "Борисова градина, София" },
      { id: "vitosha", name: "Черни връх", desc: "Витоша. Мисия за след бебето.", x: 252, y: 352, q: "Черни връх, Витоша" },
      { id: "zhenski", name: "Женски пазар", desc: "Плодове, зеленчуци и всичко за пазарната мисия.", x: 92, y: 100, q: "Женски пазар, София" },
      { id: "lavov", name: "Лъвов мост", desc: "Четирите лъва над реката.", x: 214, y: 76, q: "Лъвов мост, София" }
    ],
    base: id => `<rect width="360" height="480" fill="url(#${id}-land)"/>
      <path d="M-5 392 Q60 330 110 262 Q150 205 176 118 Q196 56 240 -5" class="river"/>
      <ellipse cx="288" cy="268" rx="62" ry="50" class="park"/><ellipse cx="88" cy="330" rx="52" ry="30" class="park"/><ellipse cx="38" cy="150" rx="34" ry="44" class="park"/>
      ${tree(258, 240)}${tree(318, 248, 6)}${tree(300, 300, 8)}${tree(262, 296, 6)}${tree(70, 322, 6)}${tree(108, 336, 7)}${tree(30, 130, 6)}${tree(46, 176, 7)}
      ${road("M118 148 Q200 112 274 166 Q296 230 252 262 Q200 292 138 280 Q96 228 118 148")}
      ${road("M176 214 L162 330")}${road("M205 205 L362 296")}${road("M172 206 L146 -5")}${road("M156 214 L-5 232")}${road("M162 330 L40 430")}${road("M172 336 L236 410")}${road("M190 196 L362 120")}
      ${street(178, 280, "Витошка", -82)}${street(300, 226, "Цариградско", 30)}${street(48, 240, "Т. Александров", -6)}
      <path d="M-5 480 V410 Q40 392 72 402 Q112 352 152 388 Q186 344 216 372 Q252 330 292 378 Q330 362 365 392 V485Z" fill="url(#${id}-hill)" stroke="${P}" stroke-width="2"/>
      <path d="M222 372 Q252 330 282 368 Q262 352 252 362 Q240 350 222 372Z" fill="${K.cream}" stroke="${P}" stroke-width="1.6"/>
      <path d="M-5 480 V448 Q60 425 120 445 Q190 420 250 448 Q310 430 365 446 V485Z" fill="#7d60ad" opacity=".75"/>
      ${lbl(100, 470, "Витоша", 13)}`
  },
  burgas: {
    name: "Бургас",
    landmarks: [
      { id: "most", name: "Мостът", desc: "Залезът над морето. Задължителна разходка.", x: 326, y: 246, q: "Мостът, Бургас" },
      { id: "casino", name: "Морско казино", desc: "Входът на Морската градина.", x: 238, y: 206, q: "Морско казино, Бургас" },
      { id: "gradina", name: "Морска градина", desc: "Алеите покрай морето. Рай за Чери.", x: 236, y: 140, q: "Морска градина, Бургас" },
      { id: "katedrala", name: "Катедралата", desc: "Св. св. Кирил и Методий.", x: 176, y: 278, q: "Катедрален храм Св. св. Кирил и Методий, Бургас" },
      { id: "flamingo", name: "Атанасовско езеро", desc: "Розовото езеро и фламингата.", x: 170, y: 60, q: "Атанасовско езеро" },
      { id: "anastasia", name: "Св. Анастасия", desc: "Островът. Мисия с лодка.", x: 318, y: 398, q: "Остров Света Анастасия" },
      { id: "port", name: "Пристанището", desc: "Крановете и корабите.", x: 196, y: 410, q: "Пристанище Бургас" }
    ],
    base: id => `<rect width="360" height="480" fill="url(#${id}-land)"/>
      <path d="M266 -5 Q250 60 262 120 Q276 172 258 222 Q244 272 262 322 Q280 362 252 410 Q232 450 246 485 H365 V-5Z" fill="url(#${id}-water)" stroke="${P}" stroke-width="2"/>
      <path d="M282 150 H348 M290 178 H340 M300 205 H352 M296 300 H344" class="glint"/>
      ${waves([[300, 90], [320, 130], [296, 330], [330, 352], [290, 450], [326, 300]])}
      <path d="M108 22 Q170 -2 232 30 Q252 70 222 100 Q170 122 120 96 Q88 60 108 22Z" fill="url(#${id}-salt)" stroke="${P}" stroke-width="2"/>
      <path d="M130 40 H215 M122 60 H228 M128 80 H210 M150 28 V100 M190 26 V104" stroke="${K.cream}" stroke-width="1.4" opacity=".7"/>
      <path d="M-5 158 Q60 148 92 190 Q112 242 80 290 Q40 322 -5 312Z" fill="url(#${id}-water)" stroke="${P}" stroke-width="2"/>
      <path d="M-5 402 Q48 390 80 420 Q92 462 62 485 H-5Z" fill="url(#${id}-water)" stroke="${P}" stroke-width="2"/>
      ${waves([[20, 230], [40, 260], [16, 440]])}
      <path d="M230 118 Q250 172 236 222 Q226 272 240 330 L260 322 Q244 272 258 222 Q276 172 262 118Z" class="park"/>
      ${tree(244, 250, 6)}${tree(250, 290, 6)}${tree(246, 176, 6)}
      ${road("M-5 240 H232")}${road("M168 112 V360")}${road("M110 360 Q168 350 230 384")}${road("M96 112 Q160 140 232 136")}${road("M150 300 L238 252")}
      ${street(206, 268, "Богориди", -29)}${street(158, 320, "Александровска", -90)}
      <path d="M258 246 H322" stroke="${P}" stroke-width="8" stroke-linecap="round"/><path d="M258 246 H322" stroke="${K.cream}" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M176 396 H246 V430 H176Z" fill="${K.lav}" stroke="${P}" stroke-width="2"/>
      ${lbl(42, 205, "Бургаско езеро", 10)}${lbl(318, 70, "Черно море", 13)}`
  },
  gabrovo: {
    name: "Габрово",
    landmarks: [
      { id: "racho", name: "Рачо Ковача", desc: "Основателят, на камъка в Янтра.", x: 178, y: 204, q: "Паметник на Рачо Ковача, Габрово" },
      { id: "humor", name: "Дом на хумора", desc: "Единствената мисия, при която се смееш задължително.", x: 238, y: 130, q: "Дом на хумора и сатирата, Габрово" },
      { id: "aprilov", name: "Априловската гимназия", desc: "Първото светско училище. Мисия за знания.", x: 108, y: 112, q: "Национална Априловска гимназия, Габрово" },
      { id: "kula", name: "Часовниковата кула", desc: "Срещата в центъра.", x: 112, y: 258, q: "Часовникова кула, Габрово" },
      { id: "etar", name: "Етъра", desc: "Воденицата и занаятчийската чаршия.", x: 250, y: 382, q: "Етнографски музей на открито Етър" },
      { id: "uzana", name: "Узана", desc: "Географският център на България. Пикник!", x: 58, y: 418, q: "Узана, Габрово" },
      { id: "shipka", name: "Шипка", desc: "Нагоре по пътя на юг.", x: 312, y: 438, q: "Паметник на свободата, Шипка" }
    ],
    base: id => `<rect width="360" height="480" fill="url(#${id}-land)"/>
      <path d="M-5 -5 H82 Q102 60 72 120 Q96 200 62 280 Q92 360 62 485 H-5Z" fill="url(#${id}-hill)" stroke="${P}" stroke-width="2"/>
      <path d="M365 -5 H286 Q266 80 296 150 Q266 230 300 300 Q272 380 300 485 H365Z" fill="url(#${id}-hill)" stroke="${P}" stroke-width="2"/>
      ${tree(30, 40, 9, "#8bbf9a")}${tree(52, 90, 8, "#8bbf9a")}${tree(24, 180, 9, "#8bbf9a")}${tree(40, 300, 8, "#8bbf9a")}${tree(320, 60, 9, "#8bbf9a")}${tree(336, 200, 8, "#8bbf9a")}${tree(318, 320, 9, "#8bbf9a")}${tree(338, 120, 7, "#8bbf9a")}
      <path d="M8 398 Q60 378 104 408 Q94 452 42 462 Q8 452 8 398Z" class="park"/>
      ${road("M138 485 Q146 300 128 -5")}${road("M236 485 Q244 300 226 -5")}
      <path d="M192 485 Q168 420 202 378 Q232 338 192 290 Q160 250 178 200 Q196 150 166 100 Q146 50 172 -5" class="yantra"/>
      <path d="M192 485 Q168 420 202 378 Q232 338 192 290 Q160 250 178 200 Q196 150 166 100 Q146 50 172 -5" class="yantra-in"/>
      ${road("M128 150 H230")}${road("M132 240 H234")}${road("M140 330 H240")}
      <path d="M152 145 q14 -10 28 0 M160 235 q14 -10 28 0 M190 325 q14 -10 28 0" fill="none" stroke="${P}" stroke-width="2"/>
      ${street(126, 120, "Брянска", -88)}${lbl(208, 62, "р. Янтра", 11)}
      ${lbl(322, 410, "на юг →", 9)}`
  }
};

export function citySvg(key, opts = {}) {
  const c = CITIES[key], id = "m" + key;
  const lms = c.landmarks.map(l => `<g class="lm" data-lm="${l.id}" transform="translate(${l.x} ${l.y})"><circle r="26" fill="transparent" stroke="none"/><g filter="url(#handMap)" stroke="${P}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${LM[l.id]}</g>${lbl(0, 30, l.name)}</g>`).join("");
  return `<svg class="citymap" viewBox="0 0 360 480" data-city="${key}" xmlns="http://www.w3.org/2000/svg">${defs(id)}<g filter="url(#handMap)">${c.base(id)}</g>${lms}<g class="pins"></g>${frame(id, c.name)}</svg>`;
}

// Карфица върху картата (x, y в рамката 360 × 480)
export const pinSvg = (x, y, cls = "", attrs = "") => `<g class="mpin ${cls}" transform="translate(${x} ${y})" ${attrs}><ellipse cy="2" rx="7" ry="2.6" fill="${P}" opacity=".35"/><g class="mpin-b"><path d="M0 0 C0 0 -12 -15 -12 -23 A12 12 0 0 1 12 -23 C12 -15 0 0 0 0Z" fill="${K.neon}" stroke="${P}" stroke-width="2"/><circle cy="-23" r="4.6" fill="${K.cream}" stroke="${P}" stroke-width="1.4"/></g></g>`;
