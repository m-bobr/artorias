// Dedicated Day view tab (totals strip, temperature curve & chronological timeline)
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { parseDate, addDays, todayStr } from '../core/clinical.js';
import { store, ui, versionRank, getActiveCategories } from '../core/state.js';
import { getDayStats } from '../core/analytics.js';
import { renderDotsHtml, renderSickModeBanner, renderCriticalVitalsAlert } from '../components/header.js';
import { renderTempSvgChart } from '../components/charts.js';
import { renderTimelineItem } from '../components/timeline.js';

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

  const balSign = st.fluidBalance !== null ? (st.fluidBalance > 0 ? '+' : '') : '';
  const balColor = st.fluidBalance === null ? 'var(--foreground)' : (Math.abs(st.fluidBalance) > 1000 ? '#f59e0b' : '#10b981');

  return `
    <div class="space-y-4 animate-fade">
      ${renderSickModeBanner()}

      <!-- Day Header & Navigation -->
      <section class="artorias-card rounded-2xl p-5 space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
              <span class="font-medium text-[var(--primary)]">${dayBadge}</span>
              <span>·</span>
              <span class="tabular-nums">${st.list.length} ${store.state.lang === 'uk' ? 'записів' : 'entries'}</span>
            </div>
            <h2 class="text-lg font-bold tracking-tight mt-0.5">${dateHeading}</h2>
          </div>

          <div class="flex items-center gap-1.5">
            <div class="inline-flex items-center rounded-xl bg-[var(--background)] border border-[var(--border)] p-0.5">
              <button data-action="dash-prev" class="p-1.5 rounded-lg hover:bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer" aria-label="Previous day">${ICO.chevL}</button>
              <button data-action="dash-today" class="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${isToday ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'hover:bg-[var(--card)] text-[var(--foreground)]'}">${tr('today')}</button>
              <button data-action="dash-next" class="p-1.5 rounded-lg hover:bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer" aria-label="Next day">${ICO.chevR}</button>
            </div>
            <button data-action="go-calendar" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-semibold hover:border-[var(--primary)] cursor-pointer transition">
              ${ICO.cal}<span>${tr('dashOpenCalendar')}</span>
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border)]/70">
          <div class="flex items-center gap-1.5">${renderDotsHtml(st.dots, 'w-2.5 h-2.5')}</div>
          ${rank >= 4 && st.hasFever ? `
            <span class="text-[11px] font-medium px-2 py-0.5 rounded-full" style="background:rgba(14,165,233,0.14);color:#0ea5e9">💧 ${tr('adaptiveBoost')}</span>
          ` : ''}
        </div>

        <!-- Top Totals Strip (Meal, Water, Diuresis, Temp, BP, SpO2) -->
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-xs pt-1">
          ${(!ui.guestShare || ui.guestShare.categories.includes('food')) ? `
            <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div class="text-[11px] text-[var(--muted-foreground)] flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:#10b981"></span>${tr('cat_food')}</div>
              <div class="text-sm font-bold tabular-nums mt-0.5">${st.kcal} <span class="text-[11px] font-normal text-[var(--muted-foreground)]">${tr('kcal')}</span></div>
              ${st.kcal > 0 ? `<div class="text-[10px] text-[var(--muted-foreground)] tabular-nums truncate">${tr('prot')} ${st.protein} · ${tr('fat')} ${st.fat} · ${tr('carb')} ${st.carbs}</div>` : ''}
            </div>
          ` : ''}
          ${(!ui.guestShare || ui.guestShare.categories.includes('water')) ? `
            <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div class="text-[11px] text-[var(--muted-foreground)] flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:#0ea5e9"></span>${tr('cat_water')}</div>
              <div class="text-sm font-bold tabular-nums mt-0.5">${st.waterRaw} <span class="text-[11px] font-normal text-[var(--muted-foreground)]">/ ${st.waterGoal} ${tr('ml')}</span></div>
              ${st.caffeine > 0 ? `<div class="text-[10px] text-[var(--muted-foreground)] tabular-nums">☕ ${st.caffeine} ${tr('mgCaf')}</div>` : ''}
            </div>
          ` : ''}
          ${rank >= 5 && (!ui.guestShare || ui.guestShare.categories.includes('diuresis')) ? `
            <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div class="text-[11px] text-[var(--muted-foreground)] flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:#6366f1"></span>${tr('cat_diuresis')}</div>
              <div class="text-sm font-bold tabular-nums mt-0.5">${st.diuresisTotal} <span class="text-[11px] font-normal text-[var(--muted-foreground)]">${tr('ml')}</span></div>
              ${st.fluidBalance !== null ? `<div class="text-[10px] font-semibold tabular-nums" style="color:${balColor}">⚖️ ${balSign}${st.fluidBalance} ${tr('ml')}</div>` : ''}
            </div>
          ` : ''}
          ${(!ui.guestShare || ui.guestShare.categories.includes('temp')) ? `
            <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div class="text-[11px] text-[var(--muted-foreground)] flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:#eab308"></span>${tr('cat_temp')}</div>
              <div class="text-sm font-bold tabular-nums mt-0.5">${st.avgTemp !== null ? `${st.avgTemp.toFixed(1)}°C` : '—'}</div>
              ${st.byCat.temp.length > 1 ? `<div class="text-[10px] text-[var(--muted-foreground)] tabular-nums">${st.minTemp}–${st.maxTemp}°C</div>` : ''}
            </div>
          ` : ''}
          ${(!ui.guestShare || ui.guestShare.categories.includes('bp')) ? `
            <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div class="text-[11px] text-[var(--muted-foreground)] flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:#ef4444"></span>${tr('cat_bp')}</div>
              <div class="text-sm font-bold tabular-nums mt-0.5">${st.avgSys !== null ? `${st.avgSys}/${st.avgDia}` : '—'}</div>
              ${st.avgPulse ? `<div class="text-[10px] text-[var(--muted-foreground)] tabular-nums">♥ ${st.avgPulse}</div>` : ''}
            </div>
          ` : ''}
          ${(!ui.guestShare || ui.guestShare.categories.includes('spo2')) ? `
            <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div class="text-[11px] text-[var(--muted-foreground)] flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:#06b6d4"></span>${tr('cat_spo2')}</div>
              <div class="text-sm font-bold tabular-nums mt-0.5">${st.avgSpo2 !== null ? `${st.avgSpo2}%` : '—'}</div>
              ${st.byCat.spo2.length > 1 ? `<div class="text-[10px] text-[var(--muted-foreground)] tabular-nums">${st.minSpo2}–${st.maxSpo2}%</div>` : ''}
            </div>
          ` : ''}
          ${(!ui.guestShare || ui.guestShare.categories.includes('stool')) ? `
            <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div class="text-[11px] text-[var(--muted-foreground)] flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:#b45309"></span>${tr('cat_stool')}</div>
              <div class="text-sm font-bold tabular-nums mt-0.5">${st.stoolCount > 0 ? `${st.stoolCount}× · Т${st.lastBristol}` : '—'}</div>
              ${st.stoolCount > 1 ? `<div class="text-[10px] text-[var(--muted-foreground)] tabular-nums">Ø ${st.avgBristol}</div>` : ''}
            </div>
          ` : ''}
          ${(!ui.guestShare || ui.guestShare.categories.includes('weight')) ? `
            <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div class="text-[11px] text-[var(--muted-foreground)] flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:#14b8a6"></span>${tr('cat_weight')}</div>
              <div class="text-sm font-bold tabular-nums mt-0.5">${st.lastWeight !== null ? `${st.lastWeight.toFixed(1)} ${tr('kgUnit')}` : '—'}</div>
            </div>
          ` : ''}
        </div>
      </section>

      <!-- Day Timeline & Intra-day Temperature Curve -->
      <section class="artorias-card rounded-2xl p-5 space-y-4">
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
