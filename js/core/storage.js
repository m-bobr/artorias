// LocalStorage persistence, migrations, sanitization, theme & snapshots
import {
  STORAGE_KEY, SNAPSHOTS_KEY, THEME_KEY,
  LEGACY_STORAGE_KEY, LEGACY_STORAGE_KEYS, LEGACY_SNAPSHOTS_KEYS, LEGACY_THEME_KEY, LEGACY_THEME_KEYS,
  SCHEMA_VERSION,
  VALID_CAT_IDS, VALID_VER_IDS, DATE_RE, TIME_RE,
  DIURESIS_COLORS, LEGACY_DIURESIS_MAP, STOOL_COLORS, MEAL_SLOTS, TEMP_METHODS,
  WEIGHT_MIN_KG, WEIGHT_MAX_KG, createDefaultEntrySettings, createDefaultFormPrefs
} from './constants.js';
import { todayStr, addDays, uid, safeStr, clampNum } from './clinical.js';

// One-time migration of data saved under the former app name (VITAL) to Artorias keys
try {
  Object.keys(localStorage).filter(k => k.startsWith('vital_')).forEach(k => {
    const nk = 'artorias_' + k.slice(6);
    if (localStorage.getItem(nk) === null) localStorage.setItem(nk, localStorage.getItem(k));
  });
} catch (e) {}

// Migrate legacy theme preference (v1/VITAL -> v12) if target key is absent
try {
  if (!localStorage.getItem(THEME_KEY)) {
    for (const legacyThemeKey of LEGACY_THEME_KEYS) {
      const legacyTheme = localStorage.getItem(legacyThemeKey);
      if (legacyTheme === 'dark' || legacyTheme === 'light' || legacyTheme === 'auto') {
        localStorage.setItem(THEME_KEY, legacyTheme);
        break;
      }
    }
  }
} catch (_) {}

function getSavedTheme() {
  try { return localStorage.getItem(THEME_KEY) || 'auto'; } catch (_) { return 'auto'; }
}

export function isDarkActive() {
  const t = getSavedTheme();
  if (t === 'dark') return true;
  if (t === 'light') return false;
  return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}
export function applyTheme(mode) {
  const root = document.documentElement;
  if (mode === 'dark' || mode === 'light') root.setAttribute('data-theme', mode);
  else root.removeAttribute('data-theme');
  try { localStorage.setItem(THEME_KEY, mode); } catch (_) {}
}
applyTheme(getSavedTheme());

export function createDemoEntries() {
  const td = todayStr();
  const d1 = addDays(td, -1);
  const d2 = addDays(td, -2);
  const d3 = addDays(td, -3);
  const d4 = addDays(td, -4);
  const d5 = addDays(td, -5);
  const d7 = addDays(td, -7);
  const d9 = addDays(td, -9);

  return [
    // Today (rich full day)
    { id: uid(), date: td, time: '07:50', category: 'diuresis', ml: 320, diuresisColor: 'pale', diuresisTags: [], note: 'Ранковий' },
    { id: uid(), date: td, time: '08:05', category: 'weight', weightKg: 72.0, weightContext: ['fasting'], note: '' },
    { id: uid(), date: td, time: '08:10', category: 'water', ml: 250, effectiveMl: 250, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' },
    { id: uid(), date: td, time: '08:15', category: 'stool', bristol: 4, stoolAmount: 'medium', stoolTags: [], note: '' },
    { id: uid(), date: td, time: '08:25', category: 'bp', sys: 118, dia: 76, pulse: 66, bpContext: ['rest', 'left'], bpMedTaken: false, note: '' },
    { id: uid(), date: td, time: '08:30', category: 'spo2', spo2: 98, pulse: 67, spo2Context: ['rest'], note: '' },
    { id: uid(), date: td, time: '08:40', category: 'food', foodName: 'Млинці домашні', mealSlot: 'breakfast', grams: 180, kcal: 409, protein: 11.0, fat: 16.6, carbs: 53.6, fiber: 2.0, source: 'local', note: 'З медом' },
    { id: uid(), date: td, time: '09:05', category: 'water', ml: 250, effectiveMl: 200, drinkType: 'coffee', hydrationFactor: 0.8, caffeineMg: 100, drinkKcal: 5, note: 'Ранкова кава' },
    { id: uid(), date: td, time: '11:10', category: 'diuresis', ml: 240, diuresisColor: 'pale', diuresisTags: [], note: '' },
    { id: uid(), date: td, time: '11:30', category: 'mood', moodEnergy: 7.5, moodPleasant: 8.2, moodLabel: 'Енергійний і радий', moodTriggers: ['sleep', 'work'], note: 'Продуктивний ранок' },
    { id: uid(), date: td, time: '13:15', category: 'food', foodName: 'Борщ український', mealSlot: 'lunch', grams: 350, kcal: 217, protein: 11.9, fat: 9.1, carbs: 23.8, fiber: 6.7, source: 'local', note: '' },
    { id: uid(), date: td, time: '13:25', category: 'food', foodName: 'Куряче філе запечене', mealSlot: 'lunch', grams: 150, kcal: 248, protein: 46.5, fat: 5.4, carbs: 0, fiber: 0, source: 'local', note: '' },
    { id: uid(), date: td, time: '14:00', category: 'water', ml: 500, effectiveMl: 500, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' },
    { id: uid(), date: td, time: '15:20', category: 'diuresis', ml: 280, diuresisColor: 'clear', diuresisTags: [], note: '' },
    { id: uid(), date: td, time: '16:40', category: 'temp', tempC: 36.6, method: 'axillary', symptoms: [], medTaken: false, medName: '', medDose: '', note: '' },
    { id: uid(), date: td, time: '18:30', category: 'water', ml: 350, effectiveMl: 333, drinkType: 'tea', hydrationFactor: 0.95, caffeineMg: 53, drinkKcal: 0, note: '' },
    { id: uid(), date: td, time: '19:45', category: 'diuresis', ml: 260, diuresisColor: 'pale', diuresisTags: [], note: '' },
    { id: uid(), date: td, time: '20:30', category: 'bp', sys: 122, dia: 78, pulse: 68, bpContext: ['rest'], bpMedTaken: false, note: '' },

    // Yesterday (mild fever + antipyretic curve to showcase medical chart!)
    { id: uid(), date: d1, time: '08:00', category: 'temp', tempC: 37.5, method: 'axillary', symptoms: ['throat', 'weakness'], medTaken: false, medName: '', medDose: '', note: 'Легкий озноб' },
    { id: uid(), date: d1, time: '08:10', category: 'weight', weightKg: 72.2, weightContext: ['fasting'], note: '' },
    { id: uid(), date: d1, time: '08:20', category: 'diuresis', ml: 250, diuresisColor: 'yellow', diuresisTags: [], note: '' },
    { id: uid(), date: d1, time: '08:30', category: 'food', foodName: 'Вівсянка на молоці', mealSlot: 'breakfast', grams: 250, kcal: 288, protein: 10.8, fat: 9.0, carbs: 41.0, fiber: 5.3, source: 'local', note: '' },
    { id: uid(), date: d1, time: '09:00', category: 'water', ml: 350, effectiveMl: 333, drinkType: 'tea', hydrationFactor: 0.95, caffeineMg: 53, drinkKcal: 0, note: 'Теплий чай з лимоном' },
    { id: uid(), date: d1, time: '09:20', category: 'stool', bristol: 5, stoolAmount: 'small', stoolTags: [], note: '' },
    { id: uid(), date: d1, time: '12:15', category: 'temp', tempC: 38.2, method: 'axillary', symptoms: ['chills', 'headache'], medTaken: true, medName: 'Ібупрофен', medDose: '400 мг', note: '' },
    { id: uid(), date: d1, time: '13:30', category: 'food', foodName: 'Курячий бульйон з локшиною', mealSlot: 'lunch', grams: 350, kcal: 161, protein: 13.3, fat: 5.3, carbs: 15.4, fiber: 1.4, source: 'local', note: '' },
    { id: uid(), date: d1, time: '14:30', category: 'temp', tempC: 37.1, method: 'axillary', symptoms: ['weakness'], medTaken: false, medName: '', medDose: '', note: 'Ліки подіяли' },
    { id: uid(), date: d1, time: '15:00', category: 'water', ml: 500, effectiveMl: 500, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' },
    { id: uid(), date: d1, time: '16:10', category: 'diuresis', ml: 300, diuresisColor: 'pale', diuresisTags: [], note: '' },
    { id: uid(), date: d1, time: '18:00', category: 'mood', moodEnergy: 3.2, moodPleasant: 4.5, moodLabel: 'Сумний / Втомлений', moodTriggers: ['health', 'rest'], note: 'Відпочиваю вдома' },
    { id: uid(), date: d1, time: '19:30', category: 'temp', tempC: 36.9, method: 'axillary', symptoms: [], medTaken: false, medName: '', medDose: '', note: '' },
    { id: uid(), date: d1, time: '20:00', category: 'water', ml: 500, effectiveMl: 500, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' },
    { id: uid(), date: d1, time: '20:45', category: 'diuresis', ml: 350, diuresisColor: 'pale', diuresisTags: [], note: '' },
    { id: uid(), date: d1, time: '21:00', category: 'bp', sys: 124, dia: 80, pulse: 74, bpContext: ['rest'], bpMedTaken: false, note: '' },
    { id: uid(), date: d1, time: '21:05', category: 'spo2', spo2: 97, pulse: 72, spo2Context: ['rest'], note: '' },

    // Day -2 (stress & coffee + slightly elevated BP to showcase correlation insight!)
    { id: uid(), date: d2, time: '08:15', category: 'bp', sys: 126, dia: 82, pulse: 70, bpContext: ['rest', 'left'], bpMedTaken: false, note: '' },
    { id: uid(), date: d2, time: '08:40', category: 'stool', bristol: 3, stoolAmount: 'medium', stoolTags: [], note: '' },
    { id: uid(), date: d2, time: '09:00', category: 'water', ml: 300, effectiveMl: 240, drinkType: 'coffee', hydrationFactor: 0.8, caffeineMg: 120, drinkKcal: 6, note: '' },
    { id: uid(), date: d2, time: '09:30', category: 'food', foodName: 'Сирники домашні', mealSlot: 'breakfast', grams: 200, kcal: 430, protein: 27.0, fat: 17.6, carbs: 40.8, fiber: 1.6, source: 'local', note: '' },
    { id: uid(), date: d2, time: '12:00', category: 'diuresis', ml: 320, diuresisColor: 'yellow', diuresisTags: [], note: '' },
    { id: uid(), date: d2, time: '14:10', category: 'water', ml: 250, effectiveMl: 200, drinkType: 'coffee', hydrationFactor: 0.8, caffeineMg: 100, drinkKcal: 5, note: 'Друга кава' },
    { id: uid(), date: d2, time: '15:30', category: 'bp', sys: 142, dia: 91, pulse: 84, bpContext: ['coffee', 'stress'], bpMedTaken: false, note: 'Напружений мітинг' },
    { id: uid(), date: d2, time: '15:35', category: 'spo2', spo2: 96, pulse: 82, spo2Context: ['activity'], note: '' },
    { id: uid(), date: d2, time: '16:00', category: 'mood', moodEnergy: 7.8, moodPleasant: 3.1, moodLabel: 'Роздратований', moodTriggers: ['work', 'coffee'], note: '' },
    { id: uid(), date: d2, time: '18:30', category: 'diuresis', ml: 280, diuresisColor: 'yellow', diuresisTags: [], note: '' },
    { id: uid(), date: d2, time: '19:00', category: 'food', foodName: 'Гречка відварна', mealSlot: 'dinner', grams: 200, kcal: 220, protein: 8.4, fat: 2.2, carbs: 42.6, fiber: 5.4, source: 'local', note: '' },
    { id: uid(), date: d2, time: '19:05', category: 'food', foodName: 'Лосось запечений', mealSlot: 'dinner', grams: 150, kcal: 309, protein: 33.2, fat: 18.6, carbs: 0, fiber: 0, source: 'local', note: '' },
    { id: uid(), date: d2, time: '21:15', category: 'bp', sys: 128, dia: 83, pulse: 69, bpContext: ['rest'], bpMedTaken: false, note: '' },

    // Day -3 (great hydration & mood)
    { id: uid(), date: d3, time: '08:00', category: 'bp', sys: 116, dia: 74, pulse: 62, bpContext: ['rest'], bpMedTaken: false, note: '' },
    { id: uid(), date: d3, time: '08:05', category: 'weight', weightKg: 72.4, weightContext: ['fasting'], note: '' },
    { id: uid(), date: d3, time: '09:00', category: 'food', foodName: 'Омлет з молоком', mealSlot: 'breakfast', grams: 180, kcal: 277, protein: 19.1, fat: 20.7, carbs: 3.4, fiber: 0, source: 'local', note: '' },
    { id: uid(), date: d3, time: '10:00', category: 'water', ml: 500, effectiveMl: 500, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' },
    { id: uid(), date: d3, time: '11:40', category: 'diuresis', ml: 400, diuresisColor: 'clear', diuresisTags: [], note: '' },
    { id: uid(), date: d3, time: '13:00', category: 'water', ml: 500, effectiveMl: 500, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' },
    { id: uid(), date: d3, time: '14:00', category: 'food', foodName: 'Салат Цезар з куркою', mealSlot: 'lunch', grams: 250, kcal: 465, protein: 28.5, fat: 30.5, carbs: 19.5, fiber: 4.0, source: 'local', note: '' },
    { id: uid(), date: d3, time: '15:30', category: 'diuresis', ml: 450, diuresisColor: 'pale', diuresisTags: [], note: '' },
    { id: uid(), date: d3, time: '17:00', category: 'water', ml: 500, effectiveMl: 500, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' },
    { id: uid(), date: d3, time: '18:30', category: 'mood', moodEnergy: 8.5, moodPleasant: 8.8, moodLabel: 'Натхненний', moodTriggers: ['sport', 'sleep'], note: 'Пробіжка 5 км' },
    { id: uid(), date: d3, time: '20:00', category: 'water', ml: 500, effectiveMl: 500, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' },
    { id: uid(), date: d3, time: '20:30', category: 'food', foodName: 'Сир кисломолочний 5%', mealSlot: 'dinner', grams: 200, kcal: 242, protein: 34.4, fat: 10.0, carbs: 3.6, fiber: 0, source: 'local', note: '' },
    { id: uid(), date: d3, time: '21:15', category: 'diuresis', ml: 550, diuresisColor: 'pale', diuresisTags: [], note: '' },

    // Day -4
    { id: uid(), date: d4, time: '09:00', category: 'water', ml: 500, effectiveMl: 500, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' },
    { id: uid(), date: d4, time: '12:30', category: 'food', foodName: 'Вареники з картоплею', mealSlot: 'lunch', grams: 250, kcal: 445, protein: 12.0, fat: 9.8, carbs: 78.0, fiber: 4.5, source: 'local', note: '' },
    { id: uid(), date: d4, time: '15:00', category: 'water', ml: 500, effectiveMl: 500, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' },
    { id: uid(), date: d4, time: '17:30', category: 'mood', moodEnergy: 5.0, moodPleasant: 7.4, moodLabel: 'Спокійний', moodTriggers: ['family', 'rest'], note: '' },
    { id: uid(), date: d4, time: '19:30', category: 'bp', sys: 121, dia: 78, pulse: 67, bpContext: ['rest'], bpMedTaken: false, note: '' },

    // Day -5
    { id: uid(), date: d5, time: '08:30', category: 'bp', sys: 134, dia: 86, pulse: 76, bpContext: ['stress'], bpMedTaken: false, note: '' },
    { id: uid(), date: d5, time: '09:15', category: 'water', ml: 300, effectiveMl: 240, drinkType: 'coffee', hydrationFactor: 0.8, caffeineMg: 120, drinkKcal: 6, note: '' },
    { id: uid(), date: d5, time: '13:00', category: 'food', foodName: 'Плов з куркою', mealSlot: 'lunch', grams: 280, kcal: 470, protein: 27.4, fat: 15.7, carbs: 54.6, fiber: 3.1, source: 'local', note: '' },
    { id: uid(), date: d5, time: '18:00', category: 'mood', moodEnergy: 4.2, moodPleasant: 4.0, moodLabel: 'Сумний / Втомлений', moodTriggers: ['work', 'weather'], note: '' },
    { id: uid(), date: d5, time: '19:00', category: 'water', ml: 500, effectiveMl: 500, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' },

    // Day -7 & -9
    { id: uid(), date: d7, time: '08:00', category: 'weight', weightKg: 72.6, weightContext: ['fasting'], note: '' },
    { id: uid(), date: d7, time: '09:00', category: 'water', ml: 1800, effectiveMl: 1800, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' },
    { id: uid(), date: d7, time: '13:00', category: 'food', foodName: 'Голубці з мʼясом і рисом', mealSlot: 'lunch', grams: 300, kcal: 396, protein: 22.2, fat: 17.4, carbs: 37.8, fiber: 5.1, source: 'local', note: '' },
    { id: uid(), date: d7, time: '18:00', category: 'bp', sys: 119, dia: 77, pulse: 65, bpContext: ['rest'], bpMedTaken: false, note: '' },
    { id: uid(), date: d7, time: '19:00', category: 'mood', moodEnergy: 6.5, moodPleasant: 8.0, moodLabel: 'Енергійний і радий', moodTriggers: ['family'], note: '' },

    { id: uid(), date: d9, time: '10:00', category: 'temp', tempC: 36.7, method: 'axillary', symptoms: [], medTaken: false, medName: '', medDose: '', note: '' },
    { id: uid(), date: d9, time: '14:00', category: 'food', foodName: 'Деруни картопляні', mealSlot: 'lunch', grams: 220, kcal: 480, protein: 7.9, fat: 25.3, carbs: 55.9, fiber: 4.6, source: 'local', note: '' },
    { id: uid(), date: d9, time: '16:00', category: 'water', ml: 1500, effectiveMl: 1500, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: '' }
  ];
}

export function defaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    activeVersion: 'v1.3.0',
    lang: 'uk',
    profile: {
      name: 'Олександр',
      weightKg: 72,
      weightGoalKg: 70,
      kcalGoal: 2000,
      waterGoal: 2100,
      diuresisGoal: 1500,
      vessels: [200, 350, 500],
      diuresisPresets: [150, 250, 350],
      sickMode: false
    },
    entries: createDemoEntries(),
    customFoods: [],
    entrySettings: createDefaultEntrySettings(),
    formPrefs: createDefaultFormPrefs(),
    shares: [
      {
        id: 'sh_doc',
        preset: 'doctor',
        labelUk: 'Для сімейного лікаря',
        labelEn: 'For Family Doctor',
        categories: ['bp', 'temp', 'spo2', 'stool', 'weight', 'water', 'diuresis'],
        days: 30,
        hideNotes: false,
        expiry: '7d',
        createdAt: Date.now()
      },
      {
        id: 'sh_fam',
        preset: 'family',
        labelUk: 'Для близьких',
        labelEn: 'For Family',
        categories: ['temp', 'mood', 'water'],
        days: 14,
        hideNotes: true,
        expiry: 'forever',
        createdAt: Date.now()
      }
    ]
  };
}

export function sanitizeEntry(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const cat = String(raw.category || '');
  if (!VALID_CAT_IDS.has(cat)) return null;
  const date = DATE_RE.test(String(raw.date || '')) ? String(raw.date) : todayStr();
  const time = TIME_RE.test(String(raw.time || '')) ? String(raw.time) : '12:00';
  const base = {
    id: safeStr(raw.id, 64) || uid(),
    date, time, category: cat,
    note: safeStr(raw.note, 500)
  };
  if (cat === 'food') {
    base.foodName = safeStr(raw.foodName, 160) || 'Food';
    base.mealSlot = MEAL_SLOTS.some(s => s.id === raw.mealSlot) ? raw.mealSlot : 'lunch';
    base.grams = clampNum(raw.grams, 1, 5000, 100);
    base.kcal = clampNum(raw.kcal, 0, 10000, 0);
    base.protein = clampNum(raw.protein, 0, 1000, 0);
    base.fat = clampNum(raw.fat, 0, 1000, 0);
    base.carbs = clampNum(raw.carbs, 0, 1000, 0);
    base.fiber = clampNum(raw.fiber, 0, 500, 0);
    base.source = ['local', 'custom', 'openfoodfacts', 'drink', 'manual'].includes(raw.source) ? raw.source : 'local';
    if (raw.linkedDrinkId) base.linkedDrinkId = safeStr(raw.linkedDrinkId, 64);
  } else if (cat === 'water') {
    const ml = clampNum(raw.ml, 1, 5000, 250);
    base.ml = ml;
    base.effectiveMl = clampNum(raw.effectiveMl ?? ml, 0, 5000, ml);
    base.drinkType = safeStr(raw.drinkType, 48) || 'water';
    base.hydrationFactor = clampNum(raw.hydrationFactor, 0.1, 1.5, 1);
    base.caffeineMg = clampNum(raw.caffeineMg, 0, 2000, 0);
    base.drinkKcal = clampNum(raw.drinkKcal, 0, 5000, 0);
  } else if (cat === 'diuresis') {
    base.ml = clampNum(raw.ml, 1, 5000, 250);
    const mappedColor = LEGACY_DIURESIS_MAP[raw.diuresisColor] || raw.diuresisColor;
    base.diuresisColor = DIURESIS_COLORS.some(c => c.id === mappedColor) ? mappedColor : 'clear_yellow';
    base.diuresisTags = Array.isArray(raw.diuresisTags)
      ? raw.diuresisTags.map(t => safeStr(t, 40)).filter(Boolean).slice(0, 10)
      : [];
  } else if (cat === 'temp') {
    base.tempC = Math.round(clampNum(raw.tempC, 34.0, 43.0, 36.6) * 10) / 10;
    base.method = TEMP_METHODS.some(m => m.id === raw.method) ? raw.method : 'axillary';
    base.symptoms = Array.isArray(raw.symptoms)
      ? raw.symptoms.map(s => safeStr(s, 40)).filter(Boolean).slice(0, 12)
      : [];
    base.medTaken = Boolean(raw.medTaken);
    base.medName = base.medTaken ? safeStr(raw.medName, 80) : '';
    base.medDose = base.medTaken ? safeStr(raw.medDose, 40) : '';
  } else if (cat === 'bp') {
    const sys = Math.round(clampNum(raw.sys, 50, 260, 120));
    const dia = Math.round(clampNum(raw.dia, 30, Math.min(180, sys - 1), Math.min(80, sys - 1)));
    base.sys = sys;
    base.dia = dia;
    base.pulse = raw.pulse ? Math.round(clampNum(raw.pulse, 25, 240, 68)) : 0;
    base.bpContext = Array.isArray(raw.bpContext)
      ? raw.bpContext.map(c => safeStr(c, 40)).filter(Boolean).slice(0, 10)
      : [];
    base.bpMedTaken = Boolean(raw.bpMedTaken);
  } else if (cat === 'spo2') {
    base.spo2 = Math.round(clampNum(raw.spo2, 50, 100, 98));
    base.pulse = raw.pulse ? Math.round(clampNum(raw.pulse, 25, 240, 68)) : 0;
    base.spo2Context = Array.isArray(raw.spo2Context)
      ? raw.spo2Context.map(c => safeStr(c, 40)).filter(Boolean).slice(0, 10)
      : [];
  } else if (cat === 'stool') {
    base.bristol = Math.round(clampNum(raw.bristol, 1, 7, 4));
    base.stoolAmount = ['small', 'medium', 'large'].includes(raw.stoolAmount) ? raw.stoolAmount : 'medium';
    base.stoolColor = STOOL_COLORS.some(c => c.id === raw.stoolColor) ? raw.stoolColor : 'brown';
    base.stoolTags = Array.isArray(raw.stoolTags)
      ? raw.stoolTags.map(t => safeStr(t, 40)).filter(Boolean).slice(0, 10)
      : [];
  } else if (cat === 'weight') {
    base.weightKg = Math.round(clampNum(raw.weightKg, WEIGHT_MIN_KG, WEIGHT_MAX_KG, 70) * 10) / 10;
    base.weightContext = Array.isArray(raw.weightContext)
      ? raw.weightContext.map(c => safeStr(c, 40)).filter(Boolean).slice(0, 10)
      : [];
  } else if (cat === 'mood') {
    base.moodEnergy = Math.round(clampNum(raw.moodEnergy, 1, 10, 5) * 10) / 10;
    base.moodPleasant = Math.round(clampNum(raw.moodPleasant, 1, 10, 5) * 10) / 10;
    base.moodLabel = safeStr(raw.moodLabel, 80);
    base.moodTriggers = Array.isArray(raw.moodTriggers)
      ? raw.moodTriggers.map(t => safeStr(t, 40)).filter(Boolean).slice(0, 12)
      : [];
  }
  return base;
}

export function sanitizeCustomFood(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const uk = safeStr(raw.uk || raw.en, 140);
  const en = safeStr(raw.en || raw.uk, 140);
  if (!uk && !en) return null;
  return {
    id: safeStr(raw.id, 64) || ('cust_' + uid()),
    uk, en, source: 'custom',
    kcal: clampNum(raw.kcal, 0, 10000, 0),
    p: clampNum(raw.p, 0, 1000, 0),
    f: clampNum(raw.f, 0, 1000, 0),
    c: clampNum(raw.c, 0, 1000, 0),
    fiber: clampNum(raw.fiber, 0, 500, 0),
    unitUk: safeStr(raw.unitUk, 40) || '1 порція',
    unitEn: safeStr(raw.unitEn, 40) || '1 serving',
    unitG: clampNum(raw.unitG, 1, 5000, 100),
    portionG: clampNum(raw.portionG, 1, 5000, 150)
  };
}

export function sanitizeShare(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const cats = Array.isArray(raw.categories)
    ? raw.categories.map(String).filter(c => VALID_CAT_IDS.has(c))
    : [];
  if (!cats.length) return null;
  const expiry = ['24h', '7d', 'forever'].includes(raw.expiry) ? raw.expiry : '7d';
  const createdAt = Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : Date.now();
  return {
    id: safeStr(raw.id, 64) || ('sh_' + uid()),
    preset: ['doctor', 'coach', 'family'].includes(raw.preset) ? raw.preset : 'doctor',
    labelUk: safeStr(raw.labelUk, 80) || 'Спільний доступ',
    labelEn: safeStr(raw.labelEn, 80) || 'Shared Access',
    categories: cats,
    days: clampNum(raw.days, 1, 365, 30),
    hideNotes: Boolean(raw.hideNotes),
    expiry,
    createdAt
  };
}

export function sanitizeEntrySettings(raw) {
  const def = createDefaultEntrySettings();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return def;

  const numList = (arr, min, max, roundFn, fallback, minLen = 1, maxLen = 8) => {
    if (!Array.isArray(arr)) return fallback;
    const out = arr
      .map(v => Number(v))
      .filter(n => Number.isFinite(n))
      .map(n => roundFn(Math.max(min, Math.min(max, n))))
      .slice(0, maxLen);
    return out.length >= minLen ? out : fallback;
  };

  const labelList = (arr, fallback, minLen = 0, maxLen = 12) => {
    if (!Array.isArray(arr)) return fallback;
    const out = arr
      .filter(x => x && typeof x === 'object')
      .map(x => {
        const uk = safeStr(String(x.uk || x.en || '').trim(), 48);
        const en = safeStr(String(x.en || x.uk || '').trim(), 48);
        const id = safeStr(String(x.id || '').trim(), 48);
        if (!uk && !en) return null;
        return { id: id || ('c_' + uid()), uk: uk || en, en: en || uk };
      })
      .filter(Boolean)
      .slice(0, maxLen);
    return out.length >= minLen ? out : fallback;
  };

  const rawWater = raw.water && typeof raw.water === 'object' ? raw.water : {};
  const drinks = Array.isArray(rawWater.drinks)
    ? rawWater.drinks
      .filter(d => d && typeof d === 'object')
      .map(d => {
        const uk = safeStr(String(d.uk || d.en || '').trim(), 40);
        const en = safeStr(String(d.en || d.uk || '').trim(), 40);
        if (!uk && !en) return null;
        return {
          id: safeStr(String(d.id || '').trim(), 48) || ('d_' + uid()),
          factor: Math.round(clampNum(d.factor, 0.1, 1.5, 1) * 100) / 100,
          cafPer100: Math.round(clampNum(d.cafPer100, 0, 500, 0)),
          kcalPer100: Math.round(clampNum(d.kcalPer100, 0, 500, 0)),
          uk: uk || en,
          en: en || uk
        };
      })
      .filter(Boolean)
      .slice(0, 12)
    : def.water.drinks;

  const rawDiu = raw.diuresis && typeof raw.diuresis === 'object' ? raw.diuresis : {};
  const rawFood = raw.food && typeof raw.food === 'object' ? raw.food : {};
  const rawStool = raw.stool && typeof raw.stool === 'object' ? raw.stool : {};
  const validStoolColors = new Set(STOOL_COLORS.map(c => c.id));
  const stoolColors = Array.isArray(rawStool.colors)
    ? rawStool.colors.map(String).filter(id => validStoolColors.has(id)).slice(0, 8)
    : def.stool.colors;

  const rawTemp = raw.temp && typeof raw.temp === 'object' ? raw.temp : {};
  const antipyretics = Array.isArray(rawTemp.antipyretics)
    ? rawTemp.antipyretics
      .filter(a => a && typeof a === 'object')
      .map(a => {
        const nameUk = safeStr(String(a.nameUk || a.nameEn || '').trim(), 48);
        const nameEn = safeStr(String(a.nameEn || a.nameUk || '').trim(), 48);
        const dose = safeStr(String(a.dose || '').trim(), 24);
        if (!nameUk && !nameEn) return null;
        return { nameUk: nameUk || nameEn, nameEn: nameEn || nameUk, dose };
      })
      .filter(Boolean)
      .slice(0, 8)
    : def.temp.antipyretics;

  const rawBp = raw.bp && typeof raw.bp === 'object' ? raw.bp : {};
  const bpPresets = Array.isArray(rawBp.presets)
    ? rawBp.presets
      .filter(p => p && typeof p === 'object')
      .map(p => {
        const s = Math.round(clampNum(p.s, 50, 260, 120));
        const d = Math.round(clampNum(p.d, 30, Math.min(180, s - 1), Math.min(80, s - 1)));
        const pulse = Math.round(clampNum(p.p, 30, 220, 72));
        return { s, d, p: pulse };
      })
      .slice(0, 8)
    : def.bp.presets;

  const rawWeight = raw.weight && typeof raw.weight === 'object' ? raw.weight : {};
  const rawSpo2 = raw.spo2 && typeof raw.spo2 === 'object' ? raw.spo2 : {};
  const rawMood = raw.mood && typeof raw.mood === 'object' ? raw.mood : {};

  return {
    water: {
      goalMl: Math.round(clampNum(rawWater.goalMl, 50, 3000, def.water.goalMl)),
      presets: numList(rawWater.presets, 10, 2000, v => Math.round(v), def.water.presets, 1, 8),
      drinks: drinks.length >= 1 ? drinks : def.water.drinks
    },
    diuresis: {
      goalMl: Math.round(clampNum(rawDiu.goalMl, 50, 3000, def.diuresis.goalMl)),
      presets: numList(rawDiu.presets, 10, 2000, v => Math.round(v), def.diuresis.presets, 1, 8)
    },
    food: {
      kcalPresets: numList(rawFood.kcalPresets, 0, 5000, v => Math.round(v), def.food.kcalPresets, 1, 8),
      plateLimit: Math.round(clampNum(rawFood.plateLimit, 100, 5000, def.food.plateLimit))
    },
    stool: {
      colors: stoolColors.length >= 1 ? [...new Set(stoolColors)] : def.stool.colors,
      tags: (!Array.isArray(rawStool.tags) || (rawStool.tags.length === 0 && !rawStool.tagsCustomized))
        ? def.stool.tags
        : labelList(rawStool.tags, def.stool.tags, 0, 10),
      tagsCustomized: Boolean(rawStool.tagsCustomized)
    },
    temp: {
      presets: numList(rawTemp.presets, 34, 43, v => Math.round(v * 10) / 10, def.temp.presets, 1, 8),
      symptoms: labelList(rawTemp.symptoms, def.temp.symptoms, 0, 12),
      antipyretics: antipyretics.length >= 0 ? antipyretics : def.temp.antipyretics
    },
    bp: {
      presets: bpPresets.length >= 1 ? bpPresets : def.bp.presets
    },
    weight: {
      presets: numList(rawWeight.presets, WEIGHT_MIN_KG, WEIGHT_MAX_KG, v => Math.round(v * 10) / 10, def.weight.presets, 0, 8)
    },
    spo2: {
      presets: numList(rawSpo2.presets, 50, 100, v => Math.round(v), def.spo2.presets, 1, 8)
    },
    mood: {
      triggers: labelList(rawMood.triggers, def.mood.triggers, 0, 12)
    }
  };
}

export function sanitizeStatePayload(parsed, strict = false) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  if (!Array.isArray(parsed.entries)) return null;
  const def = defaultState();
  const p = (parsed.profile && typeof parsed.profile === 'object' && !Array.isArray(parsed.profile)) ? parsed.profile : {};
  const entries = parsed.entries.map(sanitizeEntry).filter(Boolean);
  if (strict && parsed.entries.length > 0 && entries.length === 0) return null;

  const customFoods = Array.isArray(parsed.customFoods)
    ? parsed.customFoods.map(sanitizeCustomFood).filter(Boolean)
    : (Array.isArray(parsed.customRecipes) ? parsed.customRecipes.map(sanitizeCustomFood).filter(Boolean) : []);
  const shares = Array.isArray(parsed.shares)
    ? parsed.shares.map(sanitizeShare).filter(Boolean)
    : def.shares;

  const cleanWeightKg = Math.round(clampNum(p.weightKg, WEIGHT_MIN_KG, WEIGHT_MAX_KG, def.profile.weightKg) * 10) / 10;
  const cleanProfile = {
    name: safeStr(p.name, 80) || def.profile.name,
    weightKg: cleanWeightKg,
    weightGoalKg: Math.round(clampNum(p.weightGoalKg, WEIGHT_MIN_KG, WEIGHT_MAX_KG, cleanWeightKg) * 10) / 10,
    kcalGoal: Math.round(clampNum(p.kcalGoal, 500, 10000, def.profile.kcalGoal)),
    waterGoal: Math.round(clampNum(p.waterGoal, 500, 10000, def.profile.waterGoal)),
    diuresisGoal: Math.round(clampNum(p.diuresisGoal, 200, 6000, def.profile.diuresisGoal)),
    vessels: Array.isArray(p.vessels) && p.vessels.length
      ? p.vessels.map(v => Math.round(clampNum(v, 50, 2000, 250))).slice(0, 6)
      : def.profile.vessels,
    diuresisPresets: Array.isArray(p.diuresisPresets) && p.diuresisPresets.length
      ? p.diuresisPresets.map(v => Math.round(clampNum(v, 50, 2000, 250))).slice(0, 6)
      : def.profile.diuresisPresets,
    sickMode: Boolean(p.sickMode)
  };

  const ver = VALID_VER_IDS.has(parsed.activeVersion) ? parsed.activeVersion : 'v1.3.0';
  return {
    schemaVersion: SCHEMA_VERSION,
    activeVersion: ver,
    lang: (parsed.lang === 'uk' || parsed.lang === 'en') ? parsed.lang : def.lang,
    profile: cleanProfile,
    entries,
    customFoods,
    entrySettings: sanitizeEntrySettings(parsed.entrySettings),
    formPrefs: sanitizeFormPrefs(parsed.formPrefs),
    shares
  };
}

function sanitizeFormPrefs(raw) {
  const def = createDefaultFormPrefs();
  if (!raw || typeof raw !== 'object') return def;
  const validDiuresis = new Set(DIURESIS_COLORS.map(c => c.id));
  const validMethods = new Set(TEMP_METHODS.map(m => m.id));
  const validStoolCols = new Set(STOOL_COLORS.map(c => c.id));
  const rawDiu = LEGACY_DIURESIS_MAP[raw.diuresisColor] || raw.diuresisColor;
  return {
    waterDrink: safeStr(raw.waterDrink, 32) || def.waterDrink,
    waterLogKcal: Boolean(raw.waterLogKcal),
    diuresisColor: validDiuresis.has(rawDiu) ? rawDiu : def.diuresisColor,
    tempMethod: validMethods.has(raw.tempMethod) ? raw.tempMethod : def.tempMethod,
    tempMedName: safeStr(raw.tempMedName, 60) || def.tempMedName,
    tempMedDose: safeStr(raw.tempMedDose, 32) || def.tempMedDose,
    bpArm: raw.bpArm === 'right' ? 'right' : 'left',
    spo2State: raw.spo2State === 'activity' ? 'activity' : 'rest',
    weightState: raw.weightState === 'afterMeal' ? 'afterMeal' : 'fasting',
    stoolColor: validStoolCols.has(raw.stoolColor) ? raw.stoolColor : def.stoolColor
  };
}

export function isShareExpired(sh) {
  if (!sh || sh.expiry === 'forever') return false;
  const created = Number(sh.createdAt);
  if (!Number.isFinite(created)) return true;
  const ttlMs = sh.expiry === '24h' ? 86400000 : (sh.expiry === '7d' ? 7 * 86400000 : 0);
  if (!ttlMs) return false;
  return (Date.now() - created) > ttlMs;
}

let _onQuotaError = null;
export function setQuotaErrorHandler(fn) {
  _onQuotaError = typeof fn === 'function' ? fn : null;
}

function notifyStorageQuotaError() {
  try { if (_onQuotaError) _onQuotaError(); } catch (_) {}
}

export function migrateLegacySnapshotsIfNeeded() {
  try {
    if (localStorage.getItem(SNAPSHOTS_KEY)) return;
    for (const legacyKey of LEGACY_SNAPSHOTS_KEYS) {
      const legacyRaw = localStorage.getItem(legacyKey);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw);
        if (Array.isArray(parsed)) {
          localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(parsed.slice(0, 12)));
          break;
        }
      }
    }
  } catch (_) {}
}

export function loadState() {
  migrateLegacySnapshotsIfNeeded();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const clean = sanitizeStatePayload(parsed, false);
      if (clean) {
        if ((parsed.schemaVersion || 0) < 5) {
          try {
            const snaps = loadSnapshots();
            snaps.unshift({
              id: 'snap_auto_v1_0_' + Date.now(),
              version: safeStr(parsed.activeVersion, 20) || 'v1.0.0',
              label: 'Auto before v1.2.0 upgrade',
              createdAt: new Date().toISOString(),
              entryCount: clean.entries.length,
              data: parsed
            });
            saveSnapshots(snaps);
          } catch (_) {}
          if (clean.activeVersion === 'v1.0.0') clean.activeVersion = 'v1.3.0';
        }
        if ((parsed.schemaVersion || 0) < 7) {
          try {
            const snaps = loadSnapshots();
            snaps.unshift({
              id: 'snap_auto_v1_3_' + Date.now(),
              version: safeStr(parsed.activeVersion, 20) || 'v1.2.0',
              label: 'Auto before v1.3.0 upgrade',
              createdAt: new Date().toISOString(),
              entryCount: clean.entries.length,
              data: parsed
            });
            saveSnapshots(snaps);
          } catch (_) {}
          if (clean.activeVersion === 'v1.2.0') clean.activeVersion = 'v1.3.0';
          if (!clean.formPrefs) clean.formPrefs = createDefaultFormPrefs();
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(clean)); } catch (_) {}
        }
        return clean;
      }
    }

    // Auto-migrate legacy v1 / VITAL -> v12 if target key does not exist yet
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      const legacyRaw = localStorage.getItem(legacyKey);
      if (!legacyRaw) continue;
      const legacyParsed = JSON.parse(legacyRaw);
      const migrated = sanitizeStatePayload(legacyParsed, false);
      if (migrated) {
        migrated.activeVersion = 'v1.3.0';
        try {
          const snaps = loadSnapshots();
          snaps.unshift({
            id: 'snap_auto_v1_mig_' + Date.now(),
            version: safeStr(legacyParsed.activeVersion, 20) || 'v1.1.0',
            label: `Auto backup (${legacyKey} → v1.3 migration)`,
            createdAt: new Date().toISOString(),
            entryCount: migrated.entries.length,
            data: legacyParsed
          });
          saveSnapshots(snaps);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        } catch (_) {}
        return migrated;
      }
    }
  } catch (_) { /* ignore storage parse errors */ }
  return defaultState();
}

export function saveState(stateObj, isGuest = false) {
  if (isGuest) return; // Never overwrite user data in guest preview!
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateObj));
  } catch (e) {
    notifyStorageQuotaError();
  }
}

export function loadSnapshots() {
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (_) {}
  return [];
}

export function saveSnapshots(list) {
  try {
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(list.slice(0, 12)));
  } catch (e) {
    notifyStorageQuotaError();
  }
}

export function createSnapshot(stateObj, label) {
  const snaps = loadSnapshots();
  snaps.unshift({
    id: 'snap_' + Date.now(),
    version: stateObj.activeVersion,
    label: label || `Snapshot ${stateObj.activeVersion}`,
    createdAt: new Date().toISOString(),
    entryCount: stateObj.entries.length,
    data: JSON.parse(JSON.stringify(stateObj))
  });
  saveSnapshots(snaps);
}
