// Core app constants, categories, medical scales & defaults
export const STORAGE_KEY = 'artorias_local_state_v12';
export const SNAPSHOTS_KEY = 'artorias_local_snapshots_v12';
export const THEME_KEY = 'artorias_theme_v12';
export const LEGACY_STORAGE_KEY = 'artorias_local_state_v1';
export const LEGACY_STORAGE_KEYS = ['artorias_local_state_v1', 'vital_local_state_v12', 'vital_local_state_v1'];
export const LEGACY_SNAPSHOTS_KEYS = ['artorias_local_snapshots_v1', 'artorias_snapshots_v1', 'vital_local_snapshots_v12', 'vital_local_snapshots_v1', 'vital_snapshots_v1'];
export const LEGACY_THEME_KEY = 'artorias_theme_v1';
export const LEGACY_THEME_KEYS = ['artorias_theme_v1', 'vital_theme_v12', 'vital_theme_v1'];
export const SCHEMA_VERSION = 7;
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
  },
  {
    id: 'v1.3.0', rank: 7, date: '2026-12-31',
    titleUk: 'Швидке логування, Mobile UI та Офлайн (v1.3)', titleEn: 'Smart Defaults, Mobile Fit & Offline Status (v1.3)',
    descUk: 'Кешування налаштувань форм і швидкий повтор останнього запису, оптимізація карток над доком на малих екранах та живий індикатор офлайн-статусу.',
    descEn: 'Cached per-category form defaults with one-tap repeat, refined mobile hierarchy preventing dock overlap, and live offline/online status indicators.'
  }
];

export function createDefaultFormPrefs() {
  return {
    waterDrink: 'water',
    waterLogKcal: false,
    diuresisColor: 'clear_yellow',
    tempMethod: 'axillary',
    tempMedName: 'Ібупрофен',
    tempMedDose: '400 мг',
    bpArm: 'left',
    spo2State: 'rest',
    weightState: 'fasting',
    stoolColor: 'brown'
  };
}

export const VALID_CAT_IDS = new Set(CATEGORIES.map(c => c.id));
export const VALID_VER_IDS = new Set(VERSIONS.map(v => v.id));
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^\d{2}:\d{2}$/;

export const DRINK_TYPES = [
  { id: 'water',  factor: 1.00, cafPer100: 0,  kcalPer100: 0,  uk: 'Вода',           en: 'Water',       topHex: '#38bdf8', botHex: '#0284c7', waveHex: '#7dd3fc' },
  { id: 'tea',    factor: 0.95, cafPer100: 15, kcalPer100: 0,  uk: 'Чай',            en: 'Tea',         topHex: '#c5d882', botHex: '#84a93c', waveHex: '#ecfccb' },
  { id: 'coffee', factor: 0.80, cafPer100: 40, kcalPer100: 2,  uk: 'Кава',           en: 'Coffee',      topHex: '#a16207', botHex: '#713f12', waveHex: '#d97706' },
  { id: 'milk',   factor: 1.00, cafPer100: 0,  kcalPer100: 60, uk: 'Молоко',         en: 'Milk',        topHex: '#e2e8f0', botHex: '#94a3b8', waveHex: '#f8fafc' },
  { id: 'juice',  factor: 0.85, cafPer100: 0,  kcalPer100: 45, uk: 'Сік / Морс',     en: 'Juice',       topHex: '#fbbf24', botHex: '#d97706', waveHex: '#fef08a' },
  { id: 'soda',   factor: 0.75, cafPer100: 10, kcalPer100: 42, uk: 'Солодкий напій', en: 'Sweet Drink', topHex: '#9c97d1', botHex: '#6d67b8', waveHex: '#e0defa' }
];

export const DIURESIS_COLORS = [
  { id: 'white',        swatch: '#f8fafc', botHex: '#cbd5e1', waveHex: '#ffffff', alert: false, uk: 'Білий',           en: 'White' },
  { id: 'pale',         swatch: '#fef9c3', botHex: '#fde047', waveHex: '#fefce8', alert: false, uk: 'Блідий',          en: 'Pale' },
  { id: 'clear_yellow', swatch: '#fef08a', botHex: '#ca8a04', waveHex: '#fef9c3', alert: false, uk: 'Прозоро-Жовтий',  en: 'Clear Yellow' },
  { id: 'dark_yellow',  swatch: '#eab308', botHex: '#a16207', waveHex: '#fde047', alert: false, uk: 'Темно-Жовтий',    en: 'Dark Yellow' },
  { id: 'amber',        swatch: '#d97706', botHex: '#92400e', waveHex: '#fbbf24', alert: true,  uk: 'Бурштиновий',     en: 'Amber' },
  { id: 'orange',       swatch: '#f97316', botHex: '#c2410c', waveHex: '#fdba74', alert: true,  uk: 'Оранжевий',       en: 'Orange' },
  { id: 'light_red',    swatch: '#f87171', botHex: '#b91c1c', waveHex: '#fecaca', alert: true,  uk: 'Світло-Червоний', en: 'Light Red' },
  { id: 'dark_red',     swatch: '#b91c1c', botHex: '#7f1d1d', waveHex: '#fca5a5', alert: true,  uk: 'Темно-Червоний',  en: 'Dark Red' }
];
export const LEGACY_DIURESIS_MAP = { clear: 'white', yellow: 'dark_yellow', dark: 'amber', cloudy: 'amber' };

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
  { type: 1, color: '#f97316', alert: true,  uk: 'Окремі тверді грудочки',   en: 'Separate hard lumps',         zoneUk: 'Сильний закреп',  zoneEn: 'Severe constipation', icon: '● ● ●',
    hintUk: 'Окремі тверді грудочки', hintEn: 'Separate hard lumps', moodUk: 'Закреп — пийте воду', moodEn: 'Constipated — hydrate',
    pillBg: 'rgba(249,115,22,0.16)', pillBorder: 'rgba(249,115,22,0.42)', pillColor: '#f97316',
    btnBg: 'rgba(249,115,22,0.22)', btnBorder: '#f97316', btnColor: '#ffedd5', idleBorder: 'rgba(249,115,22,0.45)', idleColor: '#fb923c' },
  { type: 2, color: '#f59e0b', alert: true,  uk: 'Грудкувата, тверда',       en: 'Lumpy & sausage-like',        zoneUk: 'Закреп',          zoneEn: 'Constipation',        icon: '●●●',
    hintUk: 'Твердий, горбистий', hintEn: 'Hard & lumpy', moodUk: 'Сухуватий', moodEn: 'Dry / firm',
    pillBg: 'rgba(245,158,11,0.16)', pillBorder: 'rgba(245,158,11,0.42)', pillColor: '#f59e0b',
    btnBg: 'rgba(245,158,11,0.22)', btnBorder: '#f59e0b', btnColor: '#fef3c7', idleBorder: 'rgba(245,158,11,0.45)', idleColor: '#fbbf24' },
  { type: 3, color: '#a3e635', alert: false, uk: 'Із тріщинами на поверхні', en: 'Sausage with cracks',         zoneUk: 'Норма',           zoneEn: 'Normal',              icon: '▬ ▬',
    hintUk: 'Оформлений з тріщинами', hintEn: 'Sausage with cracks', moodUk: 'Добра норма', moodEn: 'Good normal',
    pillBg: 'rgba(163,230,53,0.15)', pillBorder: 'rgba(163,230,53,0.38)', pillColor: '#84cc16',
    btnBg: 'rgba(163,230,53,0.22)', btnBorder: '#a3e635', btnColor: '#f7fee7', idleBorder: 'rgba(163,230,53,0.45)', idleColor: '#84cc16' },
  { type: 4, color: '#22c55e', alert: false, uk: 'Гладка і мʼяка (ідеал)',   en: 'Smooth & soft (ideal)',       zoneUk: 'Ідеальна норма',  zoneEn: 'Ideal normal',        icon: '━━━',
    hintUk: 'Мʼякий, гладкий', hintEn: 'Smooth & soft', moodUk: 'Ідеальна норма', moodEn: 'Ideal normal',
    pillBg: 'rgba(34,197,94,0.16)', pillBorder: 'rgba(34,197,94,0.40)', pillColor: '#22c55e',
    btnBg: 'rgba(34,197,94,0.22)', btnBorder: '#22c55e', btnColor: '#dcfce7', idleBorder: 'rgba(34,197,94,0.45)', idleColor: '#4ade80' },
  { type: 5, color: '#eab308', alert: false, uk: 'Мʼякі шматочки з краями',  en: 'Soft blobs with clear edges', zoneUk: 'Мало клітковини', zoneEn: 'Low fiber',           icon: '◉ ◉',
    hintUk: 'Мʼякі шматочки', hintEn: 'Soft blobs', moodUk: 'Норма (мʼякий)', moodEn: 'Normal (soft)',
    pillBg: 'rgba(234,179,8,0.16)', pillBorder: 'rgba(234,179,8,0.40)', pillColor: '#eab308',
    btnBg: 'rgba(234,179,8,0.22)', btnBorder: '#eab308', btnColor: '#fef9c3', idleBorder: 'rgba(234,179,8,0.45)', idleColor: '#ca8a04' },
  { type: 6, color: '#fb923c', alert: true,  uk: 'Кашоподібна, пухка',       en: 'Mushy / fluffy pieces',       zoneUk: 'Легка діарея',    zoneEn: 'Mild diarrhea',       icon: '≋ ≋',
    hintUk: 'Пухкі шматочки', hintEn: 'Mushy / fluffy pieces', moodUk: 'Розмʼякшений', moodEn: 'Loose / mushy',
    pillBg: 'rgba(251,146,60,0.16)', pillBorder: 'rgba(251,146,60,0.42)', pillColor: '#fb923c',
    btnBg: 'rgba(251,146,60,0.22)', btnBorder: '#fb923c', btnColor: '#ffedd5', idleBorder: 'rgba(251,146,60,0.45)', idleColor: '#ea580c' },
  { type: 7, color: '#ef4444', alert: true,  uk: 'Рідка, водяниста',         en: 'Watery / entirely liquid',    zoneUk: 'Діарея',          zoneEn: 'Diarrhea',            icon: '〰〰',
    hintUk: 'Водянистий, без форми', hintEn: 'Watery, no solid pieces', moodUk: 'Потрібна гідратація', moodEn: 'Needs hydration',
    pillBg: 'rgba(239,68,68,0.16)', pillBorder: 'rgba(239,68,68,0.42)', pillColor: '#ef4444',
    btnBg: 'rgba(239,68,68,0.22)', btnBorder: '#ef4444', btnColor: '#fee2e2', idleBorder: 'rgba(239,68,68,0.45)', idleColor: '#ef4444' }
];

export const STOOL_AMOUNTS = [
  { id: 'small',  uk: 'Мало',     en: 'Small' },
  { id: 'medium', uk: 'Середньо', en: 'Medium' },
  { id: 'large',  uk: 'Багато',   en: 'Large' }
];

export const STOOL_COLORS = [
  { id: 'brown', swatch: '#8b5a2b', wave: '#a16b38', alert: false, uk: 'Коричневий', en: 'Brown' },
  { id: 'dark',  swatch: '#3f2310', wave: '#54321a', alert: false, uk: 'Темний',     en: 'Dark' },
  { id: 'light', swatch: '#ca8a04', wave: '#eab308', alert: false, uk: 'Світлий',    en: 'Light' },
  { id: 'green', swatch: '#15803d', wave: '#22c55e', alert: false, uk: 'Зелений',    en: 'Green' },
  { id: 'red',   swatch: '#b91c1c', wave: '#ef4444', alert: true,  uk: 'Червоний',   en: 'Red' }
];

export const STOOL_TAGS = [
  { id: 'urgency',    uk: 'Терміново',   en: 'Urgency' },
  { id: 'straining',  uk: 'Натужування', en: 'Straining' },
  { id: 'discomfort', uk: 'Дискомфорт',  en: 'Discomfort' },
  { id: 'pain',       uk: 'Біль',        en: 'Pain' },
  { id: 'mucus',      uk: 'Слиз',        en: 'Mucus' }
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
  { id: 'walk',    uk: 'Прогулянка',  en: 'Walk' },
  { id: 'sport',   uk: 'Спорт',       en: 'Sport' },
  { id: 'social',  uk: 'Спілкування', en: 'Social' },
  { id: 'stress',  uk: 'Стрес',       en: 'Stress' },
  { id: 'family',  uk: 'Сімʼя',       en: 'Family' },
  { id: 'weather', uk: 'Погода',      en: 'Weather' },
  { id: 'health',  uk: 'Самопочуття', en: 'Health' },
  { id: 'coffee',  uk: 'Кава',        en: 'Coffee' },
  { id: 'rest',    uk: 'Відпочинок',  en: 'Rest' }
];

export const MOOD_V2_THEMES = {
  1: { color: '#ef4444', pillBg: 'rgba(239,68,68,0.16)', pillBorder: 'rgba(239,68,68,0.42)', pillText: '#fecaca', btnUk: 'Важко',  btnEn: 'Rough',  uk: 'Пригнічений', en: 'Low',      subUk: 'Потрібен відпочинок', subEn: 'Needs rest',        pleasant: 1.5, sparkles: false },
  2: { color: '#38bdf8', pillBg: 'rgba(56,189,248,0.14)', pillBorder: 'rgba(56,189,248,0.38)', pillText: '#bae6fd', btnUk: 'Втома',  btnEn: 'Tired',  uk: 'Втома',       en: 'Tired',    subUk: 'Низький ресурс',      subEn: 'Low battery',       pleasant: 3.5, sparkles: false },
  3: { color: '#9c97d1', pillBg: 'rgba(156,151,209,0.16)', pillBorder: 'rgba(156,151,209,0.40)', pillText: '#e0e7ff', btnUk: 'Спокій', btnEn: 'Calm',   uk: 'Спокій',      en: 'Calm',     subUk: 'Рівний стан',         subEn: 'Steady & balanced', pleasant: 5.5, sparkles: false },
  4: { color: '#b8cc72', pillBg: 'rgba(184,204,114,0.16)', pillBorder: 'rgba(184,204,114,0.38)', pillText: '#d9f99d', btnUk: 'Добре',  btnEn: 'Good',   uk: 'Добре',       en: 'Good',     subUk: 'Легкість і фокус',    subEn: 'Light & focused',   pleasant: 7.8, sparkles: true },
  5: { color: '#fbbf24', pillBg: 'rgba(251,191,36,0.16)', pillBorder: 'rgba(251,191,36,0.40)', pillText: '#fde68a', btnUk: 'Супер',  btnEn: 'Great',  uk: 'Чудово',      en: 'Great',    subUk: 'Максимум енергії',    subEn: 'Peak energy',       pleasant: 9.5, sparkles: true }
};
export const MOOD_ENERGY_MAP = { low: 2.5, medium: 5.5, high: 8.5 };

export const ANTIPYRETICS = [
  { nameUk: 'Ібупрофен',   nameEn: 'Ibuprofen',   dose: '400 мг' },
  { nameUk: 'Парацетамол', nameEn: 'Paracetamol', dose: '500 мг' },
  { nameUk: 'Німесил',     nameEn: 'Nimesulide',  dose: '100 мг' }
];

const DEFAULT_MOOD_TRIGGER_IDS = ['sleep', 'work', 'walk', 'sport', 'social', 'stress'];

export function createDefaultEntrySettings() {
  return {
    water: {
      goalMl: 250,
      presets: [50, 150, 250],
      drinks: DRINK_TYPES.map(d => ({ ...d }))
    },
    diuresis: {
      goalMl: 250,
      presets: [50, 150, 250]
    },
    food: {
      kcalPresets: [0, 200, 450, 750, 1150],
      plateLimit: 1000
    },
    stool: {
      colors: STOOL_COLORS.map(c => c.id),
      tags: STOOL_TAGS.map(t => ({ ...t })),
      tagsCustomized: false
    },
    temp: {
      presets: [36.6, 37.5, 38.5],
      symptoms: TEMP_SYMPTOMS.map(s => ({ ...s })),
      antipyretics: ANTIPYRETICS.map(a => ({ ...a }))
    },
    bp: {
      presets: [
        { s: 100, d: 65, p: 66 },
        { s: 120, d: 80, p: 72 },
        { s: 145, d: 95, p: 84 }
      ]
    },
    weight: {
      presets: []
    },
    spo2: {
      presets: [92, 96, 98]
    },
    mood: {
      triggers: DEFAULT_MOOD_TRIGGER_IDS
        .map(id => MOOD_TRIGGERS.find(t => t.id === id))
        .filter(Boolean)
        .map(t => ({ ...t }))
    }
  };
}
