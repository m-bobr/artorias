// Shared category input forms, Quick Add modal, Widget Screen & toggle pills
import {
  CAT_MAP, DRINK_TYPES, DIURESIS_COLORS, DIURESIS_TAGS, MEAL_SLOTS,
  TEMP_METHODS, TEMP_SYMPTOMS, BP_CONTEXTS, SPO2_CONTEXTS,
  BRISTOL_TYPES, STOOL_AMOUNTS, STOOL_TAGS, WEIGHT_CONTEXTS,
  WEIGHT_MIN_KG, WEIGHT_MAX_KG,
  MOOD_TRIGGERS, ANTIPYRETICS
} from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import {
  esc, addDays, clampNum, calcNutrition, moodFromCoords, moodColorFromCoords,
  classifyBP, classifyTemp, classifySpo2, classifyBristol
} from '../core/clinical.js';
import { store, ui, versionRank, getActiveCategories } from '../core/state.js';
import { getDayEntries, getDayStats, getPrevWeightEntry } from '../core/analytics.js';
import { searchLocalFoods } from '../core/food-api.js';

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

export function renderQuickAddFormBody(cat, isWidgetPage = false) {
  const rank = versionRank(store.state.activeVersion);
  const rootCls = isWidgetPage ? 'ws-form text-xs' : 'space-y-3 text-xs';

  // Yesterday's foods for "Repeat Yesterday"
  const yestFoods = getDayEntries(addDays(ui.selectedDate, -1)).filter(e => e.category === 'food');

  let bodyHtml = '';

  if (cat === 'food') {
    if (rank < 3) {
      // v0.1.0 / v0.2.0 simpler food entry
      bodyHtml = `
        <div class="${rootCls}">
          <label class="block space-y-1">
            <span class="text-[var(--muted-foreground)]">${store.state.lang === 'uk' ? 'Назва страви' : 'Food name'}</span>
            <input id="qa-simple-food" type="text" value="${esc(ui.selectedFood ? (store.state.lang === 'uk' ? ui.selectedFood.uk : ui.selectedFood.en) : ui.foodQuery)}" placeholder="${store.state.lang === 'uk' ? 'Наприклад: Вівсянка з ягодами' : 'e.g. Oatmeal with berries'}" class="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm" />
          </label>
          <label class="block space-y-1">
            <span class="text-[var(--muted-foreground)]">${tr('kcal')}</span>
            <input id="qa-simple-kcal" type="number" min="0" value="${ui.selectedFood ? ui.selectedFood.kcal : 320}" class="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm tabular-nums" />
          </label>
        </div>
      `;
    } else {
      // v0.3.0+ Full Food & Macros + Free Open Food Facts API
      const localMatches = searchLocalFoods(ui.foodQuery);
      const calc = ui.selectedFood ? calcNutrition(ui.selectedFood, ui.foodGrams) : null;

      bodyHtml = `
        <div class="${rootCls}">
          <!-- Meal Slot Chips -->
          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            ${MEAL_SLOTS.map(s => `
              <button data-action="qa-meal-slot" data-slot="${s.id}" class="px-2.5 py-1 rounded-full border font-medium cursor-pointer ${ui.foodMealSlot === s.id ? 'bg-[#10b981]/15 border-[#10b981] text-[var(--foreground)]' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">
                ${store.state.lang === 'uk' ? s.uk : s.en}
              </button>
            `).join('')}
            <button data-action="open-recipe" class="ml-auto px-2.5 py-1 rounded-full bg-[var(--secondary)] text-[var(--secondary-foreground)] font-medium cursor-pointer">${tr('createRecipe')}</button>
          </div>

          ${yestFoods.length > 0 && !ui.selectedFood ? `
            <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 shrink-0">
              <span class="text-[var(--muted-foreground)] shrink-0">↻ ${tr('repeatYesterday')}:</span>
              ${yestFoods.slice(0, 4).map(yf => `
                <button data-action="repeat-food" data-id="${yf.id}" class="px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[#10b981] whitespace-nowrap cursor-pointer">
                  ${esc(yf.foodName)} (${yf.grams || 100}г)
                </button>
              `).join('')}
            </div>
          ` : ''}

          <!-- Hybrid Search Bar + Barcode -->
          <div class="flex gap-1.5 shrink-0">
            <div class="relative flex-1">
              <input id="qa-food-search" type="text" value="${esc(ui.foodQuery)}" placeholder="${tr('foodSearchPh')}" class="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm focus:outline-none focus:border-[#10b981]" />
              <span class="absolute left-2.5 top-2.5 text-[var(--muted-foreground)]">${ICO.search}</span>
            </div>
            <button data-action="search-off-api" class="px-3 py-2 rounded-xl bg-[var(--secondary)] text-[var(--secondary-foreground)] font-medium whitespace-nowrap hover:opacity-85 cursor-pointer" title="${tr('searchApiBtn')}">
              🌐 API
            </button>
          </div>

          <!-- Barcode Lookup -->
          <div class="flex gap-1.5 shrink-0">
            <input id="qa-barcode-input" type="text" value="${esc(ui.foodBarcode)}" placeholder="${tr('barcodePh')}" class="flex-1 px-3 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs tabular-nums" />
            <button data-action="lookup-barcode" class="px-3 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--primary)] font-medium cursor-pointer">${tr('barcodeBtn')}</button>
          </div>

          ${ui.foodApiStatus === 'loading' ? `<div class="p-2 rounded-lg bg-[var(--background)] text-[var(--muted-foreground)] shrink-0">${tr('apiSearching')}</div>` : ''}
          ${ui.foodApiStatus === 'offline' ? `<div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)] shrink-0">${tr('apiOfflineNote')}</div>` : ''}

          ${ui.selectedFood ? `
            <!-- Selected Food Live Macro Calculator -->
            <div class="p-3 rounded-xl bg-[var(--background)] border border-[#10b981]/50 space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <div class="text-sm font-bold">${esc(store.state.lang === 'uk' ? ui.selectedFood.uk : ui.selectedFood.en)}</div>
                  <div class="text-[var(--muted-foreground)]">${ui.selectedFood.kcal} ${tr('kcal')} / 100 г · ${ui.selectedFood.source === 'openfoodfacts' ? 'Open Food Facts' : ui.selectedFood.source === 'custom' ? tr('customDbLabel') : tr('localDbLabel')}</div>
                </div>
                <button data-action="clear-selected-food" class="text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer">${ICO.close}</button>
              </div>

              <!-- Quick Portion Chips + Exact Grams -->
              <div class="flex flex-wrap items-center gap-1.5">
                <button data-action="set-grams" data-g="100" class="px-2.5 py-1 rounded-lg border cursor-pointer tabular-nums ${ui.foodGrams == 100 ? 'bg-[#10b981]/15 border-[#10b981]' : 'bg-[var(--card)] border-[var(--border)]'}">100 г</button>
                ${ui.selectedFood.unitG && ui.selectedFood.unitG !== 100 ? `
                  <button data-action="set-grams" data-g="${ui.selectedFood.unitG}" class="px-2.5 py-1 rounded-lg border cursor-pointer tabular-nums ${ui.foodGrams == ui.selectedFood.unitG ? 'bg-[#10b981]/15 border-[#10b981]' : 'bg-[var(--card)] border-[var(--border)]'}">${esc(store.state.lang === 'uk' ? ui.selectedFood.unitUk : ui.selectedFood.unitEn)} (${ui.selectedFood.unitG} г)</button>
                ` : ''}
                ${ui.selectedFood.portionG && ui.selectedFood.portionG !== 100 && ui.selectedFood.portionG !== ui.selectedFood.unitG ? `
                  <button data-action="set-grams" data-g="${ui.selectedFood.portionG}" class="px-2.5 py-1 rounded-lg border cursor-pointer tabular-nums ${ui.foodGrams == ui.selectedFood.portionG ? 'bg-[#10b981]/15 border-[#10b981]' : 'bg-[var(--card)] border-[var(--border)]'}">${store.state.lang === 'uk' ? 'Порція' : 'Serving'} (${ui.selectedFood.portionG} г)</button>
                ` : ''}
                <div class="flex items-center gap-1 ml-auto">
                  <input id="qa-food-grams" type="number" min="1" max="5000" value="${ui.foodGrams}" class="w-20 px-2 py-1 rounded-lg bg-[var(--card)] border border-[var(--border)] text-sm font-bold text-right tabular-nums" />
                  <span class="text-[var(--muted-foreground)]">г</span>
                </div>
              </div>

              <!-- Live Calculated Macros -->
              <div id="qa-macro-grid" class="grid grid-cols-5 gap-1.5 text-center">
                <div class="p-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                  <div id="qa-m-kcal" class="text-sm font-bold tabular-nums" style="color:#10b981">${calc.kcal}</div>
                  <div class="text-[var(--muted-foreground)]">${tr('kcal')}</div>
                </div>
                <div class="p-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                  <div id="qa-m-p" class="text-sm font-bold tabular-nums">${calc.protein}</div>
                  <div class="text-[var(--muted-foreground)]">${tr('prot')}</div>
                </div>
                <div class="p-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                  <div id="qa-m-f" class="text-sm font-bold tabular-nums">${calc.fat}</div>
                  <div class="text-[var(--muted-foreground)]">${tr('fat')}</div>
                </div>
                <div class="p-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                  <div id="qa-m-c" class="text-sm font-bold tabular-nums">${calc.carbs}</div>
                  <div class="text-[var(--muted-foreground)]">${tr('carb')}</div>
                </div>
                <div class="p-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
                  <div id="qa-m-fib" class="text-sm font-bold tabular-nums">${calc.fiber}</div>
                  <div class="text-[var(--muted-foreground)]">${tr('fiber')}</div>
                </div>
              </div>
            </div>
          ` : `
            <!-- Food Search Results List -->
            <div class="${isWidgetPage ? 'flex-1 min-h-0' : 'max-h-52'} overflow-y-auto space-y-1 pr-0.5">
              ${ui.foodApiResults.length > 0 ? `
                <div class="text-xs font-semibold text-[var(--muted-foreground)] px-1 pt-1">🌐 ${tr('apiFound')}</div>
                ${ui.foodApiResults.map((f, idx) => `
                  <button data-action="pick-api-food" data-idx="${idx}" class="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[#10b981] flex items-center justify-between gap-2 text-left cursor-pointer">
                    <span class="font-medium truncate">${esc(f.uk)}</span>
                    <span class="text-[var(--muted-foreground)] tabular-nums shrink-0">${f.kcal} ${tr('kcal')}</span>
                  </button>
                `).join('')}
              ` : ''}
              <div class="text-xs font-semibold text-[var(--muted-foreground)] px-1 pt-1">${tr('localDbLabel')}</div>
              ${localMatches.map(f => `
                <button data-action="pick-local-food" data-id="${f.id}" class="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[#10b981] flex items-center justify-between gap-2 text-left cursor-pointer">
                  <div class="min-w-0">
                    <div class="font-medium truncate">${esc(store.state.lang === 'uk' ? f.uk : f.en)}</div>
                    <div class="text-[var(--muted-foreground)] tabular-nums">${tr('prot')} ${f.p} · ${tr('fat')} ${f.f} · ${tr('carb')} ${f.c} / 100г</div>
                  </div>
                  <span class="font-semibold tabular-nums shrink-0">${f.kcal} ${tr('kcal')}</span>
                </button>
              `).join('')}
            </div>
          `}
        </div>
      `;
    }
  } else if (cat === 'water') {
    const dr = DRINK_TYPES.find(d => d.id === ui.waterDrink) || DRINK_TYPES[0];
    const eff = Math.round(ui.waterMl * (rank >= 3 ? dr.factor : 1));
    const caf = Math.round((ui.waterMl / 100) * dr.cafPer100);
    const dk = Math.round((ui.waterMl / 100) * dr.kcalPer100);

    bodyHtml = `
      <div class="${rootCls}">
        <div>
          <div class="text-[var(--muted-foreground)] mb-1.5">${tr('waterPresets')}</div>
          <div class="grid grid-cols-4 gap-2">
            ${[200, 250, 350, 500].map(v => `
              <button data-action="qa-water-ml" data-ml="${v}" class="py-2 rounded-xl border font-bold tabular-nums cursor-pointer ${ui.waterMl == v ? 'bg-[#0ea5e9]/15 border-[#0ea5e9]' : 'bg-[var(--background)] border-[var(--border)]'}">${v} ${tr('ml')}</button>
            `).join('')}
          </div>
        </div>
        <label class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
          <span class="text-[var(--muted-foreground)]">${store.state.lang === 'uk' ? 'Точний обʼєм (мл)' : 'Exact volume (ml)'}</span>
          <input id="qa-water-custom" type="number" min="20" max="3000" step="10" value="${ui.waterMl}" class="w-24 text-right font-bold text-sm bg-transparent tabular-nums focus:outline-none" />
        </label>
        ${rank >= 3 ? `
          <div>
            <div class="text-[var(--muted-foreground)] mb-1.5">${tr('drinkType')}</div>
            <div class="flex flex-wrap gap-1.5">
              ${DRINK_TYPES.map(d => `
                <button data-action="qa-drink-type" data-drink="${d.id}" class="px-2.5 py-1.5 rounded-xl border cursor-pointer ${ui.waterDrink === d.id ? 'bg-[#0ea5e9]/15 border-[#0ea5e9] font-semibold' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">
                  ${store.state.lang === 'uk' ? d.uk : d.en} (${Math.round(d.factor * 100)}%)
                </button>
              `).join('')}
            </div>
          </div>
          <div id="qa-water-preview" class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
            <span>💧 ${tr('effectiveHydration')}: <strong>${eff} ${tr('ml')}</strong></span>
            ${caf > 0 ? `<span>☕ <strong>${caf} ${tr('mgCaf')}</strong></span>` : ''}
          </div>
          ${dk >= 10 ? `
            <label class="flex items-center gap-2 cursor-pointer">
              <input id="qa-water-log-kcal" type="checkbox" ${ui.waterLogKcal ? 'checked' : ''} class="accent-[var(--primary)]" />
              <span>${tr('addDrinkKcal')} (+${dk} ${tr('kcal')})</span>
            </label>
          ` : ''}
        ` : ''}
      </div>
    `;
  } else if (cat === 'diuresis') {
    const daySt = getDayStats(ui.selectedDate);
    const editOldMl = ui.editingId ? (store.state.entries.find(x => x.id === ui.editingId)?.ml || 0) : 0;
    const projOut = daySt.diuresisTotal - editOldMl + (Number(ui.diuresisMl) || 0);
    const projBal = daySt.waterRaw - projOut;
    bodyHtml = `
      <div class="${rootCls}">
        <div>
          <div class="text-[var(--muted-foreground)] mb-1.5">${tr('diuresisPresets')}</div>
          <div class="grid grid-cols-4 gap-2">
            ${[150, 250, 350, 500].map(v => `
              <button data-action="qa-diuresis-ml" data-ml="${v}" class="${isWidgetPage ? 'py-1.5' : 'py-2'} rounded-xl border font-bold tabular-nums cursor-pointer ${ui.diuresisMl == v ? 'bg-[#6366f1]/15 border-[#6366f1]' : 'bg-[var(--background)] border-[var(--border)]'}">${v} ${tr('ml')}</button>
            `).join('')}
          </div>
        </div>
        <label class="flex items-center justify-between gap-2 ${isWidgetPage ? 'p-2' : 'p-2.5'} rounded-xl bg-[var(--background)] border border-[var(--border)]">
          <span class="text-[var(--muted-foreground)]">${tr('diuresisVol')}</span>
          <input id="qa-diuresis-custom" type="number" min="10" max="2000" step="10" value="${ui.diuresisMl}" class="w-24 text-right font-bold text-sm bg-transparent tabular-nums focus:outline-none" />
        </label>
        <div>
          <div class="text-[var(--muted-foreground)] mb-1">${tr('diuresisColor')}</div>
          <div class="flex flex-wrap gap-1.5">
            ${DIURESIS_COLORS.map(c => `
              <button data-action="qa-diuresis-color" data-color="${c.id}" class="inline-flex items-center gap-1.5 px-2.5 ${isWidgetPage ? 'py-1' : 'py-1.5'} rounded-xl border cursor-pointer ${ui.diuresisColor === c.id ? 'bg-[#6366f1]/15 border-[#6366f1] font-semibold' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">
                <span class="w-2.5 h-2.5 rounded-full border border-black/15" style="background:${c.swatch}"></span>
                <span>${store.state.lang === 'uk' ? c.uk : c.en}</span>
              </button>
            `).join('')}
          </div>
        </div>
        <div>
          <div class="text-[var(--muted-foreground)] mb-1">${tr('diuresisTags')}</div>
          <div class="flex flex-wrap gap-1.5">
            ${DIURESIS_TAGS.map(tg => {
              const on = ui.diuresisTags.includes(tg.id);
              return `<button data-action="qa-diuresis-tag" data-tag="${tg.id}" class="px-2.5 py-1 rounded-full border cursor-pointer ${on ? 'bg-[#6366f1]/15 border-[#6366f1] font-semibold' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${store.state.lang === 'uk' ? tg.uk : tg.en}</button>`;
            }).join('')}
          </div>
        </div>
        <div id="qa-diuresis-preview" class="${isWidgetPage ? 'p-2' : 'p-2.5'} rounded-xl bg-[var(--background)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-1.5">
          <span>💧 ${tr('cat_water')}: <strong>${daySt.waterRaw} ${tr('ml')}</strong> · 🟣 ${tr('cat_diuresis')}: <strong>${projOut} ${tr('ml')}</strong></span>
          <span>${tr('eodFluidBalance')}: <strong>${projBal > 0 ? '+' : ''}${projBal} ${tr('ml')}</strong></span>
        </div>
      </div>
    `;
  } else if (cat === 'temp') {
    const tc = classifyTemp(ui.tempC);
    bodyHtml = `
      <div class="${rootCls}">
        <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-1.5">
            <button data-action="qa-temp-step" data-delta="-0.5" class="px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] font-bold cursor-pointer">-0.5</button>
            <button data-action="qa-temp-step" data-delta="-0.1" class="px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] font-bold cursor-pointer">-0.1</button>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold tabular-nums">${Number(ui.tempC).toFixed(1)}°C</div>
            <span class="px-2 py-0.5 rounded-full text-xs font-medium" style="background:${tc.color}22;color:${tc.color}">${tr('tempStates')[tc.key]}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <button data-action="qa-temp-step" data-delta="0.1" class="px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] font-bold cursor-pointer">+0.1</button>
            <button data-action="qa-temp-step" data-delta="0.5" class="px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] font-bold cursor-pointer">+0.5</button>
          </div>
        </div>

        ${rank >= 4 ? `
          <div>
            <div class="text-[var(--muted-foreground)] mb-1.5">${tr('tempMethod')}</div>
            <div class="flex flex-wrap gap-1.5">
              ${TEMP_METHODS.map(m => `
                <button data-action="qa-temp-method" data-method="${m.id}" class="px-2.5 py-1 rounded-full border cursor-pointer ${ui.tempMethod === m.id ? 'bg-[#eab308]/20 border-[#eab308] font-semibold' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${store.state.lang === 'uk' ? m.uk : m.en}</button>
              `).join('')}
            </div>
          </div>
          <div>
            <div class="text-[var(--muted-foreground)] mb-1.5">${tr('symptoms')}</div>
            <div class="flex flex-wrap gap-1.5">
              ${TEMP_SYMPTOMS.map(s => {
                const on = ui.tempSymptoms.includes(s.id);
                return `<button data-action="qa-temp-sym" data-sym="${s.id}" class="px-2.5 py-1 rounded-full border cursor-pointer ${on ? 'bg-[#eab308]/20 border-[#eab308] font-semibold' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${store.state.lang === 'uk' ? s.uk : s.en}</button>`;
              }).join('')}
            </div>
          </div>
          <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2 shrink-0">
            <label class="flex items-center gap-2 font-semibold cursor-pointer">
              <input id="qa-temp-med" type="checkbox" ${ui.tempMedTaken ? 'checked' : ''} class="accent-[#ef4444]" />
              <span>💊 ${tr('tookAntipyretic')}</span>
            </label>
            ${ui.tempMedTaken ? `
              <div class="flex flex-wrap gap-1.5">
                ${ANTIPYRETICS.map(a => `
                  <button data-action="qa-temp-drug-preset" data-name="${store.state.lang === 'uk' ? a.nameUk : a.nameEn}" data-dose="${a.dose}" class="px-2 py-1 rounded-lg bg-[var(--card)] border border-[var(--border)] hover:border-[#ef4444] cursor-pointer">${store.state.lang === 'uk' ? a.nameUk : a.nameEn} ${a.dose}</button>
                `).join('')}
              </div>
              <div class="grid grid-cols-2 gap-2">
                <input id="qa-med-name" type="text" value="${esc(ui.tempMedName)}" placeholder="${tr('drugName')}" class="px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-xs" />
                <input id="qa-med-dose" type="text" value="${esc(ui.tempMedDose)}" placeholder="${tr('drugDose')}" class="px-2.5 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-xs" />
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>
    `;
  } else if (cat === 'bp') {
    const cls = classifyBP(ui.bpSys, ui.bpDia);
    bodyHtml = `
      <div class="${rootCls}">
        <div class="grid grid-cols-3 gap-2">
          <label class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-center">
            <div class="text-[var(--muted-foreground)]">SYS</div>
            <input id="qa-bp-sys" type="number" min="60" max="260" value="${ui.bpSys}" class="w-full text-center text-xl font-bold bg-transparent tabular-nums mt-0.5 focus:outline-none" />
          </label>
          <label class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-center">
            <div class="text-[var(--muted-foreground)]">DIA</div>
            <input id="qa-bp-dia" type="number" min="40" max="160" value="${ui.bpDia}" class="w-full text-center text-xl font-bold bg-transparent tabular-nums mt-0.5 focus:outline-none" />
          </label>
          <label class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-center">
            <div class="text-[var(--muted-foreground)]">BPM ♥</div>
            <input id="qa-bp-pulse" type="number" min="30" max="220" value="${ui.bpPulse}" class="w-full text-center text-xl font-bold bg-transparent tabular-nums mt-0.5 focus:outline-none" />
          </label>
        </div>
        <div id="qa-bp-zone" class="flex items-center justify-between px-3 py-2 rounded-xl" style="background:${cls.color}1c">
          <span class="font-medium">WHO / ESC:</span>
          <span class="font-bold" style="color:${cls.color}">${tr('bpZones')[cls.key]}</span>
        </div>
        ${rank >= 4 ? `
          <div>
            <div class="text-[var(--muted-foreground)] mb-1.5">${tr('bpContext')}</div>
            <div class="flex flex-wrap gap-1.5">
              ${BP_CONTEXTS.map(b => {
                const on = ui.bpContext.includes(b.id);
                return `<button data-action="qa-bp-ctx" data-ctx="${b.id}" class="px-2.5 py-1 rounded-full border cursor-pointer ${on ? 'bg-[#ef4444]/15 border-[#ef4444] font-semibold' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${store.state.lang === 'uk' ? b.uk : b.en}</button>`;
              }).join('')}
            </div>
          </div>
          <label class="flex items-center gap-2 font-medium cursor-pointer">
            <input id="qa-bp-med" type="checkbox" ${ui.bpMedTaken ? 'checked' : ''} class="accent-[#ef4444]" />
            <span>💊 ${tr('tookBpMed')}</span>
          </label>
        ` : ''}
      </div>
    `;
  } else if (cat === 'spo2') {
    const cls = classifySpo2(ui.spo2Val);
    bodyHtml = `
      <div class="${rootCls}">
        <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
          <button data-action="qa-spo2-step" data-delta="-1" class="w-11 h-11 rounded-xl bg-[var(--card)] border border-[var(--border)] text-base font-extrabold cursor-pointer">−1</button>
          <label class="text-center flex-1">
            <div class="text-[var(--muted-foreground)]">${tr('spo2Label')}</div>
            <div class="inline-flex items-baseline justify-center gap-0.5 mt-0.5">
              <input id="qa-spo2-val" type="number" min="50" max="100" value="${ui.spo2Val}" class="w-16 text-center text-2xl font-bold bg-transparent tabular-nums focus:outline-none" />
              <span class="text-sm font-bold text-[var(--muted-foreground)]">%</span>
            </div>
          </label>
          <button data-action="qa-spo2-step" data-delta="1" class="w-11 h-11 rounded-xl bg-[var(--card)] border border-[var(--border)] text-base font-extrabold cursor-pointer">+1</button>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          ${[99, 98, 97, 96, 94].map(v => `
            <button data-action="qa-spo2-preset" data-val="${v}" class="px-3 py-1.5 rounded-full border font-semibold tabular-nums cursor-pointer ${Number(ui.spo2Val) === v ? 'bg-[#06b6d4]/20 border-[#06b6d4] text-[var(--foreground)]' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${v}%</button>
          `).join('')}
          <label class="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--background)] border border-[var(--border)]">
            <span class="text-[var(--muted-foreground)]">♥</span>
            <input id="qa-spo2-pulse" type="number" min="30" max="220" value="${ui.spo2Pulse}" class="w-11 text-center font-bold bg-transparent tabular-nums focus:outline-none" />
            <span class="text-[var(--muted-foreground)]">${tr('bpm')}</span>
          </label>
        </div>
        <div id="qa-spo2-zone" class="flex items-center justify-between px-3 py-2 rounded-xl" style="background:${cls.color}1c">
          <span class="font-medium">SpO₂:</span>
          <span class="font-bold" style="color:${cls.color}">${tr('spo2Zones')[cls.key]}</span>
        </div>
        <div>
          <div class="text-[var(--muted-foreground)] mb-1.5">${tr('spo2Context')}</div>
          <div class="flex flex-wrap gap-1.5">
            ${SPO2_CONTEXTS.map(b => {
              const on = ui.spo2Context.includes(b.id);
              return `<button data-action="qa-spo2-ctx" data-ctx="${b.id}" class="px-2.5 py-1 rounded-full border cursor-pointer ${on ? 'bg-[#06b6d4]/15 border-[#06b6d4] font-semibold' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${store.state.lang === 'uk' ? b.uk : b.en}</button>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  } else if (cat === 'stool') {
    const cls = classifyBristol(ui.stoolBristol);
    const daySt = getDayStats(ui.selectedDate);
    const uk = store.state.lang === 'uk';
    bodyHtml = `
      <div class="${rootCls}">
        <div class="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] shrink-0">
          <span class="text-[var(--muted-foreground)]">${uk ? 'Сьогодні вже:' : 'Logged today:'}</span>
          <strong class="tabular-nums">${daySt.stoolCount} ${uk ? 'раз(и)' : 'times'}</strong>
        </div>
        <div id="qa-stool-zone" class="px-3 py-2 rounded-xl space-y-0.5 shrink-0" style="background:${cls.color}1c">
          <div class="flex items-center justify-between gap-2">
            <span class="font-bold" style="color:${cls.color}">${uk ? `Бристоль Тип ${cls.type}` : `Bristol Type ${cls.type}`} · ${uk ? cls.zoneUk : cls.zoneEn}</span>
            <span class="font-mono text-[11px] opacity-80">${cls.icon}</span>
          </div>
          ${isWidgetPage ? `<div class="text-[11px] text-[var(--muted-foreground)]">${uk ? cls.uk : cls.en}</div>` : ''}
        </div>
        <div class="shrink-0">
          <div class="text-[var(--muted-foreground)] mb-1.5">${tr('bristolTitle')}</div>
          ${isWidgetPage ? `
            <div class="grid grid-cols-7 gap-1">
              ${BRISTOL_TYPES.map(b => {
              const on = Number(ui.stoolBristol) === b.type;
              return `<button data-action="qa-stool-bristol" data-type="${b.type}" aria-label="${uk ? `Тип ${b.type}: ${b.uk}` : `Type ${b.type}: ${b.en}`}" class="py-1.5 px-0.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition"
                style="${on ? `background:${b.color}24;border-color:${b.color};color:var(--foreground);box-shadow:0 0 0 1px ${b.color}` : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">
                  <span class="w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-extrabold shrink-0" style="background:${b.color};color:#fff">${b.type}</span>
                  <span class="font-mono text-[9px] leading-none opacity-80 whitespace-nowrap">${b.icon}</span>
                </button>`;
              }).join('')}
            </div>
          ` : `
            <div class="grid grid-cols-1 gap-1.5">
              ${BRISTOL_TYPES.map(b => {
                const on = Number(ui.stoolBristol) === b.type;
                return `<button data-action="qa-stool-bristol" data-type="${b.type}" class="w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition"
                  style="${on ? `background:${b.color}20;border-color:${b.color};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">
                  <span class="flex items-center gap-2 min-w-0">
                    <span class="w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-extrabold shrink-0" style="background:${b.color};color:#fff">${b.type}</span>
                    <span class="truncate ${on ? 'font-bold text-[var(--foreground)]' : ''}">${uk ? b.uk : b.en}</span>
                  </span>
                  <span class="font-mono text-[10px] shrink-0 opacity-75">${b.icon}</span>
                </button>`;
              }).join('')}
            </div>
          `}
        </div>
        <div>
          <div class="text-[var(--muted-foreground)] mb-1.5">${tr('stoolAmountLabel')}</div>
          <div class="grid grid-cols-3 gap-1.5">
            ${STOOL_AMOUNTS.map(a => {
              const on = ui.stoolAmount === a.id;
              return `<button data-action="qa-stool-amount" data-amt="${a.id}" class="py-2 rounded-xl border font-semibold cursor-pointer transition ${on ? 'bg-[#b45309]/18 border-[#b45309] text-[var(--foreground)]' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${uk ? a.uk : a.en}</button>`;
            }).join('')}
          </div>
        </div>
        <div>
          <div class="text-[var(--muted-foreground)] mb-1.5">${tr('stoolTagsLabel')}</div>
          <div class="flex flex-wrap gap-1.5">
            ${STOOL_TAGS.map(tg => {
              const on = ui.stoolTags.includes(tg.id);
              return `<button data-action="qa-stool-tag" data-tag="${tg.id}" class="px-2.5 py-1 rounded-full border cursor-pointer ${on ? 'bg-[#b45309]/15 border-[#b45309] font-semibold' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${uk ? tg.uk : tg.en}</button>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  } else if (cat === 'weight') {
    const uk = store.state.lang === 'uk';
    const prevW = getPrevWeightEntry(ui.selectedDate, ui.qaTime, ui.editingId);
    const curW = Math.round(clampNum(ui.weightKg, WEIGHT_MIN_KG, WEIGHT_MAX_KG, 70) * 10) / 10;
    const dW = prevW ? Math.round((curW - Number(prevW.weightKg)) * 10) / 10 : null;
    const dCol = dW === null ? 'var(--muted-foreground)' : (dW <= 0 ? '#14b8a6' : '#f59e0b');
    bodyHtml = `
      <div class="${rootCls}">
        <div class="flex items-center justify-between gap-1.5 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
          <button data-action="qa-weight-step" data-delta="-0.5" class="px-2.5 h-11 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs font-extrabold cursor-pointer tabular-nums">−0.5</button>
          <button data-action="qa-weight-step" data-delta="-0.1" class="px-2.5 h-11 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs font-extrabold cursor-pointer tabular-nums">−0.1</button>
          <label class="text-center flex-1 min-w-0">
            <div class="text-[var(--muted-foreground)]">${tr('weightLabel')}</div>
            <div class="inline-flex items-baseline justify-center gap-0.5 mt-0.5">
              <input id="qa-weight-kg" type="number" step="0.1" min="${WEIGHT_MIN_KG}" max="${WEIGHT_MAX_KG}" value="${curW.toFixed(1)}" class="w-24 text-center text-2xl font-bold bg-transparent tabular-nums focus:outline-none" />
              <span class="text-xs font-bold text-[var(--muted-foreground)]">${tr('kgUnit')}</span>
            </div>
          </label>
          <button data-action="qa-weight-step" data-delta="0.1" class="px-2.5 h-11 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs font-extrabold cursor-pointer tabular-nums">+0.1</button>
          <button data-action="qa-weight-step" data-delta="0.5" class="px-2.5 h-11 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs font-extrabold cursor-pointer tabular-nums">+0.5</button>
        </div>
        <div id="qa-weight-delta" class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl" style="background:rgba(20,184,166,0.12)">
          ${prevW ? `
            <span class="text-[var(--muted-foreground)]">${uk ? 'Попередній:' : 'Previous:'} <strong class="text-[var(--foreground)] tabular-nums">${Number(prevW.weightKg).toFixed(1)} ${tr('kgUnit')}</strong></span>
            <span class="font-bold tabular-nums" style="color:${dCol}">Δ ${dW > 0 ? '+' : ''}${dW.toFixed(1)} ${tr('kgUnit')}</span>
          ` : `
            <span class="text-[var(--muted-foreground)]">${uk ? 'У профілі:' : 'Profile:'} <strong class="text-[var(--foreground)] tabular-nums">${Number(store.state.profile.weightKg || 70).toFixed(1)} ${tr('kgUnit')}</strong></span>
            <span class="font-semibold" style="color:#14b8a6">${uk ? 'Перший запис' : 'First entry'}</span>
          `}
        </div>
        <div>
          <div class="text-[var(--muted-foreground)] mb-1.5">${tr('weightContext')}</div>
          <div class="flex flex-wrap gap-1.5">
            ${WEIGHT_CONTEXTS.map(b => {
              const on = ui.weightContext.includes(b.id);
              return `<button data-action="qa-weight-ctx" data-ctx="${b.id}" class="px-2.5 py-1 rounded-full border cursor-pointer ${on ? 'bg-[#14b8a6]/15 border-[#14b8a6] font-semibold' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${uk ? b.uk : b.en}</button>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  } else if (cat === 'mood') {
    const mLabel = moodFromCoords(ui.moodEnergy, ui.moodPleasant, store.state.lang);
    const mColor = moodColorFromCoords(ui.moodEnergy, ui.moodPleasant);
    const px = ((ui.moodPleasant - 1) / 9) * 100;
    const py = (1 - (ui.moodEnergy - 1) / 9) * 100;
    bodyHtml = `
      <div class="${rootCls}">
        ${rank >= 4 ? `
          <div class="${isWidgetPage ? 'flex-1 min-h-0 flex flex-col' : ''}">
            <div class="flex items-center justify-between mb-1.5 shrink-0">
              <span class="text-[var(--muted-foreground)]">${tr('moodMatrixHint')}</span>
              <span class="px-2 py-0.5 rounded-full font-semibold" style="background:${mColor}24;color:${mColor}">${esc(mLabel)}</span>
            </div>
            <div id="mood-2d-grid" class="relative w-full ${isWidgetPage ? 'flex-1 min-h-[110px] max-h-[260px]' : 'h-44'} rounded-2xl border border-[var(--border)] overflow-hidden cursor-crosshair select-none"
              style="background:radial-gradient(circle at 85% 15%, rgba(16,185,129,0.22), transparent 55%), radial-gradient(circle at 85% 85%, rgba(14,165,233,0.20), transparent 55%), radial-gradient(circle at 15% 15%, rgba(239,68,68,0.22), transparent 55%), radial-gradient(circle at 15% 85%, rgba(236,72,153,0.18), transparent 55%), var(--background)">
              <div class="absolute inset-x-0 top-1/2 border-t border-dashed border-[var(--border)]"></div>
              <div class="absolute inset-y-0 left-1/2 border-l border-dashed border-[var(--border)]"></div>
              <span class="absolute top-1.5 left-1/2 -translate-x-1/2 text-xs text-[var(--muted-foreground)] pointer-events-none">${tr('moodHighE')}</span>
              <span class="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-xs text-[var(--muted-foreground)] pointer-events-none">${tr('moodLowE')}</span>
              <span class="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)] pointer-events-none">${tr('moodUnpl')}</span>
              <span class="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)] pointer-events-none">${tr('moodPl')}</span>
              <div class="absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-2 border-white shadow-md pointer-events-none transition-all duration-75" style="left:${px}%;top:${py}%;background:${mColor}"></div>
            </div>
          </div>
        ` : `
          <div class="grid grid-cols-5 gap-1.5">
            ${[
              { e:2, p:2, em:'😞' }, { e:4, p:4, em:'😕' }, { e:5, p:6, em:'😐' }, { e:6, p:8, em:'🙂' }, { e:9, p:9, em:'😄' }
            ].map(m => `
              <button data-action="qa-mood-simple" data-e="${m.e}" data-p="${m.p}" class="py-3 rounded-xl border text-xl cursor-pointer ${Math.round(ui.moodPleasant) === m.p ? 'border-[#ec4899] bg-[#ec4899]/15' : 'bg-[var(--background)] border-[var(--border)]'}">${m.em}</button>
            `).join('')}
          </div>
        `}
        <div>
          <div class="text-[var(--muted-foreground)] mb-1.5">${tr('moodTriggers')}</div>
          <div class="flex flex-wrap gap-1.5">
            ${MOOD_TRIGGERS.map(tg => {
              const on = ui.moodTriggers.includes(tg.id);
              return `<button data-action="qa-mood-trig" data-trig="${tg.id}" class="px-2.5 py-1 rounded-full border cursor-pointer ${on ? 'bg-[#ec4899]/15 border-[#ec4899] font-semibold' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${store.state.lang === 'uk' ? tg.uk : tg.en}</button>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  return bodyHtml;
}

export function renderQuickAddModal() {
  const rank = versionRank(store.state.activeVersion);
  const cat = ui.qaCat;
  const isEdit = Boolean(ui.editingId);

  return `
    <div class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" data-action="close-modal-bg">
      <div class="w-full sm:max-w-lg bg-[var(--card)] border border-[var(--border)] rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col animate-sheet">
        <!-- Sheet Header -->
        <div class="px-4 pt-4 pb-3 border-b border-[var(--border)] flex items-center justify-between">
          <h3 class="text-sm font-bold">${isEdit ? tr('editEntry') : (rank === 1 ? tr('addEntry') : tr('quickAdd'))}</h3>
          <div class="flex items-center gap-2 text-xs">
            <input id="qa-time" type="time" value="${esc(ui.qaTime)}" class="px-2 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] tabular-nums" />
            <button data-action="close-modal" class="p-1.5 rounded-lg hover:bg-[var(--background)] cursor-pointer">${ICO.close}</button>
          </div>
        </div>

        <!-- Category Tabs -->
        <div class="px-4 pt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          ${getActiveCategories().map(c => `
            <button data-action="qa-cat" data-cat="${c.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap cursor-pointer transition"
              style="${cat === c.id ? `background:${c.bgSoft};border-color:${c.color};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">
              <span class="w-2 h-2 rounded-full" style="background:${c.color}"></span>
              <span>${tr('cat_' + c.id)}</span>
            </button>
          `).join('')}
        </div>

        <!-- Dynamic Category Form -->
        <div class="p-4 overflow-y-auto space-y-3">
          ${renderQuickAddFormBody(cat)}
          <label class="block space-y-1 text-xs pt-1">
            <span class="text-[var(--muted-foreground)]">${tr('noteLabel')}</span>
            <input id="qa-note" type="text" value="${esc(ui.qaNote)}" placeholder="${tr('notePh')}" class="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs" />
          </label>
        </div>

        <!-- Footer Actions -->
        <div class="px-4 py-3 border-t border-[var(--border)] flex items-center justify-end gap-2">
          <button data-action="close-modal" class="px-4 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-medium cursor-pointer">${tr('cancel')}</button>
          <button data-action="save-qa" class="px-5 py-2 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-semibold hover:opacity-90 cursor-pointer">${tr('save')}</button>
        </div>
      </div>
    </div>
  `;
}

export function renderWidgetScreenInner() {
  const cat = ui.widgetCat || ui.qaCat || 'food';
  const c = CAT_MAP[cat] || CAT_MAP.food;
  const rank = versionRank(store.state.activeVersion);
  const isEdit = Boolean(ui.editingId);
  const st = getDayStats(ui.selectedDate);
  const catEntries = st.byCat[cat] || [];
  const uk = store.state.lang === 'uk';

  return `
    <!-- Dedicated Widget Page Header (Centered Title) -->
    <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 shrink-0">
      <button data-action="close-widget-screen" aria-label="${uk ? 'Назад' : 'Back'}" class="justify-self-start w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0">${ICO.chevL}</button>
      <div class="justify-self-center flex items-center justify-center gap-2 min-w-0">
        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${c.color}" aria-hidden="true"></span>
        <h2 class="text-lg sm:text-xl font-extrabold tracking-tight truncate">${tr('cat_' + cat)}</h2>
      </div>
      <input id="qa-time" type="time" value="${esc(ui.qaTime)}" class="justify-self-end px-2.5 py-1.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs tabular-nums shrink-0" />
    </div>

    <!-- Widget-Specific Single-Screen Form -->
    <section class="ws-card ed-card bg-[var(--card)] border border-[var(--border)] flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
      <div class="flex-1 min-h-0 flex flex-col overflow-y-auto no-scrollbar">
        ${renderQuickAddFormBody(cat, true)}
      </div>
      <div class="shrink-0 flex flex-col gap-2 pt-2 border-t border-[var(--border)]/60">
        <label class="block space-y-1 text-xs">
          <span class="text-[var(--muted-foreground)]">${tr('noteLabel')}</span>
          <input id="qa-note" type="text" value="${esc(ui.qaNote)}" placeholder="${tr('notePh')}" class="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs" />
        </label>
        <div class="flex items-center gap-2">
          ${isEdit ? `<button data-action="cancel-widget-edit" class="min-h-[42px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] text-xs font-semibold cursor-pointer">${tr('cancel')}</button>` : ''}
          <button data-action="save-qa" class="flex-1 min-h-[42px] px-5 py-2 rounded-full text-xs font-bold hover:opacity-90 cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">${tr('save')}</button>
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
  const cat = ui.qaCat || 'food';
  const isEdit = Boolean(ui.editingId);
  const uk = store.state.lang === 'uk';

  return `
    <!-- Dedicated Add Entry Page Header (Centered Title) -->
    <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 shrink-0">
      <button data-action="close-add-screen" aria-label="${uk ? 'Назад' : 'Back'}" class="justify-self-start w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0">${ICO.chevL}</button>
      <h2 class="justify-self-center text-lg sm:text-xl font-extrabold tracking-tight truncate">${isEdit ? tr('editEntry') : (rank === 1 ? tr('addEntry') : tr('quickAdd'))}</h2>
      <input id="qa-time" type="time" value="${esc(ui.qaTime)}" class="justify-self-end px-2.5 py-1.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs tabular-nums shrink-0" />
    </div>

    <!-- All-Categories Horizontal Pill Switcher -->
    <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 py-0.5">
      ${getActiveCategories().map(c => `
        <button data-action="qa-cat" data-cat="${c.id}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold whitespace-nowrap cursor-pointer transition shrink-0"
          style="${cat === c.id ? `background:${c.bgSoft};border-color:${c.color};color:var(--foreground)` : 'background:var(--card);border-color:var(--border);color:var(--muted-foreground)'}">
          <span class="w-2 h-2 rounded-full" style="background:${c.color}"></span>
          <span>${tr('cat_' + c.id)}</span>
        </button>
      `).join('')}
    </div>

    <!-- Single-Screen Proportional Form Card -->
    <section class="ws-card ed-card bg-[var(--card)] border border-[var(--border)] flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
      <div class="flex-1 min-h-0 flex flex-col overflow-y-auto no-scrollbar">
        ${renderQuickAddFormBody(cat, true)}
      </div>
      <div class="shrink-0 flex flex-col gap-2 pt-2 border-t border-[var(--border)]/60">
        <label class="block space-y-1 text-xs">
          <span class="text-[var(--muted-foreground)]">${tr('noteLabel')}</span>
          <input id="qa-note" type="text" value="${esc(ui.qaNote)}" placeholder="${tr('notePh')}" class="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs" />
        </label>
        <div class="flex items-center gap-2">
          ${isEdit ? `<button data-action="close-add-screen" class="min-h-[42px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] text-xs font-semibold cursor-pointer">${tr('cancel')}</button>` : ''}
          <button data-action="save-qa" class="flex-1 min-h-[42px] px-5 py-2 rounded-full text-xs font-bold hover:opacity-90 cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">${tr('save')}</button>
        </div>
      </div>
    </section>
  `;
}

export function renderAddScreen() {
  return `<div id="add-screen-root" class="flex-1 min-h-0 flex flex-col gap-2 animate-fade w-full md:max-w-xl md:mx-auto">${renderAddScreenInner()}</div>`;
}
