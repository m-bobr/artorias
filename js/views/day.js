// Dedicated Day view tab (totals strip, temperature curve & chronological timeline)
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { parseDate, addDays, todayStr } from '../core/clinical.js';
import { store, ui, versionRank, getActiveCategories } from '../core/state.js';
import { getDayStats } from '../core/analytics.js';
import { renderSickModeBanner } from '../components/header.js';
import { renderTempSvgChart } from '../components/charts.js';
import { renderTimelineItem } from '../components/timeline.js';
import { renderDaySummaryCard } from './calendar.js';

export function renderDayTab() {
  const rank = versionRank(store.state.activeVersion);
  const ds = ui.selectedDate;
  const dt = parseDate(ds);
  const st = getDayStats(ds);
  const isToday = ds === todayStr();
  const isYesterday = ds === addDays(todayStr(), -1);
  const isTomorrow = ds === addDays(todayStr(), 1);

  const hr = new Date().getHours();
  const greeting = hr < 12 ? tr('dashGreetingMorning') : hr < 18 ? tr('dashGreetingDay') : tr('dashGreetingEvening');
  const dayBadge = isToday ? greeting : isYesterday ? tr('dashYesterday') : isTomorrow ? tr('dashTomorrow') : tr('weekdays')[(dt.getDay() + 6) % 7];
  const dateHeading = `${dt.getDate()} ${tr('months')[dt.getMonth()]} ${dt.getFullYear()}`;
  const activeCats = getActiveCategories().filter(c => !ui.guestShare || ui.guestShare.categories.includes(c.id));
  const filteredList = ui.activeFilters.length
    ? st.list.filter(e => ui.activeFilters.includes(e.category))
    : st.list;

  const isMatcha = st.list.length > 0;
  const ctrlPillCls = isMatcha
    ? 'bg-white/65 border border-[#1c1c1e]/15 text-[#1c1c1e]'
    : 'bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)]';
  const ctrlBtnHover = isMatcha ? 'hover:bg-white/80' : 'hover:bg-[var(--card)]';
  const ctrlTodayCls = isToday
    ? (isMatcha ? 'bg-[#1c1c1e] text-white' : 'bg-[var(--primary)] text-[var(--primary-foreground)]')
    : ctrlBtnHover;

  const navControls = `
    <div class="flex items-center gap-1.5 shrink-0">
      <div class="inline-flex items-center rounded-xl p-0.5 ${ctrlPillCls}">
        <button data-action="dash-prev" class="p-1.5 rounded-lg ${ctrlBtnHover} cursor-pointer" aria-label="Previous day">${ICO.chevL}</button>
        <button data-action="dash-today" class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${ctrlTodayCls}">${tr('today')}</button>
        <button data-action="dash-next" class="p-1.5 rounded-lg ${ctrlBtnHover} cursor-pointer" aria-label="Next day">${ICO.chevR}</button>
      </div>
      <button data-action="go-calendar" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition ${ctrlPillCls} ${ctrlBtnHover}">
        ${ICO.cal}<span>${tr('dashOpenCalendar')}</span>
      </button>
    </div>`;

  return `
    <div class="space-y-4 animate-fade">
      ${renderSickModeBanner()}

      <!-- Unified Matcha Day Summary Card -->
      ${renderDaySummaryCard({
        dateStr: ds,
        st,
        heading: dateHeading,
        subtitlePrefix: dayBadge,
        interactive: false,
        showDots: true,
        headerRightHtml: navControls,
        extraPills: (rank >= 4 && st.hasFever) ? [`💧 ${tr('adaptiveBoost')}`] : [],
        uk: store.state.lang === 'uk'
      })}

      <!-- Day Timeline & Intra-day Temperature Curve -->
      <section class="ed-card bg-[var(--card)] border border-[var(--border)] p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-bold">${tr('timelineTitle')}</h3>
          <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button data-action="filter-clear" class="px-2.5 py-1 rounded-full text-xs font-medium border cursor-pointer transition ${ui.activeFilters.length === 0 ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${tr('allCategories')}</button>
            ${activeCats.map(c => {
              const on = ui.activeFilters.includes(c.id);
              return `
                <button data-action="filter-toggle" data-cat="${c.id}" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border cursor-pointer transition shrink-0"
                  style="${on ? `background:${c.bgSoft};border-color:${c.color};color:var(--foreground)` : 'background:var(--background);border-color:var(--border);color:var(--muted-foreground)'}">
                  <span class="w-1.5 h-1.5 rounded-full" style="background:${c.color}"></span>
                  <span>${tr('cat_' + c.id)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        ${rank >= 4 ? renderTempSvgChart(st.byCat.temp) : ''}

        ${filteredList.length === 0 ? `
          <div class="py-8 text-center space-y-1.5">
            <p class="text-sm font-medium text-[var(--muted-foreground)]">${tr('noEntriesDay')}</p>
            <p class="text-xs text-[var(--muted-foreground)]">${tr('noEntriesHint')}</p>
          </div>
        ` : `
          <div class="space-y-2">
            ${filteredList.map(e => renderTimelineItem(e, rank)).join('')}
          </div>
        `}
      </section>
    </div>
  `;
}
