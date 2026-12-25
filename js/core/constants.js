// Core app constants, categories, medical scales & defaults
export const STORAGE_KEY = 'artorias_local_state_v12';
export const SNAPSHOTS_KEY = 'artorias_local_snapshots_v12';
export const THEME_KEY = 'artorias_theme_v12';
export const LEGACY_STORAGE_KEY = 'artorias_local_state_v1';
export const LEGACY_SNAPSHOTS_KEYS = ['artorias_local_snapshots_v1', 'artorias_snapshots_v1'];
export const LEGACY_THEME_KEY = 'artorias_theme_v1';
export const SCHEMA_VERSION = 6;
export const DASH_KEY = 'artorias_dash_layout_v12';

export const DASH_DEFAULT = [
  { id: 'diuresis', size: '1x1', enabled: true },
  { id: 'water',    size: '1x1', enabled: true },
  { id: 'food',     size: '2x1', enabled: true },
  { id: 'stool',    size: '1x1', enabled: true },
  { id: 'weight',   size: '1x1', enabled: true },
  { id: 'mood',     size: '1x1', enabled: true },
  { id: 'spo2',     size: '1x1', enabled: true },
  { id: 'temp',     size: '1x1', enabled: true },
  { id: 'bp',       size: '1x1', enabled: true }
];

export const CATEGORIES = [
  { id: 'food',     color: '#7da632', bgSoft: 'rgba(197,216,130,0.28)', borderSoft: 'rgba(125,166,50,0.45)', minRank: 1 },
  { id: 'water',    color: '#0ea5e9', bgSoft: 'rgba(14,165,233,0.14)',  borderSoft: 'rgba(14,165,233,0.35)', minRank: 1 },
  { id: 'diuresis', color: '#6d67b8', bgSoft: 'rgba(168,164,216,0.22)', borderSoft: 'rgba(109,103,184,0.45)', minRank: 5 },
  { id: 'temp',     color: '#d97706', bgSoft: 'rgba(217,119,6,0.16)',   borderSoft: 'rgba(217,119,6,0.40)',  minRank: 1 },
  { id: 'bp',       color: '#ef4444', bgSoft: 'rgba(239,68,68,0.14)',   borderSoft: 'rgba(239,68,68,0.35)',  minRank: 1 },
  { id: 'spo2',     color: '#06b6d4', bgSoft: 'rgba(6,182,212,0.16)',   borderSoft: 'rgba(6,182,212,0.42)',  minRank: 1 },
  { id: 'stool',    color: '#b45309', bgSoft: 'rgba(180,83,9,0.15)',    borderSoft: 'rgba(180,83,9,0.42)',   minRank: 1 },
  { id: 'weight',   color: '#14b8a6', bgSoft: 'rgba(20,184,166,0.16)',  borderSoft: 'rgba(20,184,166,0.42)', minRank: 1 },
  { id: 'mood',     color: '#a8a4d8', bgSoft: 'rgba(168,164,216,0.24)', borderSoft: 'rgba(168,164,216,0.50)', minRank: 1 },
];
export const CAT_MAP = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));

export const VERSIONS = [
  {
    id: 'v0.1.0', rank: 1, date: '2026-12-22',
    titleUk: 'Фундамент календаря', titleEn: 'Calendar Foundation',
    descUk: 'Календар (День/Тиждень/Місяць/Рік), 5 базових крапок, фільтр категорій, просте зведення дня та базовий Read-Only.',
    descEn: '4-view calendar, 5 basic dots, category filter, simple day summary, and basic Read-Only preview.'
  },
  {
    id: 'v0.2.0', rank: 2, date: '2026-12-22',
    titleUk: 'Таймлайн і Quick Add', titleEn: 'Timeline & Quick Add',
    descUk: 'Хронологічний таймлайн дня, Quick Add Bottom Sheet (правило 3 секунд), розумні крапки, накладання фільтрів, знімки та JSON бекап.',
    descEn: 'Chronological day timeline, Quick Add Bottom Sheet, smart dots, filter overlay counts, snapshots & JSON backup.'
  },
  {
    id: 'v0.3.0', rank: 3, date: '2026-12-22',
    titleUk: 'Їжа (КБЖВ + API) та Гідратація', titleEn: 'Food (Macros + API) & Hydration',
    descUk: '100+ локальних страв + Open Food Facts API, штрих-код, швидкі порції, «Повторити вчорашнє», власні рецепти, коефіцієнти напоїв і кофеїн.',
    descEn: '100+ local dishes + Open Food Facts API, barcode lookup, quick portions, Repeat Yesterday, custom recipes, hydration factors & caffeine.'
  },
  {
    id: 'v1.0.0', rank: 4, date: '2026-12-22',
    titleUk: 'Повний MVP: Медицина, 2D-Настрій, Аналітика', titleEn: 'Full MVP: Medical, 2D Mood & Analytics',
    descUk: 'Графік температури з маркерами ліків, тиск за ВООЗ/ESC (ранок/вечір), 2D-матриця настрою, режим «Я захворів», сценарний шаринг, аналітика і PDF/CSV.',
    descEn: 'Temperature curve + med markers, WHO/ESC BP zones & AM/PM averages, 2D Mood matrix, Sick Mode, scenario sharing, analytics & PDF/CSV.'
  },
  {
    id: 'v1.1.0', rank: 5, date: '2026-12-22',
    titleUk: 'Діурез, Підсумок дня та виправлення багів', titleEn: 'Diuresis, End-of-Day Summary & Bug Fixes',
    descUk: 'Трекінг діурезу (обʼєм, колір, водний баланс), підсумок дня (середня температура, середній тиск, сумарна рідина та діурез), аналітика і виправлення модальних вікон.',
    descEn: 'Diuresis tracking (volume, color, fluid balance), End-of-Day summary (avg temp, avg BP, total fluids & diuresis), analytics & modal interaction fixes.'
  },
  {
    id: 'v1.2.0', rank: 6, date: '2026-12-25',
    titleUk: 'Editorial Pill UI (v1.2)', titleEn: 'Editorial Pill UI (v1.2)',
    descUk: 'Скульптурні картки (Charcoal / Matcha / Lavender), круговий календар, капсульна аналітика зі штрихуванням та плаваючий темний док навігації.',
    descEn: 'Sculptural Charcoal/Matcha/Lavender cards, circular pill calendar, diagonal-hatched capsule analytics, and floating dark navigation dock.'
  }
];

export const VALID_CAT_IDS = new Set(CATEGORIES.map(c => c.id));
export const VALID_VER_IDS = new Set(VERSIONS.map(v => v.id));
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^\d{2}:\d{2}$/;

export const DRINK_TYPES = [
  { id: 'water',  factor: 1.00, cafPer100: 0,  kcalPer100: 0,  uk: 'Вода',         en: 'Water' },
  { id: 'tea',    factor: 0.95, cafPer100: 15, kcalPer100: 0,  uk: 'Чай / Трави',  en: 'Tea / Herbal' },
  { id: 'coffee', factor: 0.80, cafPer100: 40, kcalPer100: 2,  uk: 'Кава',         en: 'Coffee' },
  { id: 'latte',  factor: 0.80, cafPer100: 26, kcalPer100: 55, uk: 'Латте / Капучино', en: 'Latte / Cappuccino' },
  { id: 'juice',  factor: 0.85, cafPer100: 0,  kcalPer100: 45, uk: 'Сік / Морс',   en: 'Juice' },
  { id: 'soda',   factor: 0.75, cafPer100: 10, kcalPer100: 42, uk: 'Солодкий напій', en: 'Sweet Drink' }
];

export const DIURESIS_COLORS = [
  { id: 'clear',  swatch: '#bae6fd', alert: false, uk: 'Прозора',        en: 'Clear' },
  { id: 'pale',   swatch: '#fef08a', alert: false, uk: 'Світло-жовта',   en: 'Pale yellow' },
  { id: 'yellow', swatch: '#facc15', alert: false, uk: 'Жовта',          en: 'Yellow' },
  { id: 'dark',   swatch: '#d97706', alert: true,  uk: 'Темна',          en: 'Dark amber' },
  { id: 'cloudy', swatch: '#a8a29e', alert: true,  uk: 'Каламутна',      en: 'Cloudy' }
];

export const DIURESIS_TAGS = [
  { id: 'nocturia',   uk: 'Нічний (ніктурія)', en: 'Nighttime' },
  { id: 'diuretic',   uk: 'Після діуретика',   en: 'After diuretic' },
  { id: 'discomfort', uk: 'Дискомфорт',        en: 'Discomfort' }
];

export const MEAL_SLOTS = [
  { id: 'breakfast', uk: 'Сніданок', en: 'Breakfast' },
  { id: 'lunch',     uk: 'Обід',     en: 'Lunch' },
  { id: 'dinner',    uk: 'Вечеря',   en: 'Dinner' },
  { id: 'snack',     uk: 'Перекус',  en: 'Snack' }
];

export const TEMP_METHODS = [
  { id: 'axillary', uk: 'Під пахвою',    en: 'Underarm' },
  { id: 'infrared', uk: 'Інфрачервоний', en: 'Infrared' },
  { id: 'oral',     uk: 'Орально',       en: 'Oral' }
];

export const TEMP_SYMPTOMS = [
  { id: 'chills',   uk: 'Озноб',          en: 'Chills' },
  { id: 'throat',   uk: 'Біль у горлі',   en: 'Sore throat' },
  { id: 'headache', uk: 'Головний біль',  en: 'Headache' },
  { id: 'weakness', uk: 'Слабкість',      en: 'Fatigue' },
  { id: 'cough',    uk: 'Кашель',         en: 'Cough' },
  { id: 'nasal',    uk: 'Нежить',         en: 'Congestion' }
];

export const BP_CONTEXTS = [
  { id: 'rest',     uk: 'У спокої',       en: 'At rest' },
  { id: 'coffee',   uk: 'Після кави',     en: 'After coffee' },
  { id: 'exercise', uk: 'Після спорту',   en: 'After workout' },
  { id: 'stress',   uk: 'Стрес',          en: 'Stress' },
  { id: 'left',     uk: 'Ліва рука',      en: 'Left arm' },
  { id: 'right',    uk: 'Права рука',     en: 'Right arm' }
];

export const SPO2_CONTEXTS = [
  { id: 'rest',     uk: 'У спокої',           en: 'At rest' },
  { id: 'activity', uk: 'Після навантаження', en: 'Post-activity' },
  { id: 'sleep',    uk: 'Після сну',          en: 'After sleep' },
  { id: 'oxygen',   uk: 'Киснева підтримка',  en: 'Supplemental O₂' }
];

export const BRISTOL_TYPES = [
  { type: 1, color: '#ef4444', alert: true,  uk: 'Окремі тверді грудочки',   en: 'Separate hard lumps',         zoneUk: 'Сильний закреп',  zoneEn: 'Severe constipation', icon: '● ● ●' },
  { type: 2, color: '#f59e0b', alert: true,  uk: 'Грудкувата, тверда',       en: 'Lumpy & sausage-like',        zoneUk: 'Закреп',          zoneEn: 'Constipation',        icon: '●●●' },
  { type: 3, color: '#10b981', alert: false, uk: 'Із тріщинами на поверхні', en: 'Sausage with cracks',         zoneUk: 'Норма',           zoneEn: 'Normal',              icon: '▬ ▬' },
  { type: 4, color: '#059669', alert: false, uk: 'Гладка і мʼяка (ідеал)',   en: 'Smooth & soft (ideal)',       zoneUk: 'Ідеальна норма',  zoneEn: 'Ideal normal',        icon: '━━━' },
  { type: 5, color: '#f59e0b', alert: false, uk: 'Мʼякі шматочки з краями',  en: 'Soft blobs with clear edges', zoneUk: 'Мало клітковини', zoneEn: 'Low fiber',           icon: '◉ ◉' },
  { type: 6, color: '#f97316', alert: true,  uk: 'Кашоподібна, пухка',       en: 'Mushy / fluffy pieces',       zoneUk: 'Легка діарея',    zoneEn: 'Mild diarrhea',       icon: '≋ ≋' },
  { type: 7, color: '#dc2626', alert: true,  uk: 'Рідка, водяниста',         en: 'Watery / entirely liquid',    zoneUk: 'Діарея',          zoneEn: 'Diarrhea',            icon: '〰〰' }
];

export const STOOL_AMOUNTS = [
  { id: 'small',  uk: 'Мало',     en: 'Small' },
  { id: 'medium', uk: 'Середньо', en: 'Medium' },
  { id: 'large',  uk: 'Багато',   en: 'Large' }
];

export const STOOL_TAGS = [
  { id: 'urgency',   uk: 'Терміново',         en: 'Urgency' },
  { id: 'straining', uk: 'Натужування',       en: 'Straining' },
  { id: 'pain',      uk: 'Дискомфорт / біль', en: 'Pain / discomfort' },
  { id: 'mucus',     uk: 'Слиз',              en: 'Mucus' },
  { id: 'blood',     uk: 'Домішки крові',     en: 'Blood traces' }
];

export const WEIGHT_MIN_KG = 1;
export const WEIGHT_MAX_KG = 635;

export const WEIGHT_CONTEXTS = [
  { id: 'fasting',     uk: 'Натще (вранці)',   en: 'Fasting (morning)' },
  { id: 'afterMeal',   uk: 'Після їжі',        en: 'After meal' },
  { id: 'postWorkout', uk: 'Після тренування', en: 'Post-workout' },
  { id: 'evening',     uk: 'Ввечері',          en: 'Evening' }
];

export const MOOD_TRIGGERS = [
  { id: 'sleep',   uk: 'Сон',         en: 'Sleep' },
  { id: 'work',    uk: 'Робота',      en: 'Work' },
  { id: 'family',  uk: 'Сімʼя',       en: 'Family' },
  { id: 'weather', uk: 'Погода',      en: 'Weather' },
  { id: 'sport',   uk: 'Спорт',       en: 'Sport' },
  { id: 'health',  uk: 'Самопочуття', en: 'Health' },
  { id: 'coffee',  uk: 'Кава',        en: 'Coffee' },
  { id: 'rest',    uk: 'Відпочинок',  en: 'Rest' }
];

export const ANTIPYRETICS = [
  { nameUk: 'Ібупрофен',   nameEn: 'Ibuprofen',   dose: '400 мг' },
  { nameUk: 'Парацетамол', nameEn: 'Paracetamol', dose: '500 мг' },
  { nameUk: 'Німесил',     nameEn: 'Nimesulide',  dose: '100 мг' }
];
