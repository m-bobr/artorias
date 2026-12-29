// Calendar views: Controls, Month Grid, Week List & Year Numbers Grid
import { CAT_MAP } from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { esc, parseDate, addDays, todayStr, getWeekStart, moodFromCoords } from '../core/clinical.js';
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
          <button data-action="cal-prev" class="w-10 h-10 rounded-full bg-[var(--background)] inline-flex items-center justify-center hover:opacity-80 cursor-pointer" aria-label="${store.state.lang === 'uk' ? 'Попередній період' : 'Previous period'}">${ICO.chevL}</button>
          <span class="text-xs font-extrabold px-2.5 text-center tabular-nums">${periodLabel}</span>
          <button data-action="cal-next" class="w-10 h-10 rounded-full bg-[var(--background)] inline-flex items-center justify-center hover:opacity-80 cursor-pointer" aria-label="${store.state.lang === 'uk' ? 'Наступний період' : 'Next period'}">${ICO.chevR}</button>
          <button data-action="cal-today" class="px-3.5 h-10 rounded-full bg-[var(--background)] text-xs font-bold hover:opacity-80 cursor-pointer">${tr('today')}</button>
        </div>

        <div class="flex items-center gap-1 p-1 rounded-full bg-[var(--card)] overflow-x-auto no-scrollbar">
          ${views.map(v => `
            <button data-action="set-cal-view" data-view="${v.id}" aria-pressed="${ui.calView === v.id ? 'true' : 'false'}" class="min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition whitespace-nowrap ${ui.calView === v.id ? '' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}" style="${ui.calView === v.id ? 'background:var(--ed-matcha);color:#1c1c1e' : ''}">
              ${v.label}
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Category Multi-Filter Bar -->
      <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button data-action="filter-clear" aria-pressed="${ui.activeFilters.length === 0 ? 'true' : 'false'}" class="min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer whitespace-nowrap transition ${ui.activeFilters.length === 0 ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent' : 'bg-[var(--card)] border-[var(--border)] text-[var(--muted-foreground)]'}">
          ${tr('allCategories')}
        </button>
        ${allowedCats.map(c => {
          const on = ui.activeFilters.includes(c.id);
          return `
            <button data-action="filter-toggle" data-cat="${c.id}" aria-pressed="${on ? 'true' : 'false'}" class="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer whitespace-nowrap transition"
              style="${on ? `background:${c.bgSoft};border-color:${c.color};color:var(--foreground)` : 'background:var(--card);border-color:var(--border);color:var(--muted-foreground)'}">
              <span class="w-2 h-2 rounded-full" style="background:${c.color}"></span>
              <span>${tr('cat_' + c.id)}</span>
            </button>
          `;
        }).join('')}
        ${matchBadge}
        ${rank >= 2 ? `
          <button data-action="toggle-legend" aria-expanded="${ui.showLegend ? 'true' : 'false'}" class="ml-auto w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border)] text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] shrink-0 cursor-pointer" title="${tr('smartLegendTitle')}" aria-label="${tr('smartLegendTitle')}">?</button>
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

export function formatEntriesCount(n, lang) {
  if (lang !== 'uk') return `${n} ${n === 1 ? 'entry' : 'entries'}`;
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} запис`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} записи`;
  return `${n} записів`;
}

export function renderDaySummaryCard({
  dateStr,
  st,
  heading,
  subtitlePrefix,
  id = '',
  isSelected = false,
  isToday = false,
  isOverlayMatch = false,
  showDots = false,
  interactive = true,
  interactivePills = false,
  activeFilters = [],
  compact = false,
  headerRightHtml = null,
  extraPills = [],
  uk = store.state.lang === 'uk'
}) {
  const idAttr = id ? `id="${id}"` : '';
  const countLabel = formatEntriesCount(st.list.length, store.state.lang);
  const hasAlert = Object.values(st.dots).some(x => x && x.alert);
  const ringCls = isSelected
    ? 'ring-2 ring-[var(--ed-lavender)]'
    : (isToday ? 'ring-1 ring-[var(--muted-foreground)]' : '');

  const fadeCls = id === 'month-day-preview' ? 'animate-fade' : '';
  const padCls = compact ? 'p-3.5 sm:p-4 space-y-3' : 'p-5 space-y-4';

  if (st.list.length === 0) {
    const emptyInteractiveAttrs = interactive
      ? `data-action="select-date" data-date="${dateStr}" role="button" tabindex="0"`
      : '';
    const emptyInteractiveCls = interactive ? 'ed-card-interactive cursor-pointer' : '';
    return `
      <div ${idAttr} ${emptyInteractiveAttrs} class="ed-card ${emptyInteractiveCls} bg-[var(--card)] border border-dashed border-[var(--border)] ${compact ? 'p-3.5 sm:p-4 space-y-3' : 'p-5 space-y-3.5'} flex flex-col justify-between ${fadeCls} ${ringCls}">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="text-xs font-semibold text-[var(--muted-foreground)]">${subtitlePrefix} · ${countLabel}</div>
            <h3 class="text-lg font-extrabold tracking-tight mt-0.5">${heading}</h3>
          </div>
          ${headerRightHtml !== null ? headerRightHtml : `<span class="w-10 h-10 rounded-full bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)] inline-flex items-center justify-center shrink-0">${ICO.cal}</span>`}
        </div>
        <div class="space-y-1">
          <div class="text-sm font-bold">${tr('noEntriesDay')}</div>
          <p class="text-xs text-[var(--muted-foreground)] leading-relaxed">${uk ? 'Оберіть інший день або додайте перший запис.' : 'Select another day or add your first entry.'}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 pt-0.5">
          ${!ui.guestShare ? `<button data-action="open-quick-add" data-date="${dateStr}" class="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition hover:opacity-90" style="background:var(--ed-matcha);color:#1c1c1e">+ ${tr('addEntry')}</button>` : ''}
          ${interactive ? `<button data-action="select-date" data-date="${dateStr}" class="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-full border border-[var(--border)] bg-[var(--background)] text-xs font-semibold cursor-pointer transition hover:opacity-85">${tr('dashOpenDay')}</button>` : ''}
        </div>
      </div>
    `;
  }

  const pills = [];
  if (st.byCat.food.length > 0) {
    pills.push({ cat: 'food', text: `🍽 ${st.kcal} ${tr('kcal')} · ${tr('prot')}${st.protein} ${tr('fat')}${st.fat} ${tr('carb')}${st.carbs}` });
  }
  if (st.byCat.water.length > 0) {
    pills.push({ cat: 'water', text: `💧 ${st.waterEff} ${tr('ml')}${st.caffeine > 0 ? ` · ☕ ${st.caffeine}` : ''}` });
  }
  if (st.diuresisCount > 0) {
    pills.push({ cat: 'diuresis', text: `🟣 ${st.diuresisTotal} ${tr('ml')} (${st.diuresisCount}×)` });
  }
  if (st.byCat.temp.length > 0) {
    const tempStr = st.minTemp !== st.maxTemp ? `${st.minTemp}–${st.maxTemp}°C` : `${st.avgTemp}°C`;
    pills.push({ cat: 'temp', text: `🌡 ${tempStr}` });
  }
  if (st.byCat.bp.length > 0) {
    pills.push({ cat: 'bp', text: `❤️ ${st.avgSys}/${st.avgDia}${st.avgPulse ? ` · ♥ ${st.avgPulse}` : ''}` });
  }
  if (st.byCat.spo2.length > 0) {
    pills.push({ cat: 'spo2', text: `🫁 ${st.avgSpo2}%` });
  }
  if (st.stoolCount > 0) {
    pills.push({ cat: 'stool', text: `🟤 ${st.stoolCount}× · ${tr('stoolTypeShort')} ${st.lastBristol}` });
  }
  if (st.lastWeight !== null) {
    pills.push({ cat: 'weight', text: `⚖️ ${st.lastWeight.toFixed(1)} ${tr('kgUnit')}` });
  }
  if (st.byCat.mood.length > 0) {
    const lastMood = st.byCat.mood[st.byCat.mood.length - 1];
    const mLabel = esc(lastMood.moodLabel || moodFromCoords(lastMood.moodEnergy ?? 5, lastMood.moodPleasant ?? 5, store.state.lang));
    pills.push({ cat: 'mood', text: `😊 ${mLabel}${st.byCat.mood.length > 1 ? ` (${st.byCat.mood.length}×)` : ''}` });
  }

  if (Array.isArray(extraPills) && extraPills.length) {
    extraPills.forEach(p => pills.push({ cat: null, text: p }));
  }

  const interactiveAttrs = interactive
    ? `data-action="select-date" data-date="${dateStr}" role="button" tabindex="0"`
    : '';
  const interactiveCls = interactive ? 'ed-card-interactive cursor-pointer' : '';
  const rightSlot = headerRightHtml !== null
    ? headerRightHtml
    : `<span class="relative w-10 h-10 rounded-full bg-white text-[#1c1c1e] inline-flex items-center justify-center shrink-0 shadow-xs">
          ${ICO.arrowUR}
          ${hasAlert ? `<span aria-hidden="true" class="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#dc2626] text-white text-[10px] font-black leading-none inline-flex items-center justify-center shadow">!</span>` : ''}
        </span>`;

  const pillsHtml = pills.map(p => {
    if (interactivePills && p.cat) {
      const isOn = Array.isArray(activeFilters) && activeFilters.includes(p.cat);
      return `<button type="button" data-action="day-pill-filter" data-cat="${p.cat}" aria-pressed="${isOn ? 'true' : 'false'}" class="summary-pill ${isOn ? 'bg-[#1c1c1e] text-white' : 'bg-white/65 hover:bg-white/90 text-[#1c1c1e]'} min-h-[32px] px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums cursor-pointer transition-all active:scale-95">${p.text}</button>`;
    }
    return `<span class="bg-white/65 text-[#1c1c1e] px-2.5 py-1 rounded-full text-xs font-bold tabular-nums">${p.text}</span>`;
  }).join('');

  return `
    <div ${idAttr} ${interactiveAttrs}
      class="ed-card ${interactiveCls} ${padCls} flex flex-col justify-between ${fadeCls} ${ringCls}" style="background:var(--ed-matcha);color:#1c1c1e">
      <div class="flex flex-wrap items-start justify-between gap-2.5">
        <div class="min-w-0">
          <div class="text-xs font-semibold opacity-75">${isOverlayMatch ? '★ ' : ''}${subtitlePrefix} · ${countLabel}</div>
          <h3 class="text-lg font-extrabold tracking-tight mt-0.5">${heading}</h3>
        </div>
        ${rightSlot}
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        ${pillsHtml}
      </div>
      ${(showDots || interactive) ? `
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">${showDots ? renderDotsHtml(st.dots, 'w-2.5 h-2.5') : ''}</div>
        ${interactive ? `<span class="px-3.5 py-1.5 rounded-full border border-[#1c1c1e]/35 text-xs font-semibold shrink-0">${tr('dashOpenDay')}</span>` : ''}
      </div>` : ''}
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
      <button data-action="select-month-date" data-date="${ds}" style="${circleStyle}" aria-label="${esc(dayAria)}" ${isSel ? 'aria-pressed="true"' : 'aria-pressed="false"'}
        class="relative aspect-square w-full min-h-[40px] max-w-[48px] mx-auto rounded-full flex flex-col items-center justify-center text-sm font-bold tabular-nums transition cursor-pointer hover:scale-105 active:scale-95 ${
          ui.activeFilters.length > 0 && !hasAnyFiltered ? 'opacity-25' : ''
        } ${isSel ? 'ring-2 ring-[var(--focus-ring)]' : (isToday ? 'ring-2 ring-[var(--muted-foreground)]' : '')}">
        <span>${day}</span>
        ${hasAlert ? `<span aria-hidden="true" class="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#dc2626] text-white text-[10px] font-black leading-none inline-flex items-center justify-center shadow">!</span>` : ''}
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

      <!-- Selected Day Preview Card / Empty State -->
      ${renderDaySummaryCard({
        dateStr: ui.selectedDate,
        st: selSt,
        heading: selHeading,
        subtitlePrefix: store.state.lang === 'uk' ? 'Обраний день' : 'Selected day',
        id: 'month-day-preview',
        uk: store.state.lang === 'uk'
      })}
    </div>
  `;
}

export function renderWeekView() {
  const start = getWeekStart(ui.cursorDate);
  const td = todayStr();
  const uk = store.state.lang === 'uk';
  let rows = '';
  for (let i = 0; i < 7; i++) {
    const ds = addDays(start, i);
    const dt = parseDate(ds);
    const st = getDayStats(ds);
    const isSel = ds === ui.selectedDate;
    const isToday = ds === td;
    const isOverlayMatch = ui.activeFilters.length >= 2 && ui.activeFilters.every(c => st.dots[c]?.present);
    const heading = `${dt.getDate()} ${tr('months')[dt.getMonth()]} ${dt.getFullYear()}`;
    const subtitlePrefix = isToday ? `${tr('today')} · ${tr('weekdays')[i]}` : tr('weekdays')[i];

    rows += renderDaySummaryCard({
      dateStr: ds,
      st,
      heading,
      subtitlePrefix,
      isSelected: isSel,
      isToday,
      isOverlayMatch,
      showDots: true,
      uk
    });
  }
  return `<div class="grid grid-cols-1 md:grid-cols-2 gap-3 animate-fade">${rows}</div>`;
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
          const fg = (firstCat === 'diuresis' || firstCat === 'stool') ? '#ffffff' : '#1c1c1e';
          style = `background:${CAT_MAP[firstCat].color};color:${fg};`;
          cls = `font-bold${isSel ? ' ring-1 ring-[var(--foreground)]' : (isToday ? ' ring-1 ring-[var(--focus-ring)]' : '')}`;
        } else {
          style = 'color:var(--muted-foreground);';
          cls = `font-medium opacity-25${isToday ? ' ring-1 ring-[var(--ed-lavender)]' : ''}`;
        }
      } else if (isSel || isToday) {
        style = 'background:var(--ed-lavender);color:#1c1c1e;';
        cls = `font-extrabold${isSel ? ' ring-1 ring-[var(--foreground)]' : ''}`;
      } else if (hasAlert) {
        style = 'background:var(--ed-charcoal);color:#ffffff;';
        cls = 'font-extrabold ring-1 ring-[#dc2626]';
      } else if (hasEntries) {
        style = 'background:var(--ed-matcha);color:#1c1c1e;';
        cls = 'font-bold';
      }
      const dayState = hasAlert
        ? (store.state.lang === 'uk' ? 'попередження' : 'alert')
        : (hasEntries ? (store.state.lang === 'uk' ? 'є записи' : 'logged') : (store.state.lang === 'uk' ? 'без записів' : 'no entries'));
      const dayAria = `${day} ${tr('months')[m]} ${year} — ${dayState}`;
      mini += `<button data-action="jump-day" data-date="${ds}" aria-label="${esc(dayAria)}" aria-pressed="${isSel ? 'true' : 'false'}" class="aspect-square w-full rounded-full flex items-center justify-center text-[10px] sm:text-[11px] leading-none tabular-nums cursor-pointer transition hover:opacity-85 ${cls}" style="${style}" title="${ds}">${day}</button>`;
    }
    monthsHtml += `
      <div class="ed-card p-3 bg-[var(--card)] border border-[var(--border)]">
        <button data-action="jump-month" data-year="${year}" data-month="${m}" class="min-h-[40px] px-1 -ml-1 text-xs font-extrabold mb-1 hover:opacity-75 cursor-pointer">${tr('months')[m]}</button>
        <div class="grid grid-cols-7 gap-0.5 mb-0.5">${weekdaysRow}</div>
        <div class="grid grid-cols-7 gap-0.5">${mini}</div>
      </div>
    `;
  }
  return `<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 animate-fade">${monthsHtml}</div>`;
}
