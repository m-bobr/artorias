// Master controller: rendering, modal orchestration, CSV/JSON export & event delegation
import {
  SCHEMA_VERSION, DRINK_TYPES, DIURESIS_COLORS, MEAL_SLOTS,
  STOOL_COLORS, WEIGHT_MIN_KG, WEIGHT_MAX_KG, MOOD_V2_THEMES, MOOD_ENERGY_MAP, createDefaultEntrySettings
} from '../core/constants.js';
import { tr } from '../core/i18n.js';
import {
  parseDate, fmtDate, addDays, todayStr, nowTimeStr, uid, getWeekStart,
  clampNum, calcNutrition, moodFromCoords, moodColorFromCoords, moodLevelFromPleasant,
  normalizeDiuresisColor, encodeBase64Utf8
} from '../core/clinical.js';
import {
  store, ui, versionRank, getActiveCategories, getEntrySettings, getFormPrefs,
  persistState, saveSnapshot, getDashCols
} from '../core/state.js';
import {
  defaultState, createDemoEntries, loadState, loadSnapshots,
  applyTheme, isDarkActive, setQuotaErrorHandler, sanitizeStatePayload
} from '../core/storage.js';
import { getVisibleEntries, getDayStats } from '../core/analytics.js';
import { getAllLocalFoods, searchOpenFoodFacts, lookupBarcodeOFF } from '../core/food-api.js';
import { renderHeader, renderHeaderStatusHtml, renderSickModeBanner, isSubPageTab } from '../components/header.js';
import { syncLiquidDock, toggleQuickMenu, closeQuickMenu, isQuickMenuOpen } from '../components/dock.js';
import { renderDayCard } from '../components/timeline.js';
import { renderQuickAddModal, renderWidgetScreen, renderWidgetScreenInner, renderAddScreen, renderAddScreenInner, renderQaHeroStage, renderQaControlsBody } from '../components/forms.js';
import { initV32HeroPhysics, updateV32HeroInPlace, stopV32HeroPhysics } from '../components/v32-physics.js';
import { renderVersionsModal, renderRecipeModal, renderReportModal, showToast } from '../components/modals.js';
import { renderDashboardTab, initDashInteractions } from '../views/dashboard.js';
import { renderDayTab, initDayInteractions } from '../views/day.js';
import { renderCalendarControls, renderMonthGrid, renderWeekView, renderYearView, initCalendarInteractions, setPendingCalendarAnim } from '../views/calendar.js';
import { renderAnalyticsTab } from '../views/analytics.js';
import { renderProfileTab } from '../views/profile.js';
import { renderSettingsTab, renderOfflineReadinessStrip } from '../views/settings.js';
import { renderAdvancedSettingsTab } from '../views/advanced-settings.js';
import { renderAchievementsTab } from '../views/achievements.js';

let _initialized = false;

export function initApp() {
  if (_initialized) return;
  _initialized = true;

  setQuotaErrorHandler(() => {
    if (document.getElementById('toast-root')) showToast(tr('toastStorageFull'));
  });

  function render() {
  const app = document.getElementById('app');
  let mainHtml = '';

  if (ui.tab === 'dashboard') {
    mainHtml = renderDashboardTab();
  } else if (ui.tab === 'widget') {
    mainHtml = renderWidgetScreen();
  } else if (ui.tab === 'add') {
    mainHtml = renderAddScreen();
  } else if (ui.tab === 'day') {
    mainHtml = renderDayTab();
  } else if (ui.tab === 'calendar') {
    if (ui.calView === 'day') ui.calView = 'month';
    let calContent = '';
    if (ui.calView === 'week') calContent = renderWeekView();
    else if (ui.calView === 'year') calContent = renderYearView();
    else calContent = renderMonthGrid();

    mainHtml = `
      ${renderSickModeBanner()}
      ${renderCalendarControls()}
      <div class="min-w-0">${calContent}</div>
    `;
  } else if (ui.tab === 'analytics') {
    mainHtml = renderAnalyticsTab();
  } else if (ui.tab === 'profile') {
    mainHtml = renderProfileTab();
  } else if (ui.tab === 'settings') {
    mainHtml = renderSettingsTab();
  } else if (ui.tab === 'advancedSettings') {
    mainHtml = renderAdvancedSettingsTab();
  } else if (ui.tab === 'achievements') {
    mainHtml = renderAchievementsTab();
  }

  const isLocked = ui.tab === 'dashboard' || ui.tab === 'widget' || ui.tab === 'add';
  const subPage = isSubPageTab(ui.tab);
  const lockedTopPad = subPage ? 'pt-[calc(0.75rem+env(safe-area-inset-top,0px))]' : 'pt-1';
  const scrollTopPad = subPage ? 'pt-[calc(0.75rem+env(safe-area-inset-top,0px))]' : 'pt-2';
  document.body.classList.toggle('dash-lock', isLocked);
  app.className = isLocked
    ? 'h-[100dvh] flex flex-col overflow-hidden'
    : 'min-h-screen pb-24 sm:pb-12';

  app.innerHTML = `
    ${renderHeader()}
    ${isLocked ? `
      <main class="w-full max-w-4xl mx-auto px-3 sm:px-4 md:px-6 ${lockedTopPad} pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] flex-1 min-h-0 flex flex-col overflow-hidden">
        ${mainHtml}
      </main>
    ` : `
      <main class="max-w-4xl mx-auto px-3 sm:px-4 md:px-6 ${scrollTopPad} pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))]">
        ${mainHtml}
      </main>
    `}
  `;

  renderModal(false);
  syncLiquidDock({
    onSelectTab: (tabId) => {
      closeQuickMenu();
      if (ui.tab !== tabId) {
        ui.tab = tabId;
        render();
      }
    }
  });
}

function bindMood2DGrid() {
  const grid = document.getElementById('mood-2d-grid');
  if (!grid || grid.dataset.bound === '1') return;
  grid.dataset.bound = '1';
  let dragging = false;
  let lastLevel = ui.moodLevel;
  let lastColor = '';
  const applyPointer = (ev) => {
    const rect = grid.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
    ui.moodPleasant = Math.round((1 + x * 9) * 10) / 10;
    ui.moodEnergy = Math.round((1 + (1 - y) * 9) * 10) / 10;
    ui.moodLevel = moodLevelFromPleasant(ui.moodPleasant);
    ui.moodEnergyLevel = ui.moodEnergy < 4 ? 'low' : ui.moodEnergy >= 7 ? 'high' : 'medium';

    const dot = document.getElementById('mood-2d-dot');
    const badge = document.getElementById('mood-2d-badge');
    const col = moodColorFromCoords(ui.moodEnergy, ui.moodPleasant);
    if (dot) {
      const dotX = Math.max(4, Math.min(96, x * 100));
      const dotY = Math.max(6, Math.min(94, y * 100));
      dot.style.left = `${dotX.toFixed(1)}%`;
      dot.style.top = `${dotY.toFixed(1)}%`;
      dot.style.background = col;
      dot.style.opacity = '1';
    }
    if (badge) {
      badge.textContent = moodFromCoords(ui.moodEnergy, ui.moodPleasant, store.state.lang);
      badge.style.color = col;
      badge.style.background = `${col}24`;
    }
    if (ui.moodLevel !== lastLevel || col !== lastColor) {
      lastLevel = ui.moodLevel;
      lastColor = col;
      syncQaHero('mood');
    }
  };
  grid.addEventListener('pointerdown', (ev) => {
    dragging = true;
    try { grid.setPointerCapture(ev.pointerId); } catch (_) {}
    applyPointer(ev);
  });
  grid.addEventListener('pointermove', (ev) => {
    if (!dragging) return;
    applyPointer(ev);
  });
  const finishDrag = (ev) => {
    if (!dragging) return;
    dragging = false;
    try { grid.releasePointerCapture(ev.pointerId); } catch (_) {}
    renderModal();
  };
  grid.addEventListener('pointerup', finishDrag);
  grid.addEventListener('pointercancel', finishDrag);
}

function getHeroMeta(cat) {
  if (cat === 'water') {
    return {
      dailyGoal: Math.max(50, Math.round(Number(store.state.profile.waterGoal) || 2100)),
      savedMl: getSavedMlForCat('water')
    };
  }
  if (cat === 'diuresis') {
    return {
      dailyGoal: Math.max(50, Math.round(Number(store.state.profile.diuresisGoal) || 1500)),
      savedMl: getSavedMlForCat('diuresis')
    };
  }
  return null;
}

function renderModal(refreshSubScreen = true) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  // In-place fast path: keep live <svg> mounted so transitions/keyframes/physics never reset or freeze
  if (refreshSubScreen) {
    const isModalQa = ui.modal === 'quickAdd';
    const isSubQa = !ui.modal && (ui.tab === 'widget' || ui.tab === 'add');
    if (isModalQa || isSubQa) {
      const container = isModalQa
        ? root
        : document.getElementById(ui.tab === 'widget' ? 'widget-screen-root' : 'add-screen-root');
      const cat = isSubQa && ui.tab === 'widget' ? (ui.widgetCat || ui.qaCat || 'food') : ui.qaCat;
      const stage = container ? container.querySelector('#qa-hero-stage') : null;
      const slot = container ? container.querySelector('#qa-controls-slot') : null;
      const editMatch = slot && slot.dataset.editing === String(Boolean(ui.editingId));
      if (stage && slot && stage.dataset.heroCat === cat && editMatch) {
        const activeEl = document.activeElement;
        const preserveId = activeEl && slot.contains(activeEl) && activeEl.id ? activeEl.id : null;
        let selStart = null, selEnd = null;
        if (preserveId) {
          try { selStart = activeEl.selectionStart; selEnd = activeEl.selectionEnd; } catch (_) {}
        }
        slot.innerHTML = renderQaControlsBody(cat);
        if (preserveId) {
          const nextEl = document.getElementById(preserveId);
          if (nextEl) {
            nextEl.focus();
            if (selStart !== null && selEnd !== null) {
              try { nextEl.setSelectionRange(selStart, selEnd); } catch (_) {}
            }
          }
        }
        if (cat === 'mood') bindMood2DGrid();
        syncQaHero(cat);
        return;
      }
    }
  }

  if (ui.modal === 'quickAdd') root.innerHTML = renderQuickAddModal();
  else if (ui.modal === 'versions') root.innerHTML = renderVersionsModal();
  else if (ui.modal === 'recipe') root.innerHTML = renderRecipeModal();
  else if (ui.modal === 'report') root.innerHTML = renderReportModal();
  else {
    root.innerHTML = '';
    if (refreshSubScreen) {
      if (ui.tab === 'widget') {
        const ws = document.getElementById('widget-screen-root');
        if (ws) ws.innerHTML = renderWidgetScreenInner();
      } else if (ui.tab === 'add') {
        const addEl = document.getElementById('add-screen-root');
        if (addEl) addEl.innerHTML = renderAddScreenInner();
      }
    }
  }

  bindMood2DGrid();
  bindActiveHeroPhysics();
}

function getSavedMlForCat(cat) {
  const byCat = getDayStats(ui.selectedDate).byCat || {};
  return (byCat[cat] || [])
    .filter(e => e.id !== ui.editingId)
    .reduce((s, e) => s + (Number(e.ml) || 0), 0);
}

function bindActiveHeroPhysics() {
  const svg = document.getElementById('qa-v32-svg');
  if (!svg) { stopV32HeroPhysics(); return; }
  const cat = svg.dataset.v32Cat;
  if (cat === 'water') {
    const dailyGoal = Math.max(50, Math.round(Number(store.state.profile.waterGoal) || 2100));
    initV32HeroPhysics({
      cat: 'water',
      dailyGoal,
      savedMl: getSavedMlForCat('water'),
      getDraftMl: () => ui.waterMl,
      setDraftMl: (v) => { ui.waterMl = Math.max(0, Math.min(Math.max(dailyGoal * 2, 4000), v)); },
      onCommit: () => renderModal()
    });
  } else if (cat === 'diuresis') {
    const dailyGoal = Math.max(50, Math.round(Number(store.state.profile.diuresisGoal) || 1500));
    initV32HeroPhysics({
      cat: 'diuresis',
      dailyGoal,
      savedMl: getSavedMlForCat('diuresis'),
      getDraftMl: () => ui.diuresisMl,
      setDraftMl: (v) => { ui.diuresisMl = Math.max(0, Math.min(Math.max(dailyGoal * 2, 4000), v)); },
      onCommit: () => renderModal()
    });
  } else if (cat === 'temp') {
    const getLastTemp = () => {
      const list = (getDayStats(ui.selectedDate).byCat?.temp || []).filter(e => e.id !== ui.editingId);
      return list.length ? Number(list[list.length - 1].tempC) : null;
    };
    initV32HeroPhysics({
      cat: 'temp',
      isEmptyTemp: () => (ui.tempC === null || ui.tempC === undefined || ui.tempC === '') && getLastTemp() === null,
      getTempC: () => (ui.tempC !== null && ui.tempC !== undefined && ui.tempC !== '') ? Number(ui.tempC) : (getLastTemp() ?? 36.6),
      setTempC: (v) => { ui.tempC = v; },
      onCommit: () => renderModal()
    });
  } else {
    stopV32HeroPhysics();
  }
}

function syncQaHero(cat) {
  const html = renderQaHeroStage(cat);
  if (updateV32HeroInPlace(cat, html, getHeroMeta(cat))) return;
  const el = document.getElementById('qa-hero-stage');
  if (el) {
    el.dataset.heroCat = cat;
    el.innerHTML = html;
    bindActiveHeroPhysics();
  }
}

const DEFAULT_FOOD_PER100 = { kcal: 180, p: 10.4, f: 5.6, c: 20, fiber: 3.2 };

function applyFoodGrams(grams) {
  ui.foodGrams = Math.max(0, Math.min(5000, Math.round(Number(grams) || 0)));
  const src = ui.selectedFood || ui.foodPer100 || DEFAULT_FOOD_PER100;
  const calc = calcNutrition(src, ui.foodGrams);
  ui.foodKcal = calc.kcal;
  ui.foodProtein = Math.round(calc.protein);
  ui.foodFat = Math.round(calc.fat);
  ui.foodCarbs = Math.round(calc.carbs);
  ui.foodFiber = Math.round(calc.fiber);
}

function refreshFoodPer100FromTotals() {
  const g = Math.max(1, Number(ui.foodGrams) || 250);
  const factor = 100 / g;
  ui.foodPer100 = {
    kcal: (Number(ui.foodKcal) || 0) * factor,
    p: (Number(ui.foodProtein) || 0) * factor,
    f: (Number(ui.foodFat) || 0) * factor,
    c: (Number(ui.foodCarbs) || 0) * factor,
    fiber: (Number(ui.foodFiber) || 0) * factor
  };
}

function initQaFormState(defaultCat = null, editEntry = null) {
  ui.editingId = editEntry ? editEntry.id : null;
  ui.qaCat = editEntry ? editEntry.category : (defaultCat || (ui.activeFilters.length === 1 ? ui.activeFilters[0] : 'food'));
  ui.qaTime = editEntry ? (editEntry.time || nowTimeStr()) : nowTimeStr();
  ui.qaNote = editEntry ? (editEntry.note || '') : '';
  ui.foodQuery = '';
  ui.foodApiResults = [];
  ui.foodApiStatus = 'idle';
  ui.foodBarcode = '';

  if (editEntry && editEntry.category === 'food') {
    ui.foodGrams = editEntry.grams || 250;
    const factor = 100 / Math.max(1, ui.foodGrams);
    ui.foodPer100 = {
      kcal: (editEntry.kcal || 0) * factor,
      p: (editEntry.protein || 0) * factor,
      f: (editEntry.fat || 0) * factor,
      c: (editEntry.carbs || 0) * factor,
      fiber: (editEntry.fiber || 0) * factor
    };
    ui.selectedFood = {
      id: 'edit', uk: editEntry.foodName, en: editEntry.foodName,
      kcal: editEntry.grams ? Math.round(editEntry.kcal / editEntry.grams * 100) : editEntry.kcal,
      p: editEntry.grams ? Math.round((editEntry.protein || 0) / editEntry.grams * 1000) / 10 : 0,
      f: editEntry.grams ? Math.round((editEntry.fat || 0) / editEntry.grams * 1000) / 10 : 0,
      c: editEntry.grams ? Math.round((editEntry.carbs || 0) / editEntry.grams * 1000) / 10 : 0,
      fiber: editEntry.grams ? Math.round((editEntry.fiber || 0) / editEntry.grams * 1000) / 10 : 0,
      unitG: 100, portionG: ui.foodGrams, source: editEntry.source || 'local'
    };
    ui.foodMealSlot = editEntry.mealSlot || 'lunch';
    ui.foodKcal = Math.max(0, Math.round(Number(editEntry.kcal) || 0));
    ui.foodProtein = Math.max(0, Math.round(Number(editEntry.protein) || 0));
    ui.foodCarbs = Math.max(0, Math.round(Number(editEntry.carbs) || 0));
    ui.foodFiber = Math.max(0, Math.round(Number(editEntry.fiber) || 0));
    ui.foodFat = Math.max(0, Math.round(Number(editEntry.fat) || 0));
    ui.qaNote = editEntry.foodName || editEntry.note || '';
  } else {
    ui.selectedFood = null;
    ui.foodGrams = 0;
    ui.foodPer100 = { ...DEFAULT_FOOD_PER100 };
    ui.foodKcal = 0;
    ui.foodProtein = 0;
    ui.foodCarbs = 0;
    ui.foodFiber = 0;
    ui.foodFat = 0;
    const hr = new Date().getHours();
    ui.foodMealSlot = hr < 11 ? 'breakfast' : hr < 16 ? 'lunch' : hr < 21 ? 'dinner' : 'snack';
  }
  ui.foodShowSearch = false;

  const useFormPrefs = !editEntry && versionRank(store.state.activeVersion) >= 7;
  const fp = useFormPrefs ? getFormPrefs() : null;
  const waterDrinks = getEntrySettings().water?.drinks || DRINK_TYPES;

  if (editEntry && editEntry.category === 'water') {
    ui.waterMl = editEntry.ml || 150;
    ui.waterDrink = editEntry.drinkType || 'water';
    ui.waterLogKcal = store.state.entries.some(e => e.linkedDrinkId === editEntry.id);
  } else {
    ui.waterMl = 0;
    ui.waterDrink = (fp && (waterDrinks.some(d => d.id === fp.waterDrink) || DRINK_TYPES.some(d => d.id === fp.waterDrink))) ? fp.waterDrink : 'water';
    ui.waterLogKcal = fp ? Boolean(fp.waterLogKcal) : false;
  }

  if (editEntry && editEntry.category === 'diuresis') {
    ui.diuresisMl = editEntry.ml || 150;
    ui.diuresisColor = normalizeDiuresisColor(editEntry.diuresisColor);
    ui.diuresisTags = [...(editEntry.diuresisTags || [])];
  } else {
    ui.diuresisMl = 0;
    ui.diuresisColor = fp ? normalizeDiuresisColor(fp.diuresisColor) : 'clear_yellow';
    ui.diuresisTags = [];
  }

  if (editEntry && editEntry.category === 'temp') {
    ui.tempC = editEntry.tempC || 36.6;
    ui.tempMethod = editEntry.method || 'axillary';
    ui.tempSymptoms = [...(editEntry.symptoms || [])];
    ui.tempMedTaken = Boolean(editEntry.medTaken);
    ui.tempMedName = editEntry.medName || 'Ібупрофен';
    ui.tempMedDose = editEntry.medDose || '400 мг';
  } else {
    ui.tempC = null;
    ui.tempMethod = (fp && fp.tempMethod) ? fp.tempMethod : 'axillary';
    ui.tempSymptoms = [];
    ui.tempMedTaken = false;
    if (fp) {
      ui.tempMedName = fp.tempMedName || 'Ібупрофен';
      ui.tempMedDose = fp.tempMedDose || '400 мг';
    }
  }

  if (editEntry && editEntry.category === 'bp') {
    ui.bpSys = editEntry.sys || 120; ui.bpDia = editEntry.dia || 80; ui.bpPulse = editEntry.pulse || 72;
    ui.bpContext = [...(editEntry.bpContext || ['left', 'rest'])];
    ui.bpMedTaken = Boolean(editEntry.bpMedTaken);
  } else {
    ui.bpSys = null; ui.bpDia = null; ui.bpPulse = null;
    ui.bpContext = [fp?.bpArm === 'right' ? 'right' : 'left', 'rest'];
    ui.bpMedTaken = false;
  }

  if (editEntry && editEntry.category === 'spo2') {
    ui.spo2Val = editEntry.spo2 || 98;
    ui.spo2Pulse = editEntry.pulse || 72;
    ui.spo2Context = [...(editEntry.spo2Context || ['rest'])];
  } else {
    ui.spo2Val = null; ui.spo2Pulse = null;
    ui.spo2Context = [fp?.spo2State === 'activity' ? 'activity' : 'rest'];
  }

  if (editEntry && editEntry.category === 'stool') {
    ui.stoolBristol = editEntry.bristol || 4;
    ui.stoolAmount = editEntry.stoolAmount || 'medium';
    ui.stoolColor = editEntry.stoolColor || 'brown';
    ui.stoolTags = [...(editEntry.stoolTags || [])];
    ui.stoolDiscomfort = ui.stoolTags.includes('pain');
  } else {
    ui.stoolBristol = null; ui.stoolAmount = null;
    ui.stoolColor = (fp && STOOL_COLORS.some(c => c.id === fp.stoolColor)) ? fp.stoolColor : 'brown';
    ui.stoolTags = []; ui.stoolDiscomfort = false;
  }
  ui.stoolCountDelta = 0;

  if (editEntry && editEntry.category === 'weight') {
    ui.weightKg = editEntry.weightKg || store.state.profile.weightKg || 70;
    ui.weightContext = [...(editEntry.weightContext || ['fasting'])];
  } else {
    ui.weightKg = null;
    ui.weightContext = [fp?.weightState === 'afterMeal' ? 'afterMeal' : 'fasting'];
  }

  if (editEntry && editEntry.category === 'mood') {
    ui.moodEnergy = editEntry.moodEnergy || 5.5;
    ui.moodPleasant = editEntry.moodPleasant || 7.8;
    ui.moodLevel = moodLevelFromPleasant(ui.moodPleasant);
    ui.moodEnergyLevel = ui.moodEnergy < 4 ? 'low' : ui.moodEnergy >= 7 ? 'high' : 'medium';
    ui.moodTriggers = [...(editEntry.moodTriggers || [])];
  } else {
    ui.moodLevel = null;
    ui.moodEnergyLevel = null;
    ui.moodEnergy = null;
    ui.moodPleasant = null;
    ui.moodTriggers = [];
  }
}

function openQuickAdd(defaultCat = null, editEntry = null) {
  if (ui.tab !== 'add' && ui.tab !== 'widget') {
    ui.prevTab = ui.tab || 'dashboard';
  } else if (ui.tab === 'widget') {
    ui.prevTab = 'dashboard';
  }
  initQaFormState(defaultCat, editEntry);
  ui.modal = null;
  ui.widgetCat = null;
  ui.tab = 'add';
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function openWidgetScreen(cat, editEntry = null, returnTab = null) {
  ui.widgetReturnTab = returnTab || (ui.tab === 'widget' ? (ui.widgetReturnTab || 'dashboard') : (ui.tab === 'day' || ui.tab === 'calendar' ? ui.tab : 'dashboard'));
  initQaFormState(cat, editEntry);
  ui.modal = null;
  ui.widgetCat = cat;
  ui.tab = 'widget';
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function saveQuickAdd() {
  const rank = versionRank(store.state.activeVersion);
  const timeVal = document.getElementById('qa-time')?.value || ui.qaTime || nowTimeStr();
  const noteVal = document.getElementById('qa-note')?.value ?? ui.qaNote ?? '';
  const base = {
    id: ui.editingId || uid(),
    date: ui.selectedDate,
    time: timeVal,
    category: ui.qaCat,
    note: noteVal.trim()
  };

  let extraEntries = [];

  if (ui.qaCat === 'food') {
    const kcalVal = Math.max(0, Math.round(Number(ui.foodKcal) || 0));
    if (kcalVal <= 0 && !noteVal.trim() && !ui.selectedFood && (Number(ui.foodGrams) || 0) <= 0) {
      showToast(store.state.lang === 'uk' ? 'Вкажіть вагу, калорії або страву' : 'Enter weight, calories, or dish');
      return;
    }
    const slotObj = MEAL_SLOTS.find(s => s.id === ui.foodMealSlot);
    const defaultDish = slotObj ? (store.state.lang === 'uk' ? slotObj.uk : slotObj.en) : tr('cat_food');
    const dishName = noteVal.trim()
      || (ui.selectedFood ? (store.state.lang === 'uk' ? ui.selectedFood.uk : ui.selectedFood.en) : '')
      || defaultDish;
    Object.assign(base, {
      foodName: dishName,
      mealSlot: ui.foodMealSlot || 'lunch',
      grams: Math.max(1, Math.round(Number(ui.foodGrams) || 250)),
      kcal: kcalVal,
      protein: Math.max(0, Math.round((Number(ui.foodProtein) || 0) * 10) / 10),
      fat: Math.max(0, Math.round((Number(ui.foodFat) || 0) * 10) / 10),
      carbs: Math.max(0, Math.round((Number(ui.foodCarbs) || 0) * 10) / 10),
      fiber: Math.max(0, Math.round((Number(ui.foodFiber) || 0) * 10) / 10),
      source: ui.selectedFood?.source || 'manual'
    });
  } else if (ui.qaCat === 'water') {
    const mlRaw = Number(document.getElementById('qa-water-custom')?.value ?? ui.waterMl);
    const ml = Math.round(Number.isFinite(mlRaw) ? mlRaw : 0);
    if (ml <= 0 || ml > 5000) {
      showToast(store.state.lang === 'uk' ? 'Обʼєм має бути від 1 до 5000 мл' : 'Volume must be 1–5000 ml');
      return;
    }
    const esDrinks = getEntrySettings().water.drinks || [];
    const dr = esDrinks.find(d => d.id === ui.waterDrink) || DRINK_TYPES.find(d => d.id === ui.waterDrink) || esDrinks[0] || DRINK_TYPES[0];
    const eff = Math.round(ml * (rank >= 3 ? dr.factor : 1));
    const caf = Math.round((ml / 100) * dr.cafPer100);
    const dk = Math.round((ml / 100) * dr.kcalPer100);
    Object.assign(base, {
      ml, effectiveMl: eff, drinkType: dr.id, hydrationFactor: dr.factor, caffeineMg: caf, drinkKcal: dk
    });
    if (rank >= 3 && ui.waterLogKcal && dk >= 10 && !ui.editingId) {
      extraEntries.push({
        id: uid(), date: ui.selectedDate, time: timeVal, category: 'food',
        foodName: `${store.state.lang === 'uk' ? dr.uk : dr.en} (${ml} мл)`,
        mealSlot: 'snack', grams: ml, kcal: dk, protein: 0, fat: 0, carbs: Math.round(dk / 4), fiber: 0,
        source: 'drink', linkedDrinkId: base.id, note: ''
      });
    }
  } else if (ui.qaCat === 'diuresis') {
    const mlRaw = Number(document.getElementById('qa-diuresis-custom')?.value ?? ui.diuresisMl);
    const ml = Math.round(Number.isFinite(mlRaw) ? mlRaw : 0);
    if (ml <= 0 || ml > 5000) {
      showToast(store.state.lang === 'uk' ? 'Обʼєм має бути від 1 до 5000 мл' : 'Volume must be 1–5000 ml');
      return;
    }
    Object.assign(base, {
      ml,
      diuresisColor: normalizeDiuresisColor(ui.diuresisColor),
      diuresisTags: [...ui.diuresisTags]
    });
  } else if (ui.qaCat === 'temp') {
    const rawStr = document.getElementById('qa-temp-input')?.value;
    const tRaw = (rawStr !== undefined && rawStr !== '') ? Number(rawStr) : ui.tempC;
    if (tRaw === null || tRaw === undefined || Number.isNaN(Number(tRaw))) {
      showToast(store.state.lang === 'uk' ? 'Введіть або оберіть температуру' : 'Enter or select temperature');
      return;
    }
    const medName = document.getElementById('qa-med-name')?.value?.trim() || ui.tempMedName;
    const medDose = document.getElementById('qa-med-dose')?.value?.trim() || ui.tempMedDose;
    Object.assign(base, {
      tempC: Math.round(clampNum(tRaw, 34.0, 43.0, 36.6) * 10) / 10,
      method: ui.tempMethod,
      symptoms: [...ui.tempSymptoms],
      medTaken: Boolean(ui.tempMedTaken),
      medName: ui.tempMedTaken ? medName : '',
      medDose: ui.tempMedTaken ? medDose : ''
    });
  } else if (ui.qaCat === 'bp') {
    const sysRaw = document.getElementById('qa-bp-sys')?.value;
    const diaRaw = document.getElementById('qa-bp-dia')?.value;
    const sys = Math.round(Number((sysRaw !== undefined && sysRaw !== '') ? sysRaw : ui.bpSys) || 0);
    const dia = Math.round(Number((diaRaw !== undefined && diaRaw !== '') ? diaRaw : ui.bpDia) || 0);
    if (sys < 50 || sys > 260 || dia < 30 || dia > 180) {
      showToast(store.state.lang === 'uk' ? 'Введіть коректний тиск (SYS 50–260, DIA 30–180)' : 'Enter valid BP (SYS 50–260, DIA 30–180)');
      return;
    }
    if (sys <= dia) {
      showToast(store.state.lang === 'uk' ? 'Систолічний тиск (SYS) має бути більшим за діастолічний (DIA)' : 'Systolic (SYS) must be greater than Diastolic (DIA)');
      return;
    }
    const pulseRaw = document.getElementById('qa-bp-pulse')?.value;
    const pulse = Math.round(clampNum((pulseRaw !== undefined && pulseRaw !== '') ? pulseRaw : (ui.bpPulse ?? 72), 25, 240, 72));
    Object.assign(base, {
      sys, dia, pulse, bpContext: [...ui.bpContext], bpMedTaken: Boolean(ui.bpMedTaken)
    });
  } else if (ui.qaCat === 'spo2') {
    const rawStr = document.getElementById('qa-spo2-val')?.value;
    const spRaw = (rawStr !== undefined && rawStr !== '') ? Number(rawStr) : ui.spo2Val;
    if (spRaw === null || spRaw === undefined || Number.isNaN(Number(spRaw))) {
      showToast(store.state.lang === 'uk' ? 'Введіть або оберіть сатурацію (%)' : 'Enter or select SpO₂ (%)');
      return;
    }
    const spo2 = Math.round(clampNum(spRaw, 50, 100, 98));
    const pulseRaw = document.getElementById('qa-spo2-pulse')?.value;
    const pulse = Math.round(clampNum((pulseRaw !== undefined && pulseRaw !== '') ? pulseRaw : (ui.spo2Pulse ?? 72), 25, 240, 72));
    Object.assign(base, {
      spo2, pulse, spo2Context: [...ui.spo2Context]
    });
  } else if (ui.qaCat === 'stool') {
    if (ui.stoolBristol === null || ui.stoolBristol === undefined) {
      showToast(store.state.lang === 'uk' ? 'Оберіть тип за Бристольською шкалою (1–7)' : 'Select Bristol scale type (1–7)');
      return;
    }
    Object.assign(base, {
      bristol: Math.round(clampNum(ui.stoolBristol, 1, 7, 4)),
      stoolAmount: ['small', 'medium', 'large'].includes(ui.stoolAmount) ? ui.stoolAmount : 'medium',
      stoolColor: STOOL_COLORS.some(c => c.id === ui.stoolColor) ? ui.stoolColor : 'brown',
      stoolTags: [...ui.stoolTags]
    });
  } else if (ui.qaCat === 'weight') {
    const rawStr = document.getElementById('qa-weight-kg')?.value;
    const wRaw = (rawStr !== undefined && rawStr !== '') ? Number(rawStr) : ui.weightKg;
    if (wRaw === null || wRaw === undefined || Number.isNaN(Number(wRaw))) {
      showToast(store.state.lang === 'uk' ? 'Введіть або оберіть вагу (кг)' : 'Enter or select weight (kg)');
      return;
    }
    const weightKg = Math.round(clampNum(wRaw, WEIGHT_MIN_KG, WEIGHT_MAX_KG, 70) * 10) / 10;
    Object.assign(base, {
      weightKg,
      weightContext: [...ui.weightContext]
    });
    if (!ui.editingId && ui.selectedDate === todayStr()) {
      store.state.profile.weightKg = weightKg;
    }
  } else if (ui.qaCat === 'mood') {
    if (ui.moodLevel === null && ui.moodPleasant === null) {
      showToast(store.state.lang === 'uk' ? 'Оберіть настрій або торкніться поля' : 'Select mood or tap the pad');
      return;
    }
    const energy = Math.round(clampNum(ui.moodEnergy, 1, 10, 5.5) * 10) / 10;
    const pleasant = Math.round(clampNum(ui.moodPleasant, 1, 10, 7.8) * 10) / 10;
    Object.assign(base, {
      moodEnergy: energy,
      moodPleasant: pleasant,
      moodLabel: moodFromCoords(energy, pleasant, store.state.lang),
      moodTriggers: [...ui.moodTriggers]
    });
  }

  if (ui.editingId) {
    const idx = store.state.entries.findIndex(e => e.id === ui.editingId);
    if (idx >= 0) store.state.entries[idx] = base;
    if (ui.qaCat === 'water') {
      const linkedIdx = store.state.entries.findIndex(e => e.linkedDrinkId === ui.editingId);
      const esDrinks = getEntrySettings().water.drinks || [];
      const dr = esDrinks.find(d => d.id === base.drinkType) || DRINK_TYPES.find(d => d.id === base.drinkType) || esDrinks[0] || DRINK_TYPES[0];
      const shouldKeepLinked = rank >= 3 && ui.waterLogKcal && (base.drinkKcal || 0) >= 10;
      if (linkedIdx >= 0 && shouldKeepLinked) {
        Object.assign(store.state.entries[linkedIdx], {
          date: base.date,
          time: base.time,
          foodName: `${store.state.lang === 'uk' ? dr.uk : dr.en} (${base.ml} мл)`,
          grams: base.ml,
          kcal: base.drinkKcal,
          carbs: Math.round(base.drinkKcal / 4)
        });
      } else if (linkedIdx >= 0 && !shouldKeepLinked) {
        store.state.entries.splice(linkedIdx, 1);
      } else if (linkedIdx < 0 && shouldKeepLinked) {
        store.state.entries.push({
          id: uid(), date: base.date, time: base.time, category: 'food',
          foodName: `${store.state.lang === 'uk' ? dr.uk : dr.en} (${base.ml} мл)`,
          mealSlot: 'snack', grams: base.ml, kcal: base.drinkKcal, protein: 0, fat: 0,
          carbs: Math.round(base.drinkKcal / 4), fiber: 0, source: 'drink', linkedDrinkId: base.id, note: ''
        });
      }
    }
  } else {
    store.state.entries.push(base, ...extraEntries);
  }

  const isCriticalBP = ui.qaCat === 'bp' && (base.sys >= 180 || base.dia >= 120);
  const isCriticalTemp = ui.qaCat === 'temp' && base.tempC >= 40.0;

  // Cache per-category context preferences for faster repeat logging (v1.3)
  const fpSave = getFormPrefs();
  if (ui.qaCat === 'water') {
    fpSave.waterDrink = base.drinkType || 'water';
    fpSave.waterLogKcal = Boolean(ui.waterLogKcal);
  } else if (ui.qaCat === 'diuresis') {
    fpSave.diuresisColor = base.diuresisColor || 'clear_yellow';
  } else if (ui.qaCat === 'temp') {
    fpSave.tempMethod = base.method || 'axillary';
    if (base.medTaken && base.medName) fpSave.tempMedName = base.medName;
    if (base.medTaken && base.medDose) fpSave.tempMedDose = base.medDose;
  } else if (ui.qaCat === 'bp') {
    fpSave.bpArm = (base.bpContext || []).includes('right') ? 'right' : 'left';
  } else if (ui.qaCat === 'spo2') {
    fpSave.spo2State = (base.spo2Context || []).includes('activity') ? 'activity' : 'rest';
  } else if (ui.qaCat === 'weight') {
    fpSave.weightState = (base.weightContext || []).includes('afterMeal') ? 'afterMeal' : 'fasting';
  } else if (ui.qaCat === 'stool') {
    fpSave.stoolColor = base.stoolColor || 'brown';
  }

  persistState();
  const fromWidget = ui.tab === 'widget' && !ui.modal;
  const fromAdd = ui.tab === 'add' && !ui.modal;
  ui.modal = null;
  ui.editingId = null;
  if (fromWidget) {
    ui.tab = ui.widgetReturnTab || 'dashboard';
    ui.widgetCat = null;
    ui.widgetReturnTab = null;
  } else if (fromAdd) {
    ui.tab = ui.prevTab || 'dashboard';
  }
  render();
  if (isCriticalBP) {
    showToast(store.state.lang === 'uk'
      ? '⚠️ Критичний тиск (≥180/120)! Негайно зверніться до лікаря.'
      : '⚠️ Critical BP (≥180/120)! Seek immediate medical attention.');
  } else if (isCriticalTemp) {
    showToast(store.state.lang === 'uk'
      ? '⚠️ Критична температура (≥40°C)! Негайно зверніться до лікаря.'
      : '⚠️ Critical temperature (≥40°C)! Seek immediate medical attention.');
  } else {
    showToast(tr('toastSaved'));
  }
}

function deleteEntryWithLinked(id) {
  if (!id) return false;
  const uk = store.state.lang === 'uk';
  const hasLinked = store.state.entries.some(e => e.linkedDrinkId === id);
  const msg = hasLinked
    ? (uk ? 'Видалити цей запис і повʼязані калорії напою?' : 'Delete this entry and its linked drink calories?')
    : (uk ? 'Видалити цей запис?' : 'Delete this entry?');
  if (!window.confirm(msg)) return false;
  store.state.entries = store.state.entries.filter(e => e.id !== id && e.linkedDrinkId !== id);
  return true;
}

function exportCSV() {
  const header = ['Date','Time','Category','Summary','Kcal','Protein','Fat','Carbs','Water_ml','Effective_ml','Caffeine_mg','Diuresis_ml','Diuresis_Color','Temp_C','Med','BP_SYS','BP_DIA','Pulse','SpO2_pct','Stool_Bristol','Stool_Amount','Weight_kg','Mood_Energy','Mood_Pleasant','Note'];
  const rows = getVisibleEntries()
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
    .map(e => [
      e.date, e.time, e.category,
      e.foodName || e.drinkType || e.moodLabel || (e.category === 'diuresis' ? 'diuresis' : (e.category === 'spo2' ? 'spo2' : (e.category === 'stool' ? 'stool' : (e.category === 'weight' ? 'weight' : '')))),
      e.kcal ?? '', e.protein ?? '', e.fat ?? '', e.carbs ?? '',
      e.category === 'water' ? (e.ml ?? '') : '', e.effectiveMl ?? '', e.caffeineMg ?? '',
      e.category === 'diuresis' ? (e.ml ?? '') : '', e.diuresisColor ?? '',
      e.tempC ?? '', e.medTaken ? `${e.medName} ${e.medDose}` : '',
      e.sys ?? '', e.dia ?? '', e.pulse ?? '',
      e.spo2 ?? '',
      e.bristol ?? '', e.stoolAmount ?? '',
      e.weightKg ?? '',
      e.moodEnergy ?? '', e.moodPleasant ?? '',
      (e.note || '').replace(/"/g, '""')
    ].map(v => `"${v}"`).join(','));
  const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `artorias_export_${todayStr()}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(store.state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `artorias_backup_${store.state.activeVersion}_${todayStr()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildShareLink(sh) {
  const cutoff = sh.days ? addDays(todayStr(), -(sh.days - 1)) : '0000-01-01';
  const filtered = store.state.entries
    .filter(e => sh.categories.includes(e.category) && e.date >= cutoff)
    .map(e => sh.hideNotes ? Object.assign({}, e, { note: '' }) : e);
  const payload = {
    share: sh,
    profile: { name: store.state.profile.name, kcalGoal: store.state.profile.kcalGoal, waterGoal: store.state.profile.waterGoal },
    entries: filtered.slice(-80)
  };
  const b64 = encodeBase64Utf8(JSON.stringify(payload));
  const base = location.href.split('#')[0];
  return `${base}#artorias_share=${b64}`;
}

// Global click handler
document.addEventListener('click', (ev) => {
  if (isQuickMenuOpen() && !ev.target.closest('#quick-menu, #fab-btn')) {
    closeQuickMenu();
  }
  const btn = ev.target.closest('[data-action]');
  if (!btn) return;
  const act = btn.dataset.action;

  if (act === 'set-tab') { closeQuickMenu(); ui.tab = btn.dataset.tab; render(); }
  else if (act === 'toggle-quick-menu') { toggleQuickMenu(); }
  else if (act === 'dock-quick-pick') { closeQuickMenu(); openWidgetScreen(btn.dataset.cat, null, ui.tab); }
  else if (act === 'open-day-tab') {
    if (btn.dataset.date) { ui.selectedDate = btn.dataset.date; ui.cursorDate = btn.dataset.date; }
    ui.tab = 'day'; render();
  }
  else if (act === 'go-calendar') { ui.cursorDate = ui.selectedDate; ui.tab = 'calendar'; render(); }
  else if (act === 'dash-today') { ui.selectedDate = todayStr(); ui.cursorDate = todayStr(); render(); }
  else if (act === 'dash-prev' || act === 'dash-next') {
    const next = addDays(ui.selectedDate, act === 'dash-next' ? 1 : -1);
    ui.selectedDate = next; ui.cursorDate = next; render();
  }
  else if (act === 'toggle-theme') {
    applyTheme(isDarkActive() ? 'light' : 'dark');
    render();
  }
  else if (act === 'toggle-lang') { store.state.lang = store.state.lang === 'uk' ? 'en' : 'uk'; persistState(); render(); }
  else if (act === 'toggle-sick') { store.state.profile.sickMode = !store.state.profile.sickMode; persistState(); render(); }
  else if (act === 'exit-guest') { ui.guestShare = null; if (location.hash.startsWith('#artorias_share=')) history.replaceState(null, '', location.pathname); store.state = loadState(); render(); }
  else if (act === 'open-versions') { ui.modal = 'versions'; renderModal(); }
  else if (act === 'close-modal') { ui.modal = null; ui.editingId = null; renderModal(); }
  else if (act === 'close-modal-bg') { if (ev.target === btn) { ui.modal = null; ui.editingId = null; renderModal(); } }
  else if (act === 'set-cal-view') {
    const nextView = btn.dataset.view;
    if (nextView && nextView !== ui.calView) {
      const order = { week: 0, month: 1, year: 2 };
      const curOrder = order[ui.calView === 'day' ? 'month' : ui.calView] ?? 1;
      const nextOrder = order[nextView] ?? 1;
      setPendingCalendarAnim('y', nextOrder > curOrder ? 1 : -1);
      ui.calView = nextView;
      if (nextView === 'week' || nextView === 'month') ui.cursorDate = ui.selectedDate;
      render();
    }
  }
  else if (act === 'cal-today') {
    const td = todayStr();
    const curD = parseDate(ui.cursorDate);
    const tdD = parseDate(td);
    if (ui.calView === 'year') {
      if (curD.getFullYear() !== tdD.getFullYear()) setPendingCalendarAnim('x', tdD.getFullYear() > curD.getFullYear() ? 1 : -1);
    } else if (ui.calView === 'week') {
      const curW = getWeekStart(ui.cursorDate), tdW = getWeekStart(td);
      if (curW !== tdW) setPendingCalendarAnim('x', tdW > curW ? 1 : -1);
    } else {
      const curIdx = curD.getFullYear() * 12 + curD.getMonth();
      const tdIdx = tdD.getFullYear() * 12 + tdD.getMonth();
      if (curIdx !== tdIdx) setPendingCalendarAnim('x', tdIdx > curIdx ? 1 : -1);
    }
    ui.cursorDate = td;
    ui.selectedDate = td;
    render();
  }
  else if (act === 'cal-prev' || act === 'cal-next') {
    const dir = act === 'cal-next' ? 1 : -1;
    setPendingCalendarAnim('x', dir);
    const d = parseDate(ui.cursorDate);
    if (ui.calView === 'month') { d.setDate(1); d.setMonth(d.getMonth() + dir); }
    else if (ui.calView === 'year') d.setFullYear(d.getFullYear() + dir);
    else if (ui.calView === 'week') d.setDate(d.getDate() + dir * 7);
    else { d.setDate(d.getDate() + dir); ui.selectedDate = fmtDate(d); }
    ui.cursorDate = fmtDate(d);
    render();
  }
  else if (act === 'select-month-date') {
    ui.selectedDate = btn.dataset.date;
    ui.cursorDate = btn.dataset.date;
    render();
  }
  else if (act === 'select-date') {
    ui.selectedDate = btn.dataset.date;
    ui.cursorDate = btn.dataset.date;
    ui.activeFilters = [];
    ui.tab = 'day';
    render();
  }
  else if (act === 'jump-month') {
    setPendingCalendarAnim('y', -1);
    ui.cursorDate = `${btn.dataset.year}-${String(Number(btn.dataset.month) + 1).padStart(2, '0')}-01`;
    ui.calView = 'month';
    render();
  }
  else if (act === 'jump-day') {
    ui.selectedDate = btn.dataset.date;
    ui.cursorDate = btn.dataset.date;
    ui.activeFilters = [];
    ui.tab = 'day';
    render();
  }
  else if (act === 'filter-clear') { ui.activeFilters = []; render(); }
  else if (act === 'filter-toggle') {
    const c = btn.dataset.cat;
    ui.activeFilters = ui.activeFilters.includes(c) ? ui.activeFilters.filter(x => x !== c) : [...ui.activeFilters, c];
    render();
  }
  else if (act === 'offline-status-info') {
    showToast(tr('offlineSavedHint'));
  }
  else if (act === 'apply-sw-update') {
    if (typeof window.__artoriasApplyUpdate === 'function') window.__artoriasApplyUpdate();
    else location.reload();
  }
  else if (act === 'qa-repeat-last') {
    const cat = btn.dataset.cat || ui.qaCat;
    const candidates = store.state.entries.filter(e => e.category === cat && e.id !== ui.editingId);
    if (!candidates.length) return;
    const last = candidates.reduce((best, cur) =>
      (`${cur.date || ''}T${cur.time || ''}` >= `${best.date || ''}T${best.time || ''}` ? cur : best)
    );
    if (cat === 'water') {
      ui.waterMl = Math.max(0, Math.round(Number(last.ml) || 0));
      ui.waterDrink = last.drinkType || ui.waterDrink;
    } else if (cat === 'diuresis') {
      ui.diuresisMl = Math.max(0, Math.round(Number(last.ml) || 0));
      ui.diuresisColor = normalizeDiuresisColor(last.diuresisColor);
      ui.diuresisTags = [...(last.diuresisTags || [])];
    } else if (cat === 'temp') {
      ui.tempC = Math.round(clampNum(last.tempC, 34.0, 43.0, 36.6) * 10) / 10;
      ui.tempMethod = last.method || ui.tempMethod;
      ui.tempSymptoms = [...(last.symptoms || [])];
      ui.tempMedTaken = Boolean(last.medTaken);
      if (last.medName) ui.tempMedName = last.medName;
      if (last.medDose) ui.tempMedDose = last.medDose;
    } else if (cat === 'bp') {
      ui.bpSys = Number(last.sys) || 120;
      ui.bpDia = Number(last.dia) || 80;
      ui.bpPulse = Number(last.pulse) || 72;
      ui.bpContext = [...(last.bpContext || ui.bpContext)];
      ui.bpMedTaken = Boolean(last.bpMedTaken);
    } else if (cat === 'spo2') {
      ui.spo2Val = Number(last.spo2) || 98;
      ui.spo2Pulse = Number(last.pulse) || 72;
      ui.spo2Context = [...(last.spo2Context || ui.spo2Context)];
    } else if (cat === 'stool') {
      ui.stoolBristol = Math.max(1, Math.min(7, Number(last.bristol) || 4));
      ui.stoolAmount = last.stoolAmount || 'medium';
      ui.stoolColor = last.stoolColor || 'brown';
      ui.stoolTags = [...(last.stoolTags || [])];
      ui.stoolDiscomfort = ui.stoolTags.includes('pain');
    } else if (cat === 'weight') {
      ui.weightKg = Math.round(clampNum(last.weightKg, WEIGHT_MIN_KG, WEIGHT_MAX_KG, 70) * 10) / 10;
      ui.weightContext = [...(last.weightContext || ui.weightContext)];
    } else if (cat === 'food') {
      ui.foodGrams = Math.max(0, Math.round(Number(last.grams) || 100));
      ui.foodKcal = Math.max(0, Math.round(Number(last.kcal) || 0));
      ui.foodProtein = Math.max(0, Math.round(Number(last.protein) || 0));
      ui.foodFat = Math.max(0, Math.round(Number(last.fat) || 0));
      ui.foodCarbs = Math.max(0, Math.round(Number(last.carbs) || 0));
      ui.foodFiber = Math.max(0, Math.round(Number(last.fiber) || 0));
      ui.foodMealSlot = last.mealSlot || ui.foodMealSlot;
      ui.qaNote = last.foodName || last.note || '';
      refreshFoodPer100FromTotals();
    } else if (cat === 'mood') {
      ui.moodEnergy = clampNum(last.moodEnergy, 1, 10, 5.5);
      ui.moodPleasant = clampNum(last.moodPleasant, 1, 10, 7.8);
      ui.moodLevel = moodLevelFromPleasant(ui.moodPleasant);
      ui.moodEnergyLevel = ui.moodEnergy < 4 ? 'low' : ui.moodEnergy >= 7 ? 'high' : 'medium';
      ui.moodTriggers = [...(last.moodTriggers || [])];
    }
    renderModal();
  }
  else if (act === 'toggle-legend') { ui.showLegend = !ui.showLegend; render(); }
  else if (act === 'open-quick-add') {
    closeQuickMenu();
    if (btn.dataset.date) {
      ui.selectedDate = btn.dataset.date;
      ui.cursorDate = btn.dataset.date;
    }
    openQuickAdd();
  }
  else if (act === 'quick-cat') { openQuickAdd(btn.dataset.cat); }
  else if (act === 'quick-water') {
    const ml = Number(btn.dataset.ml) || 250;
    store.state.entries.push({
      id: uid(), date: ui.selectedDate, time: nowTimeStr(), category: 'water',
      ml, effectiveMl: ml, drinkType: 'water', hydrationFactor: 1, caffeineMg: 0, drinkKcal: 0, note: ''
    });
    persistState(); render(); showToast(`💧 +${ml} ${tr('ml')}`);
  }
  else if (act === 'widget-diuresis-color') {
    ui.widgetDiuresisColor = btn.dataset.color || 'pale';
    render();
  }
  else if (act === 'quick-diuresis') {
    const ml = Number(btn.dataset.ml) || 250;
    const colorId = btn.dataset.color || ui.widgetDiuresisColor || 'pale';
    const colObj = DIURESIS_COLORS.find(c => c.id === colorId) || DIURESIS_COLORS[1];
    store.state.entries.push({
      id: uid(), date: ui.selectedDate, time: nowTimeStr(), category: 'diuresis',
      ml, diuresisColor: colObj.id, diuresisTags: [], note: ''
    });
    persistState(); render(); showToast(`🟣 ${tr('cat_diuresis')} +${ml} ${tr('ml')} · ${store.state.lang === 'uk' ? colObj.uk : colObj.en}`);
  }
  else if (act === 'open-widget-screen') { closeQuickMenu(); openWidgetScreen(btn.dataset.cat); }
  else if (act === 'close-widget-screen') {
    const ret = ui.widgetReturnTab || 'dashboard';
    ui.editingId = null; ui.widgetCat = null; ui.widgetReturnTab = null; ui.tab = ret; render();
  }
  else if (act === 'close-add-screen') { ui.editingId = null; ui.tab = ui.prevTab || 'dashboard'; render(); }
  else if (act === 'open-achievements') { ui.tab = 'achievements'; render(); }
  else if (act === 'close-achievements') { ui.tab = 'dashboard'; render(); }
  else if (act === 'open-settings') {
    closeQuickMenu();
    if (ui.tab === 'settings') {
      ui.tab = ui.prevTab || 'dashboard';
    } else {
      if (ui.tab !== 'widget' && ui.tab !== 'add' && ui.tab !== 'achievements') {
        ui.prevTab = ui.tab || 'dashboard';
      }
      ui.tab = 'settings';
    }
    render();
  }
  else if (act === 'close-settings') { ui.tab = ui.prevTab || 'dashboard'; render(); }
  else if (act === 'open-advanced-settings') {
    if (ui.tab !== 'advancedSettings') {
      ui.advSettingsReturnTab = ui.tab || 'settings';
    }
    ui.advSettingsSection = btn.dataset.cat || null;
    ui.tab = 'advancedSettings';
    render();
    if (ui.advSettingsSection) {
      const targetId = `adv-sec-${ui.advSettingsSection}`;
      requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }
  else if (act === 'close-advanced-settings') {
    ui.tab = ui.advSettingsReturnTab || 'settings';
    ui.advSettingsSection = null;
    render();
  }
  else if (act === 'adv-jump-cat') {
    ui.advSettingsSection = btn.dataset.cat || null;
    render();
    if (ui.advSettingsSection) {
      const targetId = `adv-sec-${ui.advSettingsSection}`;
      requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }
  else if (act === 'adv-toggle-stool-color') {
    const es = getEntrySettings();
    const colId = btn.dataset.color;
    const valid = STOOL_COLORS.some(c => c.id === colId);
    if (valid) {
      const list = es.stool.colors || [];
      if (list.includes(colId)) {
        if (list.length <= 1) {
          showToast(store.state.lang === 'uk' ? 'Залиште хоча б 1 колір' : 'Keep at least 1 color');
          return;
        }
        es.stool.colors = list.filter(x => x !== colId);
      } else {
        es.stool.colors = [...list, colId];
      }
      persistState();
      render();
    }
  }
  else if (act === 'adv-reset-cat') {
    const cat = btn.dataset.cat;
    const defaults = createDefaultEntrySettings();
    if (defaults[cat]) {
      const es = getEntrySettings();
      es[cat] = defaults[cat];
      persistState();
      render();
      showToast(tr('toastRestored'));
    }
  }
  else if (act === 'adv-remove-item') {
    const { cat, field } = btn.dataset;
    const idx = Number(btn.dataset.idx);
    const es = getEntrySettings();
    const list = es[cat]?.[field];
    if (Array.isArray(list) && idx >= 0 && idx < list.length) {
      const mustKeepOne = (cat === 'water' || cat === 'diuresis' || cat === 'temp' || cat === 'bp' || cat === 'spo2') && field === 'presets'
        || (cat === 'water' && field === 'drinks')
        || (cat === 'food' && field === 'kcalPresets');
      if (mustKeepOne && list.length <= 1) return;
      list.splice(idx, 1);
      if (cat === 'stool' && field === 'tags') es.stool.tagsCustomized = true;
      persistState();
      render();
    }
  }
  else if (act === 'adv-add-item') {
    const { cat, field } = btn.dataset;
    const es = getEntrySettings();
    const uk = store.state.lang === 'uk';
    const addNum = (inputId, min, max, roundFn, targetList, maxLen = 8) => {
      const el = document.getElementById(inputId);
      const raw = parseFloat(el?.value);
      if (Number.isNaN(raw)) { showToast(uk ? 'Введіть число' : 'Enter a number'); return false; }
      const val = roundFn(Math.max(min, Math.min(max, raw)));
      if (targetList.includes(val)) { showToast(uk ? 'Вже додано' : 'Already added'); return false; }
      if (targetList.length >= maxLen) { showToast(uk ? `Максимум ${maxLen} елементів` : `Max ${maxLen} items`); return false; }
      targetList.push(val);
      targetList.sort((a, b) => a - b);
      return true;
    };
    let added = false;
    if (cat === 'water' && field === 'presets') added = addNum('adv-in-water-presets', 10, 2000, Math.round, es.water.presets, 8);
    else if (cat === 'diuresis' && field === 'presets') added = addNum('adv-in-diuresis-presets', 10, 2000, Math.round, es.diuresis.presets, 8);
    else if (cat === 'food' && field === 'kcalPresets') added = addNum('adv-in-food-kcalPresets', 0, 5000, Math.round, es.food.kcalPresets, 8);
    else if (cat === 'temp' && field === 'presets') added = addNum('adv-in-temp-presets', 34, 43, v => Math.round(v * 10) / 10, es.temp.presets, 8);
    else if (cat === 'weight' && field === 'presets') added = addNum('adv-in-weight-presets', WEIGHT_MIN_KG, WEIGHT_MAX_KG, v => Math.round(v * 10) / 10, es.weight.presets, 8);
    else if (cat === 'spo2' && field === 'presets') added = addNum('adv-in-spo2-presets', 50, 100, Math.round, es.spo2.presets, 8);
    else if (cat === 'water' && field === 'drinks') {
      const name = document.getElementById('adv-in-water-drinks')?.value?.trim();
      if (!name) { showToast(uk ? 'Введіть назву напою' : 'Enter drink name'); return; }
      if (es.water.drinks.length >= 12) { showToast(uk ? 'Максимум 12 напоїв' : 'Max 12 drinks'); return; }
      es.water.drinks.push({ id: 'd_' + uid(), factor: 0.9, cafPer100: 0, kcalPer100: 0, uk: name.slice(0, 40), en: name.slice(0, 40) });
      added = true;
    } else if (cat === 'stool' && field === 'tags') {
      const name = document.getElementById('adv-in-stool-tags')?.value?.trim();
      if (!name) { showToast(uk ? 'Введіть назву тегу' : 'Enter tag name'); return; }
      if (es.stool.tags.length >= 10) { showToast(uk ? 'Максимум 10 тегів' : 'Max 10 tags'); return; }
      es.stool.tags.push({ id: 'st_' + uid(), uk: name.slice(0, 40), en: name.slice(0, 40) });
      es.stool.tagsCustomized = true;
      added = true;
    } else if (cat === 'temp' && field === 'symptoms') {
      const name = document.getElementById('adv-in-temp-symptoms')?.value?.trim();
      if (!name) { showToast(uk ? 'Введіть назву симптому' : 'Enter symptom name'); return; }
      if (es.temp.symptoms.length >= 12) { showToast(uk ? 'Максимум 12 симптомів' : 'Max 12 symptoms'); return; }
      es.temp.symptoms.push({ id: 'sy_' + uid(), uk: name.slice(0, 40), en: name.slice(0, 40) });
      added = true;
    } else if (cat === 'temp' && field === 'antipyretics') {
      const name = document.getElementById('adv-in-temp-antipyretics-name')?.value?.trim();
      const dose = document.getElementById('adv-in-temp-antipyretics-dose')?.value?.trim() || '';
      if (!name) { showToast(uk ? 'Введіть назву препарату' : 'Enter medication name'); return; }
      if (es.temp.antipyretics.length >= 8) { showToast(uk ? 'Максимум 8 препаратів' : 'Max 8 medications'); return; }
      es.temp.antipyretics.push({ nameUk: name.slice(0, 48), nameEn: name.slice(0, 48), dose: dose.slice(0, 24) });
      added = true;
    } else if (cat === 'bp' && field === 'presets') {
      const s = Math.round(Number(document.getElementById('adv-in-bp-sys')?.value));
      const d = Math.round(Number(document.getElementById('adv-in-bp-dia')?.value));
      if (!Number.isFinite(s) || !Number.isFinite(d) || s < 50 || d < 30 || d >= s) {
        showToast(uk ? 'Введіть коректні SYS / DIA' : 'Enter valid SYS / DIA');
        return;
      }
      if (es.bp.presets.length >= 8) { showToast(uk ? 'Максимум 8 пресетів' : 'Max 8 presets'); return; }
      es.bp.presets.push({ s: Math.min(260, s), d: Math.min(180, d), p: 72 });
      added = true;
    } else if (cat === 'mood' && field === 'triggers') {
      const name = document.getElementById('adv-in-mood-triggers')?.value?.trim();
      if (!name) { showToast(uk ? 'Введіть назву фактору' : 'Enter trigger name'); return; }
      if (es.mood.triggers.length >= 12) { showToast(uk ? 'Максимум 12 факторів' : 'Max 12 triggers'); return; }
      es.mood.triggers.push({ id: 'tr_' + uid(), uk: name.slice(0, 40), en: name.slice(0, 40) });
      added = true;
    }
    if (added) {
      persistState();
      render();
      showToast(tr('toastSaved'));
    }
  }
  else if (act === 'day-pill-filter') {
    const c = btn.dataset.cat;
    ui.activeFilters = (ui.activeFilters.length === 1 && ui.activeFilters[0] === c) ? [] : [c];
    render();
  }
  else if (act === 'cancel-widget-edit') {
    if (ui.widgetReturnTab && ui.widgetReturnTab !== 'dashboard') {
      const ret = ui.widgetReturnTab;
      ui.editingId = null; ui.widgetCat = null; ui.widgetReturnTab = null; ui.tab = ret; render();
    } else {
      openWidgetScreen(ui.widgetCat || ui.qaCat, null, ui.widgetReturnTab);
    }
  }
  else if (act === 'open-entry-edit') {
    if (ev.target.closest('button[data-action="edit-entry"]')) return;
    if (ui.guestShare) return;
    const entry = store.state.entries.find(e => e.id === btn.dataset.id);
    if (entry) openWidgetScreen(entry.category, entry, ui.tab);
  }
  else if (act === 'edit-entry') {
    const entry = store.state.entries.find(e => e.id === btn.dataset.id);
    if (entry) {
      openWidgetScreen(entry.category, entry, ui.tab);
    }
  }
  else if (act === 'delete-editing-entry') {
    if (ui.editingId && deleteEntryWithLinked(ui.editingId)) {
      const ret = ui.tab === 'widget' ? (ui.widgetReturnTab || 'dashboard') : (ui.prevTab || 'dashboard');
      ui.editingId = null;
      ui.widgetCat = null;
      ui.widgetReturnTab = null;
      ui.tab = ret;
      persistState();
      render();
      showToast(tr('toastDeleted'));
    }
  }
  else if (act === 'delete-entry') {
    if (deleteEntryWithLinked(btn.dataset.id)) {
      persistState(); render(); showToast(tr('toastDeleted'));
    }
  }
  // Quick Add interactions
  else if (act === 'qa-cat') { ui.qaCat = btn.dataset.cat; renderModal(); }
  else if (act === 'qa-meal-slot') { ui.foodMealSlot = btn.dataset.slot; renderModal(); }
  else if (act === 'pick-local-food') {
    const f = getAllLocalFoods().find(x => x.id === btn.dataset.id);
    if (f) {
      const g = f.portionG || 150;
      ui.selectedFood = f;
      ui.foodPer100 = { kcal: f.kcal || 0, p: f.p || 0, f: f.f || 0, c: f.c || 0, fiber: f.fiber || 0 };
      applyFoodGrams(g);
      ui.qaNote = store.state.lang === 'uk' ? f.uk : f.en;
      ui.foodShowSearch = false;
      renderModal();
    }
  }
  else if (act === 'pick-api-food') {
    const f = ui.foodApiResults[Number(btn.dataset.idx)];
    if (f) {
      const g = f.portionG || 100;
      ui.selectedFood = f;
      ui.foodPer100 = { kcal: f.kcal || 0, p: f.p || 0, f: f.f || 0, c: f.c || 0, fiber: f.fiber || 0 };
      applyFoodGrams(g);
      ui.qaNote = f.uk || f.en || '';
      ui.foodShowSearch = false;
      renderModal();
    }
  }
  else if (act === 'qa-food-toggle-search') { ui.foodShowSearch = !ui.foodShowSearch; renderModal(); }
  else if (act === 'qa-food-kcal') {
    const k = Math.max(0, Math.min(5000, Math.round(Number(btn.dataset.kcal) || 0)));
    if (k > 0 && (Number(ui.foodGrams) || 0) <= 0) ui.foodGrams = 250;
    ui.foodKcal = k;
    ui.foodProtein = Math.max(0, Math.round((k * 0.23) / 4));
    ui.foodCarbs = Math.max(0, Math.round((k * 0.44) / 4));
    ui.foodFiber = Math.max(0, Math.round(k / 55));
    ui.foodFat = Math.max(0, Math.round((k * 0.30) / 9));
    ui.selectedFood = null;
    refreshFoodPer100FromTotals();
    renderModal();
  }
  else if (act === 'qa-food-grams-step') {
    applyFoodGrams((Number(ui.foodGrams) || 0) + (Number(btn.dataset.delta) || 0));
    renderModal();
  }
  else if (act === 'qa-food-macro-step') {
    const m = btn.dataset.macro;
    const delta = Number(btn.dataset.delta) || 0;
    if (m === 'protein') {
      const next = Math.max(0, Math.min(200, Math.round((Number(ui.foodProtein) || 0) + delta)));
      ui.foodKcal = Math.max(0, Math.min(5000, (Number(ui.foodKcal) || 0) + (next - (Number(ui.foodProtein) || 0)) * 4));
      ui.foodProtein = next;
    } else if (m === 'carbs') {
      const next = Math.max(0, Math.min(400, Math.round((Number(ui.foodCarbs) || 0) + delta)));
      ui.foodKcal = Math.max(0, Math.min(5000, (Number(ui.foodKcal) || 0) + (next - (Number(ui.foodCarbs) || 0)) * 4));
      ui.foodCarbs = next;
    } else if (m === 'fiber') {
      const next = Math.max(0, Math.min(100, Math.round((Number(ui.foodFiber) || 0) + delta)));
      ui.foodKcal = Math.max(0, Math.min(5000, (Number(ui.foodKcal) || 0) + (next - (Number(ui.foodFiber) || 0)) * 2));
      ui.foodFiber = next;
    }
    if ((Number(ui.foodKcal) || 0) > 0 && (Number(ui.foodGrams) || 0) <= 0) ui.foodGrams = 250;
    ui.selectedFood = null;
    refreshFoodPer100FromTotals();
    renderModal();
  }
  else if (act === 'clear-selected-food') { ui.selectedFood = null; renderModal(); }
  else if (act === 'set-grams') { applyFoodGrams(Number(btn.dataset.g) || 100); renderModal(); }
  else if (act === 'search-off-api') { searchOpenFoodFacts(ui.foodQuery, renderModal, showToast); }
  else if (act === 'lookup-barcode') { lookupBarcodeOFF(ui.foodBarcode, renderModal, showToast); }
  else if (act === 'repeat-food') {
    const src = store.state.entries.find(e => e.id === btn.dataset.id);
    if (src) {
      const clone = Object.assign({}, src, { id: uid(), date: ui.selectedDate, time: nowTimeStr() });
      store.state.entries.push(clone);
      const fromWidget = ui.tab === 'widget' && !ui.modal;
      const fromAdd = ui.tab === 'add' && !ui.modal;
      persistState();
      ui.modal = null;
      if (fromWidget) { ui.tab = 'dashboard'; ui.widgetCat = null; }
      else if (fromAdd) { ui.tab = ui.prevTab || 'dashboard'; }
      render();
      showToast(tr('toastSaved'));
    }
  }
  else if (act === 'qa-water-ml') {
    const goal = Math.max(50, Number(store.state.profile.waterGoal) || 2100);
    const cap = Math.max(goal * 2, 4000);
    ui.waterMl = Math.max(0, Math.min(cap, Number(btn.dataset.ml) || 0));
    renderModal();
  }
  else if (act === 'qa-water-tick') {
    const goal = Math.max(50, Number(store.state.profile.waterGoal) || 2100);
    const cap = Math.max(goal * 2, 4000);
    const target = Math.max(0, Math.round(Number(btn.dataset.targetMl) || 0));
    ui.waterMl = Math.max(0, Math.min(cap, target - getSavedMlForCat('water')));
    renderModal();
  }
  else if (act === 'qa-water-add') {
    const goal = Math.max(50, Number(store.state.profile.waterGoal) || 2100);
    const cap = Math.max(goal * 2, 4000);
    ui.waterMl = Math.max(0, Math.min(cap, (Number(ui.waterMl) || 0) + (Number(btn.dataset.delta) || 0)));
    renderModal();
  }
  else if (act === 'qa-water-reset') { ui.waterMl = 0; renderModal(); }
  else if (act === 'qa-drink-type') { ui.waterDrink = btn.dataset.drink; renderModal(); }
  else if (act === 'qa-diuresis-ml') {
    const goal = Math.max(50, Number(store.state.profile.diuresisGoal) || 1500);
    const cap = Math.max(goal * 2, 4000);
    ui.diuresisMl = Math.max(0, Math.min(cap, Number(btn.dataset.ml) || 0));
    renderModal();
  }
  else if (act === 'qa-diuresis-tick') {
    const goal = Math.max(50, Number(store.state.profile.diuresisGoal) || 1500);
    const cap = Math.max(goal * 2, 4000);
    const target = Math.max(0, Math.round(Number(btn.dataset.targetMl) || 0));
    ui.diuresisMl = Math.max(0, Math.min(cap, target - getSavedMlForCat('diuresis')));
    renderModal();
  }
  else if (act === 'qa-diuresis-add') {
    const goal = Math.max(50, Number(store.state.profile.diuresisGoal) || 1500);
    const cap = Math.max(goal * 2, 4000);
    ui.diuresisMl = Math.max(0, Math.min(cap, (Number(ui.diuresisMl) || 0) + (Number(btn.dataset.delta) || 0)));
    renderModal();
  }
  else if (act === 'qa-diuresis-reset') { ui.diuresisMl = 0; renderModal(); }
  else if (act === 'qa-diuresis-color') { ui.diuresisColor = normalizeDiuresisColor(btn.dataset.color); renderModal(); }
  else if (act === 'qa-diuresis-tag') {
    const tg = btn.dataset.tag;
    ui.diuresisTags = ui.diuresisTags.includes(tg) ? ui.diuresisTags.filter(x => x !== tg) : [...ui.diuresisTags, tg];
    renderModal();
  }
  else if (act === 'qa-temp-set') {
    ui.tempC = Math.round(clampNum(btn.dataset.temp, 34.0, 43.0, 36.6) * 10) / 10;
    renderModal();
  }
  else if (act === 'qa-temp-step') {
    const baseT = ui.tempC === null ? 36.6 : Number(ui.tempC);
    ui.tempC = Math.max(34.0, Math.min(43.0, Math.round((baseT + Number(btn.dataset.delta)) * 10) / 10));
    renderModal();
  }
  else if (act === 'qa-temp-method') { ui.tempMethod = btn.dataset.method; renderModal(); }
  else if (act === 'qa-temp-sym') {
    const s = btn.dataset.sym;
    ui.tempSymptoms = ui.tempSymptoms.includes(s) ? ui.tempSymptoms.filter(x => x !== s) : [...ui.tempSymptoms, s];
    renderModal();
  }
  else if (act === 'qa-temp-drug-preset') { ui.tempMedName = btn.dataset.name; ui.tempMedDose = btn.dataset.dose; renderModal(); }
  else if (act === 'qa-temp-toggle-med') { ui.tempMedTaken = !ui.tempMedTaken; renderModal(); }
  else if (act === 'qa-bp-preset') {
    ui.bpSys = Math.round(clampNum(btn.dataset.sys, 50, 260, 120));
    ui.bpDia = Math.round(clampNum(btn.dataset.dia, 30, 180, 80));
    if (btn.dataset.pulse) ui.bpPulse = Math.round(clampNum(btn.dataset.pulse, 30, 220, 72));
    renderModal();
  }
  else if (act === 'qa-bp-step') {
    const f = btn.dataset.field;
    const d = Number(btn.dataset.delta) || 0;
    if (ui.bpSys === null) ui.bpSys = 120;
    if (ui.bpDia === null) ui.bpDia = 80;
    if (ui.bpPulse === null) ui.bpPulse = 72;
    if (f === 'sys') ui.bpSys = Math.max(50, Math.min(260, Number(ui.bpSys) + d));
    else if (f === 'dia') ui.bpDia = Math.max(30, Math.min(180, Number(ui.bpDia) + d));
    else if (f === 'pulse') ui.bpPulse = Math.max(30, Math.min(220, Number(ui.bpPulse) + d));
    renderModal();
  }
  else if (act === 'qa-bp-arm') {
    const arm = btn.dataset.arm === 'right' ? 'right' : 'left';
    ui.bpContext = ui.bpContext.filter(x => x !== 'left' && x !== 'right');
    ui.bpContext.push(arm);
    renderModal();
  }
  else if (act === 'qa-bp-toggle-med') { ui.bpMedTaken = !ui.bpMedTaken; renderModal(); }
  else if (act === 'qa-bp-ctx') {
    const c = btn.dataset.ctx;
    ui.bpContext = ui.bpContext.includes(c) ? ui.bpContext.filter(x => x !== c) : [...ui.bpContext, c];
    renderModal();
  }
  else if (act === 'qa-spo2-step') {
    const baseS = ui.spo2Val === null ? 98 : Number(ui.spo2Val);
    ui.spo2Val = Math.max(50, Math.min(100, Math.round(baseS + Number(btn.dataset.delta))));
    if (ui.spo2Pulse === null) ui.spo2Pulse = 72;
    renderModal();
  }
  else if (act === 'qa-spo2-pulse-step') {
    const baseP = ui.spo2Pulse === null ? 72 : Number(ui.spo2Pulse);
    ui.spo2Pulse = Math.max(30, Math.min(220, Math.round(baseP + Number(btn.dataset.delta))));
    if (ui.spo2Val === null) ui.spo2Val = 98;
    renderModal();
  }
  else if (act === 'qa-spo2-preset') {
    ui.spo2Val = Math.max(50, Math.min(100, Number(btn.dataset.val) || 98));
    renderModal();
  }
  else if (act === 'qa-spo2-cond') {
    const cond = btn.dataset.cond === 'activity' ? 'activity' : 'rest';
    ui.spo2Context = ui.spo2Context.filter(x => x !== 'rest' && x !== 'activity');
    ui.spo2Context.push(cond);
    renderModal();
  }
  else if (act === 'qa-spo2-ctx') {
    const c = btn.dataset.ctx;
    ui.spo2Context = ui.spo2Context.includes(c) ? ui.spo2Context.filter(x => x !== c) : [...ui.spo2Context, c];
    renderModal();
  }
  else if (act === 'qa-stool-bristol') {
    ui.stoolBristol = Math.max(1, Math.min(7, Number(btn.dataset.type) || 4));
    if (!ui.stoolAmount) ui.stoolAmount = 'medium';
    renderModal();
  }
  else if (act === 'qa-stool-color') {
    ui.stoolColor = STOOL_COLORS.some(c => c.id === btn.dataset.color) ? btn.dataset.color : 'brown';
    renderModal();
  }
  else if (act === 'qa-stool-discomfort') {
    ui.stoolDiscomfort = !ui.stoolDiscomfort;
    renderModal();
  }
  else if (act === 'qa-stool-count-step') {
    const d = Number(btn.dataset.delta) || 0;
    if (d > 0 && ui.stoolBristol === null) {
      ui.stoolBristol = 4;
      if (!ui.stoolAmount) ui.stoolAmount = 'medium';
    }
    ui.stoolCountDelta = (Number(ui.stoolCountDelta) || 0) + d;
    renderModal();
  }
  else if (act === 'qa-stool-count-reset') {
    ui.stoolBristol = null;
    ui.stoolCountDelta = 0;
    renderModal();
  }
  else if (act === 'qa-stool-amount') {
    ui.stoolAmount = ['small', 'medium', 'large'].includes(btn.dataset.amt) ? btn.dataset.amt : 'medium';
    renderModal();
  }
  else if (act === 'qa-stool-tag') {
    const tg = btn.dataset.tag;
    ui.stoolTags = ui.stoolTags.includes(tg) ? ui.stoolTags.filter(x => x !== tg) : [...ui.stoolTags, tg];
    renderModal();
  }
  else if (act === 'qa-weight-set') {
    ui.weightKg = Math.round(clampNum(btn.dataset.weight, WEIGHT_MIN_KG, WEIGHT_MAX_KG, 70) * 10) / 10;
    renderModal();
  }
  else if (act === 'qa-weight-step') {
    const tgt = Number(store.state.profile.weightGoalKg ?? store.state.profile.weightKg) || 70;
    const baseW = ui.weightKg === null ? tgt : Number(ui.weightKg);
    ui.weightKg = Math.round(Math.max(WEIGHT_MIN_KG, Math.min(WEIGHT_MAX_KG, baseW + Number(btn.dataset.delta))) * 10) / 10;
    renderModal();
  }
  else if (act === 'qa-weight-cond') {
    const cond = btn.dataset.cond === 'afterMeal' ? 'afterMeal' : 'fasting';
    ui.weightContext = ui.weightContext.filter(x => x !== 'fasting' && x !== 'afterMeal');
    ui.weightContext.push(cond);
    renderModal();
  }
  else if (act === 'qa-weight-ctx') {
    const c = btn.dataset.ctx;
    ui.weightContext = ui.weightContext.includes(c) ? ui.weightContext.filter(x => x !== c) : [...ui.weightContext, c];
    renderModal();
  }
  else if (act === 'qa-mood-level') {
    const lvl = Math.max(1, Math.min(5, Number(btn.dataset.level) || 4));
    ui.moodLevel = lvl;
    ui.moodPleasant = (MOOD_V2_THEMES[lvl] || MOOD_V2_THEMES[4]).pleasant;
    if (ui.moodEnergy === null || ui.moodEnergy === undefined) {
      ui.moodEnergyLevel = 'medium';
      ui.moodEnergy = MOOD_ENERGY_MAP.medium;
    }
    renderModal();
  }
  else if (act === 'qa-mood-energy') {
    const en = ['low', 'medium', 'high'].includes(btn.dataset.energy) ? btn.dataset.energy : 'medium';
    ui.moodEnergyLevel = en;
    ui.moodEnergy = MOOD_ENERGY_MAP[en];
    if (ui.moodLevel === null || ui.moodLevel === undefined) {
      ui.moodLevel = 3;
      ui.moodPleasant = MOOD_V2_THEMES[3].pleasant;
    }
    renderModal();
  }
  else if (act === 'qa-mood-simple') { ui.moodEnergy = Number(btn.dataset.e); ui.moodPleasant = Number(btn.dataset.p); ui.moodLevel = moodLevelFromPleasant(ui.moodPleasant); renderModal(); }
  else if (act === 'qa-mood-trig') {
    const t = btn.dataset.trig;
    ui.moodTriggers = ui.moodTriggers.includes(t) ? ui.moodTriggers.filter(x => x !== t) : [...ui.moodTriggers, t];
    renderModal();
  }
  else if (act === 'save-qa') { saveQuickAdd(); }
  // Recipe Builder
  else if (act === 'open-recipe') { ui.modal = 'recipe'; ui.recipeName = ''; ui.recipeIngredients = []; ui.recipeIngSearch = ''; renderModal(); }
  else if (act === 'back-to-qa') { ui.modal = (ui.tab === 'widget' || ui.tab === 'add') ? null : 'quickAdd'; renderModal(); }
  else if (act === 'recipe-mode') { ui.recipeMode = btn.dataset.mode; renderModal(); }
  else if (act === 'rec-add-ing') {
    const f = getAllLocalFoods().find(x => x.id === btn.dataset.id);
    if (f) { ui.recipeIngredients.push({ food: f, grams: f.portionG || 100 }); renderModal(); }
  }
  else if (act === 'rec-del-ing') { ui.recipeIngredients.splice(Number(btn.dataset.idx), 1); renderModal(); }
  else if (act === 'save-recipe') {
    const name = (document.getElementById('rec-name')?.value || ui.recipeName || '').trim();
    if (!name) { showToast(store.state.lang === 'uk' ? 'Введіть назву страви' : 'Enter dish name'); return; }
    let foodObj;
    if (ui.recipeMode === 'simple') {
      foodObj = {
        id: 'cust_' + uid(), uk: name, en: name, source: 'custom',
        kcal: Number(document.getElementById('rec-kcal')?.value) || ui.recipeSimple.kcal || 0,
        p: Number(document.getElementById('rec-p')?.value) || ui.recipeSimple.p || 0,
        f: Number(document.getElementById('rec-f')?.value) || ui.recipeSimple.f || 0,
        c: Number(document.getElementById('rec-c')?.value) || ui.recipeSimple.c || 0,
        fiber: 0, unitUk: '1 порція', unitEn: '1 serving', unitG: 150, portionG: 150
      };
    } else {
      const totG = ui.recipeIngredients.reduce((s, it) => s + Number(it.grams || 0), 0);
      if (totG <= 0) { showToast(store.state.lang === 'uk' ? 'Додайте хоча б 1 інгредієнт' : 'Add at least 1 ingredient'); return; }
      const sum = ui.recipeIngredients.reduce((acc, it) => {
        const n = calcNutrition(it.food, it.grams);
        acc.kcal += n.kcal; acc.p += n.protein; acc.f += n.fat; acc.c += n.carbs; acc.fiber += n.fiber;
        return acc;
      }, { kcal: 0, p: 0, f: 0, c: 0, fiber: 0 });
      foodObj = {
        id: 'cust_' + uid(), uk: name, en: name, source: 'custom',
        kcal: Math.round(sum.kcal / totG * 100),
        p: Math.round(sum.p / totG * 1000) / 10,
        f: Math.round(sum.f / totG * 1000) / 10,
        c: Math.round(sum.c / totG * 1000) / 10,
        fiber: Math.round(sum.fiber / totG * 1000) / 10,
        unitUk: '1 порція', unitEn: '1 serving', unitG: Math.min(300, totG), portionG: Math.min(300, totG)
      };
    }
    store.state.customFoods.unshift(foodObj);
    persistState();
    ui.selectedFood = foodObj;
    ui.foodPer100 = { kcal: foodObj.kcal || 0, p: foodObj.p || 0, f: foodObj.f || 0, c: foodObj.c || 0, fiber: foodObj.fiber || 0 };
    applyFoodGrams(foodObj.portionG || 150);
    ui.modal = (ui.tab === 'widget' || ui.tab === 'add') ? null : 'quickAdd';
    renderModal();
    showToast(tr('toastSaved'));
  }
  // Version Rollback & Snapshots
  else if (act === 'switch-version') {
    const target = btn.dataset.ver;
    saveSnapshot(`Auto before ${store.state.activeVersion} → ${target}`);
    store.state.activeVersion = target;
    const validIds = getActiveCategories().map(c => c.id);
    ui.activeFilters = ui.activeFilters.filter(id => validIds.includes(id));
    persistState();
    ui.modal = null;
    render();
    showToast(`${tr('toastVersion')}: ${target}`);
  }
  else if (act === 'create-snapshot') {
    saveSnapshot(`${store.state.activeVersion} · ${nowTimeStr()}`);
    renderModal();
    showToast(tr('toastSaved'));
  }
  else if (act === 'restore-snapshot') {
    const sn = loadSnapshots().find(x => x.id === btn.dataset.id);
    if (sn && sn.data) {
      store.state = Object.assign(defaultState(), JSON.parse(JSON.stringify(sn.data)));
      persistState();
      ui.modal = null;
      render();
      showToast(tr('toastRestored'));
    }
  }
  // Analytics & Reports
  else if (act === 'set-analytics-days') { ui.analyticsDays = Number(btn.dataset.days); render(); }
  else if (act === 'analytics-pick-cat') {
    const catToMetric = {
      food: 'kcal', water: 'water', diuresis: 'diuresis', temp: 'temp',
      bp: 'bpSys', spo2: 'spo2', stool: 'bristol', weight: 'weight', mood: 'mood'
    };
    const next = catToMetric[btn.dataset.cat];
    if (next) {
      if (next === ui.metricB) ui.metricB = ui.metricA;
      ui.metricA = next;
      render();
    }
  }
  else if (act === 'open-report') { ui.reportType = btn.dataset.type; ui.reportDays = ui.analyticsDays; ui.modal = 'report'; renderModal(); }
  else if (act === 'print-now') { window.print(); }
  else if (act === 'export-csv') { exportCSV(); }
  // Profile & Sharing
  else if (act === 'auto-water') {
    const w = clampNum(document.getElementById('prof-weight')?.value, WEIGHT_MIN_KG, WEIGHT_MAX_KG, store.state.profile.weightKg || 70);
    const goal = Math.round((w * 30) / 50) * 50;
    const el = document.getElementById('prof-water');
    if (el) el.value = goal;
  }
  else if (act === 'save-profile') {
    const es = getEntrySettings();
    store.state.profile.name = document.getElementById('prof-name')?.value?.trim() || store.state.profile.name;
    store.state.profile.weightKg = Math.round(clampNum(document.getElementById('prof-weight')?.value, WEIGHT_MIN_KG, WEIGHT_MAX_KG, store.state.profile.weightKg) * 10) / 10;
    store.state.profile.weightGoalKg = Math.round(clampNum(document.getElementById('prof-weight-goal')?.value, WEIGHT_MIN_KG, WEIGHT_MAX_KG, store.state.profile.weightGoalKg ?? store.state.profile.weightKg) * 10) / 10;
    store.state.profile.kcalGoal = Math.round(clampNum(document.getElementById('prof-kcal')?.value, 500, 10000, store.state.profile.kcalGoal));
    store.state.profile.waterGoal = Math.round(clampNum(document.getElementById('prof-water')?.value, 50, 10000, store.state.profile.waterGoal));
    store.state.profile.diuresisGoal = Math.round(clampNum(document.getElementById('prof-diuresis-day')?.value, 50, 6000, store.state.profile.diuresisGoal || 1500));
    const waterCupEl = document.getElementById('prof-water-cup');
    if (waterCupEl) es.water.goalMl = Math.round(clampNum(waterCupEl.value, 50, 3000, es.water.goalMl || 250));
    const diuCupEl = document.getElementById('prof-diuresis-cup');
    if (diuCupEl) es.diuresis.goalMl = Math.round(clampNum(diuCupEl.value, 50, 3000, es.diuresis.goalMl || 250));
    es.food.plateLimit = Math.round(clampNum(document.getElementById('prof-food-plate')?.value, 100, 5000, es.food.plateLimit || 1000));
    persistState(); render(); showToast(tr('toastSaved'));
  }
  else if (act === 'select-share-preset') {
    ui.sharePreset = btn.dataset.preset;
    ui.shareHideNotes = (ui.sharePreset === 'family');
    render();
  }
  else if (act === 'create-share') {
    const map = {
      doctor: { uk: 'Для лікаря', en: 'For Doctor', cats: ['bp', 'temp', 'spo2', 'stool', 'weight', 'water', 'diuresis'], days: 30 },
      coach:  { uk: 'Для тренера / нутриціолога', en: 'For Coach', cats: ['food', 'water', 'weight'], days: 14 },
      family: { uk: 'Для близьких', en: 'For Family', cats: ['temp', 'mood', 'water'], days: 14 }
    };
    const cfg = map[ui.sharePreset] || map.doctor;
    const exp = document.getElementById('share-expiry')?.value || ui.shareExpiry;
    const hide = document.getElementById('share-hide-notes')?.checked ?? ui.shareHideNotes;
    store.state.shares.unshift({
      id: 'sh_' + uid(), preset: ui.sharePreset,
      labelUk: cfg.uk, labelEn: cfg.en,
      categories: cfg.cats, days: cfg.days, hideNotes: hide, expiry: exp, createdAt: Date.now()
    });
    persistState(); render(); showToast(tr('toastSaved'));
  }
  else if (act === 'preview-share') {
    const sh = store.state.shares.find(s => s.id === btn.dataset.id);
    if (sh) { ui.guestShare = sh; ui.tab = 'calendar'; ui.activeFilters = []; render(); }
  }
  else if (act === 'copy-share') {
    const sh = store.state.shares.find(s => s.id === btn.dataset.id);
    if (sh) {
      const url = buildShareLink(sh);
      if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
      showToast(tr('toastCopied'));
    }
  }
  else if (act === 'revoke-share') {
    store.state.shares = store.state.shares.filter(s => s.id !== btn.dataset.id);
    persistState(); render();
  }
  else if (act === 'export-json') { exportJSON(); }
  else if (act === 'seed-demo') {
    saveSnapshot('Before demo reload');
    store.state.entries = createDemoEntries();
    persistState(); render(); showToast(tr('toastSaved'));
  }
  else if (act === 'clear-all') {
    const msg = store.state.lang === 'uk'
      ? 'Видалити ВСІ записи? Перед очищенням буде створено резервний знімок.'
      : 'Delete ALL entries? A backup snapshot will be created before clearing.';
    if (!window.confirm(msg)) return;
    saveSnapshot('Before clear');
    store.state.entries = [];
    persistState(); render(); showToast(tr('toastDeleted'));
  }
});

// Live input / change delegation
document.addEventListener('input', (ev) => {
  const id = ev.target.id;
  if (id === 'qa-food-search') {
    ui.foodQuery = ev.target.value;
    const pos = ev.target.selectionStart;
    renderModal();
    const inp = document.getElementById('qa-food-search');
    if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch {} }
  } else if (id === 'qa-barcode-input') {
    ui.foodBarcode = ev.target.value;
  } else if (id === 'qa-food-grams') {
    applyFoodGrams(ev.target.value);
    const uk = store.state.lang === 'uk';
    const gUnit = uk ? 'г' : 'g';
    const setTxt = (eid, v) => { const el = document.getElementById(eid); if (el) el.textContent = v; };
    syncQaHero('food');
    setTxt('qa-food-val-protein', `${ui.foodProtein}${gUnit}`);
    setTxt('qa-food-val-carbs', `${ui.foodCarbs}${gUnit}`);
    setTxt('qa-food-val-fiber', `${ui.foodFiber}${gUnit}`);
  } else if (id === 'qa-water-custom') {
    ui.waterMl = ev.target.value === '' ? 0 : Math.max(0, Number(ev.target.value) || 0);
    syncQaHero('water');
  } else if (id === 'adv-food-plate-limit') {
    const val = parseInt(ev.target.value, 10);
    if (!Number.isNaN(val)) {
      getEntrySettings().food.plateLimit = Math.max(100, Math.min(5000, val));
      persistState();
    }
  } else if (id === 'adv-food-daily-goal') {
    const val = parseInt(ev.target.value, 10);
    if (!Number.isNaN(val)) {
      store.state.profile.kcalGoal = Math.max(500, Math.min(10000, val));
      persistState();
    }
  } else if (id === 'adv-water-goal') {
    const val = parseInt(ev.target.value, 10);
    if (!Number.isNaN(val)) {
      getEntrySettings().water.goalMl = Math.max(50, Math.min(3000, val));
      persistState();
    }
  } else if (id === 'adv-water-daily-goal') {
    const val = parseInt(ev.target.value, 10);
    if (!Number.isNaN(val)) {
      store.state.profile.waterGoal = Math.max(50, Math.min(10000, val));
      persistState();
    }
  } else if (id === 'adv-diuresis-goal') {
    const val = parseInt(ev.target.value, 10);
    if (!Number.isNaN(val)) {
      getEntrySettings().diuresis.goalMl = Math.max(50, Math.min(3000, val));
      persistState();
    }
  } else if (id === 'adv-diuresis-daily-goal') {
    const val = parseInt(ev.target.value, 10);
    if (!Number.isNaN(val)) {
      store.state.profile.diuresisGoal = Math.max(50, Math.min(6000, val));
      persistState();
    }
  } else if (id === 'adv-weight-goal') {
    const val = parseFloat(ev.target.value);
    if (!Number.isNaN(val)) {
      store.state.profile.weightGoalKg = Math.round(clampNum(val, WEIGHT_MIN_KG, WEIGHT_MAX_KG, store.state.profile.weightKg || 70) * 10) / 10;
      persistState();
    }
  } else if (id === 'qa-diuresis-custom') {
    ui.diuresisMl = ev.target.value === '' ? 0 : Math.max(0, Number(ev.target.value) || 0);
    syncQaHero('diuresis');
  } else if (id === 'qa-med-name') {
    ui.tempMedName = ev.target.value;
  } else if (id === 'qa-med-dose') {
    ui.tempMedDose = ev.target.value;
  } else if (id === 'qa-bp-sys' || id === 'qa-bp-dia') {
    if (ev.target.value === '') {
      if (id === 'qa-bp-sys') ui.bpSys = null;
      else ui.bpDia = null;
    } else {
      const n = Number(ev.target.value);
      if (Number.isFinite(n)) {
        if (id === 'qa-bp-sys') ui.bpSys = n;
        else ui.bpDia = n;
      }
    }
    syncQaHero('bp');
  } else if (id === 'qa-bp-pulse') {
    ui.bpPulse = ev.target.value === '' ? null : (Number(ev.target.value) || null);
    syncQaHero('bp');
  } else if (id === 'qa-spo2-val') {
    if (ev.target.value === '') {
      ui.spo2Val = null;
    } else {
      const n = Number(ev.target.value);
      if (Number.isFinite(n)) ui.spo2Val = Math.max(50, Math.min(100, n));
    }
    syncQaHero('spo2');
  } else if (id === 'qa-spo2-pulse') {
    ui.spo2Pulse = ev.target.value === '' ? null : (Number(ev.target.value) || null);
    syncQaHero('spo2');
  } else if (id === 'qa-weight-kg') {
    if (ev.target.value === '') {
      ui.weightKg = null;
    } else {
      const n = parseFloat(ev.target.value);
      if (!Number.isNaN(n)) ui.weightKg = Math.round(clampNum(n, WEIGHT_MIN_KG, WEIGHT_MAX_KG, 70) * 10) / 10;
    }
    syncQaHero('weight');
  } else if (id === 'qa-temp-input') {
    if (ev.target.value === '') {
      ui.tempC = null;
    } else {
      const tVal = parseFloat(ev.target.value);
      if (!Number.isNaN(tVal)) ui.tempC = Math.round(clampNum(tVal, 34.0, 43.0, 36.6) * 10) / 10;
    }
    syncQaHero('temp');
  } else if (id === 'qa-note') {
    ui.qaNote = ev.target.value;
  } else if (id === 'qa-time') {
    ui.qaTime = ev.target.value;
  } else if (id === 'rec-name') {
    ui.recipeName = ev.target.value;
  } else if (id === 'rec-kcal') {
    ui.recipeSimple.kcal = Number(ev.target.value) || 0;
  } else if (id === 'rec-p') {
    ui.recipeSimple.p = Number(ev.target.value) || 0;
  } else if (id === 'rec-f') {
    ui.recipeSimple.f = Number(ev.target.value) || 0;
  } else if (id === 'rec-c') {
    ui.recipeSimple.c = Number(ev.target.value) || 0;
  } else if (id === 'rec-ing-search') {
    ui.recipeIngSearch = ev.target.value;
    const pos = ev.target.selectionStart; renderModal();
    const inp = document.getElementById('rec-ing-search'); if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch {} }
  } else if (ev.target.dataset.action === 'rec-ing-g') {
    const idx = Number(ev.target.dataset.idx);
    if (ui.recipeIngredients[idx]) {
      ui.recipeIngredients[idx].grams = Math.max(1, Number(ev.target.value) || 1);
      const prev = document.getElementById('rec-total-preview');
      if (prev) {
        const totalG = ui.recipeIngredients.reduce((s, it) => s + Number(it.grams || 0), 0);
        const sum = ui.recipeIngredients.reduce((acc, it) => {
          const n = calcNutrition(it.food, it.grams);
          acc.kcal += n.kcal; acc.p += n.protein; acc.f += n.fat; acc.c += n.carbs;
          return acc;
        }, { kcal: 0, p: 0, f: 0, c: 0 });
        const p100 = totalG > 0 ? {
          kcal: Math.round(sum.kcal / totalG * 100),
          p: Math.round(sum.p / totalG * 1000) / 10,
          f: Math.round(sum.f / totalG * 1000) / 10,
          c: Math.round(sum.c / totalG * 1000) / 10
        } : { kcal: 0, p: 0, f: 0, c: 0 };
        prev.innerHTML = `<div>${store.state.lang === 'uk' ? 'Разом' : 'Total'}: <strong>${totalG} г</strong> → <strong>${p100.kcal} ${tr('kcal')}</strong> / 100 г (${tr('prot')} ${p100.p} · ${tr('fat')} ${p100.f} · ${tr('carb')} ${p100.c})</div>`;
      }
    }
  }
});

document.addEventListener('change', (ev) => {
  const id = ev.target.id;
  const act = ev.target.dataset.action;
  if (id === 'qa-temp-med') { ui.tempMedTaken = ev.target.checked; renderModal(); }
  else if (id === 'qa-bp-med') { ui.bpMedTaken = ev.target.checked; }
  else if (id === 'qa-water-log-kcal') { ui.waterLogKcal = ev.target.checked; }
  else if (id === 'share-expiry') { ui.shareExpiry = ev.target.value; }
  else if (id === 'share-hide-notes') { ui.shareHideNotes = ev.target.checked; }
  else if (act === 'set-metric-a') { ui.metricA = ev.target.value; render(); }
  else if (act === 'set-metric-b') { ui.metricB = ev.target.value; render(); }
  else if (id === 'import-json-input') {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const clean = sanitizeStatePayload(parsed, true);
        if (!clean) throw new Error('Invalid');
        saveSnapshot('Before JSON import');
        store.state = clean;
        persistState(); render(); showToast(tr('toastRestored'));
      } catch (e) {
        showToast(store.state.lang === 'uk' ? 'Помилка формату JSON' : 'Invalid JSON file');
      }
    };
    reader.readAsText(file);
  }
});

// Keyboard shortcuts
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && isQuickMenuOpen()) { closeQuickMenu(); }
  else if (ev.key === 'Escape' && ui.modal) { ui.modal = null; ui.editingId = null; renderModal(); }
  else if (ev.key === 'Escape' && ui.tab === 'widget') {
    const ret = ui.widgetReturnTab || 'dashboard';
    ui.editingId = null; ui.widgetCat = null; ui.widgetReturnTab = null; ui.tab = ret; render();
  }
  else if (ev.key === 'Escape' && ui.tab === 'add') { ui.editingId = null; ui.tab = ui.prevTab || 'dashboard'; render(); }
  else if (ev.key === 'Escape' && ui.tab === 'achievements') { ui.tab = 'dashboard'; render(); }
  else if (ev.key === 'Escape' && ui.tab === 'settings') { ui.tab = ui.prevTab || 'dashboard'; render(); }
  else if (ev.key === 'Escape' && ui.tab === 'advancedSettings') { ui.tab = ui.advSettingsReturnTab || 'settings'; ui.advSettingsSection = null; render(); }
  else if (ev.key === 'Enter' && ev.target.dataset?.advEnter) {
    ev.preventDefault();
    const [cat, field] = ev.target.dataset.advEnter.split(':');
    document.querySelector(`[data-action="adv-add-item"][data-cat="${cat}"][data-field="${field}"]`)?.click();
  }
  else if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches?.('[role="button"][data-action="open-day-tab"], [role="button"][data-action="select-date"], [role="button"][data-action="open-widget-screen"]')) {
    ev.preventDefault();
    ev.target.click();
  }
  else if (ev.key === 'Enter' && ev.target.id === 'qa-barcode-input') { ev.preventDefault(); lookupBarcodeOFF(ui.foodBarcode, renderModal, showToast); }
  else if (ev.key === 'Enter' && ev.target.id === 'qa-food-search') { ev.preventDefault(); searchOpenFoodFacts(ui.foodQuery, renderModal, showToast); }
});

  initDashInteractions(render);
  initCalendarInteractions({
    onStepPeriod: (dir) => {
      setPendingCalendarAnim('x', dir);
      const d = parseDate(ui.cursorDate);
      if (ui.calView === 'year') d.setFullYear(d.getFullYear() + dir);
      else if (ui.calView === 'week') d.setDate(d.getDate() + dir * 7);
      else { d.setDate(1); d.setMonth(d.getMonth() + dir); }
      ui.cursorDate = fmtDate(d);
      render();
    },
    onSwitchView: (nextView, dir) => {
      setPendingCalendarAnim('y', dir);
      ui.calView = nextView;
      if (nextView === 'week' || nextView === 'month') ui.cursorDate = ui.selectedDate;
      render();
    }
  });
  initDayInteractions({
    onShiftDay: (delta) => {
      const next = addDays(ui.selectedDate, delta);
      ui.selectedDate = next;
      ui.cursorDate = next;
      ui.activeFilters = [];
      render();
    },
    onDeleteEntry: (id) => {
      if (deleteEntryWithLinked(id)) {
        persistState();
        render();
        showToast(tr('toastDeleted'));
      }
    },
    onEditEntry: (id) => {
      const entry = store.state.entries.find(e => e.id === id);
      if (entry) openWidgetScreen(entry.category, entry, ui.tab);
    }
  });

  // Live connectivity & Service Worker status listeners (v1.3) — patch indicators in place
  const syncStatusIndicators = () => {
    const slot = document.getElementById('header-status-slot');
    if (slot) slot.innerHTML = renderHeaderStatusHtml();
    const strip = document.getElementById('offline-readiness-strip');
    if (strip) strip.innerHTML = renderOfflineReadinessStrip();
  };
  window.addEventListener('online', () => {
    ui.isOnline = true;
    syncStatusIndicators();
    showToast(tr('onlineRestored'));
  });
  window.addEventListener('offline', () => {
    ui.isOnline = false;
    syncStatusIndicators();
    showToast(tr('offlineToast'));
  });
  window.addEventListener('artorias:sw-status', (ev) => {
    const d = ev.detail || {};
    if (typeof d.swReady === 'boolean') ui.swReady = d.swReady;
    if (typeof d.swUpdateAvailable === 'boolean') ui.swUpdateAvailable = d.swUpdateAvailable;
    syncStatusIndicators();
  });

  // Re-render dashboard when crossing mobile (2-col) <-> tablet (3-col) breakpoint
  let lastCols = getDashCols();
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const nextCols = getDashCols();
      if (nextCols !== lastCols) {
        lastCols = nextCols;
        if (ui.tab === 'dashboard') render();
      }
    }, 120);
  });

  render();
}
