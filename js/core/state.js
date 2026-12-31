// Reactive runtime state, UI state, guest-link bootstrap & dashboard layout persistence
import { CATEGORIES, VERSIONS, DASH_KEY, DASH_DEFAULT, createDefaultEntrySettings, createDefaultFormPrefs } from './constants.js';
import { safeStr, clampNum, decodeBase64Utf8, todayStr, nowTimeStr } from './clinical.js';
import { loadState, saveState as storageSaveState, createSnapshot as storageCreateSnapshot, defaultState, sanitizeEntry, sanitizeShare, isShareExpired } from './storage.js';

export const store = { state: loadState() };

let _stateRev = 0;
export const getStateRevision = () => _stateRev;
export const bumpStateRevision = () => { _stateRev++; };

// Check if opened via #artorias_share=... encoded read-only link
let initialGuestShare = null;
let initialGuestExpired = false;
try {
  if (location.hash && location.hash.startsWith('#artorias_share=')) {
    const b64 = location.hash.slice('#artorias_share='.length);
    const jsonStr = decodeBase64Utf8(b64);
    const payload = JSON.parse(jsonStr);
    const cleanShare = sanitizeShare(payload && payload.share);
    if (cleanShare) {
      if (isShareExpired(cleanShare)) {
        initialGuestExpired = true;
        initialGuestShare = cleanShare;
        store.state = Object.assign(defaultState(), { entries: [], activeVersion: 'v1.3.0' });
      } else if (Array.isArray(payload.entries)) {
        initialGuestShare = cleanShare;
        const cleanEntries = payload.entries.map(sanitizeEntry).filter(Boolean);
        const defProf = defaultState().profile;
        const p = (payload.profile && typeof payload.profile === 'object') ? payload.profile : {};
        store.state = Object.assign(defaultState(), {
          profile: Object.assign({}, defProf, {
            name: safeStr(p.name, 80) || defProf.name,
            kcalGoal: Math.round(clampNum(p.kcalGoal, 500, 10000, defProf.kcalGoal)),
            waterGoal: Math.round(clampNum(p.waterGoal, 500, 10000, defProf.waterGoal))
          }),
          entries: cleanEntries,
          activeVersion: 'v1.3.0'
        });
      }
    }
  }
} catch (_) {}

export const ui = {
  tab: initialGuestShare ? 'calendar' : 'dashboard', // 'dashboard' | 'widget' | 'add' | 'day' | 'calendar' | 'analytics' | 'profile' | 'settings' | 'advancedSettings' | 'achievements'
  widgetCat: null,
  advSettingsSection: null,
  advSettingsReturnTab: 'settings',
  calView: 'month', // 'day' | 'week' | 'month' | 'year'
  selectedDate: todayStr(),
  cursorDate: todayStr(),
  activeFilters: [], // [] means all categories shown; non-empty = filter/overlay mode
  showLegend: false,
  guestShare: initialGuestShare, // null or share object
  guestShareExpired: initialGuestExpired,
  confirm: null, // null | { title, body, confirmLabel, danger, action, payload }
  analyticsDays: 14,
  metricA: 'water', // 'caffeine' | 'water' | 'diuresis' | 'balance' | 'kcal' | 'temp' | 'bpSys' | 'mood'
  metricB: 'diuresis',
  modal: null, // null | 'quickAdd' | 'versions' | 'recipe' | 'report' | 'confirm'
  prevTab: 'dashboard',
  editingId: null,
  qaCat: 'food',
  // Quick Add Food state
  foodQuery: '',
  foodApiResults: [],
  foodApiStatus: 'idle', // 'idle' | 'loading' | 'ok' | 'offline'
  selectedFood: null,
  foodGrams: 0,
  foodPer100: { kcal: 180, p: 10.4, f: 5.6, c: 20, fiber: 3.2 },
  foodMealSlot: 'breakfast',
  foodBarcode: '',
  foodKcal: 0,
  foodProtein: 0,
  foodCarbs: 0,
  foodFiber: 0,
  foodFat: 0,
  foodShowSearch: false,
  // Quick Add Water state
  waterMl: 0,
  waterDrink: 'water',
  waterLogKcal: false,
  // Quick Add Diuresis state
  diuresisMl: 0,
  diuresisColor: 'clear_yellow',
  widgetDiuresisColor: 'clear_yellow',
  diuresisTags: [],
  // Quick Add Temp state
  tempC: null,
  tempMethod: 'axillary',
  tempSymptoms: [],
  tempMedTaken: false,
  tempMedName: 'Ібупрофен',
  tempMedDose: '400 мг',
  // Quick Add BP state
  bpSys: null,
  bpDia: null,
  bpPulse: null,
  bpContext: ['rest'],
  bpMedTaken: false,
  // Quick Add SpO2 state
  spo2Val: null,
  spo2Pulse: null,
  spo2Context: ['rest'],
  // Quick Add Stool state
  stoolBristol: null,
  stoolAmount: null,
  stoolColor: 'brown',
  stoolDiscomfort: false,
  stoolCountDelta: 0,
  stoolTags: [],
  // Quick Add Weight state
  weightKg: null,
  weightContext: ['fasting'],
  // Quick Add Mood state
  moodEnergy: null,
  moodPleasant: null,
  moodLevel: null,
  moodEnergyLevel: null,
  moodTriggers: [],
  // Shared QA fields
  qaTime: nowTimeStr(),
  qaNote: '',
  // Recipe Builder state
  recipeMode: 'multi',
  recipeName: '',
  recipeSimple: { kcal: 150, p: 10, f: 5, c: 15, fiber: 2, unitG: 100 },
  recipeIngredients: [],
  recipeIngSearch: '',
  // Report Modal state
  reportType: 'bp', // 'bp' | 'temp' | 'diuresis'
  reportDays: 14,
  // Share creator form
  sharePreset: 'doctor',
  shareExpiry: '7d',
  shareHideNotes: false,
  // Connectivity & offline sync status (v1.3)
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  lastSavedAt: nowTimeStr(),
  swReady: typeof location !== 'undefined' && location.hostname === 'appassets.androidplatform.net',
  swUpdateAvailable: false
};

export const versionRank = (v) => (VERSIONS.find(x => x.id === v)?.rank || 7);
export const getActiveCategories = () => {
  const r = versionRank(store.state.activeVersion);
  return CATEGORIES.filter(c => r >= c.minRank);
};

export function getEntrySettings() {
  if (!store.state.entrySettings || typeof store.state.entrySettings !== 'object') {
    store.state.entrySettings = createDefaultEntrySettings();
  }
  return store.state.entrySettings;
}

export function getFormPrefs() {
  if (!store.state.formPrefs || typeof store.state.formPrefs !== 'object') {
    store.state.formPrefs = createDefaultFormPrefs();
  }
  return store.state.formPrefs;
}

export function persistState() {
  _stateRev++;
  ui.lastSavedAt = nowTimeStr();
  storageSaveState(store.state, Boolean(ui.guestShare || ui.guestShareExpired));
}

export function saveSnapshot(label) {
  storageCreateSnapshot(store.state, label);
}

export function getDashCols() {
  return window.innerWidth >= 768 ? 3 : 2;
}

// ---- Dashboard widget layout (order, size, visibility), persisted locally ----
export function computeDashRows(list, cols = getDashCols()) {
  const occ = [];
  const ensure = (r) => { while (occ.length <= r) occ.push(new Array(cols).fill(false)); };
  for (const w of list) {
    const [rawCs, rs] = w.size.split('x').map(Number);
    const cs = Math.min(cols, Math.max(1, rawCs || 1));
    let placed = false;
    for (let r = 0; !placed; r++) {
      for (let c = 0; c <= cols - cs && !placed; c++) {
        let fits = true;
        for (let dr = 0; dr < rs && fits; dr++) {
          ensure(r + dr);
          for (let dc = 0; dc < cs; dc++) {
            if (occ[r + dr][c + dc]) { fits = false; break; }
          }
        }
        if (fits) {
          for (let dr = 0; dr < rs; dr++) {
            for (let dc = 0; dc < cs; dc++) occ[r + dr][c + dc] = true;
          }
          placed = true;
        }
      }
    }
  }
  return Math.max(1, occ.length);
}

export function loadDashLayout() {
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(DASH_KEY) || '[]'); } catch (e) { saved = []; }
  const ok = ['1x1', '2x1', '2x2'];
  const out = saved
    .filter(w => w && DASH_DEFAULT.some(d => d.id === w.id) && ok.includes(w.size))
    .map(w => ({ id: w.id, size: w.size, enabled: w.enabled !== false }));
  DASH_DEFAULT.forEach(d => { if (!out.some(w => w.id === d.id)) out.push({ ...d }); });
  if (out.length && !out.some(w => w.enabled !== false)) out[0].enabled = true;
  return out;
}

export function saveDashLayout(l) {
  try { localStorage.setItem(DASH_KEY, JSON.stringify(l)); } catch (e) {}
}
