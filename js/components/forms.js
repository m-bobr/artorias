// Artorias v2 — Shared glass-character entry forms, Add Entry screen, Widget screen & Quick Add modal
import {
  CAT_MAP, DRINK_TYPES, DIURESIS_COLORS,
  TEMP_METHODS, TEMP_SYMPTOMS,
  BRISTOL_TYPES, STOOL_COLORS, STOOL_AMOUNTS, STOOL_TAGS,
  WEIGHT_MIN_KG, WEIGHT_MAX_KG,
  MOOD_TRIGGERS, MOOD_V2_THEMES, ANTIPYRETICS
} from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import {
  esc, addDays, clampNum, moodLevelFromPleasant, moodFromCoords, moodColorFromCoords, normalizeDiuresisColor,
  classifyBP, classifySpo2, classifyBristol
} from '../core/clinical.js';
import { store, ui, versionRank, getActiveCategories, getEntrySettings } from '../core/state.js';
import { getDayEntries, getDayStats } from '../core/analytics.js';
import { searchLocalFoods } from '../core/food-api.js';
import {
  renderWaterCharacterSvg, renderDiuresisCharacterSvg, renderStoolCharacterSvg,
  renderTempCharacterSvg, renderBpCharacterSvg, renderWeightCharacterSvg,
  renderSpo2CharacterSvg, renderFoodCharacterSvg, renderMoodCharacterSvg,
  renderMoodMiniIcon
} from './v2-characters.js';

export function renderDashTogglePills(layout) {
  const rank = versionRank(store.state.activeVersion);
  return layout
    .filter(w => !(w.id === 'diuresis' && rank < 5) && (!ui.guestShare || ui.guestShare.categories.includes(w.id)))
    .map(w => {
      const on = w.enabled !== false;
      const c = CAT_MAP[w.id];
      return `<button data-action="dash-toggle" data-id="${w.id}" aria-pressed="${on ? 'true' : 'false'}"
        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition whitespace-nowrap shrink-0"
        style="${on ? `background:${c.bgSoft};border-color:${c.color};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);border-style:dashed;color:var(--muted-foreground);opacity:0.75'}">
        <span class="w-2 h-2 rounded-full" style="background:${c.color}"></span>
        <span>${on ? '✓' : '+'} ${tr('cat_' + w.id)}</span>
      </button>`;
    }).join('');
}

const CAT_SHORT_ORDER = ['food', 'water', 'diuresis', 'stool', 'temp', 'bp', 'weight', 'spo2', 'mood'];

function getNotePlaceholder(cat, uk) {
  if (cat === 'food') return uk ? 'Страва або нотатка (наприклад: Боул з лососем)' : 'Dish or note (e.g. Salmon bowl)';
  if (cat === 'mood') return uk ? 'Коротка нотатка (наприклад: Прогулянка в парку)' : 'Short note (e.g. Walk in the park)';
  if (cat === 'bp' || cat === 'weight' || cat === 'spo2') return uk ? 'Самопочуття або нотатка (опціонально)' : 'How you feel or note (optional)';
  return tr('notePh');
}

function renderCategoryPillsBar(activeCat) {
  const activeSet = new Map(getActiveCategories().map(c => [c.id, c]));
  const ordered = CAT_SHORT_ORDER.filter(id => activeSet.has(id)).map(id => activeSet.get(id));
  const shortLabel = (id) => {
    const uk = store.state.lang === 'uk';
    if (id === 'temp') return uk ? 'Темп.' : 'Temp';
    return tr('cat_' + id);
  };
  return `
    <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 pb-0.5">
      ${ordered.map(c => {
        const on = activeCat === c.id;
        return `
          <button type="button" data-action="qa-cat" data-cat="${c.id}"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold whitespace-nowrap cursor-pointer transition shrink-0"
            style="${on ? `background:${c.bgSoft};border-color:${c.color};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">
            <span>${shortLabel(c.id)}</span>
          </button>`;
      }).join('')}
    </div>`;
}

function renderCustomizeLink(cat, color) {
  return `<button type="button" data-action="open-advanced-settings" data-cat="${cat}" class="inline-flex items-center gap-0.5 font-semibold text-[var(--foreground)] cursor-pointer hover:underline shrink-0"><span style="color:${color}" aria-hidden="true">•</span>${tr('customizeBtn')} ›</button>`;
}

function isV32CompactFooterCat(cat) {
  return ['water', 'diuresis', 'stool', 'temp', 'bp', 'weight', 'spo2', 'food', 'mood'].includes(cat);
}

function getLastEntryForCat(cat) {
  const list = (store.state.entries || []).filter(e => e.category === cat && e.id !== ui.editingId);
  if (!list.length) return null;
  let best = list[0];
  let bestKey = `${best.date || ''}T${best.time || ''}`;
  for (let i = 1; i < list.length; i++) {
    const e = list[i];
    const k = `${e.date || ''}T${e.time || ''}`;
    if (k >= bestKey) { best = e; bestKey = k; }
  }
  return best;
}

function renderRepeatLastPill(cat, color) {
  if (ui.editingId || versionRank(store.state.activeVersion) < 7) return '';
  const last = getLastEntryForCat(cat);
  if (!last) return '';
  let lbl = '';
  if (cat === 'water' || cat === 'diuresis') lbl = `${Math.round(Number(last.ml) || 0)} ${tr('ml')}`;
  else if (cat === 'temp') lbl = `${Number(last.tempC || 36.6).toFixed(1)}°`;
  else if (cat === 'bp') lbl = `${last.sys}/${last.dia}`;
  else if (cat === 'weight') lbl = `${Number(last.weightKg || 70).toFixed(1)}`;
  else if (cat === 'spo2') lbl = `${last.spo2}%`;
  else if (cat === 'stool') lbl = `${tr('stoolTypeShort')} ${last.bristol || 4}`;
  else if (cat === 'food') lbl = `${Math.round(Number(last.kcal) || 0)}`;
  else if (cat === 'mood') lbl = `${moodLevelFromPleasant(last.moodPleasant)}/5`;
  if (!lbl) return '';
  return `<button type="button" data-action="qa-repeat-last" data-cat="${cat}" aria-label="${esc(tr('repeatLastAria'))}" title="${esc(tr('repeatLastAria'))}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[10.5px] font-bold text-[var(--foreground)] hover:opacity-85 active:scale-95 transition-all shrink-0 cursor-pointer tabular-nums whitespace-nowrap">
    <span style="color:${color}" aria-hidden="true">↻</span>
    <span>${esc(lbl)}</span>
  </button>`;
}

function renderHeroActions(cat, color) {
  return `<div class="flex items-center gap-1 shrink-0">${renderRepeatLastPill(cat, color)}${renderGearCustomizePill(cat, color)}</div>`;
}

function renderGearCustomizePill(cat, color) {
  return `<button type="button" data-action="open-advanced-settings" data-cat="${cat}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[10.5px] font-bold text-[var(--foreground)] hover:opacity-85 active:scale-95 transition-all shrink-0 cursor-pointer" aria-label="${tr('customizeBtn')}">
    <svg class="w-3 h-3 shrink-0" style="color:${color}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3"/></svg>
    <span>${tr('customizeBtn')}</span>
  </button>`;
}

function renderSpillPuddleSvg(overflowMl, dailyGoal, topHex, botHex, waveHex, gradId) {
  if (overflowMl <= 0) return '';
  const spillRatio = Math.min(1, overflowMl / Math.max(250, dailyGoal * 0.4));
  const spillY = 294 - spillRatio * 64;
  return `<svg id="spill-stage-svg" class="absolute inset-0 w-full h-full pointer-events-none z-0 transition-opacity duration-300" style="opacity:1" viewBox="0 0 340 320" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop data-anim-attrs="spill-g0" offset="0%" stop-color="${topHex}" stop-opacity="0.42"/>
        <stop data-anim-attrs="spill-g1" offset="100%" stop-color="${botHex}" stop-opacity="0.72"/>
      </linearGradient>
    </defs>
    <g id="spill-puddle-group" transform="rotate(0.00 170 ${spillY.toFixed(1)})">
      <rect id="spill-rect" data-spill-y="${spillY.toFixed(1)}" x="-60" y="${spillY.toFixed(1)}" width="460" height="140" fill="url(#${gradId})"/>
      <g id="spill-wave" transform="translate(0, ${spillY.toFixed(1)})">
        <path data-anim-attrs="spill-wp" d="M-60 0 Q-15 -6 30 0 T120 0 T210 0 T300 0 T390 0 T460 0 L460 16 L-60 16 Z" fill="${waveHex}" fill-opacity="0.5"/>
        <ellipse data-anim-attrs="spill-e1" cx="122" cy="4" rx="14" ry="2.2" fill="${waveHex}" fill-opacity="0.38"/>
        <ellipse data-anim-attrs="spill-e2" cx="218" cy="5" rx="12" ry="2" fill="${waveHex}" fill-opacity="0.32"/>
      </g>
    </g>
  </svg>`;
}

function resolveDrinkTheme(drinkId, esDrinks) {
  const base = DRINK_TYPES.find(d => d.id === drinkId);
  const custom = (esDrinks || []).find(d => d.id === drinkId);
  const src = base || custom;
  return {
    topHex: src?.topHex || '#9c97d1',
    botHex: src?.botHex || '#6d67b8',
    waveHex: src?.waveHex || '#e0defa'
  };
}

function renderCompactTimeSaveBar(uk, isEdit, cancelAction = '') {
  return `
    <div class="flex items-center gap-2 shrink-0">
      <label class="min-h-[44px] px-3 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] text-xs font-bold tabular-nums inline-flex items-center gap-1.5 shrink-0 cursor-pointer">
        <svg class="w-3.5 h-3.5 text-[var(--muted-foreground)] shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" d="M12 7v5l3 2"/></svg>
        <input id="qa-time" type="time" value="${esc(ui.qaTime)}" class="bg-transparent text-xs font-bold tabular-nums focus:outline-none w-[62px]" aria-label="${uk ? 'Час' : 'Time'}" />
      </label>
      ${isEdit ? `<button type="button" data-action="delete-editing-entry" aria-label="${tr('delete')}" title="${tr('delete')}" class="w-11 h-11 rounded-full bg-red-500/15 border border-red-500/30 text-red-500 hover:bg-red-500/25 inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors">${ICO.trash}</button>` : ''}
      <button type="button" data-action="save-qa" class="flex-1 min-w-0 min-h-[44px] px-4 py-2 rounded-full text-sm font-extrabold hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">${tr('save')}</button>
    </div>`;
}

function renderDailyGoalBar({ savedMl, addMl, dailyGoal, baseColor, draftColor }) {
  const overflowMl = Math.max(0, savedMl + addMl - dailyGoal);
  const isOverflow = overflowMl > 0;
  const total = Math.max(0, savedMl + addMl);
  const basePct = Math.min(100, (savedMl / dailyGoal) * 100);
  const draftPct = Math.max(0, Math.min(100 - basePct, (addMl / dailyGoal) * 100));
  const baseRound = Math.round((savedMl / dailyGoal) * 100);
  const totalRound = Math.round((total / dailyGoal) * 100);
  const normW = isOverflow ? (dailyGoal / total) * 100 : basePct;
  const excessW = isOverflow ? (overflowMl / total) * 100 : draftPct;
  const pctHtml = isOverflow
    ? (addMl > 0 ? `<span style="color:${baseColor}">${baseRound}%</span> → <span class="text-[#ef4444] font-extrabold">${totalRound}%</span>` : `<span class="text-[#ef4444] font-extrabold">${totalRound}%</span>`)
    : (addMl > 0 ? `<span style="color:${baseColor}">${baseRound}%</span> <span class="text-[#b8cc72]">→ ${totalRound}%</span>` : `<span style="color:${baseColor}">${baseRound}%</span>`);

  return `
    <div id="qa-v32-progress" class="relative z-10 space-y-1 shrink-0">
      <div class="flex items-center justify-between text-[10.5px] tabular-nums gap-2">
        <span class="text-[var(--muted-foreground)] font-medium truncate">${tr('dailyGoalLabel')}: <strong style="color:${isOverflow ? '#f87171' : 'var(--foreground)'}">${savedMl}</strong>${addMl > 0 ? `<span class="font-bold" style="color:${isOverflow ? '#ef4444' : draftColor}"> +${addMl}</span>` : ''} / ${dailyGoal} ${tr('ml')}</span>
        <span class="font-bold shrink-0">${pctHtml}</span>
      </div>
      <div class="h-1.5 w-full rounded-full bg-[var(--card)] overflow-hidden flex transition-all ${isOverflow ? 'progress-overflow-glow' : ''}">
        <div class="h-full transition-all duration-300" style="width:${normW.toFixed(2)}%;background:${baseColor}"></div>
        <div class="h-full transition-all duration-300" style="width:${excessW.toFixed(2)}%;background:${isOverflow ? '#ef4444' : '#b8cc72'}"></div>
      </div>
    </div>`;
}

export function renderQaHeroStage(cat) {
  const uk = store.state.lang === 'uk';
  const es = getEntrySettings();
  const daySt = getDayStats(ui.selectedDate);
  const byCat = daySt.byCat || {};

  if (cat === 'water') {
    const savedEntries = (byCat.water || []).filter(e => e.id !== ui.editingId);
    const savedMl = savedEntries.reduce((s, e) => s + (Number(e.ml) || 0), 0);
    const addMl = Math.max(0, Math.round(Number(ui.waterMl) || 0));
    const displayMl = savedMl + addMl;
    const dailyGoal = Math.max(50, Math.round(Number(store.state.profile.waterGoal) || 2100));
    const overflowMl = Math.max(0, displayMl - dailyGoal);
    const isOverflow = overflowMl > 0;
    const drinkTheme = resolveDrinkTheme(ui.waterDrink, es.water.drinks);
    const mood = displayMl <= 0
      ? { txt: uk ? 'Хочу води...' : 'Thirsty...', bg: 'rgba(156,151,209,0.14)', bd: 'rgba(156,151,209,0.35)', dot: '#9c97d1' }
      : isOverflow
      ? { txt: `${tr('overflowLabel')} +${overflowMl} ${tr('ml')}`, bg: 'rgba(239,68,68,0.18)', bd: 'rgba(239,68,68,0.55)', dot: '#ef4444' }
      : displayMl <= dailyGoal * 0.35
      ? { txt: uk ? 'Початок є!' : 'Good start!', bg: 'rgba(14,165,233,0.14)', bd: 'rgba(14,165,233,0.35)', dot: '#38bdf8' }
      : displayMl < dailyGoal
      ? { txt: uk ? 'Чудово!' : 'Great!', bg: 'rgba(14,165,233,0.14)', bd: 'rgba(14,165,233,0.35)', dot: '#38bdf8' }
      : { txt: tr('goalReachedLabel'), bg: 'rgba(184,204,114,0.18)', bd: 'rgba(184,204,114,0.45)', dot: '#b8cc72' };
    return `
      <div data-hero-slot="spill" class="contents">${renderSpillPuddleSvg(overflowMl, dailyGoal, drinkTheme.topHex, drinkTheme.botHex, drinkTheme.waveHex, 'spill-grad-w')}</div>
      <div data-hero-slot="top" class="relative z-10 flex items-start justify-between gap-1.5 shrink-0">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10.5px] font-semibold text-[var(--muted-foreground)] shrink-0">${savedMl > 0 ? (uk ? 'Сьогодні випито' : 'Logged today') : (uk ? 'У стакані зараз' : 'In the cup now')}</span>
            <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold shrink-0" style="background:${mood.bg};border-color:${mood.bd};color:var(--foreground)">
              <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${mood.dot}"></span>
              <span>${mood.txt}</span>
            </span>
          </div>
          <div class="flex items-baseline gap-1 mt-0.5">
            <span id="qa-v32-vol" class="text-3xl font-extrabold tabular-nums tracking-tight leading-none" style="color:${isOverflow ? '#ef4444' : displayMl <= 0 ? 'var(--muted-foreground)' : 'var(--foreground)'}">${displayMl}</span>
            <span class="text-xs font-bold" style="color:${isOverflow ? '#f87171' : displayMl <= 0 ? 'var(--muted-foreground)' : '#38bdf8'}">${tr('ml')}</span>
            ${addMl > 0 ? `<button type="button" data-action="qa-water-reset" aria-label="${uk ? 'Скинути' : 'Reset'}" class="ml-1 w-6 h-6 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold inline-flex items-center justify-center cursor-pointer hover:opacity-80">↺</button>` : ''}
          </div>
        </div>
        ${renderHeroActions('water', '#38bdf8')}
      </div>
      <div data-hero-slot="svg" class="relative z-10 flex-1 min-h-0 flex items-center justify-center">
        ${renderWaterCharacterSvg(displayMl, tr('ml'), dailyGoal, drinkTheme)}
      </div>
      <div data-hero-slot="bottom" class="contents">${renderDailyGoalBar({ savedMl, addMl, dailyGoal, baseColor: '#0ea5e9', draftColor: '#7dd3fc' })}</div>`;
  }

  if (cat === 'diuresis') {
    const savedEntries = (byCat.diuresis || []).filter(e => e.id !== ui.editingId);
    const savedMl = savedEntries.reduce((s, e) => s + (Number(e.ml) || 0), 0);
    const addMl = Math.max(0, Math.round(Number(ui.diuresisMl) || 0));
    const displayMl = savedMl + addMl;
    const dailyGoal = Math.max(50, Math.round(Number(store.state.profile.diuresisGoal) || 1500));
    const overflowMl = Math.max(0, displayMl - dailyGoal);
    const isOverflow = overflowMl > 0;
    const lastSaved = savedEntries[savedEntries.length - 1] || null;
    const normColor = addMl > 0
      ? normalizeDiuresisColor(ui.diuresisColor)
      : (lastSaved ? normalizeDiuresisColor(lastSaved.diuresisColor) : normalizeDiuresisColor(ui.diuresisColor));
    const colObj = DIURESIS_COLORS.find(c => c.id === normColor) || DIURESIS_COLORS[2];
    const mood = displayMl <= 0
      ? { txt: uk ? 'Очікую замір...' : 'Waiting...', bg: 'rgba(156,151,209,0.14)', bd: 'rgba(156,151,209,0.35)', dot: '#9c97d1' }
      : isOverflow
      ? { txt: `${tr('overflowLabel')} +${overflowMl} ${tr('ml')}`, bg: 'rgba(239,68,68,0.18)', bd: 'rgba(239,68,68,0.55)', dot: '#ef4444' }
      : colObj.alert
      ? { txt: uk ? 'Варто випити води' : 'Drink more water', bg: 'rgba(249,115,22,0.16)', bd: 'rgba(249,115,22,0.45)', dot: colObj.swatch }
      : displayMl <= dailyGoal * 0.35
      ? { txt: uk ? 'Невелика порція' : 'Small volume', bg: 'rgba(109,103,184,0.18)', bd: 'rgba(156,151,209,0.40)', dot: colObj.swatch }
      : displayMl < dailyGoal
      ? { txt: uk ? 'Норма гідратації' : 'Normal hydration', bg: 'rgba(109,103,184,0.18)', bd: 'rgba(156,151,209,0.40)', dot: colObj.swatch }
      : { txt: tr('goalReachedLabel'), bg: 'rgba(184,204,114,0.18)', bd: 'rgba(184,204,114,0.45)', dot: '#b8cc72' };
    return `
      <div data-hero-slot="spill" class="contents">${renderSpillPuddleSvg(overflowMl, dailyGoal, colObj.swatch, colObj.botHex || colObj.swatch, colObj.waveHex || '#fef9c3', 'spill-grad-d')}</div>
      <div data-hero-slot="top" class="relative z-10 flex items-start justify-between gap-1.5 shrink-0">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10.5px] font-semibold text-[var(--muted-foreground)] shrink-0">${savedMl > 0 ? (uk ? 'Сьогодні всього' : 'Logged today') : (uk ? 'У стакані зараз' : 'In the bag now')}</span>
            <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold shrink-0" style="background:${mood.bg};border-color:${mood.bd};color:var(--foreground)">
              <span class="w-1.5 h-1.5 rounded-full shrink-0 border border-black/15" style="background:${mood.dot}"></span>
              <span>${mood.txt}</span>
            </span>
          </div>
          <div class="flex items-baseline gap-1 mt-0.5">
            <span id="qa-v32-vol" class="text-3xl font-extrabold tabular-nums tracking-tight leading-none" style="color:${isOverflow ? '#ef4444' : displayMl <= 0 ? 'var(--muted-foreground)' : 'var(--foreground)'}">${displayMl}</span>
            <span class="text-xs font-bold" style="color:${isOverflow ? '#f87171' : displayMl <= 0 ? 'var(--muted-foreground)' : '#9c97d1'}">${tr('ml')}</span>
            ${addMl > 0 ? `<button type="button" data-action="qa-diuresis-reset" aria-label="${uk ? 'Скинути' : 'Reset'}" class="ml-1 w-6 h-6 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold inline-flex items-center justify-center cursor-pointer hover:opacity-80">↺</button>` : ''}
          </div>
        </div>
        ${renderHeroActions('diuresis', '#9c97d1')}
      </div>
      <div data-hero-slot="svg" class="relative z-10 flex-1 min-h-0 flex items-center justify-center">
        ${renderDiuresisCharacterSvg(displayMl, colObj, displayMl > 0 && colObj.alert, tr('ml'), dailyGoal)}
      </div>
      <div data-hero-slot="bottom" class="contents">${renderDailyGoalBar({ savedMl, addMl, dailyGoal, baseColor: '#9c97d1', draftColor: '#b8cc72' })}</div>`;
  }

  if (cat === 'stool') {
    const savedEntries = (byCat.stool || []).filter(e => e.id !== ui.editingId);
    const lastSaved = savedEntries[savedEntries.length - 1] || null;
    const hasDraft = ui.stoolBristol !== null && ui.stoolBristol !== undefined;
    const isEmpty = !hasDraft && savedEntries.length === 0;
    const bt = hasDraft
      ? Math.max(1, Math.min(7, Number(ui.stoolBristol) || 4))
      : (lastSaved ? Math.max(1, Math.min(7, Number(lastSaved.bristol) || 4)) : 4);
    const colId = hasDraft ? ui.stoolColor : (lastSaved?.stoolColor || ui.stoolColor);
    const displayCount = isEmpty
      ? 0
      : Math.max(1, Math.min(9, savedEntries.length + (hasDraft ? 1 : 0)));
    const cls = classifyBristol(bt);
    const sc = STOOL_COLORS.find(c => c.id === colId) || STOOL_COLORS[0];
    const moodPill = isEmpty
      ? { txt: uk ? 'Ще немає записів' : 'No entries yet', bg: 'rgba(154,154,163,0.14)', bd: 'rgba(154,154,163,0.32)', dot: '#9a9aa3' }
      : sc.alert
      ? { txt: uk ? 'Зверніть увагу!' : 'Check color!', bg: 'rgba(239,68,68,0.16)', bd: 'rgba(239,68,68,0.42)', dot: '#ef4444' }
      : { txt: uk ? (cls.moodUk || cls.zoneUk) : (cls.moodEn || cls.zoneEn), bg: cls.pillBg || `${cls.color}22`, bd: cls.pillBorder || `${cls.color}66`, dot: cls.color };
    return `
      <div data-hero-slot="top" class="w-full flex items-start justify-between gap-1.5 shrink-0">
        <div class="min-w-0 flex flex-col">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10.5px] font-semibold text-[var(--muted-foreground)] leading-tight shrink-0">${uk ? 'Записів сьогодні' : 'Entries today'}</span>
            <div class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold whitespace-nowrap shrink-0" style="background:${moodPill.bg};border-color:${moodPill.bd};color:var(--foreground)">
              <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${moodPill.dot}"></span>
              <span>${moodPill.txt}</span>
            </div>
          </div>
          <div class="flex items-baseline gap-1 mt-0.5">
            <span class="text-xl font-extrabold tabular-nums tracking-tight leading-none">${displayCount}</span>
            ${!isEmpty ? `<span class="text-xs font-bold text-[#fbbf24] leading-none">· ${tr('stoolTypeShort')} <span class="tabular-nums">${bt}</span></span>` : ''}
          </div>
        </div>
        ${renderHeroActions('stool', '#fbbf24')}
      </div>
      <div data-hero-slot="svg" class="flex-1 min-h-0 w-full flex items-center justify-center">
        ${renderStoolCharacterSvg(displayCount, bt, sc.swatch, sc.wave, !isEmpty && sc.alert)}
      </div>`;
  }

  if (cat === 'temp') {
    const savedEntries = (byCat.temp || []).filter(e => e.id !== ui.editingId);
    const lastSaved = savedEntries[savedEntries.length - 1] || null;
    const hasDraft = ui.tempC !== null && ui.tempC !== undefined && ui.tempC !== '';
    const t = hasDraft
      ? Math.round(Number(ui.tempC) * 10) / 10
      : (lastSaved ? Math.round(Number(lastSaved.tempC) * 10) / 10 : null);
    const isEmpty = t === null;
    const theme = isEmpty
      ? { color: '#9a9aa3', pillBg: 'rgba(154,154,163,0.14)', pillBorder: 'rgba(154,154,163,0.32)', label: uk ? 'Ще немає записів' : 'No entries yet' }
      : t < 36.0 ? { color: '#38bdf8', pillBg: 'rgba(56,189,248,0.14)', pillBorder: 'rgba(56,189,248,0.38)', label: uk ? 'Знижена' : 'Low' }
      : t <= 37.1 ? { color: '#b8cc72', pillBg: 'rgba(184,204,114,0.14)', pillBorder: 'rgba(184,204,114,0.38)', label: tr('tempStates').normal }
      : t < 38.0 ? { color: '#fbbf24', pillBg: 'rgba(251,191,36,0.14)', pillBorder: 'rgba(251,191,36,0.38)', label: tr('tempStates').fever }
      : { color: '#ef4444', pillBg: 'rgba(239,68,68,0.16)', pillBorder: 'rgba(239,68,68,0.42)', label: tr('tempStates').highFever };
    return `
      <div data-hero-slot="top" class="w-full flex items-start justify-between gap-1.5 shrink-0">
        <div class="min-w-0 flex flex-col">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10.5px] font-semibold text-[var(--muted-foreground)] leading-tight shrink-0">${!hasDraft && lastSaved ? `${uk ? 'Останній сьогодні' : 'Latest today'} · ${esc(lastSaved.time)}` : (uk ? 'Температура тіла' : 'Body temperature')}</span>
            <div class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold transition-colors whitespace-nowrap shrink-0" style="background:${theme.pillBg};border-color:${theme.pillBorder};color:var(--foreground)">
              <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${theme.color}"></span>
              <span>${theme.label}</span>
            </div>
          </div>
          <div class="flex items-baseline gap-1 mt-0.5">
            <span id="qa-v32-vol" class="text-2xl font-extrabold tabular-nums tracking-tight leading-none" style="color:${isEmpty ? 'var(--muted-foreground)' : 'var(--foreground)'}">${isEmpty ? '—' : t.toFixed(1)}</span>
            <span class="text-xs font-bold leading-none transition-colors" style="color:${theme.color}">°C</span>
          </div>
        </div>
        ${renderHeroActions('temp', '#b8cc72')}
      </div>
      <div data-hero-slot="svg" class="flex-1 min-h-0 w-full flex items-center justify-center">
        ${renderTempCharacterSvg(t)}
      </div>`;
  }

  if (cat === 'bp') {
    const savedEntries = (byCat.bp || []).filter(e => e.id !== ui.editingId);
    const lastSaved = savedEntries[savedEntries.length - 1] || null;
    const hasDraft = ui.bpSys !== null && ui.bpSys !== undefined && ui.bpSys !== '';
    const s = hasDraft ? Number(ui.bpSys) : (lastSaved ? Number(lastSaved.sys) : null);
    const d = hasDraft ? (Number(ui.bpDia) || 80) : (lastSaved ? Number(lastSaved.dia) : null);
    const p = hasDraft
      ? ((ui.bpPulse !== null && ui.bpPulse !== undefined && ui.bpPulse !== '') ? Number(ui.bpPulse) : null)
      : (lastSaved ? (Number(lastSaved.pulse) || null) : null);
    const isEmpty = s === null;
    const cls = isEmpty ? null : classifyBP(s, d);
    const color = isEmpty ? '#9a9aa3' : (s < 100 || d < 60) ? '#38bdf8' : (s >= 140 || d >= 90) ? '#ef4444' : (s >= 130 || d >= 85) ? '#fbbf24' : '#b8cc72';
    const label = isEmpty ? (uk ? 'Ще немає записів' : 'No entries yet') : (s < 100 || d < 60) ? (uk ? 'Знижений' : 'Low') : tr('bpZones')[cls.key];
    return `
      <div data-hero-slot="top" class="w-full flex items-start justify-between gap-1.5 shrink-0">
        <div class="min-w-0 flex flex-col">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10.5px] font-semibold text-[var(--muted-foreground)] leading-tight shrink-0">${!hasDraft && lastSaved ? `${uk ? 'Останній сьогодні' : 'Latest today'} · ${esc(lastSaved.time)}` : (uk ? 'Артеріальний тиск' : 'Blood pressure')}</span>
            <div class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold transition-colors whitespace-nowrap shrink-0" style="background:${isEmpty ? 'rgba(154,154,163,0.14)' : `${color}22`};border-color:${isEmpty ? 'rgba(154,154,163,0.32)' : `${color}66`};color:var(--foreground)">
              <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${color}"></span>
              <span>${label}</span>
            </div>
          </div>
          <div class="flex items-baseline gap-1 mt-0.5 flex-wrap">
            <span class="text-2xl font-extrabold tabular-nums tracking-tight leading-none" style="color:${isEmpty ? 'var(--muted-foreground)' : 'var(--foreground)'}">${isEmpty ? '—/—' : `${s}/${d}`}</span>
            <span class="text-[11px] font-bold leading-none ml-1 tabular-nums" style="color:${color}">${isEmpty ? (uk ? 'мм рт.ст.' : 'mmHg') : `${uk ? 'мм рт.ст. · Пульс' : 'mmHg · Pulse'} ${p ?? '—'}`}</span>
          </div>
        </div>
        ${renderHeroActions('bp', '#b8cc72')}
      </div>
      <div data-hero-slot="svg" class="flex-1 min-h-0 w-full flex items-center justify-center">
        ${renderBpCharacterSvg(s, d)}
      </div>`;
  }

  if (cat === 'weight') {
    const tgt = Math.round(clampNum(store.state.profile.weightGoalKg ?? store.state.profile.weightKg, WEIGHT_MIN_KG, WEIGHT_MAX_KG, 70) * 10) / 10;
    const savedEntries = (byCat.weight || []).filter(e => e.id !== ui.editingId);
    const lastSaved = savedEntries[savedEntries.length - 1] || null;
    const hasDraft = ui.weightKg !== null && ui.weightKg !== undefined && ui.weightKg !== '';
    const w = hasDraft
      ? Math.round(clampNum(ui.weightKg, WEIGHT_MIN_KG, WEIGHT_MAX_KG, tgt) * 10) / 10
      : (lastSaved ? Math.round(Number(lastSaved.weightKg) * 10) / 10 : null);
    const isEmpty = w === null;
    const delta = isEmpty ? 0 : Math.round((w - tgt) * 10) / 10;
    const deltaStr = delta === 0 ? (uk ? 'В цілі' : 'On target') : `${delta > 0 ? '+' : ''}${delta.toFixed(1)}`;
    const color = isEmpty ? '#9a9aa3' : w < tgt - 10 ? '#38bdf8' : w >= tgt + 20 ? '#ef4444' : w >= tgt + 6 ? '#fbbf24' : '#b8cc72';
    const label = isEmpty ? (uk ? 'Ще немає записів' : 'No entries yet') : w < tgt - 10 ? (uk ? 'Нижче цілі' : 'Below goal') : w >= tgt + 20 ? (uk ? 'Вище норми' : 'Above range') : w >= tgt + 6 ? (uk ? 'Вище цілі' : 'Above goal') : (uk ? 'Норма' : 'Normal');
    return `
      <div data-hero-slot="top" class="w-full flex items-start justify-between gap-1.5 shrink-0">
        <div class="min-w-0 flex flex-col">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10.5px] font-semibold text-[var(--muted-foreground)] leading-tight shrink-0">${!hasDraft && lastSaved ? `${uk ? 'Останній сьогодні' : 'Latest today'} · ${esc(lastSaved.time)}` : (uk ? 'Вага тіла' : 'Body weight')}</span>
            <div class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold transition-colors whitespace-nowrap shrink-0" style="background:${isEmpty ? 'rgba(154,154,163,0.14)' : `${color}22`};border-color:${isEmpty ? 'rgba(154,154,163,0.32)' : `${color}66`};color:var(--foreground)">
              <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${color}"></span>
              <span>${label}</span>
            </div>
          </div>
          <div class="flex items-baseline gap-1 mt-0.5 flex-wrap">
            <span class="text-2xl font-extrabold tabular-nums tracking-tight leading-none" style="color:${isEmpty ? 'var(--muted-foreground)' : 'var(--foreground)'}">${isEmpty ? '—' : w.toFixed(1)}</span>
            <span class="text-xs font-bold text-[var(--muted-foreground)] leading-none">${tr('kgUnit')}</span>
            <span class="text-[10.5px] font-bold leading-none ml-1 tabular-nums" style="color:${color}">${uk ? 'Ціль:' : 'Goal:'} ${tgt.toFixed(1)} ${tr('kgUnit')}${isEmpty ? '' : ` (${deltaStr})`}</span>
          </div>
        </div>
        ${renderHeroActions('weight', '#b8cc72')}
      </div>
      <div data-hero-slot="svg" class="flex-1 min-h-0 w-full flex items-center justify-center">
        ${renderWeightCharacterSvg(w, tgt, tr('kgUnit'))}
      </div>`;
  }

  if (cat === 'spo2') {
    const savedEntries = (byCat.spo2 || []).filter(e => e.id !== ui.editingId);
    const lastSaved = savedEntries[savedEntries.length - 1] || null;
    const hasDraft = ui.spo2Val !== null && ui.spo2Val !== undefined && ui.spo2Val !== '';
    const v = hasDraft
      ? Math.max(50, Math.min(100, Math.round(Number(ui.spo2Val))))
      : (lastSaved ? Math.max(50, Math.min(100, Math.round(Number(lastSaved.spo2)))) : null);
    const p = hasDraft
      ? ((ui.spo2Pulse !== null && ui.spo2Pulse !== undefined && ui.spo2Pulse !== '') ? Math.max(30, Math.min(220, Math.round(Number(ui.spo2Pulse)))) : null)
      : (lastSaved ? (Number(lastSaved.pulse) || null) : null);
    const isEmpty = v === null;
    const cls = isEmpty ? null : classifySpo2(v);
    const color = isEmpty ? '#9a9aa3' : v < 91 ? '#ef4444' : v <= 94 ? '#fbbf24' : '#b8cc72';
    const label = isEmpty ? (uk ? 'Ще немає записів' : 'No entries yet') : v < 91 ? (uk ? 'Гіпоксія' : 'Low') : v <= 94 ? (uk ? 'Знижена' : 'Borderline') : tr('spo2Zones')[cls.key].replace(/\s*\(.+\)/, '');
    return `
      <div data-hero-slot="top" class="w-full flex items-start justify-between gap-1.5 shrink-0">
        <div class="min-w-0 flex flex-col">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10.5px] font-semibold text-[var(--muted-foreground)] leading-tight shrink-0">${!hasDraft && lastSaved ? `${uk ? 'Останній сьогодні' : 'Latest today'} · ${esc(lastSaved.time)}` : (uk ? 'Сатурація (SpO₂)' : 'Saturation (SpO₂)')}</span>
            <div class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold transition-colors whitespace-nowrap shrink-0" style="background:${isEmpty ? 'rgba(154,154,163,0.14)' : `${color}22`};border-color:${isEmpty ? 'rgba(154,154,163,0.32)' : `${color}66`};color:var(--foreground)">
              <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${color}"></span>
              <span>${label}</span>
            </div>
          </div>
          <div class="flex items-baseline gap-1 mt-0.5 flex-wrap">
            <span class="text-2xl font-extrabold tabular-nums tracking-tight leading-none" style="color:${isEmpty ? 'var(--muted-foreground)' : 'var(--foreground)'}">${isEmpty ? '—' : v}</span>
            <span class="text-xs font-bold text-[var(--muted-foreground)] leading-none">%</span>
            <span class="text-[10.5px] font-bold leading-none ml-1 tabular-nums" style="color:${color}">${uk ? 'Пульс' : 'Pulse'} ${p ?? '—'} ${tr('bpm')}</span>
          </div>
        </div>
        ${renderHeroActions('spo2', '#b8cc72')}
      </div>
      <div data-hero-slot="svg" class="flex-1 min-h-0 w-full flex items-center justify-center">
        ${renderSpo2CharacterSvg(v)}
      </div>`;
  }

  if (cat === 'food') {
    const savedEntries = (byCat.food || []).filter(e => e.id !== ui.editingId);
    const savedK = savedEntries.reduce((s, e) => s + (Number(e.kcal) || 0), 0);
    const savedP = savedEntries.reduce((s, e) => s + (Number(e.protein) || 0), 0);
    const savedC = savedEntries.reduce((s, e) => s + (Number(e.carbs) || 0), 0);
    const savedFib = savedEntries.reduce((s, e) => s + (Number(e.fiber) || 0), 0);
    const addK = Math.max(0, Math.round(Number(ui.foodKcal) || 0));
    const addP = Math.max(0, Number(ui.foodProtein) || 0);
    const addC = Math.max(0, Number(ui.foodCarbs) || 0);
    const addFib = Math.max(0, Number(ui.foodFiber) || 0);
    const k = Math.round(savedK + addK);
    const p = Math.round(savedP + addP);
    const c = Math.round(savedC + addC);
    const fib = Math.round(savedFib + addFib);
    const plateLimit = Math.max(100, Math.round(Number(es.food.plateLimit) || 1000));
    const isEmpty = k <= 0;
    const color = isEmpty ? '#9a9aa3' : k > plateLimit ? '#ef4444' : k > Math.round(plateLimit * 0.7) ? '#fbbf24' : k < Math.round(plateLimit * 0.25) ? '#38bdf8' : '#b8cc72';
    const label = isEmpty ? (uk ? 'Ще немає записів' : 'No entries yet')
      : k > plateLimit ? (uk ? `Перевищено (>${plateLimit})` : `Over (>${plateLimit})`)
      : k > Math.round(plateLimit * 0.7) ? (uk ? 'Ситно' : 'Hearty')
      : k < Math.round(plateLimit * 0.25) ? (uk ? 'Легко' : 'Light')
      : (uk ? 'Збалансовано' : 'Balanced');
    return `
      <div data-hero-slot="top" class="w-full flex items-start justify-between gap-1.5 shrink-0">
        <div class="min-w-0 flex flex-col">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10.5px] font-semibold text-[var(--muted-foreground)] leading-tight shrink-0">${savedK > 0 ? (uk ? 'Сьогодні всього' : 'Logged today') : `${uk ? 'Тарілка · Ліміт' : 'Plate · Limit'} ${plateLimit}`}</span>
            <div class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold transition-colors whitespace-nowrap shrink-0" style="background:${isEmpty ? 'rgba(154,154,163,0.14)' : `${color}22`};border-color:${isEmpty ? 'rgba(154,154,163,0.32)' : `${color}66`};color:var(--foreground)">
              <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${color}"></span>
              <span>${label}</span>
            </div>
          </div>
          <div class="flex items-baseline gap-1 mt-0.5 flex-wrap">
            <span id="qa-food-hero-kcal" class="text-2xl font-extrabold tabular-nums tracking-tight leading-none" style="color:${isEmpty ? 'var(--muted-foreground)' : 'var(--foreground)'}">${isEmpty ? '—' : k}</span>
            <span class="text-xs font-bold text-[var(--muted-foreground)] leading-none">${tr('kcal')}</span>
            ${savedK > 0 && addK > 0 ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums leading-none" style="background:rgba(125,166,50,0.22);color:var(--foreground)">+${addK}</span>` : ''}
            <span id="qa-food-hero-macros" class="text-[10px] font-bold tabular-nums leading-none ml-1 truncate" style="color:${color}">${isEmpty ? `${tr('prot')} — · ${tr('carb')} — · ${uk ? 'Влк' : 'Fib'} —` : `${tr('prot')} ${p}${uk ? 'г' : 'g'} · ${tr('carb')} ${c}${uk ? 'г' : 'g'} · ${uk ? 'Влк' : 'Fib'} ${fib}${uk ? 'г' : 'g'}`}</span>
          </div>
        </div>
        ${renderHeroActions('food', '#b8cc72')}
      </div>
      <div data-hero-slot="svg" class="flex-1 min-h-0 w-full flex items-center justify-center">
        ${renderFoodCharacterSvg(k, p, c, fib, plateLimit)}
      </div>`;
  }

  if (cat === 'mood') {
    const savedEntries = (byCat.mood || []).filter(e => e.id !== ui.editingId);
    const todayLevels = savedEntries.map(e => moodLevelFromPleasant(e.moodPleasant));
    const todayColors = todayLevels.map(l => (MOOD_V2_THEMES[l] || MOOD_V2_THEMES[3]).color);
    const hasDraft = ui.moodLevel !== null && ui.moodLevel !== undefined;
    const isEmpty = !hasDraft && todayLevels.length === 0;
    const displayLvl = hasDraft
      ? Math.max(1, Math.min(5, Number(ui.moodLevel)))
      : (todayLevels.length ? todayLevels[todayLevels.length - 1] : null);
    const theme = isEmpty ? null : (MOOD_V2_THEMES[displayLvl] || MOOD_V2_THEMES[3]);
    const displayColors = hasDraft
      ? [...todayColors, theme.color]
      : todayColors;
    const fillPct = isEmpty ? 0 : Math.round((Math.min(displayColors.length, 3) / 3) * 100);
    const recentCols = displayColors.slice(-3);
    const barBg = recentCols.length === 0
      ? 'rgba(154,154,163,0.22)'
      : recentCols.length === 1 ? recentCols[0] : `linear-gradient(90deg, ${recentCols.join(', ')})`;
    const color = isEmpty ? '#9a9aa3' : theme.color;
    const countText = isEmpty
      ? (uk ? '0% · Порожньо' : '0% · Empty')
      : `${todayLevels.length} ${uk ? (todayLevels.length === 1 ? 'запис' : todayLevels.length < 5 ? 'записи' : 'записів') : 'log'}`;
    return `
      <div data-hero-slot="top" class="w-full flex items-start justify-between gap-1.5 shrink-0">
        <div class="min-w-0 flex flex-col">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10.5px] font-semibold text-[var(--muted-foreground)] leading-tight shrink-0">${hasDraft ? (uk ? 'Превʼю' : 'Preview') : (uk ? 'Сьогодні' : 'Today')}</span>
            <div class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold transition-colors whitespace-nowrap shrink-0" style="background:${isEmpty ? 'rgba(154,154,163,0.14)' : theme.pillBg};border-color:${isEmpty ? 'rgba(154,154,163,0.32)' : theme.pillBorder};color:var(--foreground)">
              <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${color}"></span>
              <span>${isEmpty ? (uk ? 'Ще немає записів' : 'No entries yet') : (uk ? theme.uk : theme.en)}</span>
            </div>
            <span class="text-[10px] font-extrabold tabular-nums shrink-0 text-[var(--foreground)]">${fillPct}% · ${Math.min(displayColors.length, 3)}/3</span>
          </div>
          <div class="flex items-baseline gap-1 mt-0.5 flex-wrap">
            <span class="text-2xl font-extrabold tabular-nums tracking-tight leading-none" style="color:${isEmpty ? 'var(--muted-foreground)' : 'var(--foreground)'}">${isEmpty ? '—' : displayLvl}</span>
            <span class="text-xs font-bold text-[var(--muted-foreground)] leading-none">/ 5</span>
            <span class="text-[10.5px] font-semibold leading-none ml-1 truncate text-[var(--muted-foreground)]">${isEmpty ? (uk ? 'Оберіть настрій нижче' : 'Pick mood below') : (uk ? theme.subUk : theme.subEn)}</span>
          </div>
        </div>
        ${renderHeroActions('mood', '#b8cc72')}
      </div>
      <div data-hero-slot="svg" class="flex-1 min-h-0 w-full flex items-center justify-center">
        ${renderMoodCharacterSvg(displayLvl, displayColors, displayLvl, isEmpty ? false : theme.sparkles)}
      </div>
      <div data-hero-slot="bottom" class="w-full space-y-1 shrink-0">
        <div class="flex items-center justify-between gap-1 text-[9.5px] font-semibold text-[var(--muted-foreground)] tabular-nums">
          <div class="flex items-center gap-1">
            ${displayColors.slice(-5).map(col => `<span class="w-2 h-2 rounded-full inline-block" style="background:${col}"></span>`).join('') || `<span>0 ${uk ? 'записів' : 'entries'}</span>`}
          </div>
          <span class="font-bold truncate text-[var(--foreground)]">${countText}</span>
        </div>
        <div class="h-1.5 w-full rounded-full transition-all" style="background:${barBg}"></div>
      </div>`;
  }

  return '';
}

export function renderQaControlsBody(cat) {
  const rank = versionRank(store.state.activeVersion);
  const uk = store.state.lang === 'uk';
  const es = getEntrySettings();

  if (cat === 'water') {
    const ml = Math.max(0, Math.round(Number(ui.waterMl) || 0));
    const drinks = es.water.drinks || DRINK_TYPES;
    const dr = drinks.find(d => d.id === ui.waterDrink) || DRINK_TYPES.find(d => d.id === ui.waterDrink) || drinks[0] || DRINK_TYPES[0];
    const presets = es.water.presets || [50, 150, 250];
    return `
        <div class="grid grid-cols-3 gap-1.5 text-xs font-bold tabular-nums shrink-0">
          ${presets.map(v => {
            const act = ml === v;
            return `<button type="button" data-action="qa-water-add" data-delta="${v}" class="py-2 rounded-xl border text-center cursor-pointer transition-all active:scale-95 hover:border-[#0ea5e9]"
              style="${act ? 'background:rgba(14,165,233,0.18);border-color:#0ea5e9;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">+${v} ${tr('ml')}</button>`;
          }).join('')}
        </div>

        ${rank >= 3 ? `
          <div class="space-y-1 shrink-0">
            <div class="text-xs font-semibold text-[var(--muted-foreground)]">${tr('liquidTypeLabel')}</div>
            <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px] font-semibold">
              ${drinks.map(d => {
                const on = ui.waterDrink === d.id;
                const th = resolveDrinkTheme(d.id, drinks);
                return `<button type="button" data-action="qa-drink-type" data-drink="${esc(d.id)}" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-95 ${on ? 'font-bold' : ''}"
                  style="${on ? `background:${th.topHex}2e;border-color:${th.topHex};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">
                  <i class="w-2 h-2 rounded-full shrink-0 border border-black/15" style="background:${th.topHex}"></i>
                  <span>${esc(uk ? d.uk : d.en)}</span>
                </button>`;
              }).join('')}
            </div>
          </div>
        ` : ''}

        ${rank >= 3 && Math.round((ml / 100) * dr.kcalPer100) >= 10 ? `
          <label class="flex items-center gap-2 text-[11px] cursor-pointer px-1 shrink-0">
            <input id="qa-water-log-kcal" type="checkbox" ${ui.waterLogKcal ? 'checked' : ''} class="accent-[var(--primary)]" />
            <span>${tr('addDrinkKcal')} (+${Math.round((ml / 100) * dr.kcalPer100)} ${tr('kcal')})</span>
          </label>
        ` : ''}`;
  }

  if (cat === 'diuresis') {
    const ml = Math.max(0, Math.round(Number(ui.diuresisMl) || 0));
    const normColor = normalizeDiuresisColor(ui.diuresisColor);
    return `
        <div class="space-y-1 shrink-0">
          <div class="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--muted-foreground)]">
            <span>${tr('diuresisPresets')}</span>
            ${renderCustomizeLink('diuresis', '#9c97d1')}
          </div>
          <div class="grid grid-cols-3 gap-1.5 text-xs font-bold tabular-nums">
            ${(es.diuresis.presets || [50, 150, 250]).map(v => {
              const act = ml === v;
              return `<button type="button" data-action="qa-diuresis-add" data-delta="${v}" class="py-1.5 rounded-xl border text-center cursor-pointer transition-all active:scale-95 hover:border-[#6d67b8]"
                style="${act ? 'background:rgba(109,103,184,0.22);border-color:#6d67b8;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">+${v} ${tr('ml')}</button>`;
            }).join('')}
          </div>
        </div>

        <div class="space-y-1 shrink-0">
          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${tr('diuresisColor')}</div>
          <div class="flex flex-wrap gap-1 text-[10px] font-semibold">
            ${DIURESIS_COLORS.map(c => {
              const on = normColor === c.id;
              return `<button type="button" data-action="qa-diuresis-color" data-color="${c.id}" class="inline-flex items-center gap-1 px-2 py-1 rounded-full border cursor-pointer transition-all active:scale-95 ${on ? 'font-bold' : ''}"
                style="${on ? 'background:rgba(109,103,184,0.22);border-color:#6d67b8;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">
                <i class="w-2 h-2 rounded-full border shrink-0" style="background:${c.swatch};border-color:rgba(128,128,128,0.42)"></i>
                <span>${uk ? c.uk : c.en}</span>
              </button>`;
            }).join('')}
          </div>
        </div>`;
  }

  if (cat === 'stool') {
    const isEmpty = ui.stoolBristol === null || ui.stoolBristol === undefined;
    const bt = isEmpty ? null : Math.max(1, Math.min(7, Number(ui.stoolBristol) || 4));
    const cls = bt ? classifyBristol(bt) : null;
    const stoolTags = Array.isArray(es.stool.tags) ? es.stool.tags : STOOL_TAGS;
    return `
        <div class="space-y-1 shrink-0">
          <div class="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--muted-foreground)]">
            <span>${uk ? 'Консистенція (1–7)' : 'Consistency (1–7)'}</span>
            <span class="text-[11px] font-bold truncate" style="color:${cls ? (cls.idleColor || cls.color) : 'var(--muted-foreground)'}">${cls ? (uk ? (cls.hintUk || cls.uk) : (cls.hintEn || cls.en)) : (uk ? 'Оберіть тип' : 'Select type')}</span>
          </div>
          <div class="grid grid-cols-7 gap-1.5 text-xs font-extrabold tabular-nums">
            ${BRISTOL_TYPES.map(b => {
              const on = bt === b.type;
              return `<button type="button" data-action="qa-stool-bristol" data-type="${b.type}" class="py-1.5 rounded-xl border text-center cursor-pointer transition-all active:scale-95"
                style="${on ? `background:${b.btnBg};border-color:${b.btnBorder};color:var(--foreground);box-shadow:0 0 0 1.5px ${b.btnBorder}55` : `background:var(--background);border-color:${b.idleBorder};color:${b.idleColor}`}">${b.type}</button>`;
            }).join('')}
          </div>
        </div>

        <div class="space-y-1 shrink-0">
          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Колір' : 'Color'}</div>
          <div class="flex flex-wrap gap-1 text-[10.5px] font-semibold">
            ${STOOL_COLORS.filter(c => (es.stool.colors || []).includes(c.id)).map(c => {
              const on = ui.stoolColor === c.id;
              return `<button type="button" data-action="qa-stool-color" data-color="${c.id}" class="inline-flex items-center gap-1 px-2 py-1 rounded-full border cursor-pointer transition-all active:scale-95"
                style="${on ? (c.alert ? 'background:rgba(239,68,68,0.18);border-color:#ef4444;color:var(--foreground)' : 'background:rgba(217,119,6,0.22);border-color:#d97706;color:var(--foreground)') : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">
                <i class="w-2 h-2 rounded-full shrink-0 border" style="background:${c.swatch};border-color:rgba(128,128,128,0.42)"></i>
                <span>${uk ? c.uk : c.en}</span>
              </button>`;
            }).join('')}
          </div>
        </div>

        <div class="space-y-1 shrink-0">
          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${tr('stoolAmountLabel')}</div>
          <div class="grid grid-cols-3 gap-1.5 text-xs font-bold">
            ${STOOL_AMOUNTS.map(a => {
              const on = ui.stoolAmount === a.id;
              return `<button type="button" data-action="qa-stool-amount" data-amt="${a.id}" class="py-1.5 rounded-xl border text-center cursor-pointer transition-all active:scale-95"
                style="${on ? 'background:rgba(217,119,6,0.22);border-color:#d97706;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">${uk ? a.uk : a.en}</button>`;
            }).join('')}
          </div>
        </div>

        ${stoolTags.length ? `
          <div class="space-y-1 shrink-0">
            <div class="text-xs font-semibold text-[var(--muted-foreground)]">${tr('stoolTagsLabel')}</div>
            <div class="flex flex-wrap gap-1 text-[10.5px] font-semibold">
              ${stoolTags.map(tg => {
                const on = ui.stoolTags.includes(tg.id);
                return `<button type="button" data-action="qa-stool-tag" data-tag="${esc(tg.id)}" class="px-2.5 py-1 rounded-full border cursor-pointer transition-all active:scale-95"
                  style="${on ? 'background:rgba(217,119,6,0.22);border-color:#d97706;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">${esc(uk ? tg.uk : tg.en)}</button>`;
              }).join('')}
            </div>
          </div>` : ''}`;
  }

  if (cat === 'temp') {
    const isEmpty = ui.tempC === null || ui.tempC === undefined || ui.tempC === '';
    const t = isEmpty ? null : Math.round(Number(ui.tempC) * 10) / 10;
    return `
        <div class="space-y-1 shrink-0">
          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Швидкий вибір' : 'Quick select'}</div>
          <div class="grid grid-cols-3 gap-1.5 text-xs font-bold tabular-nums">
            ${(es.temp.presets || [36.6, 37.5, 38.5]).map(v => {
              const on = !isEmpty && Math.abs(t - v) < 0.05;
              const pc = v < 36.0 ? '#38bdf8' : v <= 37.1 ? '#b8cc72' : v < 38.0 ? '#fbbf24' : '#ef4444';
              return `<button type="button" data-action="qa-temp-set" data-temp="${v}" class="py-1.5 rounded-xl border text-center cursor-pointer transition-all active:scale-95"
                style="${on ? `background:${pc}24;border-color:${pc};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">${v.toFixed(1)} °C</button>`;
            }).join('')}
          </div>
        </div>

        <div class="space-y-1 text-xs shrink-0">
          <div class="text-[var(--muted-foreground)] font-medium">${uk ? 'Температура (°C)' : 'Temperature (°C)'}</div>
          <div class="min-h-[38px] px-2 py-0.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-1 focus-within:border-[#b8cc72]/70 transition-colors">
            <button type="button" data-action="qa-temp-step" data-delta="-0.1" aria-label="${uk ? 'Зменшити на 0.1' : 'Decrease 0.1'}" class="w-7 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer">−</button>
            <input id="qa-temp-input" type="number" step="0.1" min="34.0" max="42.0" value="${isEmpty ? '' : t.toFixed(1)}" placeholder="—" class="w-full min-w-0 bg-transparent outline-none text-center text-sm font-extrabold tabular-nums text-[var(--foreground)]" />
            <button type="button" data-action="qa-temp-step" data-delta="0.1" aria-label="${uk ? 'Збільшити на 0.1' : 'Increase 0.1'}" class="w-7 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer">+</button>
          </div>
        </div>

        ${rank >= 4 ? `
          <div class="space-y-1 shrink-0">
            <div class="text-xs font-semibold text-[var(--muted-foreground)]">${tr('tempMethod')}</div>
            <div class="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
              ${TEMP_METHODS.map(m => {
                const on = ui.tempMethod === m.id;
                return `<button type="button" data-action="qa-temp-method" data-method="${m.id}" class="py-1.5 px-1.5 rounded-xl border text-center whitespace-nowrap truncate cursor-pointer transition-all active:scale-95"
                  style="${on ? 'background:rgba(184,204,114,0.16);border-color:#b8cc72;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">${uk ? m.uk : m.en}</button>`;
              }).join('')}
            </div>
          </div>
          <div class="space-y-1 shrink-0">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-[var(--muted-foreground)]">${tr('symptoms')}</span>
              <button type="button" data-action="qa-temp-toggle-med" aria-pressed="${ui.tempMedTaken ? 'true' : 'false'}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-bold cursor-pointer transition-all active:scale-95 shrink-0"
                style="${ui.tempMedTaken ? 'background:rgba(239,68,68,0.18);border-color:#ef4444;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">
                <span>💊 ${uk ? 'Ліки' : 'Meds'}</span>
              </button>
            </div>
            <div class="grid grid-cols-3 gap-1.5 text-[11px] font-semibold">
              ${(es.temp.symptoms || TEMP_SYMPTOMS).map(s => {
                const on = ui.tempSymptoms.includes(s.id);
                return `<button type="button" data-action="qa-temp-sym" data-sym="${esc(s.id)}" class="py-1.5 px-1.5 rounded-xl border text-center whitespace-nowrap truncate cursor-pointer transition-all active:scale-95"
                  style="${on ? 'background:rgba(184,204,114,0.16);border-color:#b8cc72;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">${esc(uk ? s.uk : s.en)}</button>`;
              }).join('')}
            </div>
          </div>
          ${ui.tempMedTaken ? `
            <div class="px-2.5 py-2 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-1.5 shrink-0">
              <div class="flex flex-wrap gap-1">
                ${(es.temp.antipyretics || ANTIPYRETICS).map(a => `<button type="button" data-action="qa-temp-drug-preset" data-name="${esc(uk ? a.nameUk : a.nameEn)}" data-dose="${esc(a.dose)}" class="px-2 py-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[10.5px] cursor-pointer">${esc(uk ? a.nameUk : a.nameEn)} ${esc(a.dose)}</button>`).join('')}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <input id="qa-med-name" type="text" value="${esc(ui.tempMedName)}" placeholder="${tr('drugName')}" class="px-2.5 py-1 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs" />
                <input id="qa-med-dose" type="text" value="${esc(ui.tempMedDose)}" placeholder="${tr('drugDose')}" class="px-2.5 py-1 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs" />
              </div>
            </div>
          ` : ''}
        ` : ''}`;
  }

  if (cat === 'bp') {
    const isEmpty = ui.bpSys === null || ui.bpSys === undefined || ui.bpSys === '';
    const s = isEmpty ? null : Number(ui.bpSys);
    const d = (ui.bpDia === null || ui.bpDia === undefined || ui.bpDia === '') ? null : Number(ui.bpDia);
    const p = (ui.bpPulse === null || ui.bpPulse === undefined || ui.bpPulse === '') ? null : Number(ui.bpPulse);
    const leftOn = ui.bpContext.includes('left') || !ui.bpContext.includes('right');
    return `
        <div class="space-y-1 shrink-0">
          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Швидкий вибір' : 'Quick select'}</div>
          <div class="grid grid-cols-3 gap-1.5 text-xs font-bold tabular-nums">
            ${(es.bp.presets || [{ s: 100, d: 65, p: 66 }, { s: 120, d: 80, p: 72 }, { s: 145, d: 95, p: 84 }]).map(pr => {
              const pc = pr.c || ((pr.s < 100 || pr.d < 60) ? '#38bdf8' : (pr.s >= 140 || pr.d >= 90) ? '#ef4444' : (pr.s >= 130 || pr.d >= 85) ? '#fbbf24' : '#b8cc72');
              const on = !isEmpty && Math.abs(s - pr.s) <= 3;
              return `<button type="button" data-action="qa-bp-preset" data-sys="${pr.s}" data-dia="${pr.d}" data-pulse="${pr.p || 72}" class="py-1.5 rounded-xl border text-center cursor-pointer transition-all active:scale-95"
                style="${on ? `background:${pc}24;border-color:${pc};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">${pr.s}/${pr.d}</button>`;
            }).join('')}
          </div>
        </div>

        <div class="grid grid-cols-3 gap-1.5 shrink-0">
          ${[
            { id: 'qa-bp-sys', field: 'sys', lbl: uk ? 'Верхній (SYS)' : 'SYS', val: s === null ? '' : s, step: 2 },
            { id: 'qa-bp-dia', field: 'dia', lbl: uk ? 'Нижній (DIA)' : 'DIA', val: d === null ? '' : d, step: 2 },
            { id: 'qa-bp-pulse', field: 'pulse', lbl: uk ? 'Пульс' : 'Pulse', val: p === null ? '' : p, step: 1 }
          ].map(f => `
            <div class="space-y-1 min-w-0">
              <div class="text-[10.5px] font-semibold text-[var(--muted-foreground)] truncate">${f.lbl}</div>
              <div class="min-h-[36px] px-1 py-0.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-0.5">
                <button type="button" data-action="qa-bp-step" data-field="${f.field}" data-delta="-${f.step}" class="w-6 h-6 rounded-lg bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer shrink-0">−</button>
                <input id="${f.id}" type="number" value="${f.val}" placeholder="—" class="w-full text-center font-extrabold text-xs sm:text-sm bg-transparent tabular-nums text-[var(--foreground)] focus:outline-none min-w-0" />
                <button type="button" data-action="qa-bp-step" data-field="${f.field}" data-delta="${f.step}" class="w-6 h-6 rounded-lg bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer shrink-0">+</button>
              </div>
            </div>`).join('')}
        </div>

        <div class="space-y-1 shrink-0">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Рука' : 'Arm'}</span>
            ${rank >= 4 ? `
              <button type="button" data-action="qa-bp-toggle-med" aria-pressed="${ui.bpMedTaken ? 'true' : 'false'}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-bold cursor-pointer transition-all active:scale-95 shrink-0"
                style="${ui.bpMedTaken ? 'background:rgba(239,68,68,0.18);border-color:#ef4444;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">
                <span>💊 ${uk ? 'Ліки' : 'Meds'}</span>
              </button>
            ` : ''}
          </div>
          <div class="p-1 rounded-2xl bg-[var(--background)] border border-[var(--border)] grid grid-cols-2 gap-1 text-xs font-bold">
            <button type="button" data-action="qa-bp-arm" data-arm="left" class="py-1.5 rounded-xl cursor-pointer transition ${leftOn ? 'bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] shadow-sm' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${uk ? 'Ліва' : 'Left'}</button>
            <button type="button" data-action="qa-bp-arm" data-arm="right" class="py-1.5 rounded-xl cursor-pointer transition ${!leftOn ? 'bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] shadow-sm' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${uk ? 'Права' : 'Right'}</button>
          </div>
        </div>`;
  }

  if (cat === 'weight') {
    const tgt = Math.round(clampNum(store.state.profile.weightGoalKg ?? store.state.profile.weightKg, WEIGHT_MIN_KG, WEIGHT_MAX_KG, 70) * 10) / 10;
    const isEmpty = ui.weightKg === null || ui.weightKg === undefined || ui.weightKg === '';
    const w = isEmpty ? null : Math.round(clampNum(ui.weightKg, WEIGHT_MIN_KG, WEIGHT_MAX_KG, tgt) * 10) / 10;
    const color = isEmpty ? '#9a9aa3' : w < tgt - 10 ? '#38bdf8' : w >= tgt + 20 ? '#ef4444' : w >= tgt + 6 ? '#fbbf24' : '#b8cc72';
    const customWP = Array.isArray(es.weight.presets) && es.weight.presets.length > 0 ? es.weight.presets : null;
    const presets = customWP || [
      Math.max(WEIGHT_MIN_KG, Math.round((tgt - 10) * 10) / 10),
      Math.round((isEmpty ? tgt : w) * 10) / 10,
      Math.min(WEIGHT_MAX_KG, Math.round((tgt + 14) * 10) / 10)
    ];
    const fastingOn = !ui.weightContext.includes('afterMeal');
    return `
        <div class="space-y-1 shrink-0">
          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Швидкий вибір' : 'Quick select'}</div>
          <div class="grid grid-cols-3 gap-1.5 text-xs font-bold tabular-nums">
            ${presets.map((pv, i) => {
              const on = !isEmpty && (customWP ? Math.abs(w - pv) < 0.05 : i === 1);
              return `<button type="button" data-action="qa-weight-set" data-weight="${pv}" class="py-1.5 rounded-xl border text-center cursor-pointer transition-all active:scale-95"
                style="${on ? `background:${color}24;border-color:${color};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">${Number(pv).toFixed(1)} ${tr('kgUnit')}</button>`;
            }).join('')}
          </div>
        </div>

        <div class="space-y-1 shrink-0">
          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Точне значення (кг)' : 'Exact weight (kg)'}</div>
          <div class="min-h-[38px] px-1.5 py-0.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-1">
            <button type="button" data-action="qa-weight-step" data-delta="-1" class="px-2.5 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[11px] font-extrabold tabular-nums text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer active:scale-95">−1</button>
            <button type="button" data-action="qa-weight-step" data-delta="-0.1" class="px-2.5 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[11px] font-extrabold tabular-nums text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer active:scale-95">−0.1</button>
            <input id="qa-weight-kg" type="number" step="0.1" min="${WEIGHT_MIN_KG}" max="${WEIGHT_MAX_KG}" value="${isEmpty ? '' : w.toFixed(1)}" placeholder="—" class="w-full text-center font-extrabold text-sm bg-transparent tabular-nums text-[var(--foreground)] focus:outline-none min-w-0" />
            <button type="button" data-action="qa-weight-step" data-delta="0.1" class="px-2.5 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[11px] font-extrabold tabular-nums text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer active:scale-95">+0.1</button>
            <button type="button" data-action="qa-weight-step" data-delta="1" class="px-2.5 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[11px] font-extrabold tabular-nums text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer active:scale-95">+1</button>
          </div>
        </div>

        <div class="space-y-1 shrink-0">
          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Умови' : 'Condition'}</div>
          <div class="p-1 rounded-2xl bg-[var(--background)] border border-[var(--border)] grid grid-cols-2 gap-1 text-xs font-bold">
            <button type="button" data-action="qa-weight-cond" data-cond="fasting" class="py-1.5 rounded-xl cursor-pointer transition ${fastingOn ? 'bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] shadow-sm' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${uk ? 'Натще' : 'Fasting'}</button>
            <button type="button" data-action="qa-weight-cond" data-cond="afterMeal" class="py-1.5 rounded-xl cursor-pointer transition ${!fastingOn ? 'bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] shadow-sm' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${uk ? 'Після їжі' : 'After meal'}</button>
          </div>
        </div>`;
  }

  if (cat === 'spo2') {
    const isEmpty = ui.spo2Val === null || ui.spo2Val === undefined || ui.spo2Val === '';
    const v = isEmpty ? null : Math.max(50, Math.min(100, Math.round(Number(ui.spo2Val))));
    const p = (ui.spo2Pulse === null || ui.spo2Pulse === undefined || ui.spo2Pulse === '') ? null : Math.max(30, Math.min(220, Math.round(Number(ui.spo2Pulse))));
    const restOn = !ui.spo2Context.includes('activity');
    return `
        <div class="space-y-1 shrink-0">
          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Швидкий вибір' : 'Quick select'}</div>
          <div class="grid grid-cols-3 gap-1.5 text-xs font-bold tabular-nums">
            ${(es.spo2.presets || [92, 96, 98]).map(pv => {
              const on = !isEmpty && v === pv;
              const pc = pv <= 94 ? '#fbbf24' : '#b8cc72';
              return `<button type="button" data-action="qa-spo2-preset" data-val="${pv}" class="py-1.5 rounded-xl border text-center cursor-pointer transition-all active:scale-95"
                style="${on ? `background:${pc}24;border-color:${pc};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">${pv}%</button>`;
            }).join('')}
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2 shrink-0">
          <div class="space-y-1 min-w-0">
            <div class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Сатурація (%)' : 'SpO₂ (%)'}</div>
            <div class="min-h-[38px] px-1.5 py-0.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-1">
              <button type="button" data-action="qa-spo2-step" data-delta="-1" class="w-7 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center text-sm font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer active:scale-95">−</button>
              <input id="qa-spo2-val" type="number" min="50" max="100" value="${isEmpty ? '' : v}" placeholder="—" class="w-full text-center font-extrabold text-sm bg-transparent tabular-nums text-[var(--foreground)] focus:outline-none min-w-0" />
              <button type="button" data-action="qa-spo2-step" data-delta="1" class="w-7 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center text-sm font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer active:scale-95">+</button>
            </div>
          </div>
          <div class="space-y-1 min-w-0">
            <div class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Пульс (уд/хв)' : 'Pulse (bpm)'}</div>
            <div class="min-h-[38px] px-1.5 py-0.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-1">
              <button type="button" data-action="qa-spo2-pulse-step" data-delta="-1" class="w-7 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center text-sm font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer active:scale-95">−</button>
              <input id="qa-spo2-pulse" type="number" min="30" max="220" value="${p === null ? '' : p}" placeholder="—" class="w-full text-center font-extrabold text-sm bg-transparent tabular-nums text-[var(--foreground)] focus:outline-none min-w-0" />
              <button type="button" data-action="qa-spo2-pulse-step" data-delta="1" class="w-7 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center text-sm font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer active:scale-95">+</button>
            </div>
          </div>
        </div>

        <div class="space-y-1 shrink-0">
          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Стан' : 'State'}</div>
          <div class="p-1 rounded-2xl bg-[var(--background)] border border-[var(--border)] grid grid-cols-2 gap-1 text-xs font-bold">
            <button type="button" data-action="qa-spo2-cond" data-cond="rest" class="py-1.5 rounded-xl cursor-pointer transition ${restOn ? 'bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] shadow-sm' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${uk ? 'Спокій' : 'Rest'}</button>
            <button type="button" data-action="qa-spo2-cond" data-cond="activity" class="py-1.5 rounded-xl cursor-pointer transition ${!restOn ? 'bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] shadow-sm' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${uk ? 'Активність' : 'Active'}</button>
          </div>
        </div>`;
  }

  if (cat === 'food') {
    const k = Math.max(0, Math.round(Number(ui.foodKcal) || 0));
    const p = Math.max(0, Math.round(Number(ui.foodProtein) || 0));
    const c = Math.max(0, Math.round(Number(ui.foodCarbs) || 0));
    const fib = Math.max(0, Math.round(Number(ui.foodFiber) || 0));
    const plateLimit = Math.max(100, Math.round(Number(es.food.plateLimit) || 1000));
    const kcalPresets = es.food.kcalPresets || [0, 200, 450, 750, 1150];
    const color = k <= 0 ? '#9a9aa3' : k > plateLimit ? '#ef4444' : k > Math.round(plateLimit * 0.7) ? '#fbbf24' : k < Math.round(plateLimit * 0.25) ? '#38bdf8' : '#b8cc72';
    const localMatches = ui.foodShowSearch ? searchLocalFoods(ui.foodQuery) : [];
    const yestFoods = ui.foodShowSearch ? getDayEntries(addDays(ui.selectedDate, -1)).filter(e => e.category === 'food') : [];
    return `
        <div class="space-y-1 shrink-0">
          <div class="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--muted-foreground)]">
            <span>${uk ? 'Швидкий вибір' : 'Quick select'}</span>
            <span class="text-[10px] text-[#b8cc72] font-bold">&gt;${plateLimit} ${tr('kcal')} → ${uk ? 'червона тарілка' : 'red plate'}</span>
          </div>
          <div class="grid ${kcalPresets.length <= 3 ? 'grid-cols-3' : kcalPresets.length === 4 ? 'grid-cols-4' : 'grid-cols-5'} gap-1.5 text-[11px] font-bold tabular-nums">
            ${kcalPresets.map(v => {
              const on = k > 0 && Math.abs(k - v) <= 35;
              return `<button type="button" data-action="qa-food-kcal" data-kcal="${v}" class="py-1 rounded-xl border text-center cursor-pointer transition-all active:scale-95"
                style="${on ? `background:${color}24;border-color:${color};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">${v}</button>`;
            }).join('')}
          </div>
        </div>

        <div class="grid grid-cols-3 gap-1.5 text-[11px] shrink-0">
          ${[
            { key: 'protein', lbl: uk ? 'Білки' : 'Protein', sub: uk ? 'Яйце' : 'Egg', col: '#fb7185', val: p, step: 5 },
            { key: 'carbs', lbl: uk ? 'Вугл.' : 'Carbs', sub: uk ? 'Хліб' : 'Bread', col: '#fbbf24', val: c, step: 10 },
            { key: 'fiber', lbl: uk ? 'Клітк.' : 'Fiber', sub: uk ? 'Зелень' : 'Greens', col: '#b8cc72', val: fib, step: 2 }
          ].map(m => `
            <div class="px-2 py-1 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div class="flex items-center justify-between text-[10px] text-[var(--muted-foreground)] font-semibold">
                <span>${m.lbl}</span>
                <span class="font-bold" style="color:${m.col}">${m.sub}</span>
              </div>
              <div class="flex items-center justify-between mt-0.5">
                <button type="button" data-action="qa-food-macro-step" data-macro="${m.key}" data-delta="-${m.step}" class="w-5 h-5 rounded-md bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer">−</button>
                <span id="qa-food-val-${m.key}" class="font-extrabold tabular-nums text-[var(--foreground)]">${m.val}${uk ? 'г' : 'g'}</span>
                <button type="button" data-action="qa-food-macro-step" data-macro="${m.key}" data-delta="${m.step}" class="w-5 h-5 rounded-md bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer">+</button>
              </div>
            </div>`).join('')}
        </div>

        <div class="text-xs shrink-0">
          <div class="min-h-[36px] px-2 py-0.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-1.5">
            <button type="button" data-action="qa-food-grams-step" data-delta="-100" class="px-2 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs font-bold tabular-nums text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer active:scale-95">−100</button>
            <button type="button" data-action="qa-food-grams-step" data-delta="-25" class="px-2 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs font-bold tabular-nums text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer active:scale-95">−25</button>
            <div class="flex-1 min-w-0 flex items-center justify-center gap-0.5">
              <input id="qa-food-grams" type="number" min="0" max="5000" value="${Math.max(0, Math.round(Number(ui.foodGrams) || 0))}" class="w-12 sm:w-14 text-center font-extrabold text-sm bg-transparent tabular-nums text-[var(--foreground)] focus:outline-none min-w-0" aria-label="${tr('gramsLabel')}" />
              <span class="text-xs font-bold text-[var(--muted-foreground)] shrink-0">${uk ? 'г' : 'g'}</span>
            </div>
            <button type="button" data-action="qa-food-grams-step" data-delta="25" class="px-2 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs font-bold tabular-nums text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer active:scale-95">+25</button>
            <button type="button" data-action="qa-food-grams-step" data-delta="100" class="px-2 h-7 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs font-bold tabular-nums text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer active:scale-95">+100</button>
          </div>
        </div>

        <div class="space-y-1 shrink-0">
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="text-[var(--muted-foreground)] font-medium">${tr('mealSlotLabel')}</span>
            ${rank >= 3 ? `
              <div class="flex items-center gap-1.5">
                <button type="button" data-action="qa-food-toggle-search" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--background)] border border-[var(--border)] text-[10.5px] font-bold cursor-pointer hover:opacity-85">
                  ${ICO.search}<span>${uk ? 'База' : 'DB'}</span>
                </button>
                <button type="button" data-action="open-recipe" class="px-2 py-0.5 rounded-full bg-[var(--secondary)] text-[var(--secondary-foreground)] text-[10.5px] font-bold cursor-pointer">+ ${uk ? 'Рецепт' : 'Recipe'}</button>
              </div>
            ` : ''}
          </div>
          <div class="p-1 rounded-2xl bg-[var(--background)] border border-[var(--border)] grid grid-cols-3 gap-1 text-[10.5px] font-bold">
            ${[
              { id: 'breakfast', uk: 'Снід.', en: 'Brkf' },
              { id: 'lunch', uk: 'Обід', en: 'Lunch' },
              { id: 'dinner', uk: 'Веч.', en: 'Din.' }
            ].map(s => `<button type="button" data-action="qa-meal-slot" data-slot="${s.id}" class="py-1.5 rounded-xl cursor-pointer transition ${ui.foodMealSlot === s.id ? 'bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] shadow-sm' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${uk ? s.uk : s.en}</button>`).join('')}
          </div>
        </div>

        ${rank >= 3 && ui.foodShowSearch ? `
          <div class="p-2.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-2 shrink-0">
            ${yestFoods.length > 0 ? `
              <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <span class="text-[10px] text-[var(--muted-foreground)] shrink-0">↻</span>
                ${yestFoods.slice(0, 4).map(yf => `<button type="button" data-action="repeat-food" data-id="${yf.id}" class="px-2 py-1 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[11px] whitespace-nowrap cursor-pointer">${esc(yf.foodName)}</button>`).join('')}
              </div>` : ''}
            <div class="flex gap-1.5">
              <input id="qa-food-search" type="text" value="${esc(ui.foodQuery)}" placeholder="${tr('foodSearchPh')}" class="flex-1 px-3 py-1.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs focus:outline-none" />
              <button type="button" data-action="search-off-api" class="px-3 py-1.5 rounded-xl bg-[var(--secondary)] text-[var(--secondary-foreground)] text-[11px] font-semibold cursor-pointer">API</button>
            </div>
            <div class="max-h-32 overflow-y-auto space-y-1">
              ${ui.foodApiResults.map((f, idx) => `<button type="button" data-action="pick-api-food" data-idx="${idx}" class="w-full px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] flex items-center justify-between text-left text-[11px] cursor-pointer"><span class="truncate">🌐 ${esc(f.uk)}</span><span class="tabular-nums shrink-0">${f.kcal}</span></button>`).join('')}
              ${localMatches.slice(0, 12).map(f => `<button type="button" data-action="pick-local-food" data-id="${f.id}" class="w-full px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] flex items-center justify-between text-left text-[11px] cursor-pointer"><span class="truncate">${esc(uk ? f.uk : f.en)}</span><span class="tabular-nums shrink-0">${f.kcal} ${tr('kcal')}</span></button>`).join('')}
            </div>
          </div>
        ` : ''}`;
  }

  if (cat === 'mood') {
    const isEmpty = ui.moodLevel === null || ui.moodLevel === undefined;
    const selLvl = isEmpty ? null : Math.max(1, Math.min(5, Number(ui.moodLevel)));
    const moodTriggers = es.mood.triggers || MOOD_TRIGGERS.slice(0, 6);
    const hasCoords = ui.moodEnergy !== null && ui.moodEnergy !== undefined && ui.moodPleasant !== null && ui.moodPleasant !== undefined;
    const eVal = hasCoords ? clampNum(ui.moodEnergy, 1, 10, 5.5) : 5.5;
    const pVal = hasCoords ? clampNum(ui.moodPleasant, 1, 10, 5.5) : 5.5;
    const touchLabel = hasCoords ? moodFromCoords(eVal, pVal, store.state.lang) : (uk ? 'Оберіть на полі' : 'Tap the pad');
    const touchColor = hasCoords ? moodColorFromCoords(eVal, pVal) : '#9a9aa3';
    const dotX = Math.max(4, Math.min(96, ((pVal - 1) / 9) * 100));
    const dotY = Math.max(6, Math.min(94, (1 - (eVal - 1) / 9) * 100));
    return `
        <div class="space-y-1 shrink-0">
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="font-semibold text-[var(--muted-foreground)]">${uk ? 'Оберіть настрій' : 'Choose mood'}</span>
            <span id="mood-2d-badge" class="px-2 py-0.5 rounded-full text-[10px] font-bold truncate" style="background:${touchColor}24;color:${touchColor}">${esc(touchLabel)}</span>
          </div>
          <div class="grid grid-cols-5 gap-1.5 text-[10px] font-bold tabular-nums">
            ${[1, 2, 3, 4, 5].map(lvl => {
              const t = MOOD_V2_THEMES[lvl];
              const on = !isEmpty && selLvl === lvl;
              return `<button type="button" data-action="qa-mood-level" data-level="${lvl}" class="py-1 px-0.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition active:scale-95"
                style="${on ? `background:${t.pillBg};border-color:${t.color};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">
                ${renderMoodMiniIcon(lvl, on ? t.color : 'currentColor')}
                <span>${uk ? t.btnUk : t.btnEn}</span>
              </button>`;
            }).join('')}
          </div>
        </div>

        <div id="mood-2d-grid" role="application" aria-label="${tr('moodTouchTitle')}"
          class="h-[84px] sm:h-[96px] rounded-2xl border border-[var(--border)] overflow-hidden relative select-none touch-none cursor-crosshair shrink-0"
          style="background:
            radial-gradient(circle at 0% 0%, rgba(220,38,38,0.34), transparent 58%),
            radial-gradient(circle at 100% 0%, rgba(16,185,129,0.34), transparent 58%),
            radial-gradient(circle at 0% 100%, rgba(190,24,93,0.30), transparent 58%),
            radial-gradient(circle at 100% 100%, rgba(2,132,199,0.34), transparent 58%),
            var(--background);">
          <div class="absolute inset-y-0 left-1/2 -translate-x-1/2 border-l border-dashed pointer-events-none" style="border-color:var(--border)"></div>
          <div class="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-dashed pointer-events-none" style="border-color:var(--border)"></div>
          <span class="absolute top-1 left-1/2 -translate-x-1/2 text-[9.5px] font-semibold text-[var(--foreground)] pointer-events-none whitespace-nowrap" style="opacity:0.85">${tr('moodHighE')}</span>
          <span class="absolute bottom-1 left-1/2 -translate-x-1/2 text-[9.5px] font-semibold text-[var(--foreground)] pointer-events-none whitespace-nowrap" style="opacity:0.85">${tr('moodLowE')}</span>
          <span class="absolute left-2 top-1/2 -translate-y-1/2 text-[9.5px] font-semibold text-[var(--foreground)] pointer-events-none" style="opacity:0.85">${tr('moodUnpl')}</span>
          <span class="absolute right-2 top-1/2 -translate-y-1/2 text-[9.5px] font-semibold text-[var(--foreground)] pointer-events-none" style="opacity:0.85">${tr('moodPl')}</span>
          <div id="mood-2d-dot" class="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-lg pointer-events-none transition-[transform,opacity] duration-75"
            style="left:${dotX.toFixed(1)}%;top:${dotY.toFixed(1)}%;background:${touchColor};opacity:${hasCoords ? '1' : '0'};box-shadow:0 0 0 1px rgba(0,0,0,0.22),0 4px 10px rgba(0,0,0,0.3)"></div>
        </div>

        <div class="space-y-1 shrink-0">
          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Що вплинуло' : 'What influenced'}</div>
          <div class="flex flex-wrap gap-1">
            ${moodTriggers.map(tg => {
              const on = ui.moodTriggers.includes(tg.id);
              return `<button type="button" data-action="qa-mood-trig" data-trig="${esc(tg.id)}" class="px-2.5 py-0.5 rounded-full border text-[10.5px] font-semibold cursor-pointer transition"
                style="${on ? 'background:rgba(184,204,114,0.16);border-color:#b8cc72;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">${esc(uk ? tg.uk : tg.en)}</button>`;
            }).join('')}
          </div>
        </div>

        <div class="space-y-1 shrink-0">
          <div class="text-xs font-semibold text-[var(--muted-foreground)]">${uk ? 'Енергія' : 'Energy'}</div>
          <div class="p-1 rounded-2xl bg-[var(--background)] border border-[var(--border)] grid grid-cols-3 gap-1 text-[10.5px] font-bold">
            ${[
              { id: 'low', uk: 'Низька', en: 'Low' },
              { id: 'medium', uk: 'Середня', en: 'Mid' },
              { id: 'high', uk: 'Висока', en: 'High' }
            ].map(en => `<button type="button" data-action="qa-mood-energy" data-energy="${en.id}" class="py-1 rounded-xl cursor-pointer transition ${ui.moodEnergyLevel === en.id ? 'bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] shadow-sm' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${uk ? en.uk : en.en}</button>`).join('')}
          </div>
        </div>`;
  }

  return '';
}

export function renderQuickAddFormBody(cat, isWidgetPage = false) {
  const isEdit = Boolean(ui.editingId);
  const cfgMap = {
    water: { wrapCls: isWidgetPage ? 'flex-1 min-h-0 flex flex-col gap-2 text-xs' : 'space-y-2.5 text-xs', heroCls: `${isWidgetPage ? 'flex-1 min-h-0' : 'min-h-[260px]'} px-3.5 py-2.5 flex flex-col justify-between gap-1.5 relative select-none touch-none overflow-hidden` },
    diuresis: { wrapCls: isWidgetPage ? 'flex-1 min-h-0 flex flex-col gap-2 text-xs' : 'space-y-2.5 text-xs', heroCls: `${isWidgetPage ? 'flex-1 min-h-0' : 'min-h-[260px]'} px-3.5 py-2.5 flex flex-col justify-between gap-1.5 relative select-none touch-none overflow-hidden` },
    stool: { wrapCls: isWidgetPage ? 'flex-1 min-h-0 flex flex-col justify-between gap-2 text-xs' : 'space-y-2.5 text-xs', heroCls: `${isWidgetPage ? 'flex-1 min-h-0' : 'min-h-[240px]'} px-3 py-2 flex flex-col items-center justify-between gap-1.5 relative overflow-hidden` },
    temp: { wrapCls: isWidgetPage ? 'flex-1 min-h-0 flex flex-col justify-between gap-1.5 text-xs' : 'space-y-2.5 text-xs', heroCls: `${isWidgetPage ? 'flex-1 min-h-0' : 'min-h-[240px]'} px-3 py-2 flex flex-col items-center justify-between gap-1 relative select-none touch-none overflow-hidden` },
    bp: { wrapCls: isWidgetPage ? 'flex-1 min-h-0 flex flex-col justify-between gap-1.5 text-xs' : 'space-y-2.5 text-xs', heroCls: `${isWidgetPage ? 'flex-1 min-h-0' : 'min-h-[240px]'} px-3 py-2 flex flex-col items-center justify-between gap-1 relative overflow-hidden` },
    weight: { wrapCls: isWidgetPage ? 'flex-1 min-h-0 flex flex-col justify-between gap-1.5 text-xs' : 'space-y-2.5 text-xs', heroCls: `${isWidgetPage ? 'flex-1 min-h-0' : 'min-h-[240px]'} px-3 py-2 flex flex-col items-center justify-between gap-1 relative overflow-hidden` },
    spo2: { wrapCls: isWidgetPage ? 'flex-1 min-h-0 flex flex-col justify-between gap-1.5 text-xs' : 'space-y-2.5 text-xs', heroCls: `${isWidgetPage ? 'flex-1 min-h-0' : 'min-h-[240px]'} px-3 py-2 flex flex-col items-center justify-between gap-1 relative overflow-hidden` },
    food: { wrapCls: isWidgetPage ? 'flex-1 min-h-0 flex flex-col justify-between gap-1.5 text-xs' : 'space-y-2.5 text-xs', heroCls: `${isWidgetPage ? 'flex-1 min-h-0' : 'min-h-[205px]'} px-3 py-2 flex flex-col items-center justify-between gap-1 relative overflow-hidden` },
    mood: { wrapCls: isWidgetPage ? 'flex-1 min-h-0 flex flex-col justify-between gap-1.5 text-xs' : 'space-y-2.5 text-xs', heroCls: `${isWidgetPage ? 'flex-1 min-h-[168px]' : 'min-h-[200px]'} px-3 py-2 flex flex-col items-center justify-between gap-1 relative overflow-hidden` }
  };
  const cfg = cfgMap[cat];
  if (!cfg) return '';
  return `
      <div class="${cfg.wrapCls}">
        <div id="qa-hero-stage" data-hero-cat="${cat}" class="v32-hero-stage ${cfg.heroCls}">${renderQaHeroStage(cat)}</div>
        <div id="qa-controls-slot" data-editing="${isEdit}" class="contents">${renderQaControlsBody(cat)}</div>
      </div>`;
}

export function renderQuickAddModal() {
  const rank = versionRank(store.state.activeVersion);
  const cat = ui.qaCat;
  const isEdit = Boolean(ui.editingId);
  const uk = store.state.lang === 'uk';
  const compactFooter = isV32CompactFooterCat(cat);

  return `
    <div class="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" data-action="close-modal-bg">
      <div class="w-full sm:max-w-lg bg-[var(--card)] border border-[var(--border)] rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col animate-sheet">
        <div class="px-4 pt-4 pb-3 border-b border-[var(--border)] flex items-center justify-between">
          <h3 class="text-sm font-extrabold">${isEdit ? tr('editEntry') : (rank === 1 ? tr('addEntry') : tr('quickAdd'))}</h3>
          <button type="button" data-action="close-modal" class="p-1.5 rounded-full hover:bg-[var(--background)] cursor-pointer">${ICO.close}</button>
        </div>
        <div class="px-4 pt-3">${renderCategoryPillsBar(cat)}</div>
        <div class="p-4 overflow-y-auto space-y-3">
          ${renderQuickAddFormBody(cat)}
          ${compactFooter ? '' : `<input id="qa-note" type="text" value="${esc(ui.qaNote)}" placeholder="${getNotePlaceholder(cat, uk)}" class="w-full h-[42px] px-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-xs focus:outline-none" />`}
        </div>
        <div class="px-4 py-3 border-t border-[var(--border)]">
          ${compactFooter
            ? renderCompactTimeSaveBar(uk, isEdit, 'close-modal')
            : `<div class="flex items-center gap-2">
                <button type="button" data-action="close-modal" class="min-h-[42px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] text-xs font-semibold cursor-pointer">${tr('cancel')}</button>
                <button type="button" data-action="save-qa" class="flex-1 min-h-[44px] px-5 py-2 rounded-full text-sm font-extrabold hover:opacity-90 cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">${tr('save')}</button>
              </div>`}
        </div>
      </div>
    </div>
  `;
}

export function renderWidgetScreenInner() {
  const cat = ui.widgetCat || ui.qaCat || 'food';
  const c = CAT_MAP[cat] || CAT_MAP.food;
  const isEdit = Boolean(ui.editingId);
  const uk = store.state.lang === 'uk';
  const compactFooter = isV32CompactFooterCat(cat);

  return `
    <!-- Dedicated Widget Page Header (Centered Title) -->
    <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 shrink-0">
      <button type="button" data-action="close-widget-screen" aria-label="${uk ? 'Назад' : 'Back'}" class="justify-self-start w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0">${ICO.chevL}</button>
      <div class="justify-self-center flex items-center justify-center gap-2 min-w-0">
        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${c.color}" aria-hidden="true"></span>
        <h2 class="text-lg sm:text-xl font-extrabold tracking-tight truncate">${tr('cat_' + cat)}</h2>
      </div>
      <div></div>
    </div>

    <!-- Single-Screen Form Card -->
    <section class="ws-card ed-card bg-[var(--card)] border border-[var(--border)] flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
      <div class="flex-1 min-h-0 ${compactFooter ? 'flex flex-col' : 'space-y-3'} overflow-y-auto no-scrollbar">
        ${renderQuickAddFormBody(cat, true)}
      </div>
      ${compactFooter
        ? `<div class="shrink-0 pt-1">${renderCompactTimeSaveBar(uk, isEdit, 'cancel-widget-edit')}</div>`
        : `<div class="shrink-0 flex flex-col gap-2 pt-2 border-t border-[var(--border)]">
            <input id="qa-note" type="text" value="${esc(ui.qaNote)}" placeholder="${getNotePlaceholder(cat, uk)}" class="w-full h-[42px] px-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-xs focus:outline-none" />
            <div class="flex items-center gap-2">
              ${isEdit ? `<button type="button" data-action="cancel-widget-edit" class="min-h-[44px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] text-xs font-semibold cursor-pointer">${tr('cancel')}</button>` : ''}
              <button type="button" data-action="save-qa" class="flex-1 min-h-[46px] px-5 py-2.5 rounded-full text-sm font-extrabold hover:opacity-90 cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">${tr('save')}</button>
            </div>
          </div>`}
    </section>
  `;
}

export function renderWidgetScreen() {
  return `<div id="widget-screen-root" class="flex-1 min-h-0 flex flex-col gap-2 animate-fade w-full md:max-w-xl md:mx-auto">${renderWidgetScreenInner()}</div>`;
}

export function renderAddScreenInner() {
  const rank = versionRank(store.state.activeVersion);
  const cat = ui.qaCat || 'water';
  const isEdit = Boolean(ui.editingId);
  const uk = store.state.lang === 'uk';
  const compactFooter = isV32CompactFooterCat(cat);

  return `
    <!-- Dedicated Add Entry Page Header (Centered Title) -->
    <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 shrink-0">
      <button type="button" data-action="close-add-screen" aria-label="${uk ? 'Назад' : 'Back'}" class="justify-self-start w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0">${ICO.chevL}</button>
      <h2 class="justify-self-center text-lg sm:text-xl font-extrabold tracking-tight truncate">${isEdit ? tr('editEntry') : (rank === 1 ? tr('addEntry') : tr('addEntry'))}</h2>
      <div></div>
    </div>

    <!-- Single-Screen Form Card -->
    <section class="ws-card ed-card bg-[var(--card)] border border-[var(--border)] flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
      ${renderCategoryPillsBar(cat)}
      <div class="flex-1 min-h-0 ${compactFooter ? 'flex flex-col' : 'space-y-3'} overflow-y-auto no-scrollbar">
        ${renderQuickAddFormBody(cat, true)}
      </div>
      ${compactFooter
        ? `<div class="shrink-0 pt-1">${renderCompactTimeSaveBar(uk, isEdit, 'close-add-screen')}</div>`
        : `<div class="shrink-0 flex flex-col gap-2 pt-2 border-t border-[var(--border)]">
            <input id="qa-note" type="text" value="${esc(ui.qaNote)}" placeholder="${getNotePlaceholder(cat, uk)}" class="w-full h-[42px] px-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-xs focus:outline-none" />
            <div class="flex items-center gap-2">
              ${isEdit ? `<button type="button" data-action="close-add-screen" class="min-h-[44px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] text-xs font-semibold cursor-pointer">${tr('cancel')}</button>` : ''}
              <button type="button" data-action="save-qa" class="flex-1 min-h-[46px] px-5 py-2.5 rounded-full text-sm font-extrabold hover:opacity-90 cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">${tr('save')}</button>
            </div>
          </div>`}
    </section>
  `;
}

export function renderAddScreen() {
  return `<div id="add-screen-root" class="flex-1 min-h-0 flex flex-col gap-2 animate-fade w-full md:max-w-xl md:mx-auto">${renderAddScreenInner()}</div>`;
}
