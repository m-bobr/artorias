// Analytics & correlation insights tab
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { addDays, daysDiff, todayStr, parseDate } from '../core/clinical.js';
import { store, ui, versionRank } from '../core/state.js';
import { getVisibleEntries, getDayStats, getMetricSeries, computeInsights } from '../core/analytics.js';
import { renderDualMetricChart } from '../components/charts.js';

export function renderAnalyticsTab() {
  const rank = versionRank(store.state.activeVersion);
  const METRICS = [
    { id: 'water',    color: '#0ea5e9', unit: 'ml',   uk: 'Випито рідини (мл)', en: 'Fluid Intake (ml)' },
    ...(rank >= 5 ? [
      { id: 'diuresis', color: '#a8a4d8', unit: 'ml', uk: 'Діурез (мл)',        en: 'Diuresis (ml)' },
      { id: 'balance',  color: '#c5d882', unit: 'ml', uk: 'Водний баланс (мл)', en: 'Fluid Balance (ml)' }
    ] : []),
    { id: 'caffeine', color: '#0284c7', unit: 'mg',   uk: 'Кофеїн (мг)',        en: 'Caffeine (mg)' },
    { id: 'kcal',     color: '#c5d882', unit: 'kcal', uk: 'Калорії (ккал)',     en: 'Calories (kcal)' },
    { id: 'temp',     color: '#eab308', unit: '°C',   uk: 'Середня темп. (°C)', en: 'Avg Temp (°C)' },
    { id: 'bpSys',    color: '#ef4444', unit: 'mmHg', uk: 'Тиск SYS (мм)',      en: 'BP Systolic' },
    { id: 'spo2',     color: '#06b6d4', unit: '%',    uk: 'Сатурація SpO₂ (%)', en: 'SpO₂ (%)' },
    { id: 'stoolCount', color: '#b45309', unit: '×',  uk: 'Стілець (к-сть)',    en: 'Stool (count)' },
    { id: 'bristol',  color: '#d97706', unit: '',     uk: 'Бристольська шкала (1–7)', en: 'Bristol Scale (1–7)' },
    { id: 'weight',   color: '#14b8a6', unit: 'kg',   uk: 'Вага (кг)',          en: 'Weight (kg)' },
    { id: 'mood',     color: '#a8a4d8', unit: '/10',  uk: 'Настрій (1–10)',     en: 'Mood (1–10)' }
  ];
  const metaA = METRICS.find(m => m.id === ui.metricA) || METRICS[0];
  const metaB = METRICS.find(m => m.id === ui.metricB) || METRICS[1] || METRICS[0];
  const sA = getMetricSeries(metaA.id, ui.analyticsDays);
  const sB = getMetricSeries(metaB.id, ui.analyticsDays);
  const insights = computeInsights(ui.analyticsDays);

  // Compute 2x2 editorial pill summary counts across active period (DST-safe UTC diff)
  const td = todayStr();
  const periodEntries = getVisibleEntries().filter(e => {
    const diff = daysDiff(td, e.date);
    return diff >= 0 && diff < ui.analyticsDays;
  });
  const cntWater = periodEntries.filter(e => e.category === 'water').length;
  const cntDiuresis = periodEntries.filter(e => e.category === 'diuresis').length;
  const cntFood = periodEntries.filter(e => e.category === 'food').length;
  const cntVitals = periodEntries.filter(e => e.category === 'temp' || e.category === 'bp' || e.category === 'spo2').length;

  // 7-day stacked hatched capsule bar data (Matches Reference Screen 3)
  const capsuleDays = [];
  for (let i = 6; i >= 0; i--) {
    const ds = addDays(td, -i);
    const dt = parseDate(ds);
    const st = getDayStats(ds);
    const fPct = Math.min(100, Math.round((st.kcal / st.kcalGoal) * 100));
    const wPct = Math.min(100, Math.round((st.waterEff / st.waterGoal) * 100));
    const dPct = st.waterRaw > 0 ? Math.min(100, Math.round((st.diuresisTotal / st.waterRaw) * 100)) : (st.diuresisTotal > 0 ? 45 : 0);
    const total = Math.max(12, Math.min(100, Math.round((fPct + wPct + dPct) / 3)));
    const sChar = Math.round(total * 0.36);
    const sLav = Math.round(total * 0.32);
    const sMat = Math.max(6, total - sChar - sLav);
    capsuleDays.push({
      ds, dayNum: dt.getDate(),
      wk: tr('weekdays')[(dt.getDay() + 6) % 7].slice(0, 2),
      isToday: ds === td,
      sChar, sLav, sMat, count: st.list.length
    });
  }

  return `
    <div class="space-y-4 animate-fade">
      <h2 class="text-xl font-extrabold tracking-tight">${tr('analyticsTitle')}</h2>

      <!-- Editorial Pill Counters (2x2 mobile, 4x1 tablet) -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        <div class="rounded-full pl-4 pr-1.5 py-1.5 flex items-center justify-between text-xs font-bold" style="background:var(--ed-lavender);color:#1c1c1e">
          <span class="truncate">${tr('cat_diuresis')}</span>
          <span class="w-8 h-8 rounded-full bg-white text-[#1c1c1e] inline-flex items-center justify-center font-extrabold tabular-nums shrink-0">${cntDiuresis}</span>
        </div>
        <div class="rounded-full pl-4 pr-1.5 py-1.5 flex items-center justify-between text-xs font-bold bg-[var(--card)] border border-[var(--border)]">
          <span class="truncate">${tr('cat_water')}</span>
          <span class="w-8 h-8 rounded-full bg-[var(--background)] inline-flex items-center justify-center font-extrabold tabular-nums shrink-0">${cntWater}</span>
        </div>
        <div class="rounded-full pl-4 pr-1.5 py-1.5 flex items-center justify-between text-xs font-bold text-white border border-white/10" style="background:var(--ed-charcoal)">
          <span class="truncate">${tr('cat_temp')} / ${tr('cat_bp')}</span>
          <span class="w-8 h-8 rounded-full bg-white text-[#1c1c1e] inline-flex items-center justify-center font-extrabold tabular-nums shrink-0">${cntVitals}</span>
        </div>
        <div class="rounded-full pl-4 pr-1.5 py-1.5 flex items-center justify-between text-xs font-bold" style="background:var(--ed-matcha);color:#1c1c1e">
          <span class="truncate">${tr('cat_food')}</span>
          <span class="w-8 h-8 rounded-full bg-white text-[#1c1c1e] inline-flex items-center justify-center font-extrabold tabular-nums shrink-0">${cntFood}</span>
        </div>
      </div>

      <!-- Period Pill Switcher -->
      <div class="flex items-center justify-center gap-2">
        ${[7, 14, 30].map(d => `
          <button data-action="set-analytics-days" data-days="${d}" class="min-h-[40px] px-5 py-2 rounded-full text-xs font-bold cursor-pointer transition ${
            ui.analyticsDays === d ? '' : 'bg-[var(--card)] text-[var(--muted-foreground)]'
          }" style="${ui.analyticsDays === d ? 'background:var(--ed-matcha);color:#1c1c1e' : ''}">${tr('period' + d)}</button>
        `).join('')}
      </div>

      <!-- 7-Column Stacked Hatched Capsule Bar Chart (Matches Reference Screen 3) -->
      <div class="pt-1 pb-2">
        <div class="grid grid-cols-7 gap-2 items-end h-56">
          ${capsuleDays.map(c => `
            <button data-action="open-day-tab" data-date="${c.ds}" class="flex flex-col items-center gap-2 h-full cursor-pointer group" title="${c.ds}: ${c.count}">
              <div class="flex-1 w-full max-w-[38px] rounded-full bg-[var(--card)] p-0.5 flex flex-col justify-end overflow-hidden transition group-hover:scale-[1.03]">
                <div class="w-full rounded-t-full hatch-matcha" style="height:${c.sMat}%"></div>
                <div class="w-full hatch-lavender" style="height:${c.sLav}%"></div>
                <div class="w-full rounded-b-full hatch-charcoal" style="height:${c.sChar}%"></div>
              </div>
              <span class="text-[11px] font-bold text-[var(--muted-foreground)] uppercase">${c.wk}</span>
              <span class="w-8 h-8 rounded-full inline-flex items-center justify-center text-xs font-bold tabular-nums ${
                c.isToday ? 'text-white border border-white/15' : 'bg-[var(--card)]'
              }" style="${c.isToday ? 'background:var(--ed-charcoal)' : ''}">${c.dayNum}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Dual-Metric Correlation Chart -->
      <div class="ed-card p-5 bg-[var(--card)] space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <label class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-full bg-[var(--background)]">
            <span class="flex items-center gap-1.5 font-semibold"><span class="w-3 h-1 rounded-full inline-block" style="background:${metaA.color}"></span>${tr('metricA')}</span>
            <select data-action="set-metric-a" class="bg-transparent font-bold cursor-pointer">
              ${METRICS.map(m => `<option class="bg-[var(--card)] text-[var(--foreground)]" value="${m.id}" ${m.id === metaA.id ? 'selected' : ''}>${store.state.lang === 'uk' ? m.uk : m.en}</option>`).join('')}
            </select>
          </label>
          <label class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-full bg-[var(--background)]">
            <span class="flex items-center gap-1.5 font-semibold"><span class="w-3 h-1 rounded-full inline-block" style="background:${metaB.color}"></span>${tr('metricB')}</span>
            <select data-action="set-metric-b" class="bg-transparent font-bold cursor-pointer">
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
            <button data-action="export-csv" class="w-full min-h-[44px] px-4 py-3 rounded-full text-white flex items-center justify-center gap-2 text-xs font-bold hover:opacity-90 cursor-pointer transition border border-white/10" style="background:var(--ed-charcoal)">
              ${ICO.download}<span>${tr('exportCsvBtn')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}
