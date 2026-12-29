// Analytics & correlation insights tab
import { CAT_MAP } from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { addDays, daysDiff, todayStr, parseDate } from '../core/clinical.js';
import { store, ui, versionRank, getActiveCategories } from '../core/state.js';
import { getVisibleEntries, getDayStats, getMetricSeries, computeInsights } from '../core/analytics.js';
import { renderDualMetricChart } from '../components/charts.js';

const PILL_ORDER = ['diuresis', 'water', 'food', 'temp', 'bp', 'spo2', 'stool', 'weight', 'mood'];

export function renderAnalyticsTab() {
  const rank = versionRank(store.state.activeVersion);
  const allowedCatIds = new Set(
    getActiveCategories()
      .filter(c => !ui.guestShare || ui.guestShare.categories.includes(c.id))
      .map(c => c.id)
  );
  const orderedCats = PILL_ORDER
    .filter(id => allowedCatIds.has(id) && CAT_MAP[id])
    .map(id => CAT_MAP[id]);

  const METRICS = [
    { id: 'water',      cat: 'water',    color: '#0ea5e9', unit: 'ml',   uk: 'Випито рідини (мл)', en: 'Fluid Intake (ml)' },
    ...(rank >= 5 ? [
      { id: 'diuresis', cat: 'diuresis', color: '#a8a4d8', unit: 'ml',   uk: 'Діурез (мл)',        en: 'Diuresis (ml)' },
      { id: 'balance',  cat: 'diuresis', color: '#c5d882', unit: 'ml',   uk: 'Водний баланс (мл)', en: 'Fluid Balance (ml)' }
    ] : []),
    { id: 'caffeine',   cat: 'water',    color: '#0284c7', unit: 'mg',   uk: 'Кофеїн (мг)',        en: 'Caffeine (mg)' },
    { id: 'kcal',       cat: 'food',     color: '#c5d882', unit: 'kcal', uk: 'Калорії (ккал)',     en: 'Calories (kcal)' },
    { id: 'temp',       cat: 'temp',     color: '#eab308', unit: '°C',   uk: 'Середня темп. (°C)', en: 'Avg Temp (°C)' },
    { id: 'bpSys',      cat: 'bp',       color: '#ef4444', unit: 'mmHg', uk: 'Тиск SYS (мм)',      en: 'BP Systolic' },
    { id: 'bpDia',      cat: 'bp',       color: '#f87171', unit: 'mmHg', uk: 'Тиск DIA (мм)',      en: 'BP Diastolic' },
    { id: 'spo2',       cat: 'spo2',     color: '#06b6d4', unit: '%',    uk: 'Сатурація SpO₂ (%)', en: 'SpO₂ (%)' },
    { id: 'stoolCount', cat: 'stool',    color: '#b45309', unit: '×',    uk: 'Стілець (к-сть)',    en: 'Stool (count)' },
    { id: 'bristol',    cat: 'stool',    color: '#d97706', unit: '',     uk: 'Бристольська шкала (1–7)', en: 'Bristol Scale (1–7)' },
    { id: 'weight',     cat: 'weight',   color: '#14b8a6', unit: 'kg',   uk: 'Вага (кг)',          en: 'Weight (kg)' },
    { id: 'mood',       cat: 'mood',     color: '#a8a4d8', unit: '/10',  uk: 'Настрій (1–10)',     en: 'Mood (1–10)' }
  ].filter(m => allowedCatIds.has(m.cat));

  const metaA = METRICS.find(m => m.id === ui.metricA) || METRICS[0];
  const metaB = METRICS.find(m => m.id === ui.metricB) || METRICS[1] || METRICS[0];
  const sA = getMetricSeries(metaA.id, ui.analyticsDays);
  const sB = getMetricSeries(metaB.id, ui.analyticsDays);
  const insights = computeInsights(ui.analyticsDays);

  // Per-category entry counts across active period (DST-safe UTC diff)
  const td = todayStr();
  const periodEntries = getVisibleEntries().filter(e => {
    const diff = daysDiff(td, e.date);
    return diff >= 0 && diff < ui.analyticsDays;
  });
  const catCounts = {};
  for (const e of periodEntries) {
    catCounts[e.category] = (catCounts[e.category] || 0) + 1;
  }

  // 7-day stacked hatched capsule bar data reflecting all active categories
  const grpNutrition = ['food', 'water'].filter(id => allowedCatIds.has(id));
  const grpWellbeing = ['diuresis', 'stool', 'weight', 'mood'].filter(id => allowedCatIds.has(id));
  const grpVitals = ['temp', 'bp', 'spo2'].filter(id => allowedCatIds.has(id));

  const capsuleDays = [];
  for (let i = 6; i >= 0; i--) {
    const ds = addDays(td, -i);
    const dt = parseDate(ds);
    const st = getDayStats(ds);
    const countGrp = (ids) => ids.filter(id => (st.byCat[id] || []).length > 0).length;
    const nNut = countGrp(grpNutrition);
    const nWell = countGrp(grpWellbeing);
    const nVit = countGrp(grpVitals);
    const catCount = nNut + nWell + nVit;
    const denom = Math.max(1, allowedCatIds.size);
    const total = catCount === 0 ? 12 : Math.max(18, Math.min(100, Math.round((catCount / denom) * 100)));
    const segSum = Math.max(1, nNut + nWell + nVit);
    const sChar = nVit > 0 ? Math.max(6, Math.round(total * (nVit / segSum))) : (catCount === 0 ? 4 : 0);
    const sLav = nWell > 0 ? Math.max(6, Math.round(total * (nWell / segSum))) : (catCount === 0 ? 4 : 0);
    const sMat = nNut > 0 ? Math.max(6, total - sChar - sLav) : (catCount === 0 ? Math.max(4, total - sChar - sLav) : 0);
    capsuleDays.push({
      ds, dayNum: dt.getDate(),
      wk: tr('weekdays')[(dt.getDay() + 6) % 7].slice(0, 2),
      isToday: ds === td,
      sChar, sLav, sMat, count: st.list.length, catCount
    });
  }

  const renderCategoryPill = (cat) => {
    const cnt = catCounts[cat.id] || 0;
    const isActiveA = metaA && metaA.cat === cat.id;
    const isActiveB = metaB && metaB.cat === cat.id;
    const ringCls = isActiveA
      ? 'ring-2 ring-[var(--foreground)] ring-offset-1 ring-offset-[var(--background)]'
      : (isActiveB ? 'ring-2 ring-[var(--focus-ring)]' : '');
    const pressedAttr = `aria-pressed="${(isActiveA || isActiveB) ? 'true' : 'false'}"`;

    if (cat.id === 'diuresis') {
      return `
        <button data-action="analytics-pick-cat" data-cat="${cat.id}" ${pressedAttr} class="min-h-[44px] rounded-full pl-3.5 pr-1.5 py-1.5 flex items-center justify-between gap-1.5 text-xs font-bold cursor-pointer transition hover:opacity-90 ${ringCls}" style="background:var(--ed-lavender);color:#1c1c1e">
          <span class="truncate">${tr('cat_' + cat.id)}</span>
          <span class="w-8 h-8 rounded-full bg-white text-[#1c1c1e] inline-flex items-center justify-center font-extrabold tabular-nums shrink-0">${cnt}</span>
        </button>`;
    }
    if (cat.id === 'food') {
      return `
        <button data-action="analytics-pick-cat" data-cat="${cat.id}" ${pressedAttr} class="min-h-[44px] rounded-full pl-3.5 pr-1.5 py-1.5 flex items-center justify-between gap-1.5 text-xs font-bold cursor-pointer transition hover:opacity-90 ${ringCls}" style="background:var(--ed-matcha);color:#1c1c1e">
          <span class="truncate">${tr('cat_' + cat.id)}</span>
          <span class="w-8 h-8 rounded-full bg-white text-[#1c1c1e] inline-flex items-center justify-center font-extrabold tabular-nums shrink-0">${cnt}</span>
        </button>`;
    }
    return `
      <button data-action="analytics-pick-cat" data-cat="${cat.id}" ${pressedAttr} class="min-h-[44px] rounded-full pl-3.5 pr-1.5 py-1.5 flex items-center justify-between gap-1.5 text-xs font-bold bg-[var(--card)] border border-[var(--border)] cursor-pointer transition hover:opacity-90 ${ringCls}">
        <span class="flex items-center gap-1.5 min-w-0">
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${cat.color}"></span>
          <span class="truncate">${tr('cat_' + cat.id)}</span>
        </span>
        <span class="w-8 h-8 rounded-full bg-[var(--background)] inline-flex items-center justify-center font-extrabold tabular-nums shrink-0">${cnt}</span>
      </button>`;
  };

  return `
    <div class="space-y-4 animate-fade">
      <h2 class="text-xl font-extrabold tracking-tight">${tr('analyticsTitle')}</h2>

      <!-- All-Categories Interactive Pill Counters -->
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
        ${orderedCats.map(renderCategoryPill).join('')}
      </div>

      <!-- Period Pill Switcher -->
      <div class="flex items-center justify-center gap-2">
        ${[7, 14, 30].map(d => `
          <button data-action="set-analytics-days" data-days="${d}" aria-pressed="${ui.analyticsDays === d ? 'true' : 'false'}" class="min-h-[40px] px-5 py-2 rounded-full text-xs font-bold cursor-pointer transition ${
            ui.analyticsDays === d ? '' : 'bg-[var(--card)] text-[var(--muted-foreground)]'
          }" style="${ui.analyticsDays === d ? 'background:var(--ed-matcha);color:#1c1c1e' : ''}">${tr('period' + d)}</button>
        `).join('')}
      </div>

      <!-- 7-Column Stacked Hatched Capsule Bar Chart (All Active Categories) -->
      <div class="pt-1 pb-2">
        <div class="grid grid-cols-7 gap-2 items-end h-56">
          ${capsuleDays.map(c => `
            <button data-action="open-day-tab" data-date="${c.ds}" aria-label="${c.ds}: ${c.count} (${c.catCount}/${allowedCatIds.size})" class="flex flex-col items-center gap-2 h-full cursor-pointer group" title="${c.ds}: ${c.count} (${c.catCount}/${allowedCatIds.size})">
              <div class="flex-1 w-full max-w-[38px] rounded-full bg-[var(--card)] p-0.5 flex flex-col justify-end overflow-hidden transition group-hover:scale-[1.03]">
                ${c.sMat > 0 ? `<div class="w-full ${c.sLav === 0 && c.sChar === 0 ? 'rounded-full' : 'rounded-t-full'} hatch-matcha" style="height:${c.sMat}%"></div>` : ''}
                ${c.sLav > 0 ? `<div class="w-full ${c.sMat === 0 && c.sChar === 0 ? 'rounded-full' : (c.sMat === 0 ? 'rounded-t-full' : (c.sChar === 0 ? 'rounded-b-full' : ''))} hatch-lavender" style="height:${c.sLav}%"></div>` : ''}
                ${c.sChar > 0 ? `<div class="w-full ${c.sMat === 0 && c.sLav === 0 ? 'rounded-full' : 'rounded-b-full'} hatch-charcoal" style="height:${c.sChar}%"></div>` : ''}
              </div>
              <span class="text-[11px] font-bold text-[var(--muted-foreground)] uppercase">${c.wk}</span>
              <span class="w-8 h-8 rounded-full inline-flex items-center justify-center text-xs font-bold tabular-nums ${
                c.isToday ? 'text-white border border-[var(--border)]' : 'bg-[var(--card)]'
              }" style="${c.isToday ? 'background:var(--ed-charcoal)' : ''}">${c.dayNum}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Dual-Metric Correlation Chart -->
      <div class="ed-card p-5 bg-[var(--card)] space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <label class="flex items-center justify-between gap-2 min-w-0 min-h-[42px] px-3.5 py-2 rounded-full bg-[var(--background)]">
            <span class="flex items-center gap-1.5 font-semibold shrink-0"><span class="w-3 h-1 rounded-full inline-block" style="background:${metaA.color}"></span>${tr('metricA')}</span>
            <select data-action="set-metric-a" class="bg-transparent font-bold cursor-pointer min-w-0 flex-1 text-right truncate">
              ${METRICS.map(m => `<option class="bg-[var(--card)] text-[var(--foreground)]" value="${m.id}" ${m.id === metaA.id ? 'selected' : ''}>${store.state.lang === 'uk' ? m.uk : m.en}</option>`).join('')}
            </select>
          </label>
          <label class="flex items-center justify-between gap-2 min-w-0 min-h-[42px] px-3.5 py-2 rounded-full bg-[var(--background)]">
            <span class="flex items-center gap-1.5 font-semibold shrink-0"><span class="w-3 h-1 rounded-full inline-block" style="background:${metaB.color}"></span>${tr('metricB')}</span>
            <select data-action="set-metric-b" class="bg-transparent font-bold cursor-pointer min-w-0 flex-1 text-right truncate">
              ${METRICS.map(m => `<option class="bg-[var(--card)] text-[var(--foreground)]" value="${m.id}" ${m.id === metaB.id ? 'selected' : ''}>${store.state.lang === 'uk' ? m.uk : m.en}</option>`).join('')}
            </select>
          </label>
        </div>
        ${renderDualMetricChart(sA, sB, metaA, metaB)}
      </div>

      <!-- Insights & Medical Exports -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="ed-card p-5 bg-[var(--card)] space-y-2.5">
          <h3 class="text-sm font-extrabold">${tr('insightsTitle')}</h3>
          ${insights.length ? insights.map(ins => `
            <div class="p-3 rounded-2xl bg-[var(--background)] flex items-start gap-2.5 text-xs leading-relaxed">
              <span class="w-2.5 h-2.5 rounded-full mt-1 shrink-0" style="background:${ins.color}"></span>
              <span>${ins.text}</span>
            </div>
          `).join('') : `<p class="text-xs text-[var(--muted-foreground)]">—</p>`}
        </div>

        <div class="ed-card p-5 bg-[var(--card)] space-y-3">
          <h3 class="text-sm font-extrabold">${tr('reportsTitle')}</h3>
          <div class="space-y-2">
            <button data-action="open-report" data-type="bp" class="w-full min-h-[44px] px-4 py-3 rounded-full bg-[var(--background)] flex items-center justify-between text-xs font-bold cursor-pointer transition hover:opacity-85">
              <span class="flex items-center gap-2">${ICO.print}<span>${tr('printBpReport')}</span></span>
              <span class="text-[var(--muted-foreground)]">14–30d</span>
            </button>
            <button data-action="open-report" data-type="temp" class="w-full min-h-[44px] px-4 py-3 rounded-full bg-[var(--background)] flex items-center justify-between text-xs font-bold cursor-pointer transition hover:opacity-85">
              <span class="flex items-center gap-2">${ICO.print}<span>${tr('printTempReport')}</span></span>
              <span class="text-[var(--muted-foreground)]">14–30d</span>
            </button>
            ${rank >= 5 ? `
              <button data-action="open-report" data-type="diuresis" class="w-full min-h-[44px] px-4 py-3 rounded-full bg-[var(--background)] flex items-center justify-between text-xs font-bold cursor-pointer transition hover:opacity-85">
                <span class="flex items-center gap-2">${ICO.print}<span>${tr('printDiuresisReport')}</span></span>
                <span class="text-[var(--muted-foreground)]">14–30d</span>
              </button>
            ` : ''}
            <button data-action="export-csv" class="w-full min-h-[44px] px-4 py-3 rounded-full text-white flex items-center justify-center gap-2 text-xs font-bold hover:opacity-90 cursor-pointer transition border border-[var(--border)]" style="background:var(--ed-charcoal)">
              ${ICO.download}<span>${tr('exportCsvBtn')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}
