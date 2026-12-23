// =====================================================================
//  GTA Umnikovi – настройки. Всичко, което се сменя без да се пипа кодът:
//  имена, реплики, картинки, цветове, категории, глави, трофеи, Firebase.
//  Картинките са в папка assets/. Смени файла или пътя тук.
//  Иконите са рисувани SVG в icons.js; тук се пише само името им (напр. "shop").
//  Картите на градовете са в maps.js.
// =====================================================================
window.APP_CONFIG = {
  appName: "GTA Umnikovi",
  shortName: "Umnikovi",
  tagline: "Шефката дава мисиите",
  shopName: "Ann Store",            // магазинът за награди (избор на Радион, 23.12)

  // ---------- Героите ----------
  roles: {
    boss:  { name: "Анна",   title: "Шефката",        avatar: "assets/anna-avatar.webp",   hero: "assets/anna.webp" },
    agent: { name: "Радион", title: "Главният герой", avatar: "assets/radion-avatar.webp", hero: "assets/radion.webp" }
  },
  pet:  { name: "Чери", breed: "той-пудел", image: "assets/cherry.webp" },
  baby: { name: "Бебето", dueDate: "2027-01-27", icon: "baby" },

  // ---------- Картинки ----------
  images: {
    intro:  "assets/intro.jpg",     // интро за телефон (двамата и Чери на крайбрежната алея)
    poster: "assets/poster.jpg",    // тапет на началния екран
    duo:    "assets/duo.webp",      // Досие: двамата без фон
    dusk:   "assets/menu-dusk.webp",// размит залез за менютата
    passed: "duo+dusk",             // „Мисията е изпълнена“: собствена композиция (двамата отблизо на размития залез)
    icon:   "assets/icon-512.png"
  },

  // ---------- Цветове (пастелният залез от постера) ----------
  colors: {
    bg: "#2b1942", plum: "#3a2350", panel: "rgba(52,30,78,.86)", panel2: "#4a2d68", line: "rgba(255,214,236,.24)",
    pink: "#ff8fc4", neon: "#ff3fa4", orange: "#ffb38a", yellow: "#ffd27a", cyan: "#a9c8ff",
    lilac: "#c6a8f0", green: "#a6ecb8", red: "#ff5a7a",
    text: "#fff4ea", muted: "#ead8f0"
  },

  // ---------- Карта: градовете и кой е първи ----------
  cities: ["sofia", "burgas", "gabrovo"],
  defaultCity: "sofia",
  // Категориите на личните места (самите места се пазят само в базата, видими само за двата профила)
  placeCategories: {
    market:  { label: "Супермаркет",     icon: "shop",    color: "#ff8a3d" },
    venue:   { label: "Заведение",       icon: "cafe",    color: "#a0522d" },
    home:    { label: "Дом",             icon: "home",    color: "#7b5cd6" },
    mall:    { label: "Мол",             icon: "mall",    color: "#ff3fa4" },
    work:    { label: "Работа",          icon: "work",    color: "#3a7bd5" },
    special: { label: "Специално място", icon: "special", color: "#e0a800" },
    meet:    { label: "Място за среща",  icon: "meet",    color: "#16a3a3" }
  },

  // ---------- Текстове ----------
  texts: {
    introTap: "Докосни, за да започнеш",
    missionStart: "МИСИЯТА ЗАПОЧВА",
    passedTitle: "МИСИЯТА Е ИЗПЪЛНЕНА",
    passedSub: "ТОЧКИ ЛЮБОВ",
    failedTitle: "МИСИЯТА Е ВЪРНАТА",
    emptyBoss: "Няма активни мисии. Време е да дадеш задача.",
    emptyAgent: "Няма мисии. Наслаждавай се, докато трае."
  },

  // ---------- Точки любов (валутата; вместо „респект“ от 23.12) ----------
  currency: { name: "точки любов", icon: "heart" },
  pointsPerStar: 100,
  onTimeBonus: 50,
  urgentMultiplier: 2,

  // ---------- Категории (влияят на уменията на героя) ----------
  categories: {
    shop:    { label: "Пазар",     icon: "shop", skill: "strength" },
    home:    { label: "Дом",       icon: "home", skill: "handy" },
    romance: { label: "Романтика", icon: "romance", skill: "romance" },
    baby:    { label: "Бебе",      icon: "baby", skill: "dad" },
    pet:     { label: "Чери",      icon: "pet", skill: "patience" },
    food:    { label: "Кухня",     icon: "food", skill: "chef" }
  },
  skills: {
    strength: "Сила", handy: "Майстор", romance: "Романтика",
    dad: "Татко", patience: "Търпение", chef: "Готвач"
  },

  // ---------- Настроението на шефката (множител на точките) ----------
  moods: [
    { id: "happy", icon: "happy", label: "Доволна",          mult: 1 },
    { id: "love",  icon: "love", label: "Влюбена",          mult: 1.2 },
    { id: "tired", icon: "tired", label: "Уморена",          mult: 1.3 },
    { id: "angry", icon: "angry", label: "Опасна зона",      mult: 1.5 },
    { id: "sweet", icon: "sweet", label: "Иска нещо сладко", mult: 1.2 }
  ],

  // ---------- Репликите на шефката ----------
  lines: {
    newMission:  ["Имам работа за теб.", "Слушай внимателно, няма да повтарям.", "Знам, че можеш. Докажи го.", "Това не търпи отлагане.", "Бебето и аз разчитаме на теб."],
    urgent:      ["ВЕДНАГА. Не след малко, сега.", "Часовникът тиктака.", "Спешно е, любов. Наистина."],
    passed:      ["Браво. Знаех си, че ставаш.", "Добра работа. Заслужи си го.", "Това беше впечатляващо.", "Ето защо си моят човек."],
    returned:    ["Не, така не става.", "Опитай пак. По-добре.", "Почти. Почти."],
    idle:        ["Почивката свърши.", "Спокойно е... засега.", "Наблюдавам те."]
  },

  // ---------- Бързи мисии ----------
  quickMissions: [
    { title: "Пазар: мляко, хляб, банани", stars: 1, category: "shop", items: ["Мляко", "Хляб", "Банани"] },
    { title: "Пелени и мокри кърпички", stars: 2, category: "baby", items: ["Пелени", "Мокри кърпички"] },
    { title: "Разходка на Чери", stars: 1, category: "pet" },
    { title: "Вечеря за двама", stars: 3, category: "romance" },
    { title: "Масаж на краката", stars: 2, category: "romance" },
    { title: "Сладолед. Сега.", stars: 2, category: "food", urgent: true },
    { title: "Изхвърли боклука", stars: 1, category: "home" },
    { title: "Сготви нещо вкусно", stars: 3, category: "food" }
  ],

  // ---------- Глави (история) ----------
  chapters: [
    {
      id: "baby-prep", title: "Глава 1: Подготовка за бебето", icon: "baby",
      steps: [
        { title: "Чантата за болницата", stars: 3, category: "baby", items: ["Документи и лична карта", "Нощница и халат", "Пантофи", "Дрехи за бебето", "Пелени за новородено", "Зарядно за телефон"] },
        { title: "Сглоби креватчето", stars: 4, category: "home" },
        { title: "Монтирай столчето в колата", stars: 3, category: "baby" },
        { title: "Пробна разходка с количката", stars: 2, category: "baby" },
        { title: "Изпери бебешките дрехи", stars: 2, category: "home" },
        { title: "Маршрут до болницата (и резервен)", stars: 2, category: "baby" }
      ]
    },
    {
      id: "spoil-boss", title: "Глава 2: Глези шефката", icon: "crown",
      steps: [
        { title: "Закуска в леглото", stars: 3, category: "food" },
        { title: "Цветя без повод", stars: 2, category: "romance" },
        { title: "Филмова вечер: тя избира", stars: 2, category: "romance" },
        { title: "СПА вечер вкъщи", stars: 4, category: "romance" }
      ]
    }
  ],

  // ---------- „ЗАПОЧНА СЕ!“ ----------
  emergency: {
    title: "ЗАПОЧНА СЕ!",
    checklist: ["Вземи чантата за болницата", "Документите и личните карти", "Телефон + зарядно", "Чери при някого", "Ключовете за колата", "Тръгвай. Спокойно. Карай внимателно."],
    smsText: "🚨 ЗАПОЧНА СЕ! Прибирай се веднага! ❤️"
  },

  // ---------- Рангове ----------
  ranks: [
    { min: 0,    name: "Новобранец" },
    { min: 500,  name: "Помощник" },
    { min: 1500, name: "Доверен човек" },
    { min: 3000, name: "Дясна ръка" },
    { min: 6000, name: "Легенда на дома" },
    { min: 12000, name: "Супер татко" }
  ],

  // ---------- Трофеи (условието е в app.js → ACHIEVEMENTS по id) ----------
  achievements: [
    { id: "first",     icon: "first", title: "Първа кръв",        desc: "Първата изпълнена мисия" },
    { id: "ten",       icon: "ten", title: "Десетица",          desc: "10 изпълнени мисии" },
    { id: "fifty",     icon: "fifty", title: "Ветеран",           desc: "50 изпълнени мисии" },
    { id: "ontime5",   icon: "ontime5", title: "Швейцарски часовник", desc: "5 мисии навреме" },
    { id: "urgent3",   icon: "urgent3", title: "Бърза помощ",       desc: "3 спешни мисии" },
    { id: "romance5",  icon: "romance5", title: "Казанова",          desc: "5 романтични мисии" },
    { id: "chapter1",  icon: "chapter1", title: "Готов за бебето",   desc: "Цялата Глава 1" },
    { id: "cherry10",  icon: "cherry10", title: "Любимец на Чери",   desc: "10 разходки на Чери" },
    { id: "angry",     icon: "angry", title: "Укротителят",       desc: "Мисия в „Опасна зона“" },
    { id: "streak3",   icon: "streak3", title: "В серия",           desc: "Мисии 3 поредни дни" }
  ],

  // ---------- Firebase ----------
  firebase: {
    apiKey: "AIzaSyDKcIv8WpVjLBK_xd3M-p4YId45SU--3lM",
    authDomain: "gta-umnikovi.firebaseapp.com",
    projectId: "gta-umnikovi",
    storageBucket: "gta-umnikovi.firebasestorage.app",
    messagingSenderId: "389468290430",
    appId: "1:389468290430:web:a2f460d2adea2d17ffc72f"
  },
  // UID на двата акаунта (Firebase → Authentication → Users → User UID).
  // Същите трябва да са и във firestore.rules. По UID, за да не стоят имейли в публичния код.
  accounts: {
    boss:  "wXFhNaURTshiVff3lQPB4XdJxaI2",
    agent: "tdEFQqXNgKPQtyybvLlr5UQFtn22"
  }
};
