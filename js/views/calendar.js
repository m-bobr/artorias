// Calendar views: Controls, Month Grid, Week List & Year Numbers Grid
import { CAT_MAP } from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { esc, parseDate, addDays, todayStr, getWeekStart } from '../core/clinical.js';
import { store, ui, versionRank, getActiveCategories } from '../core/state.js';
import { getDayStats, countOverlayMatches } from '../core/analytics.js';
import { renderDotsHtml } from '../components/header.js';

export function renderCalendarControls() {
  const rank = versionRank(store.state.activeVersion);
  const views = [
    { id: 'day',   label: tr('viewDay') },
    { id: 'week',  label: tr('viewWeek') },
    { id: 'month', label: tr('viewMonth') },
    { id: 'year',  label: tr('viewYear') }
  ];
  const d = parseDate(ui.cursorDate);
  let periodLabel = '';
  if (ui.calView === 'month') periodLabel = `${tr('months')[d.getMonth()]} ${d.getFullYear()}`;
  else if (ui.calView === 'year') periodLabel = `${d.getFullYear()}`;
  else if (ui.calView === 'day') periodLabel = `${d.getDate()} ${tr('monthsShort')[d.getMonth()]} ${d.getFullYear()}`;
  else {
    const start = getWeekStart(ui.cursorDate);
    const end = addDays(start, 6);
    const ds = parseDate(start), de = parseDate(end);
    periodLabel = `${ds.getDate()} ${tr('monthsShort')[ds.getMonth()]} – ${de.getDate()} ${tr('monthsShort')[de.getMonth()]} ${de.getFullYear()}`;
  }

  const activeCats = getActiveCategories();
  const allowedCats = ui.guestShare ? activeCats.filter(c => ui.guestShare.categories.includes(c.id)) : activeCats;

  // Count overlay matches in visible month/week if 2+ filters active
  let matchBadge = '';
  if (rank >= 2 && ui.activeFilters.length >= 2) {
    const matchingDays = countOverlayMatches();
    matchBadge = `<span class="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--secondary)] text-[var(--secondary-foreground)]">${tr('overlayMatch')}: ${matchingDays}</span>`;
  }

  return `
    <div class="space-y-3.5 mb-4">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-xl font-extrabold tracking-tight">${store.state.lang === 'uk' ? 'Розклад здоровʼя' : 'Health Schedule'}</h2>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--card)]">
          <button data-action="cal-prev" class="w-10 h-10 rounded-full bg-[var(--background)] inline-flex items-center justify-center hover:opacity-80 cursor-pointer" aria-label="Previous">${ICO.chevL}</button>
          <span class="text-xs font-extrabold px-2.5 text-center tabular-nums">${periodLabel}</span>
          <button data-action="cal-next" class="w-10 h-10 rounded-full bg-[var(--background)] inline-flex items-center justify-center hover:opacity-80 cursor-pointer" aria-label="Next">${ICO.chevR}</button>
          <button data-action="cal-today" class="px-3.5 h-10 rounded-full bg-[var(--background)] text-xs font-bold hover:opacity-80 cursor-pointer">${tr('today')}</button>
        </div>

        <div class="flex items-center gap-1 p-1 rounded-full bg-[var(--card)] overflow-x-auto no-scrollbar">
          ${views.map(v => `
            <button data-action="set-cal-view" data-view="${v.id}" class="min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition whitespace-nowrap ${ui.calView === v.id ? '' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}" style="${ui.calView === v.id ? 'background:var(--ed-matcha);color:#1c1c1e' : ''}">
              ${v.label}
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Category Multi-Filter Bar -->
      <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button data-action="filter-clear" class="min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer whitespace-nowrap transition ${ui.activeFilters.length === 0 ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent' : 'bg-[var(--card)] border-[var(--border)] text-[var(--muted-foreground)]'}">
          ${tr('allCategories')}
        </button>
        ${allowedCats.map(c => {
          const on = ui.activeFilters.includes(c.id);
          return `
            <button data-action="filter-toggle" data-cat="${c.id}" class="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer whitespace-nowrap transition"
              style="${on ? `background:${c.bgSoft};border-color:${c.color};color:var(--foreground)` : 'background:var(--card);border-color:var(--border);color:var(--muted-foreground)'}">
              <span class="w-2 h-2 rounded-full" style="background:${c.color}"></span>
              <span>${tr('cat_' + c.id)}</span>
            </button>
          `;
        }).join('')}
        ${matchBadge}
        ${rank >= 2 ? `
          <button data-action="toggle-legend" class="ml-auto w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border)] text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] shrink-0 cursor-pointer" title="${tr('smartLegendTitle')}" aria-label="${tr('smartLegendTitle')}">?</button>
        ` : ''}
      </div>

      ${ui.showLegend && rank >= 2 ? `
        <div class="p-3.5 rounded-2xl bg-[var(--card)] border border-[var(--border)] text-xs space-y-1">
          <div class="font-bold">${tr('smartLegendTitle')}</div>
          <p class="text-[var(--muted-foreground)] leading-relaxed">${tr('smartLegendSub')}</p>
        </div>
      ` : ''}
    </div>
  `;
}

export function renderMonthGrid() {
  const d = parseDate(ui.cursorDate);
  const y = d.getFullYear(), m = d.getMonth();
  const first = new Date(y, m, 1);
  const startOffset = (first.getDay() + 6) % 7; // Monday start
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const td = todayStr();

  let cells = '';
  for (let i = 0; i < startOffset; i++) {
    cells += `<div class="aspect-square"></div>`;
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const st = getDayStats(ds);
    const isSel = ds === ui.selectedDate;
    const isToday = ds === td;
    const hasAlert = Object.values(st.dots).some(x => x && x.alert);
    const hasEntries = st.list.length > 0;
    const hasAnyFiltered = ui.activeFilters.length === 0
      ? hasEntries
      : ui.activeFilters.some(c => st.dots[c]?.present);

    let circleStyle = 'background:var(--card);color:var(--foreground);';
    let statusDesc = hasEntries ? (store.state.lang === 'uk' ? 'є записи' : 'logged') : (store.state.lang === 'uk' ? 'без записів' : 'no entries');
    if (isSel || isToday) {
      circleStyle = 'background:var(--ed-lavender);color:#1c1c1e;';
      if (hasAlert) statusDesc = store.state.lang === 'uk' ? 'обраний день, є попередження' : 'selected day, alert';
    } else if (hasAlert) {
      circleStyle = 'background:var(--ed-charcoal);color:#ffffff;border:1px solid var(--border);';
      statusDesc = store.state.lang === 'uk' ? 'попередження (тиск/температура/діурез)' : 'alert (BP/temp/diuresis)';
    } else if (hasEntries) {
      circleStyle = 'background:var(--ed-matcha);color:#1c1c1e;';
    }

    const dayAria = `${day} ${tr('months')[m]} — ${statusDesc}`;

    cells += `
      <button data-action="select-month-date" data-date="${ds}" style="${circleStyle}" aria-label="${esc(dayAria)}" ${isSel ? 'aria-pressed="true"' : ''}
        class="relative aspect-square w-full min-h-[40px] max-w-[48px] mx-auto rounded-full flex flex-col items-center justify-center text-sm font-bold tabular-nums transition cursor-pointer hover:scale-105 active:scale-95 ${
          ui.activeFilters.length > 0 && !hasAnyFiltered ? 'opacity-25' : ''
        } ${isSel ? 'ring-2 ring-[var(--foreground)]/50' : (isToday ? 'ring-2 ring-[var(--ed-charcoal)]/40' : '')}">
        <span>${day}</span>
        ${hasAlert ? `<span aria-hidden="true" class="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#ef4444] text-white text-[10px] font-black leading-none inline-flex items-center justify-center shadow">!</span>` : ''}
      </button>
    `;
  }

  const selSt = getDayStats(ui.selectedDate);
  const selDt = parseDate(ui.selectedDate);
  const selHeading = `${selDt.getDate()} ${tr('months')[selDt.getMonth()]} ${selDt.getFullYear()}`;

  return `
    <div class="grid grid-cols-1 md:grid-cols-[1fr_320px] md:items-start gap-4 animate-fade">
      <div class="py-1">
        <div class="grid grid-cols-7 gap-2 mb-3">
          ${tr('weekdays').map(w => `<div class="text-center text-xs font-bold text-[var(--muted-foreground)] uppercase">${w}</div>`).join('')}
        </div>
        <div class="grid grid-cols-7 gap-2 items-center">
          ${cells}
        </div>
        <div class="flex flex-wrap items-center justify-center gap-3 mt-4 text-[11px] font-medium text-[var(--muted-foreground)]">
          <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded-full" style="background:var(--ed-matcha)"></span>${store.state.lang === 'uk' ? 'Активний день' : 'Logged'}</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px] font-black text-white" style="background:var(--ed-charcoal)">!</span>${store.state.lang === 'uk' ? 'Увага (тиск/темп.)' : 'Alert'}</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded-full" style="background:var(--ed-lavender)"></span>${store.state.lang === 'uk' ? 'Обраний / Сьогодні' : 'Selected / Today'}</span>
        </div>
      </div>

      <!-- Matcha Selected Day Preview Card (Matches Reference Screen 2) -->
      <div data-action="open-day-tab" data-date="${ui.selectedDate}" role="button" tabindex="0"
        class="ed-card ed-card-interactive p-5 space-y-4" style="background:var(--ed-matcha);color:#1c1c1e">
        <div class="flex items-start justify-between gap-3">
          <div>
            <div class="text-xs font-semibold opacity-75">${store.state.lang === 'uk' ? 'Обраний день' : 'Selected day'} · ${selSt.list.length} ${store.state.lang === 'uk' ? 'записів' : 'entries'}</div>
            <h3 class="text-lg font-extrabold tracking-tight mt-0.5">${selHeading}</h3>
          </div>
          <span class="w-10 h-10 rounded-full bg-white text-[#1c1c1e] inline-flex items-center justify-center shrink-0 shadow-xs">${ICO.arrowUR}</span>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <span class="opacity-85 tabular-nums">${selSt.kcal} ${tr('kcal')} · ${tr('effectiveShort')} ${selSt.waterEff} ${tr('ml')} · ${selSt.diuresisTotal} ${tr('ml')}</span>
          <span class="px-3.5 py-1.5 rounded-full border border-[#1c1c1e]/35">${tr('dashOpenDay')}</span>
        </div>
      </div>
    </div>
  `;
}

export function renderWeekView() {
  const start = getWeekStart(ui.cursorDate);
  const td = todayStr();
  let rows = '';
  for (let i = 0; i < 7; i++) {
    const ds = addDays(start, i);
    const dt = parseDate(ds);
    const st = getDayStats(ds);
    const isSel = ds === ui.selectedDate;
    const isToday = ds === td;
    const isOverlayMatch = ui.activeFilters.length >= 2 && ui.activeFilters.every(c => st.dots[c]?.present);

    rows += `
      <button data-action="select-date" data-date="${ds}" class="ed-card w-full p-3.5 border text-left flex items-center justify-between gap-3 transition cursor-pointer ${
        isSel ? 'border-[var(--ed-lavender)] ring-1 ring-[var(--ed-lavender)]' : 'border-[var(--border)] hover:border-[var(--muted-foreground)]/40'
      }" style="${isSel ? 'background:var(--ed-lav-soft)' : 'background:var(--card)'}">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-11 h-11 rounded-full flex flex-col items-center justify-center shrink-0" style="${isToday ? 'background:var(--ed-lavender);color:#1c1c1e' : 'background:var(--background);color:var(--foreground)'}">
            <div class="text-[10px] font-bold uppercase opacity-75 leading-none">${tr('weekdays')[i]}</div>
            <div class="text-sm font-extrabold tabular-nums leading-tight mt-0.5">${dt.getDate()}</div>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
            ${st.kcal ? `<span class="px-2 py-0.5 rounded-full bg-[var(--background)] tabular-nums">${st.kcal} ${tr('kcal')}</span>` : ''}
            ${st.waterEff ? `<span class="px-2 py-0.5 rounded-full bg-[var(--background)] tabular-nums">💧 ${st.waterEff} ${tr('ml')}</span>` : ''}
            ${st.diuresisTotal ? `<span class="px-2 py-0.5 rounded-full bg-[var(--background)] tabular-nums">🟣 ${st.diuresisTotal} ${tr('ml')}</span>` : ''}
            ${st.avgTemp ? `<span class="px-2 py-0.5 rounded-full bg-[var(--background)] tabular-nums">🌡 ${st.avgTemp}°C</span>` : ''}
            ${st.avgSys ? `<span class="px-2 py-0.5 rounded-full bg-[var(--background)] tabular-nums">❤️ ${st.avgSys}/${st.avgDia}</span>` : ''}
            ${st.avgSpo2 !== null ? `<span class="px-2 py-0.5 rounded-full bg-[var(--background)] tabular-nums">🫁 ${st.avgSpo2}%</span>` : ''}
            ${st.stoolCount > 0 ? `<span class="px-2 py-0.5 rounded-full bg-[var(--background)] tabular-nums">🟤 ${st.stoolCount}× · Т${st.lastBristol}</span>` : ''}
            ${st.lastWeight !== null ? `<span class="px-2 py-0.5 rounded-full bg-[var(--background)] tabular-nums">⚖️ ${st.lastWeight.toFixed(1)} ${tr('kgUnit')}</span>` : ''}
            ${st.byCat.mood.length ? `<span class="px-2 py-0.5 rounded-full bg-[var(--background)]">${esc(st.byCat.mood[st.byCat.mood.length - 1].moodLabel || '')}</span>` : ''}
            ${!st.list.length ? `<span>—</span>` : ''}
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          ${isOverlayMatch ? `<span class="text-xs font-bold" aria-label="Match">★</span>` : ''}
          ${renderDotsHtml(st.dots, 'w-2.5 h-2.5')}
        </div>
      </button>
    `;
  }
  return `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 animate-fade">${rows}</div>`;
}

export function renderYearView() {
  const year = parseDate(ui.cursorDate).getFullYear();
  const td = todayStr();
  let monthsHtml = '';
  for (let m = 0; m < 12; m++) {
    const first = new Date(year, m, 1);
    const offset = (first.getDay() + 6) % 7;
    const days = new Date(year, m + 1, 0).getDate();
    const weekdaysRow = tr('weekdays')
      .map(w => `<span class="text-center text-[9px] font-bold text-[var(--muted-foreground)] opacity-70 uppercase leading-none pb-0.5">${w.slice(0, 2)}</span>`)
      .join('');
    let mini = '';
    for (let i = 0; i < offset; i++) mini += '<span></span>';
    for (let day = 1; day <= days; day++) {
      const ds = `${year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const st = getDayStats(ds);
      const isSel = ds === ui.selectedDate;
      const isToday = ds === td;
      const hasAlert = Object.values(st.dots).some(x => x && x.alert);
      const hasEntries = st.list.length > 0;
      let style = 'color:var(--muted-foreground);';
      let cls = 'font-medium hover:bg-[var(--background)] hover:text-[var(--foreground)]';
      if (ui.activeFilters.length > 0) {
        const matchCats = ui.activeFilters.filter(c => st.dots[c]?.present);
        if (matchCats.length > 0) {
          const firstCat = matchCats[0];
          style = `background:${CAT_MAP[firstCat].color};color:${firstCat === 'mood' ? '#1c1c1e' : '#ffffff'};`;
          cls = `font-bold${isSel ? ' ring-1 ring-[var(--foreground)]/60' : (isToday ? ' ring-1 ring-[var(--ed-lavender)]' : '')}`;
        } else {
          style = 'color:var(--muted-foreground);';
          cls = `font-medium opacity-25${isToday ? ' ring-1 ring-[var(--ed-lavender)]' : ''}`;
        }
      } else if (isSel || isToday) {
        style = 'background:var(--ed-lavender);color:#1c1c1e;';
        cls = `font-extrabold${isSel ? ' ring-1 ring-[var(--foreground)]/50' : ''}`;
      } else if (hasAlert) {
        style = 'background:var(--ed-charcoal);color:#ffffff;';
        cls = 'font-extrabold ring-1 ring-[#ef4444]';
      } else if (hasEntries) {
        style = 'background:var(--ed-matcha);color:#1c1c1e;';
        cls = 'font-bold';
      }
      const dayAria = `${day} ${tr('months')[m]} ${year}`;
      mini += `<button data-action="jump-day" data-date="${ds}" aria-label="${esc(dayAria)}" ${isSel ? 'aria-pressed="true"' : ''} class="aspect-square w-full rounded-full flex items-center justify-center text-[10px] sm:text-[11px] leading-none tabular-nums cursor-pointer transition hover:opacity-85 ${cls}" style="${style}" title="${ds}">${day}</button>`;
    }
    monthsHtml += `
      <div class="ed-card p-3 bg-[var(--card)] border border-[var(--border)]">
        <button data-action="jump-month" data-year="${year}" data-month="${m}" class="min-h-[32px] text-xs font-extrabold mb-1 hover:opacity-75 cursor-pointer">${tr('months')[m]}</button>
        <div class="grid grid-cols-7 gap-0.5 mb-0.5">${weekdaysRow}</div>
        <div class="grid grid-cols-7 gap-0.5">${mini}</div>
      </div>
    `;
  }
  return `<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 animate-fade">${monthsHtml}</div>`;
}
