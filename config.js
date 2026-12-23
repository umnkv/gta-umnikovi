// =====================================================================
//  GTA Umnikovi – настройки. Всичко, което се сменя без да се пипа кодът:
//  имена, текстове, картинки, цветове, рангове, точки, Firebase.
//  Картинките са в папка assets/. Смени файла или пътя тук.
// =====================================================================
window.APP_CONFIG = {
  appName: "GTA Umnikovi",
  shortName: "Umnikovi",
  tagline: "Шефката дава мисиите",

  // Двете роли. "boss" дава мисиите, "agent" ги изпълнява.
  roles: {
    boss:  { name: "Шефката", avatar: "assets/boss.svg" },
    agent: { name: "Радион",  avatar: "assets/agent.svg" }
  },
  pet: { name: "Чери", image: "assets/pet.svg" },

  // Картинки (PNG, JPG, SVG или WEBP). Смени пътя, ако сложиш нов файл.
  images: {
    logo:   "assets/logo.svg",      // заглавие на началния екран
    poster: "assets/poster.svg",    // фон на интрото (вертикален, 9:16 или 4:5)
    passed: "assets/passed.svg",    // фон на "Мисията е изпълнена"
    icon:   "assets/icon-512.png"   // иконка (сменя се и в manifest.webmanifest)
  },

  // Цветове на темата.
  colors: {
    bg: "#0b0614", panel: "#160b29", line: "#2d1a4d",
    pink: "#ff2e88", orange: "#ff8a3d", yellow: "#ffd23f", cyan: "#00e5ff",
    text: "#f6ecff", muted: "#b49ccf"
  },

  // Текстове на екраните.
  texts: {
    introTap: "Докосни, за да започнеш",
    passedTitle: "МИСИЯТА Е ИЗПЪЛНЕНА",
    passedSub: "РЕСПЕКТ",
    failedTitle: "МИСИЯТА Е ВЪРНАТА",
    newMission: "Нова мисия",
    emptyBoss: "Няма активни мисии. Време е да дадеш задача.",
    emptyAgent: "Няма мисии. Наслаждавай се, докато трае.",
    rewardsTitle: "Магазин за награди",
    statsTitle: "Досие"
  },

  // Точки: звезди × pointsPerStar, + бонус, ако е изпълнена преди срока.
  pointsPerStar: 100,
  onTimeBonus: 50,

  // Рангове по общо спечелени точки.
  ranks: [
    { min: 0,    name: "Новобранец" },
    { min: 500,  name: "Помощник" },
    { min: 1500, name: "Доверен човек" },
    { min: 3000, name: "Дясна ръка" },
    { min: 6000, name: "Легенда на дома" }
  ],

  // Готови идеи за бързи мисии (шефката ги избира с едно докосване).
  quickMissions: [
    { title: "Пазар: мляко, хляб, банани", stars: 1 },
    { title: "Пелени и мокри кърпички", stars: 2 },
    { title: "Разходка на Чери", stars: 1 },
    { title: "Вечеря за двама", stars: 3 },
    { title: "Масаж на краката", stars: 2 },
    { title: "Сглоби бебешкото креватче", stars: 4 }
  ],

  // Firebase: постави тук блока firebaseConfig от конзолата на Firebase.
  // Докато е null, приложението работи само на едно устройство (демо режим).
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
