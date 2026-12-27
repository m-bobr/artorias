// Artorias v2 — Shared glass-character entry forms, Add Entry screen, Widget screen & Quick Add modal
import {
  CAT_MAP, DRINK_TYPES, DIURESIS_COLORS, MEAL_SLOTS,
  TEMP_METHODS, TEMP_SYMPTOMS, BP_CONTEXTS,
  BRISTOL_TYPES, STOOL_COLORS, STOOL_AMOUNTS, STOOL_TAGS,
  WEIGHT_MIN_KG, WEIGHT_MAX_KG,
  MOOD_TRIGGERS, MOOD_V2_THEMES, ANTIPYRETICS
} from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import {
  esc, addDays, clampNum, moodLevelFromPleasant, moodFromCoords, moodColorFromCoords, normalizeDiuresisColor,
  classifyBP, classifyTemp, classifySpo2, classifyBristol
} from '../core/clinical.js';
import { store, ui, versionRank, getActiveCategories, getEntrySettings } from '../core/state.js';
import { getDayEntries, getDayStats, getPrevWeightEntry } from '../core/analytics.js';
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

function renderTimePill(uk) {
  return `
    <label class="space-y-1 min-w-0">
      <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${tr('timeLabel')}</div>
      <div class="h-[42px] px-3 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-2">
        <input id="qa-time" type="time" value="${esc(ui.qaTime)}" class="w-full bg-transparent text-xs sm:text-sm font-bold tabular-nums focus:outline-none" aria-label="${uk ? 'Час' : 'Time'}" />
      </div>
    </label>`;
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
  return `<button type="button" data-action="open-advanced-settings" data-cat="${cat}" class="inline-flex items-center gap-0.5 font-semibold cursor-pointer hover:underline shrink-0" style="color:${color}">${tr('customizeBtn')} ›</button>`;
}

export function renderQuickAddFormBody(cat, isWidgetPage = false) {
  const rank = versionRank(store.state.activeVersion);
  const uk = store.state.lang === 'uk';
  const es = getEntrySettings();
  const wrapCls = 'space-y-3 text-xs';

  if (cat === 'water') {
    const ml = Math.max(0, Math.round(Number(ui.waterMl) || 0));
    const drinks = es.water.drinks || DRINK_TYPES;
    const dr = drinks.find(d => d.id === ui.waterDrink) || DRINK_TYPES.find(d => d.id === ui.waterDrink) || drinks[0] || DRINK_TYPES[0];
    const presets = es.water.presets || [50, 150, 250];
    const moodTxt = ml <= 0
      ? (uk ? 'Хочу води...' : 'Thirsty...')
      : ml <= 75 ? (uk ? 'Початок є!' : 'Good start!')
      : ml <= 175 ? (uk ? 'Чудово!' : 'Great!')
      : (uk ? 'Ідеальна порція!' : 'Perfect sip!');

    return `
      <div class="${wrapCls}">
        <!-- Glass Beaker Hero Stage -->
        <div class="v2-hero-stage p-3 flex items-center justify-between gap-2">
          ${renderWaterCharacterSvg(ml, tr('ml'))}
          <div class="flex-1 min-w-0 flex flex-col items-start gap-2 pr-1">
            <div>
              <div class="text-[11px] font-medium text-[var(--muted-foreground)]">${uk ? 'У стакані зараз' : 'In the cup now'}</div>
              <div class="flex items-baseline gap-1 mt-0.5">
                <span class="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums leading-none">${ml}</span>
                <span class="text-xs font-bold" style="color:#0ea5e9">${tr('ml')}</span>
              </div>
            </div>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border" style="background:rgba(14,165,233,0.14);border-color:rgba(14,165,233,0.38);color:#38bdf8">
              <i class="w-2 h-2 rounded-full bg-[#38bdf8]"></i>
              <span class="truncate">${moodTxt}</span>
            </span>
            <div class="flex items-center gap-1.5">
              <button type="button" data-action="qa-water-add" data-delta="-25" ${ml <= 0 ? 'disabled' : ''} class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold tabular-nums cursor-pointer ${ml <= 0 ? 'opacity-40' : ''}">-25</button>
              <button type="button" data-action="qa-water-reset" ${ml <= 0 ? 'disabled' : ''} class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-semibold cursor-pointer ${ml <= 0 ? 'opacity-40' : ''}">${uk ? 'Скинути' : 'Reset'}</button>
            </div>
          </div>
        </div>

        <!-- Additive Quick Presets -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-semibold text-[var(--muted-foreground)]">${tr('quickWaterLabel')}</span>
            ${renderCustomizeLink('water', '#38bdf8')}
          </div>
          <div class="grid grid-cols-3 gap-2">
            ${presets.map(v => {
              const act = ml === v;
              return `<button type="button" data-action="qa-water-add" data-delta="${v}" class="py-2.5 rounded-2xl border text-xs font-extrabold tabular-nums cursor-pointer transition active:scale-95"
                style="${act ? 'background:rgba(14,165,233,0.18);border-color:#0ea5e9;color:#e0f2fe' : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">+${v} ${tr('ml')}</button>`;
            }).join('')}
          </div>
        </div>

        <!-- Volume Stepper + Time -->
        <div class="grid grid-cols-2 gap-2.5">
          <div class="space-y-1 min-w-0">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${uk ? 'Обʼєм води (мл)' : 'Water volume (ml)'}</div>
            <div class="h-[42px] px-1.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-1">
              <button type="button" data-action="qa-water-add" data-delta="-25" class="w-8 h-8 rounded-xl bg-[var(--card)] inline-flex items-center justify-center text-sm font-bold cursor-pointer">−</button>
              <input id="qa-water-custom" type="number" min="0" max="3000" step="10" value="${ml}" class="w-full text-center font-extrabold text-sm bg-transparent tabular-nums focus:outline-none" />
              <button type="button" data-action="qa-water-add" data-delta="25" class="w-8 h-8 rounded-xl bg-[var(--card)] inline-flex items-center justify-center text-sm font-bold cursor-pointer">+</button>
            </div>
          </div>
          ${renderTimePill(uk)}
        </div>

        ${rank >= 3 ? `
          <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            ${drinks.map(d => {
              const on = ui.waterDrink === d.id;
              return `<button type="button" data-action="qa-drink-type" data-drink="${esc(d.id)}" class="px-2.5 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition"
                style="${on ? 'background:rgba(14,165,233,0.16);border-color:#0ea5e9;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">${esc(uk ? d.uk : d.en)}</button>`;
            }).join('')}
          </div>
        ` : ''}

        ${rank >= 3 && Math.round((ml / 100) * dr.kcalPer100) >= 10 ? `
          <label class="flex items-center gap-2 text-[11px] cursor-pointer px-1">
            <input id="qa-water-log-kcal" type="checkbox" ${ui.waterLogKcal ? 'checked' : ''} class="accent-[var(--primary)]" />
            <span>${tr('addDrinkKcal')} (+${Math.round((ml / 100) * dr.kcalPer100)} ${tr('kcal')})</span>
          </label>
        ` : ''}
      </div>`;
  }

  if (cat === 'diuresis') {
    const ml = Math.max(0, Math.round(Number(ui.diuresisMl) || 0));
    const normColor = normalizeDiuresisColor(ui.diuresisColor);
    const colObj = DIURESIS_COLORS.find(c => c.id === normColor) || DIURESIS_COLORS[2];
    const moodTxt = ml <= 0
      ? (uk ? 'Очікую замір...' : 'Waiting...')
      : colObj.alert ? (uk ? 'Варто випити води' : 'Drink more water')
      : ml <= 75 ? (uk ? 'Невелика порція' : 'Small volume')
      : ml <= 175 ? (uk ? 'Норма гідратації' : 'Normal hydration')
      : (uk ? 'Чудовий баланс!' : 'Great balance!');

    return `
      <div class="${wrapCls}">
        <!-- Glass Beaker Hero Stage -->
        <div class="v2-hero-stage p-3 flex items-center justify-between gap-2">
          ${renderDiuresisCharacterSvg(ml, colObj.swatch, colObj.alert, tr('ml'))}
          <div class="flex-1 min-w-0 flex flex-col items-start gap-2 pr-1">
            <div>
              <div class="text-[11px] font-medium text-[var(--muted-foreground)]">${uk ? 'У стакані зараз' : 'In the cup now'}</div>
              <div class="flex items-baseline gap-1 mt-0.5">
                <span class="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums leading-none">${ml}</span>
                <span class="text-xs font-bold" style="color:#9c97d1">${tr('ml')}</span>
              </div>
            </div>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border" style="background:rgba(156,151,209,0.14);border-color:${colObj.alert ? 'rgba(239,68,68,0.45)' : 'rgba(156,151,209,0.38)'}">
              <i class="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15" style="background:${colObj.swatch}"></i>
              <span class="truncate">${moodTxt}</span>
            </span>
            <div class="flex items-center gap-1.5">
              <button type="button" data-action="qa-diuresis-add" data-delta="-25" ${ml <= 0 ? 'disabled' : ''} class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold tabular-nums cursor-pointer ${ml <= 0 ? 'opacity-40' : ''}">-25</button>
              <button type="button" data-action="qa-diuresis-reset" ${ml <= 0 ? 'disabled' : ''} class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-semibold cursor-pointer ${ml <= 0 ? 'opacity-40' : ''}">${uk ? 'Скинути' : 'Reset'}</button>
            </div>
          </div>
        </div>

        <!-- Quick Presets -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-semibold text-[var(--muted-foreground)]">${tr('diuresisPresets')}</span>
            ${renderCustomizeLink('diuresis', '#9c97d1')}
          </div>
          <div class="grid grid-cols-3 gap-2">
            ${(es.diuresis.presets || [50, 150, 250]).map(v => {
              const act = ml === v;
              return `<button type="button" data-action="qa-diuresis-add" data-delta="${v}" class="py-2 rounded-2xl border text-xs font-extrabold tabular-nums cursor-pointer transition active:scale-95"
                style="${act ? 'background:rgba(109,103,184,0.22);border-color:#6d67b8;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">+${v} ${tr('ml')}</button>`;
            }).join('')}
          </div>
        </div>

        <!-- 8 Clinical Urine Color Swatches -->
        <div class="space-y-1.5">
          <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${tr('diuresisColor')}</div>
          <div class="flex flex-wrap gap-1.5">
            ${DIURESIS_COLORS.map(c => {
              const on = normColor === c.id;
              return `<button type="button" data-action="qa-diuresis-color" data-color="${c.id}" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer transition"
                style="${on ? 'background:rgba(109,103,184,0.22);border-color:#6d67b8;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">
                <span class="w-2.5 h-2.5 rounded-full border border-white/20 shrink-0" style="background:${c.swatch}"></span>
                <span>${uk ? c.uk : c.en}</span>
              </button>`;
            }).join('')}
          </div>
        </div>

        <!-- Volume + Time -->
        <div class="grid grid-cols-2 gap-2.5">
          <label class="space-y-1 min-w-0">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${tr('diuresisVol')}</div>
            <input id="qa-diuresis-custom" type="number" min="0" max="2000" step="10" value="${ml}" class="w-full h-[42px] px-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-sm font-extrabold tabular-nums focus:outline-none" />
          </label>
          ${renderTimePill(uk)}
        </div>
      </div>`;
  }

  if (cat === 'stool') {
    const daySt = getDayStats(ui.selectedDate);
    const displayCount = Math.max(0, Math.min(9, daySt.stoolCount + (Number(ui.stoolCountDelta) || 0)));
    const bt = Math.max(1, Math.min(7, Number(ui.stoolBristol) || 4));
    const cls = classifyBristol(bt);
    const sc = STOOL_COLORS.find(c => c.id === ui.stoolColor) || STOOL_COLORS[0];
    const moodPill = displayCount <= 0
      ? { txt: uk ? 'Ще немає записів' : 'No entries yet', bg: 'rgba(154,154,163,0.14)', bd: 'rgba(154,154,163,0.32)', dot: '#9a9aa3' }
      : sc.alert
      ? { txt: uk ? 'Зверніть увагу!' : 'Check color!', bg: 'rgba(239,68,68,0.16)', bd: 'rgba(239,68,68,0.42)', dot: '#ef4444' }
      : { txt: uk ? cls.zoneUk : cls.zoneEn, bg: `${cls.color}22`, bd: `${cls.color}66`, dot: cls.color };

    return `
      <div class="${wrapCls}">
        <!-- Glass Stool Character Hero Stage -->
        <div class="v2-hero-stage p-3 flex items-center justify-between gap-2">
          ${renderStoolCharacterSvg(displayCount, bt, sc.swatch, sc.wave, sc.alert)}
          <div class="flex-1 min-w-0 flex flex-col items-start gap-2 pr-1">
            <div>
              <div class="text-[11px] font-medium text-[var(--muted-foreground)]">${uk ? 'Записів сьогодні' : 'Entries today'}</div>
              <div class="flex items-baseline gap-1.5 mt-0.5">
                <span class="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums leading-none">${displayCount}</span>
                <span class="text-xs font-bold" style="color:${cls.color}">· ${tr('stoolTypeShort')} ${bt}</span>
              </div>
            </div>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border" style="background:${moodPill.bg};border-color:${moodPill.bd}">
              <i class="w-2 h-2 rounded-full shrink-0" style="background:${moodPill.dot}"></i>
              <span class="truncate">${moodPill.txt}</span>
            </span>
            <div class="flex items-center gap-1.5">
              <button type="button" data-action="qa-stool-count-step" data-delta="-1" class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold cursor-pointer">−1</button>
              <button type="button" data-action="qa-stool-count-step" data-delta="1" class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold cursor-pointer">+1</button>
              <button type="button" data-action="qa-stool-count-reset" class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold cursor-pointer">0</button>
            </div>
          </div>
        </div>

        <!-- Bristol Scale 1–7 -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-semibold text-[var(--muted-foreground)]">${uk ? 'Консистенція (1–7)' : 'Consistency (1–7)'}</span>
            <span class="font-semibold truncate" style="color:${cls.color}">${uk ? cls.uk : cls.en}</span>
          </div>
          <div class="grid grid-cols-7 gap-1.5">
            ${BRISTOL_TYPES.map(b => {
              const on = bt === b.type;
              const activeText = (b.type === 2 || b.type === 5) ? '#1c1c1e' : '#ffffff';
              return `<button type="button" data-action="qa-stool-bristol" data-type="${b.type}" class="py-2 rounded-xl border text-xs font-extrabold tabular-nums cursor-pointer transition active:scale-95"
                style="${on ? `background:${b.color};border-color:${b.color};color:${activeText};box-shadow:0 0 0 2px ${b.color}44` : `background:${b.color}18;border-color:${b.color}55;color:${b.color}`}">${b.type}</button>`;
            }).join('')}
          </div>
        </div>

        <!-- Stool Color Swatches -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-semibold text-[var(--muted-foreground)]">${uk ? 'Колір' : 'Color'}</span>
            ${renderCustomizeLink('stool', '#fbbf24')}
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${STOOL_COLORS.filter(c => (es.stool.colors || []).includes(c.id)).map(c => {
              const on = ui.stoolColor === c.id;
              return `<button type="button" data-action="qa-stool-color" data-color="${c.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-semibold cursor-pointer transition"
                style="${on ? (c.alert ? 'background:rgba(239,68,68,0.18);border-color:#ef4444;color:var(--foreground)' : 'background:rgba(217,119,6,0.22);border-color:#d97706;color:var(--foreground)') : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${c.swatch}"></span>
                <span>${uk ? c.uk : c.en}</span>
              </button>`;
            }).join('')}
          </div>
        </div>

        <!-- Features (Особливості) -->
        ${(() => {
          const stoolTags = Array.isArray(es.stool.tags) ? es.stool.tags : STOOL_TAGS;
          if (!stoolTags.length) return '';
          return `
            <div class="space-y-1.5">
              <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${tr('stoolTagsLabel')}</div>
              <div class="flex flex-wrap gap-1.5">
                ${stoolTags.map(tg => {
                  const on = ui.stoolTags.includes(tg.id);
                  return `<button type="button" data-action="qa-stool-tag" data-tag="${esc(tg.id)}" class="px-3 py-1.5 rounded-full border text-[11px] font-semibold cursor-pointer transition"
                    style="${on ? 'background:rgba(217,119,6,0.22);border-color:#d97706;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">${esc(uk ? tg.uk : tg.en)}</button>`;
                }).join('')}
              </div>
            </div>`;
        })()}

        <!-- Amount + Time -->
        <div class="grid grid-cols-2 gap-2.5">
          <div class="space-y-1 min-w-0">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${tr('stoolAmountLabel')}</div>
            <div class="h-[42px] p-1 rounded-2xl bg-[var(--background)] border border-[var(--border)] grid grid-cols-3 gap-0.5 text-[10.5px] font-bold">
              ${STOOL_AMOUNTS.map(a => `<button type="button" data-action="qa-stool-amount" data-amt="${a.id}" class="rounded-xl cursor-pointer transition truncate px-0.5 ${ui.stoolAmount === a.id ? 'bg-[#26262a] text-white' : 'text-[var(--muted-foreground)]'}">${uk ? a.uk : a.en}</button>`).join('')}
            </div>
          </div>
          ${renderTimePill(uk)}
        </div>
      </div>`;
  }

  if (cat === 'temp') {
    const t = Math.round(Number(ui.tempC || 36.6) * 10) / 10;
    const theme = t < 36.0
      ? { color: '#38bdf8', label: uk ? 'Знижена' : 'Low' }
      : t <= 37.1 ? { color: '#b8cc72', label: tr('tempStates').normal }
      : t < 38.0 ? { color: '#fbbf24', label: tr('tempStates').lowFever }
      : { color: '#ef4444', label: tr('tempStates').highFever };

    return `
      <div class="${wrapCls}">
        <!-- Glass Thermometer Hero Stage -->
        <div class="v2-hero-stage p-3 flex items-center justify-between gap-2">
          ${renderTempCharacterSvg(t)}
          <div class="flex-1 min-w-0 flex flex-col items-start gap-2 pr-1">
            <div>
              <div class="text-[11px] font-medium text-[var(--muted-foreground)]">${uk ? 'Температура тіла' : 'Body temperature'}</div>
              <div class="flex items-baseline gap-1 mt-0.5">
                <span class="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums leading-none">${t.toFixed(1)}</span>
                <span class="text-sm font-bold" style="color:${theme.color}">°C</span>
              </div>
            </div>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border" style="background:${theme.color}22;border-color:${theme.color}66">
              <i class="w-2 h-2 rounded-full" style="background:${theme.color}"></i>
              <span>${theme.label}</span>
            </span>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-action="qa-temp-step" data-delta="-0.1" class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold tabular-nums cursor-pointer">−0.1</button>
              <button type="button" data-action="qa-temp-set" data-temp="36.6" class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold tabular-nums cursor-pointer">36.6°</button>
              <button type="button" data-action="qa-temp-step" data-delta="0.1" class="px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold tabular-nums cursor-pointer">+0.1</button>
            </div>
          </div>
        </div>

        <!-- Quick Presets -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-semibold text-[var(--muted-foreground)]">${uk ? 'Швидкий вибір' : 'Quick select'}</span>
            ${renderCustomizeLink('temp', '#b8cc72')}
          </div>
          <div class="grid grid-cols-3 gap-2">
            ${(es.temp.presets || [36.6, 37.5, 38.5]).map(v => {
              const on = Math.abs(t - v) < 0.05;
              const pc = v <= 37.1 ? '#b8cc72' : v < 38.0 ? '#fbbf24' : '#ef4444';
              return `<button type="button" data-action="qa-temp-set" data-temp="${v}" class="py-2 rounded-2xl border text-xs font-extrabold tabular-nums cursor-pointer transition"
                style="${on ? `background:${pc}24;border-color:${pc};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">${v.toFixed(1)} °C</button>`;
            }).join('')}
          </div>
        </div>

        <!-- Temp Stepper + Time -->
        <div class="grid grid-cols-2 gap-2.5">
          <div class="space-y-1 min-w-0">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${uk ? 'Температура (°C)' : 'Temperature (°C)'}</div>
            <div class="h-[42px] px-1.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-1">
              <button type="button" data-action="qa-temp-step" data-delta="-0.1" class="w-8 h-8 rounded-xl bg-[var(--card)] inline-flex items-center justify-center text-sm font-bold cursor-pointer">−</button>
              <input id="qa-temp-input" type="number" step="0.1" min="34" max="43" value="${t.toFixed(1)}" class="w-full text-center font-extrabold text-sm bg-transparent tabular-nums focus:outline-none" />
              <button type="button" data-action="qa-temp-step" data-delta="0.1" class="w-8 h-8 rounded-xl bg-[var(--card)] inline-flex items-center justify-center text-sm font-bold cursor-pointer">+</button>
            </div>
          </div>
          ${renderTimePill(uk)}
        </div>

        ${rank >= 4 ? `
          <div class="space-y-1.5">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${tr('tempMethod')}</div>
            <div class="grid grid-cols-3 gap-1.5">
              ${TEMP_METHODS.map(m => {
                const on = ui.tempMethod === m.id;
                return `<button type="button" data-action="qa-temp-method" data-method="${m.id}" class="py-2 rounded-2xl border text-[11px] font-bold cursor-pointer transition"
                  style="${on ? 'background:rgba(184,204,114,0.16);border-color:#b8cc72;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">${uk ? m.uk : m.en}</button>`;
              }).join('')}
            </div>
          </div>
          <div class="space-y-1.5">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${tr('symptoms')}</div>
            <div class="grid grid-cols-3 gap-1.5">
              ${(es.temp.symptoms || TEMP_SYMPTOMS).map(s => {
                const on = ui.tempSymptoms.includes(s.id);
                return `<button type="button" data-action="qa-temp-sym" data-sym="${esc(s.id)}" class="py-1.5 px-1 rounded-2xl border text-[11px] font-semibold cursor-pointer transition truncate"
                  style="${on ? 'background:rgba(184,204,114,0.16);border-color:#b8cc72;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">${esc(uk ? s.uk : s.en)}</button>`;
              }).join('')}
            </div>
          </div>
          <div class="px-3 py-2 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-2">
            <label class="flex items-center gap-2 text-[11px] font-semibold cursor-pointer">
              <input id="qa-temp-med" type="checkbox" ${ui.tempMedTaken ? 'checked' : ''} class="accent-[#ef4444]" />
              <span>💊 ${tr('tookAntipyretic')}</span>
            </label>
            ${ui.tempMedTaken ? `
              <div class="flex flex-wrap gap-1.5">
                ${(es.temp.antipyretics || ANTIPYRETICS).map(a => `<button type="button" data-action="qa-temp-drug-preset" data-name="${esc(uk ? a.nameUk : a.nameEn)}" data-dose="${esc(a.dose)}" class="px-2 py-1 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[11px] cursor-pointer">${esc(uk ? a.nameUk : a.nameEn)} ${esc(a.dose)}</button>`).join('')}
              </div>
              <div class="grid grid-cols-2 gap-2">
                <input id="qa-med-name" type="text" value="${esc(ui.tempMedName)}" placeholder="${tr('drugName')}" class="px-2.5 py-1.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs" />
                <input id="qa-med-dose" type="text" value="${esc(ui.tempMedDose)}" placeholder="${tr('drugDose')}" class="px-2.5 py-1.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs" />
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>`;
  }

  if (cat === 'bp') {
    const s = Number(ui.bpSys) || 120;
    const d = Number(ui.bpDia) || 80;
    const p = Number(ui.bpPulse) || 72;
    const cls = classifyBP(s, d);
    const leftOn = ui.bpContext.includes('left') || !ui.bpContext.includes('right');
    const color = (s < 100 || d < 60) ? '#38bdf8' : (s >= 140 || d >= 90) ? '#ef4444' : (s >= 130 || d >= 85) ? '#fbbf24' : '#b8cc72';
    const label = (s < 100 || d < 60) ? (uk ? 'Знижений' : 'Low') : tr('bpZones')[cls.key];

    return `
      <div class="${wrapCls}">
        <!-- Glass BP Monitor Hero Stage -->
        <div class="v2-hero-stage p-3 flex items-center justify-between gap-2">
          ${renderBpCharacterSvg(s, d)}
          <div class="flex-1 min-w-0 flex flex-col items-start gap-2 pr-1">
            <div>
              <div class="text-[11px] font-medium text-[var(--muted-foreground)]">${uk ? 'Артеріальний тиск' : 'Blood pressure'}</div>
              <div class="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums leading-none mt-0.5">${s}/${d}</div>
              <div class="text-[11px] font-semibold mt-0.5 tabular-nums" style="color:${color}">${uk ? 'мм рт.ст. · Пульс' : 'mmHg · Pulse'} ${p}</div>
            </div>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border" style="background:${color}22;border-color:${color}66">
              <i class="w-2 h-2 rounded-full" style="background:${color}"></i>
              <span>${label}</span>
            </span>
            <button type="button" data-action="qa-bp-preset" data-sys="120" data-dia="80" data-pulse="72" class="px-3 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold tabular-nums cursor-pointer">120/80</button>
          </div>
        </div>

        <!-- Quick Presets -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-semibold text-[var(--muted-foreground)]">${uk ? 'Швидкий вибір' : 'Quick select'}</span>
            ${renderCustomizeLink('bp', '#b8cc72')}
          </div>
          <div class="grid grid-cols-3 gap-2">
            ${(es.bp.presets || [{ s: 100, d: 65, p: 66 }, { s: 120, d: 80, p: 72 }, { s: 145, d: 95, p: 84 }]).map(pr => {
              const pc = pr.c || ((pr.s < 100 || pr.d < 60) ? '#38bdf8' : (pr.s >= 140 || pr.d >= 90) ? '#ef4444' : (pr.s >= 130 || pr.d >= 85) ? '#fbbf24' : '#b8cc72');
              const on = Math.abs(s - pr.s) <= 3;
              return `<button type="button" data-action="qa-bp-preset" data-sys="${pr.s}" data-dia="${pr.d}" data-pulse="${pr.p || 72}" class="py-2 rounded-2xl border text-xs font-extrabold tabular-nums cursor-pointer transition"
                style="${on ? `background:${pc}24;border-color:${pc};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">${pr.s}/${pr.d}</button>`;
            }).join('')}
          </div>
        </div>

        <!-- 3-Col SYS / DIA / Pulse Steppers -->
        <div class="grid grid-cols-3 gap-2">
          ${[
            { id: 'qa-bp-sys', field: 'sys', lbl: uk ? 'Верхній (SYS)' : 'SYS', val: s, step: 2 },
            { id: 'qa-bp-dia', field: 'dia', lbl: uk ? 'Нижній (DIA)' : 'DIA', val: d, step: 2 },
            { id: 'qa-bp-pulse', field: 'pulse', lbl: uk ? 'Пульс' : 'Pulse', val: p, step: 1 }
          ].map(f => `
            <div class="space-y-1 min-w-0">
              <div class="text-[10px] font-semibold text-[var(--muted-foreground)] truncate">${f.lbl}</div>
              <div class="h-[42px] px-1 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-0.5">
                <button type="button" data-action="qa-bp-step" data-field="${f.field}" data-delta="-${f.step}" class="w-6 h-7 rounded-lg bg-[var(--card)] inline-flex items-center justify-center text-xs font-bold cursor-pointer shrink-0">−</button>
                <input id="${f.id}" type="number" value="${f.val}" class="w-full text-center font-extrabold text-xs sm:text-sm bg-transparent tabular-nums focus:outline-none min-w-0" />
                <button type="button" data-action="qa-bp-step" data-field="${f.field}" data-delta="${f.step}" class="w-6 h-7 rounded-lg bg-[var(--card)] inline-flex items-center justify-center text-xs font-bold cursor-pointer shrink-0">+</button>
              </div>
            </div>`).join('')}
        </div>

        <!-- Arm Segmented + Time -->
        <div class="grid grid-cols-2 gap-2.5">
          <div class="space-y-1 min-w-0">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${uk ? 'Рука' : 'Arm'}</div>
            <div class="h-[42px] p-1 rounded-2xl bg-[var(--background)] border border-[var(--border)] grid grid-cols-2 gap-1 text-xs font-bold">
              <button type="button" data-action="qa-bp-arm" data-arm="left" class="rounded-xl cursor-pointer transition ${leftOn ? 'bg-[#26262a] text-white' : 'text-[var(--muted-foreground)]'}">${uk ? 'Ліва' : 'Left'}</button>
              <button type="button" data-action="qa-bp-arm" data-arm="right" class="rounded-xl cursor-pointer transition ${!leftOn ? 'bg-[#26262a] text-white' : 'text-[var(--muted-foreground)]'}">${uk ? 'Права' : 'Right'}</button>
            </div>
          </div>
          ${renderTimePill(uk)}
        </div>
        ${rank >= 4 ? `
          <label class="flex items-center gap-2 text-[11px] font-medium cursor-pointer px-1">
            <input id="qa-bp-med" type="checkbox" ${ui.bpMedTaken ? 'checked' : ''} class="accent-[#ef4444]" />
            <span>💊 ${tr('tookBpMed')}</span>
          </label>
        ` : ''}
      </div>`;
  }

  if (cat === 'weight') {
    const tgt = Math.round(clampNum(store.state.profile.weightKg, WEIGHT_MIN_KG, WEIGHT_MAX_KG, 70) * 10) / 10;
    const w = Math.round(clampNum(ui.weightKg, WEIGHT_MIN_KG, WEIGHT_MAX_KG, tgt) * 10) / 10;
    const delta = Math.round((w - tgt) * 10) / 10;
    const deltaStr = delta === 0 ? (uk ? 'В цілі' : 'On target') : `${delta > 0 ? '+' : ''}${delta.toFixed(1)}`;
    const color = w < tgt - 10 ? '#38bdf8' : w >= tgt + 20 ? '#ef4444' : w >= tgt + 6 ? '#fbbf24' : '#b8cc72';
    const label = w < tgt - 10 ? (uk ? 'Нижче цілі' : 'Below goal') : w >= tgt + 20 ? (uk ? 'Вище норми' : 'Above range') : w >= tgt + 6 ? (uk ? 'Вище цілі' : 'Above goal') : (uk ? 'Норма' : 'Normal');
    const customWP = Array.isArray(es.weight.presets) && es.weight.presets.length > 0 ? es.weight.presets : null;
    const presets = customWP || [
      Math.max(WEIGHT_MIN_KG, Math.round((tgt - 10) * 10) / 10),
      Math.round(w * 10) / 10,
      Math.min(WEIGHT_MAX_KG, Math.round((tgt + 14) * 10) / 10)
    ];
    const fastingOn = !ui.weightContext.includes('afterMeal');

    return `
      <div class="${wrapCls}">
        <!-- Glass Scale Hero Stage -->
        <div class="v2-hero-stage p-3 flex items-center justify-between gap-2">
          ${renderWeightCharacterSvg(w, tgt, tr('kgUnit'))}
          <div class="flex-1 min-w-0 flex flex-col items-start gap-2 pr-1">
            <div>
              <div class="text-[11px] font-medium text-[var(--muted-foreground)]">${uk ? 'Вага тіла' : 'Body weight'}</div>
              <div class="flex items-baseline gap-1 mt-0.5">
                <span class="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums leading-none">${w.toFixed(1)}</span>
                <span class="text-xs font-bold text-[var(--muted-foreground)]">${tr('kgUnit')}</span>
              </div>
              <div class="text-[11px] font-semibold mt-0.5 tabular-nums" style="color:${color}">${uk ? 'Ціль:' : 'Goal:'} ${tgt.toFixed(1)} ${tr('kgUnit')} (${deltaStr})</div>
            </div>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border" style="background:${color}22;border-color:${color}66">
              <i class="w-2 h-2 rounded-full" style="background:${color}"></i>
              <span>${label}</span>
            </span>
            <button type="button" data-action="qa-weight-set" data-weight="${tgt}" class="px-3 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold tabular-nums cursor-pointer">${tgt.toFixed(1)} ${tr('kgUnit')}</button>
          </div>
        </div>

        <!-- Quick Presets -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-semibold text-[var(--muted-foreground)]">${uk ? 'Швидкий вибір' : 'Quick select'}</span>
            ${renderCustomizeLink('weight', '#b8cc72')}
          </div>
          <div class="grid grid-cols-3 gap-2">
            ${presets.map((pv, i) => {
              const on = customWP ? Math.abs(w - pv) < 0.05 : i === 1;
              return `<button type="button" data-action="qa-weight-set" data-weight="${pv}" class="py-2 rounded-2xl border text-xs font-extrabold tabular-nums cursor-pointer transition"
                style="${on ? `background:${color}24;border-color:${color};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">${Number(pv).toFixed(1)} ${tr('kgUnit')}</button>`;
            }).join('')}
          </div>
        </div>

        <!-- 5-Part Exact Weight Stepper (1–635 kg) -->
        <div class="space-y-1">
          <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${uk ? 'Точне значення (кг)' : 'Exact weight (kg)'}</div>
          <div class="h-[44px] px-1.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-1">
            <button type="button" data-action="qa-weight-step" data-delta="-1" class="px-2.5 h-8 rounded-xl bg-[var(--card)] text-[11px] font-extrabold tabular-nums cursor-pointer">−1</button>
            <button type="button" data-action="qa-weight-step" data-delta="-0.1" class="px-2.5 h-8 rounded-xl bg-[var(--card)] text-[11px] font-extrabold tabular-nums cursor-pointer">−0.1</button>
            <input id="qa-weight-kg" type="number" step="0.1" min="${WEIGHT_MIN_KG}" max="${WEIGHT_MAX_KG}" value="${w.toFixed(1)}" class="w-full text-center font-extrabold text-sm bg-transparent tabular-nums focus:outline-none min-w-0" />
            <button type="button" data-action="qa-weight-step" data-delta="0.1" class="px-2.5 h-8 rounded-xl bg-[var(--card)] text-[11px] font-extrabold tabular-nums cursor-pointer">+0.1</button>
            <button type="button" data-action="qa-weight-step" data-delta="1" class="px-2.5 h-8 rounded-xl bg-[var(--card)] text-[11px] font-extrabold tabular-nums cursor-pointer">+1</button>
          </div>
        </div>

        <!-- Condition + Time -->
        <div class="grid grid-cols-2 gap-2.5">
          <div class="space-y-1 min-w-0">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${uk ? 'Умови' : 'Condition'}</div>
            <div class="h-[42px] p-1 rounded-2xl bg-[var(--background)] border border-[var(--border)] grid grid-cols-2 gap-1 text-[11px] font-bold">
              <button type="button" data-action="qa-weight-cond" data-cond="fasting" class="rounded-xl cursor-pointer transition ${fastingOn ? 'bg-[#26262a] text-white' : 'text-[var(--muted-foreground)]'}">${uk ? 'Натще' : 'Fasting'}</button>
              <button type="button" data-action="qa-weight-cond" data-cond="afterMeal" class="rounded-xl cursor-pointer transition ${!fastingOn ? 'bg-[#26262a] text-white' : 'text-[var(--muted-foreground)]'}">${uk ? 'Після їжі' : 'After meal'}</button>
            </div>
          </div>
          ${renderTimePill(uk)}
        </div>
      </div>`;
  }

  if (cat === 'spo2') {
    const v = Math.max(50, Math.min(100, Math.round(Number(ui.spo2Val) || 98)));
    const p = Math.max(30, Math.min(220, Math.round(Number(ui.spo2Pulse) || 72)));
    const cls = classifySpo2(v);
    const color = v < 91 ? '#ef4444' : v <= 94 ? '#fbbf24' : '#b8cc72';
    const label = v < 91 ? (uk ? 'Гіпоксія' : 'Low') : v <= 94 ? (uk ? 'Знижена' : 'Borderline') : tr('spo2Zones')[cls.key].replace(/\s*\(.+\)/, '');
    const restOn = !ui.spo2Context.includes('activity');

    return `
      <div class="${wrapCls}">
        <!-- Glass Pulse Oximeter Hero Stage -->
        <div class="v2-hero-stage p-3 flex items-center justify-between gap-2">
          ${renderSpo2CharacterSvg(v)}
          <div class="flex-1 min-w-0 flex flex-col items-start gap-2 pr-1">
            <div>
              <div class="text-[11px] font-medium text-[var(--muted-foreground)]">${uk ? 'Сатурація (SpO₂)' : 'Saturation (SpO₂)'}</div>
              <div class="flex items-baseline gap-0.5 mt-0.5">
                <span class="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums leading-none">${v}</span>
                <span class="text-sm font-bold text-[var(--muted-foreground)]">%</span>
              </div>
              <div class="text-[11px] font-semibold mt-0.5 tabular-nums" style="color:${color}">${uk ? 'Пульс' : 'Pulse'} ${p} ${tr('bpm')}</div>
            </div>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border" style="background:${color}22;border-color:${color}66">
              <i class="w-2 h-2 rounded-full" style="background:${color}"></i>
              <span>${label}</span>
            </span>
            <button type="button" data-action="qa-spo2-preset" data-val="98" class="px-3 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11px] font-bold tabular-nums cursor-pointer">98%</button>
          </div>
        </div>

        <!-- Quick Presets -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-semibold text-[var(--muted-foreground)]">${uk ? 'Швидкий вибір' : 'Quick select'}</span>
            ${renderCustomizeLink('spo2', '#b8cc72')}
          </div>
          <div class="grid grid-cols-3 gap-2">
            ${(es.spo2.presets || [92, 96, 98]).map(pv => {
              const on = v === pv;
              const pc = pv <= 94 ? '#fbbf24' : '#b8cc72';
              return `<button type="button" data-action="qa-spo2-preset" data-val="${pv}" class="py-2 rounded-2xl border text-xs font-extrabold tabular-nums cursor-pointer transition"
                style="${on ? `background:${pc}24;border-color:${pc};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">${pv}%</button>`;
            }).join('')}
          </div>
        </div>

        <!-- 2-Col SpO2 & Pulse Steppers -->
        <div class="grid grid-cols-2 gap-2.5">
          <div class="space-y-1 min-w-0">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${uk ? 'Сатурація (%)' : 'SpO₂ (%)'}</div>
            <div class="h-[42px] px-1.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-1">
              <button type="button" data-action="qa-spo2-step" data-delta="-1" class="w-8 h-8 rounded-xl bg-[var(--card)] inline-flex items-center justify-center text-sm font-bold cursor-pointer">−</button>
              <input id="qa-spo2-val" type="number" min="50" max="100" value="${v}" class="w-full text-center font-extrabold text-sm bg-transparent tabular-nums focus:outline-none" />
              <button type="button" data-action="qa-spo2-step" data-delta="1" class="w-8 h-8 rounded-xl bg-[var(--card)] inline-flex items-center justify-center text-sm font-bold cursor-pointer">+</button>
            </div>
          </div>
          <div class="space-y-1 min-w-0">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${uk ? 'Пульс (уд/хв)' : 'Pulse (bpm)'}</div>
            <div class="h-[42px] px-1.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-1">
              <button type="button" data-action="qa-spo2-pulse-step" data-delta="-1" class="w-8 h-8 rounded-xl bg-[var(--card)] inline-flex items-center justify-center text-sm font-bold cursor-pointer">−</button>
              <input id="qa-spo2-pulse" type="number" min="30" max="220" value="${p}" class="w-full text-center font-extrabold text-sm bg-transparent tabular-nums focus:outline-none" />
              <button type="button" data-action="qa-spo2-pulse-step" data-delta="1" class="w-8 h-8 rounded-xl bg-[var(--card)] inline-flex items-center justify-center text-sm font-bold cursor-pointer">+</button>
            </div>
          </div>
        </div>

        <!-- Condition + Time -->
        <div class="grid grid-cols-2 gap-2.5">
          <div class="space-y-1 min-w-0">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${uk ? 'Стан' : 'State'}</div>
            <div class="h-[42px] p-1 rounded-2xl bg-[var(--background)] border border-[var(--border)] grid grid-cols-2 gap-1 text-[11px] font-bold">
              <button type="button" data-action="qa-spo2-cond" data-cond="rest" class="rounded-xl cursor-pointer transition ${restOn ? 'bg-[#26262a] text-white' : 'text-[var(--muted-foreground)]'}">${uk ? 'Спокій' : 'Rest'}</button>
              <button type="button" data-action="qa-spo2-cond" data-cond="activity" class="rounded-xl cursor-pointer transition ${!restOn ? 'bg-[#26262a] text-white' : 'text-[var(--muted-foreground)]'}">${uk ? 'Активність' : 'Active'}</button>
            </div>
          </div>
          ${renderTimePill(uk)}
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
    const label = k <= 0 ? (uk ? 'Порожня тарілка' : 'Empty plate')
      : k > plateLimit ? (uk ? `Перевищено (>${plateLimit})` : `Over (>${plateLimit})`)
      : k > Math.round(plateLimit * 0.7) ? (uk ? 'Ситно' : 'Hearty')
      : k < Math.round(plateLimit * 0.25) ? (uk ? 'Легко' : 'Light')
      : (uk ? 'Збалансовано' : 'Balanced');
    const localMatches = ui.foodShowSearch ? searchLocalFoods(ui.foodQuery) : [];
    const yestFoods = ui.foodShowSearch ? getDayEntries(addDays(ui.selectedDate, -1)).filter(e => e.category === 'food') : [];

    return `
      <div class="${wrapCls}">
        <!-- Glass Food Plate Hero Stage -->
        <div class="v2-hero-stage p-3 flex items-center justify-between gap-2">
          ${renderFoodCharacterSvg(k, p, c, fib)}
          <div class="flex-1 min-w-0 flex flex-col items-start gap-1.5 pr-1">
            <div>
              <div class="text-[11px] font-medium text-[var(--muted-foreground)]">${uk ? 'Тарілка · Всього' : 'Plate · Total'}</div>
              <div class="flex items-baseline gap-1 mt-0.5">
                <span id="qa-food-hero-kcal" class="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums leading-none">${k}</span>
                <span class="text-xs font-bold text-[var(--muted-foreground)]">${tr('kcal')}</span>
              </div>
              <div id="qa-food-hero-macros" class="text-[10.5px] font-semibold mt-0.5 tabular-nums truncate" style="color:${color}">${tr('prot')} ${p}${uk ? 'г' : 'g'} · ${tr('carb')} ${c}${uk ? 'г' : 'g'} · ${uk ? 'Влк' : 'Fib'} ${fib}${uk ? 'г' : 'g'}</div>
            </div>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border" style="background:${color}22;border-color:${color}66">
              <i class="w-2 h-2 rounded-full" style="background:${color}"></i>
              <span class="truncate">${label}</span>
            </span>
            <div class="text-[10px] text-[var(--muted-foreground)]">${uk ? 'Ліміт тарілки: ' : 'Plate limit: '}<strong class="text-[var(--foreground)]">${plateLimit} ${tr('kcal')}</strong></div>
          </div>
        </div>

        <!-- Quick Kcal Presets -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-semibold text-[var(--muted-foreground)]">${uk ? 'Швидкий вибір' : 'Quick select'}</span>
            ${renderCustomizeLink('food', '#b8cc72')}
          </div>
          <div class="grid ${kcalPresets.length <= 3 ? 'grid-cols-3' : kcalPresets.length === 4 ? 'grid-cols-4' : 'grid-cols-5'} gap-1.5">
            ${kcalPresets.map(v => {
              const on = Math.abs(k - v) <= 35;
              return `<button type="button" data-action="qa-food-kcal" data-kcal="${v}" class="py-2 rounded-xl border text-xs font-extrabold tabular-nums cursor-pointer transition"
                style="${on ? `background:${color}24;border-color:${color};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--foreground)'}">${v}</button>`;
            }).join('')}
          </div>
        </div>

        <!-- 3 Macro Steppers (Protein, Carbs, Fiber) -->
        <div class="grid grid-cols-3 gap-1.5">
          ${[
            { key: 'protein', lbl: uk ? 'Білки' : 'Protein', sub: uk ? 'Яйце' : 'Egg', col: '#f43f5e', val: p, step: 5 },
            { key: 'carbs', lbl: uk ? 'Вугл.' : 'Carbs', sub: uk ? 'Хліб' : 'Bread', col: '#f59e0b', val: c, step: 10 },
            { key: 'fiber', lbl: uk ? 'Клітк.' : 'Fiber', sub: uk ? 'Зелень' : 'Greens', col: '#84cc16', val: fib, step: 2 }
          ].map(m => `
            <div class="p-2 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-1">
              <div class="flex items-center justify-between text-[10px]">
                <span class="text-[var(--muted-foreground)] font-semibold">${m.lbl}</span>
                <span class="font-bold" style="color:${m.col}">${m.sub}</span>
              </div>
              <div class="flex items-center justify-between gap-0.5">
                <button type="button" data-action="qa-food-macro-step" data-macro="${m.key}" data-delta="-${m.step}" class="w-6 h-6 rounded-lg bg-[var(--card)] inline-flex items-center justify-center text-xs font-bold cursor-pointer">−</button>
                <span id="qa-food-val-${m.key}" class="text-xs font-extrabold tabular-nums">${m.val}${uk ? 'г' : 'g'}</span>
                <button type="button" data-action="qa-food-macro-step" data-macro="${m.key}" data-delta="${m.step}" class="w-6 h-6 rounded-lg bg-[var(--card)] inline-flex items-center justify-center text-xs font-bold cursor-pointer">+</button>
              </div>
            </div>`).join('')}
        </div>

        <!-- 5-Part Grams Stepper -->
        <div class="space-y-1">
          <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${tr('gramsLabel')}</div>
          <div class="h-[42px] px-1.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-1">
            <button type="button" data-action="qa-food-grams-step" data-delta="-100" class="px-2 h-8 rounded-xl bg-[var(--card)] text-[11px] font-extrabold tabular-nums cursor-pointer">−100</button>
            <button type="button" data-action="qa-food-grams-step" data-delta="-25" class="px-2 h-8 rounded-xl bg-[var(--card)] text-[11px] font-extrabold tabular-nums cursor-pointer">−25</button>
            <div class="flex-1 min-w-0 flex items-center justify-center gap-0.5">
              <input id="qa-food-grams" type="number" min="0" max="5000" value="${Math.max(0, Math.round(Number(ui.foodGrams) || 0))}" class="w-14 sm:w-16 text-center font-extrabold text-sm bg-transparent tabular-nums focus:outline-none min-w-0" aria-label="${tr('gramsLabel')}" />
              <span class="text-xs font-bold text-[var(--muted-foreground)] shrink-0">${uk ? 'г' : 'g'}</span>
            </div>
            <button type="button" data-action="qa-food-grams-step" data-delta="25" class="px-2 h-8 rounded-xl bg-[var(--card)] text-[11px] font-extrabold tabular-nums cursor-pointer">+25</button>
            <button type="button" data-action="qa-food-grams-step" data-delta="100" class="px-2 h-8 rounded-xl bg-[var(--card)] text-[11px] font-extrabold tabular-nums cursor-pointer">+100</button>
          </div>
        </div>

        <!-- Meal Slot + Time -->
        <div class="grid grid-cols-2 gap-2.5">
          <div class="space-y-1 min-w-0">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${tr('mealSlotLabel')}</div>
            <div class="h-[42px] p-1 rounded-2xl bg-[var(--background)] border border-[var(--border)] grid grid-cols-3 gap-0.5 text-[11px] font-bold">
              ${[
                { id: 'breakfast', uk: 'Снід.', en: 'Brkf' },
                { id: 'lunch', uk: 'Обід', en: 'Lunch' },
                { id: 'dinner', uk: 'Веч.', en: 'Din.' }
              ].map(s => `<button type="button" data-action="qa-meal-slot" data-slot="${s.id}" class="rounded-xl cursor-pointer transition ${ui.foodMealSlot === s.id ? 'bg-[#26262a] text-white' : 'text-[var(--muted-foreground)]'}">${uk ? s.uk : s.en}</button>`).join('')}
            </div>
          </div>
          ${renderTimePill(uk)}
        </div>

        ${rank >= 3 ? `
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <button type="button" data-action="qa-food-toggle-search" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--background)] border border-[var(--border)] text-[11px] font-semibold cursor-pointer hover:opacity-85">
                ${ICO.search}<span>${ui.foodShowSearch ? (uk ? 'Сховати базу страв' : 'Hide food DB') : (uk ? 'База страв / Open Food Facts' : 'Food DB / Open Food Facts')}</span>
              </button>
              <button type="button" data-action="open-recipe" class="px-3 py-1.5 rounded-full bg-[var(--secondary)] text-[var(--secondary-foreground)] text-[11px] font-semibold cursor-pointer">${tr('createRecipe')}</button>
            </div>
            ${ui.foodShowSearch ? `
              <div class="p-3 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                ${yestFoods.length > 0 ? `
                  <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    <span class="text-[10px] text-[var(--muted-foreground)] shrink-0">↻</span>
                    ${yestFoods.slice(0, 4).map(yf => `<button type="button" data-action="repeat-food" data-id="${yf.id}" class="px-2 py-1 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[11px] whitespace-nowrap cursor-pointer">${esc(yf.foodName)}</button>`).join('')}
                  </div>` : ''}
                <div class="flex gap-1.5">
                  <input id="qa-food-search" type="text" value="${esc(ui.foodQuery)}" placeholder="${tr('foodSearchPh')}" class="flex-1 px-3 py-1.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs focus:outline-none" />
                  <button type="button" data-action="search-off-api" class="px-3 py-1.5 rounded-xl bg-[var(--secondary)] text-[var(--secondary-foreground)] text-[11px] font-semibold cursor-pointer">API</button>
                </div>
                <div class="max-h-36 overflow-y-auto space-y-1">
                  ${ui.foodApiResults.map((f, idx) => `<button type="button" data-action="pick-api-food" data-idx="${idx}" class="w-full px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] flex items-center justify-between text-left text-[11px] cursor-pointer"><span class="truncate">🌐 ${esc(f.uk)}</span><span class="tabular-nums shrink-0">${f.kcal}</span></button>`).join('')}
                  ${localMatches.slice(0, 12).map(f => `<button type="button" data-action="pick-local-food" data-id="${f.id}" class="w-full px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] flex items-center justify-between text-left text-[11px] cursor-pointer"><span class="truncate">${esc(uk ? f.uk : f.en)}</span><span class="tabular-nums shrink-0">${f.kcal} ${tr('kcal')}</span></button>`).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>`;
  }

  if (cat === 'mood') {
    const daySt = getDayStats(ui.selectedDate);
    const todayMoodEntries = daySt.byCat.mood || [];
    const todayLevels = todayMoodEntries.map(e => moodLevelFromPleasant(e.moodPleasant));
    const todayColors = todayLevels.map(l => (MOOD_V2_THEMES[l] || MOOD_V2_THEMES[3]).color);
    const selLvl = Math.max(1, Math.min(5, Number(ui.moodLevel) || 4));
    const latestLvl = todayLevels.length ? todayLevels[todayLevels.length - 1] : null;
    const isEmpty = todayLevels.length === 0;
    const theme = MOOD_V2_THEMES[isEmpty ? selLvl : latestLvl] || MOOD_V2_THEMES[4];
    const fillPct = Math.round((Math.min(todayLevels.length, 3) / 3) * 100);
    const recentCols = todayColors.slice(-3);
    const barBg = recentCols.length === 0
      ? 'rgba(154,154,163,0.22)'
      : recentCols.length === 1
      ? recentCols[0]
      : `linear-gradient(90deg, ${recentCols.join(', ')})`;

    const moodTriggers = es.mood.triggers || MOOD_TRIGGERS.slice(0, 6);
    const eVal = clampNum(ui.moodEnergy, 1, 10, 5.5);
    const pVal = clampNum(ui.moodPleasant, 1, 10, 7.8);
    const touchLabel = moodFromCoords(eVal, pVal, store.state.lang);
    const touchColor = moodColorFromCoords(eVal, pVal);
    const dotX = Math.max(4, Math.min(96, ((pVal - 1) / 9) * 100));
    const dotY = Math.max(6, Math.min(94, (1 - (eVal - 1) / 9) * 100));

    return `
      <div class="${wrapCls}">
        <!-- Glass Human Mood Character Hero Stage -->
        <div class="v2-hero-stage p-3 flex items-center justify-between gap-2">
          ${renderMoodCharacterSvg(selLvl, todayColors, latestLvl, theme.sparkles)}
          <div class="flex-1 min-w-0 flex flex-col items-start gap-1.5 pr-1">
            <div class="w-full flex items-center justify-between gap-1">
              <span class="text-[11px] font-medium text-[var(--muted-foreground)]">${uk ? 'Сьогодні' : 'Today'}</span>
              <span class="text-[10.5px] font-bold tabular-nums" style="color:${theme.color}">${fillPct}% · ${Math.min(todayLevels.length, 3)}/3</span>
            </div>
            <div class="flex items-baseline gap-1">
              <span class="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums leading-none">${isEmpty ? '—' : latestLvl}</span>
              <span class="text-xs font-bold text-[var(--muted-foreground)]">/ 5</span>
            </div>
            <div class="text-[10.5px] font-semibold truncate" style="color:${theme.color}">${uk ? theme.subUk : theme.subEn}</div>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border" style="background:${theme.pillBg};border-color:${theme.pillBorder}">
              <i class="w-2 h-2 rounded-full" style="background:${theme.color}"></i>
              <span>${uk ? theme.uk : theme.en}</span>
            </span>
            <div class="w-full space-y-1 pt-0.5">
              <div class="flex items-center justify-between text-[10px]">
                <span class="flex items-center gap-1">
                  ${todayColors.slice(-5).map(col => `<i class="w-2 h-2 rounded-full inline-block" style="background:${col}"></i>`).join('') || `<span class="text-[var(--muted-foreground)]">0 ${uk ? 'записів' : 'entries'}</span>`}
                </span>
                <span class="font-semibold tabular-nums" style="color:${theme.color}">${todayLevels.length} ${uk ? 'зап.' : 'log'}</span>
              </div>
              <div class="w-full h-1.5 rounded-full" style="background:${barBg}"></div>
            </div>
          </div>
        </div>

        <!-- 5 Mood Preset Buttons -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-semibold text-[var(--muted-foreground)]">${uk ? 'Оберіть настрій' : 'Choose mood'}</span>
            ${renderCustomizeLink('mood', (MOOD_V2_THEMES[selLvl] || MOOD_V2_THEMES[4]).color)}
          </div>
          <div class="grid grid-cols-5 gap-1.5">
            ${[1, 2, 3, 4, 5].map(lvl => {
              const t = MOOD_V2_THEMES[lvl];
              const on = selLvl === lvl;
              return `<button type="button" data-action="qa-mood-level" data-level="${lvl}" class="py-2 px-0.5 rounded-2xl border flex flex-col items-center justify-center gap-1 text-[10px] font-bold cursor-pointer transition active:scale-95"
                style="${on ? `background:${t.pillBg};border-color:${t.color};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">
                ${renderMoodMiniIcon(lvl, on ? t.color : 'currentColor')}
                <span>${uk ? t.btnUk : t.btnEn}</span>
              </button>`;
            }).join('')}
          </div>
        </div>

        <!-- Touch Emotions 2D Pad (Energy × Pleasantness) -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-semibold text-[var(--muted-foreground)]">${tr('moodTouchTitle')}</span>
            <span id="mood-2d-badge" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold truncate" style="background:${touchColor}24;color:${touchColor}">${esc(touchLabel)}</span>
          </div>
          <div id="mood-2d-grid" role="application" aria-label="${tr('moodTouchTitle')}"
            class="h-40 sm:h-44 rounded-2xl border border-[var(--border)] overflow-hidden relative select-none touch-none cursor-crosshair"
            style="background:
              radial-gradient(circle at 0% 0%, rgba(220,38,38,0.34), transparent 58%),
              radial-gradient(circle at 100% 0%, rgba(16,185,129,0.34), transparent 58%),
              radial-gradient(circle at 0% 100%, rgba(190,24,93,0.30), transparent 58%),
              radial-gradient(circle at 100% 100%, rgba(2,132,199,0.34), transparent 58%),
              var(--background);">
            <div class="absolute inset-y-0 left-1/2 -translate-x-1/2 border-l border-dashed border-white/15 pointer-events-none"></div>
            <div class="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-dashed border-white/15 pointer-events-none"></div>
            <span class="absolute top-2 left-1/2 -translate-x-1/2 text-[10.5px] font-medium text-white/75 pointer-events-none whitespace-nowrap">${tr('moodHighE')}</span>
            <span class="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10.5px] font-medium text-white/75 pointer-events-none whitespace-nowrap">${tr('moodLowE')}</span>
            <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10.5px] font-medium text-white/75 pointer-events-none">${tr('moodUnpl')}</span>
            <span class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10.5px] font-medium text-white/75 pointer-events-none">${tr('moodPl')}</span>
            <div id="mood-2d-dot" class="absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-lg pointer-events-none transition-[transform] duration-75"
              style="left:${dotX.toFixed(1)}%;top:${dotY.toFixed(1)}%;background:${touchColor}"></div>
          </div>
        </div>

        <!-- Impact Trigger Chips -->
        <div class="space-y-1.5">
          <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${uk ? 'Що вплинуло' : 'What influenced'}</div>
          <div class="flex flex-wrap gap-1.5">
            ${moodTriggers.map(tg => {
              const on = ui.moodTriggers.includes(tg.id);
              return `<button type="button" data-action="qa-mood-trig" data-trig="${esc(tg.id)}" class="px-3 py-1.5 rounded-full border text-[11px] font-semibold cursor-pointer transition"
                style="${on ? 'background:rgba(184,204,114,0.16);border-color:#b8cc72;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">${esc(uk ? tg.uk : tg.en)}</button>`;
            }).join('')}
          </div>
        </div>

        <!-- Energy + Time -->
        <div class="grid grid-cols-2 gap-2.5">
          <div class="space-y-1 min-w-0">
            <div class="text-[11px] font-semibold text-[var(--muted-foreground)]">${uk ? 'Енергія' : 'Energy'}</div>
            <div class="h-[42px] p-1 rounded-2xl bg-[var(--background)] border border-[var(--border)] grid grid-cols-3 gap-0.5 text-[10.5px] font-bold">
              ${[
                { id: 'low', uk: 'Низька', en: 'Low' },
                { id: 'medium', uk: 'Середня', en: 'Mid' },
                { id: 'high', uk: 'Висока', en: 'High' }
              ].map(en => `<button type="button" data-action="qa-mood-energy" data-energy="${en.id}" class="rounded-xl cursor-pointer transition ${ui.moodEnergyLevel === en.id ? 'bg-[#26262a] text-white' : 'text-[var(--muted-foreground)]'}">${uk ? en.uk : en.en}</button>`).join('')}
            </div>
          </div>
          ${renderTimePill(uk)}
        </div>
      </div>`;
  }

  return '';
}

export function renderQuickAddModal() {
  const rank = versionRank(store.state.activeVersion);
  const cat = ui.qaCat;
  const isEdit = Boolean(ui.editingId);
  const uk = store.state.lang === 'uk';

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
          <input id="qa-note" type="text" value="${esc(ui.qaNote)}" placeholder="${getNotePlaceholder(cat, uk)}" class="w-full h-[42px] px-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-xs focus:outline-none" />
        </div>
        <div class="px-4 py-3 border-t border-[var(--border)] flex items-center gap-2">
          <button type="button" data-action="close-modal" class="min-h-[42px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] text-xs font-semibold cursor-pointer">${tr('cancel')}</button>
          <button type="button" data-action="save-qa" class="flex-1 min-h-[44px] px-5 py-2 rounded-full text-sm font-extrabold hover:opacity-90 cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">${tr('save')}</button>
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

    <!-- Artorias v2 Single-Screen Form Card -->
    <section class="ws-card ed-card bg-[var(--card)] border border-[var(--border)] flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
      <div class="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-3">
        ${renderQuickAddFormBody(cat, true)}
      </div>
      <div class="shrink-0 flex flex-col gap-2 pt-2 border-t border-[var(--border)]/60">
        <input id="qa-note" type="text" value="${esc(ui.qaNote)}" placeholder="${getNotePlaceholder(cat, uk)}" class="w-full h-[42px] px-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-xs focus:outline-none" />
        <div class="flex items-center gap-2">
          ${isEdit ? `<button type="button" data-action="cancel-widget-edit" class="min-h-[44px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] text-xs font-semibold cursor-pointer">${tr('cancel')}</button>` : ''}
          <button type="button" data-action="save-qa" class="flex-1 min-h-[46px] px-5 py-2.5 rounded-full text-sm font-extrabold hover:opacity-90 cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">${tr('save')}</button>
        </div>
      </div>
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

  return `
    <!-- Dedicated Add Entry Page Header (Centered Title) -->
    <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 shrink-0">
      <button type="button" data-action="close-add-screen" aria-label="${uk ? 'Назад' : 'Back'}" class="justify-self-start w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0">${ICO.chevL}</button>
      <h2 class="justify-self-center text-lg sm:text-xl font-extrabold tracking-tight truncate">${isEdit ? tr('editEntry') : (rank === 1 ? tr('addEntry') : tr('addEntry'))}</h2>
      <div></div>
    </div>

    <!-- Artorias v2 Single-Screen Form Card -->
    <section class="ws-card ed-card bg-[var(--card)] border border-[var(--border)] flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
      ${renderCategoryPillsBar(cat)}
      <div class="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-3">
        ${renderQuickAddFormBody(cat, true)}
      </div>
      <div class="shrink-0 flex flex-col gap-2 pt-2 border-t border-[var(--border)]/60">
        <input id="qa-note" type="text" value="${esc(ui.qaNote)}" placeholder="${getNotePlaceholder(cat, uk)}" class="w-full h-[42px] px-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-xs focus:outline-none" />
        <div class="flex items-center gap-2">
          ${isEdit ? `<button type="button" data-action="close-add-screen" class="min-h-[44px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] text-xs font-semibold cursor-pointer">${tr('cancel')}</button>` : ''}
          <button type="button" data-action="save-qa" class="flex-1 min-h-[46px] px-5 py-2.5 rounded-full text-sm font-extrabold hover:opacity-90 cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">${tr('save')}</button>
        </div>
      </div>
    </section>
  `;
}

export function renderAddScreen() {
  return `<div id="add-screen-root" class="flex-1 min-h-0 flex flex-col gap-2 animate-fade w-full md:max-w-xl md:mx-auto">${renderAddScreenInner()}</div>`;
}
