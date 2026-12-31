// Calendar views (Stitch v1.2 redesign): Controls, Month Grid, Week Strip, Year 3x4 Dots & Swipe Gestures
import { CAT_MAP } from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { esc, parseDate, addDays, todayStr, getWeekStart, moodFromCoords } from '../core/clinical.js';
import { store, ui, versionRank, getActiveCategories } from '../core/state.js';
import { getDayStats, countOverlayMatches } from '../core/analytics.js';
import { renderDotsHtml } from '../components/header.js';

let _pendingAnim = '';
let _calGesturesBound = false;

export function setPendingCalendarAnim(axis, dir) {
  if (!dir) { _pendingAnim = ''; return; }
  if (axis === 'x') _pendingAnim = dir > 0 ? 'cal-anim-right' : 'cal-anim-left';
  else if (axis === 'y') _pendingAnim = dir > 0 ? 'cal-anim-down' : 'cal-anim-up';
  else _pendingAnim = '';
}

function consumePendingAnim() {
  const cls = _pendingAnim;
  _pendingAnim = '';
  return cls;
}

function shortCatLabel(id, uk) {
  if (id === 'temp') return uk ? 'Темп.' : 'Temp';
  if (id === 'spo2') return 'SpO₂';
  return tr('cat_' + id);
}

export function renderCalendarControls() {
  const rank = versionRank(store.state.activeVersion);
  const uk = store.state.lang === 'uk';
  const td = todayStr();
  const tdNum = parseDate(td).getDate();
  const isTodaySel = ui.selectedDate === td;
  const currentView = ui.calView === 'day' ? 'month' : ui.calView;

  const views = [
    { id: 'week',  label: tr('viewWeek') },
    { id: 'month', label: tr('viewMonth') },
    { id: 'year',  label: tr('viewYear') }
  ];

  const activeCats = getActiveCategories();
  const allowedCats = ui.guestShare ? activeCats.filter(c => ui.guestShare.categories.includes(c.id)) : activeCats;

  let matchBadge = '';
  if (rank >= 2 && ui.activeFilters.length >= 2) {
    const matchingDays = countOverlayMatches();
    matchBadge = `<div class="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--muted-foreground)]"><span class="px-2.5 py-0.5 rounded-full bg-[var(--secondary)] text-[var(--secondary-foreground)]">${tr('overlayMatch')}: ${matchingDays}</span></div>`;
  }

  return `
    <div class="space-y-2 sm:space-y-3 mb-2.5 sm:mb-3.5">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-lg sm:text-xl font-extrabold tracking-tight leading-tight">${uk ? 'Розклад здоровʼя' : 'Health Schedule'}</h2>
      </div>

      <div id="calendar-controls-row" class="flex flex-nowrap items-center justify-between gap-2">
        <div id="period-switcher-wrap" class="relative h-[40px] sm:h-[44px] flex-1 min-w-0 flex items-center bg-[var(--card)] border border-[var(--border)] rounded-full text-xs font-bold select-none">
          <div id="period-options" role="tablist" aria-label="${uk ? 'Період календаря' : 'Calendar period'}" class="w-full flex items-center justify-between gap-1 p-1">
            ${views.map(v => {
              const on = currentView === v.id;
              return `
                <button type="button" data-action="set-cal-view" data-view="${v.id}" role="tab" aria-selected="${on ? 'true' : 'false'}" aria-pressed="${on ? 'true' : 'false'}"
                  class="period-tab flex-1 text-center py-1.5 sm:py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap ${on ? '' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}"
                  style="${on ? 'background:var(--ed-matcha);color:#1c1c1e' : 'background:transparent'}">
                  ${v.label}
                </button>`;
            }).join('')}
          </div>
        </div>

        <button id="month-today-btn" type="button" data-action="cal-today" aria-label="${tr('today')}" title="${tr('today')}"
          class="w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] rounded-full border text-xs font-extrabold tabular-nums inline-flex items-center justify-center cursor-pointer active:scale-95 transition shrink-0"
          style="${isTodaySel ? 'background:var(--ed-matcha);color:#1c1c1e;border-color:transparent' : 'background:var(--card);color:var(--muted-foreground);border-color:var(--border)'}">
          ${tdNum}
        </button>
      </div>

      <!-- Category Filter Bar: pinned All + scrollable pills + pinned ? -->
      <div id="category-filter-wrap" class="flex items-center gap-1.5 text-[11px] font-semibold">
        <button type="button" data-action="filter-clear" aria-pressed="${ui.activeFilters.length === 0 ? 'true' : 'false'}"
          class="cat-pill px-3 py-1.5 rounded-full shrink-0 cursor-pointer transition-colors border"
          style="${ui.activeFilters.length === 0 ? 'background:var(--ed-matcha);color:#1c1c1e;border-color:transparent' : 'background:var(--card);border-color:var(--border);color:var(--muted-foreground)'}">
          ${tr('allCategories')}
        </button>

        <div id="category-filter-row" class="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar pr-1">
          ${allowedCats.map(c => {
            const on = ui.activeFilters.includes(c.id);
            return `
              <button type="button" data-action="filter-toggle" data-cat="${c.id}" aria-pressed="${on ? 'true' : 'false'}"
                class="cat-pill inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                style="${on ? 'background:var(--ed-matcha);color:#1c1c1e;border-color:transparent' : 'background:var(--card);border-color:var(--border);color:var(--muted-foreground)'}">
                <i class="w-2 h-2 rounded-full shrink-0" style="background:${on ? '#1c1c1e' : c.color}"></i>
                <span>${shortCatLabel(c.id, uk)}</span>
              </button>`;
          }).join('')}
        </div>

        ${rank >= 2 ? `
          <button type="button" data-action="toggle-legend" aria-expanded="${ui.showLegend ? 'true' : 'false'}"
            class="w-8 h-8 rounded-full bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] shrink-0 cursor-pointer"
            title="${tr('smartLegendTitle')}" aria-label="${tr('smartLegendTitle')}">?</button>
        ` : ''}
      </div>

      ${matchBadge}

      ${ui.showLegend && rank >= 2 ? `
        <div class="p-3.5 rounded-2xl bg-[var(--card)] border border-[var(--border)] text-xs space-y-1 animate-fade">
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
  const padCls = compact ? 'p-3.5 sm:p-4 space-y-3' : 'p-4 sm:p-5 space-y-3';

  if (st.list.length === 0) {
    const emptyInteractiveAttrs = interactive
      ? `data-action="select-date" data-date="${dateStr}" role="button" tabindex="0"`
      : '';
    const emptyInteractiveCls = interactive ? 'ed-card-interactive cursor-pointer' : '';
    const rightEmpty = headerRightHtml !== null
      ? headerRightHtml
      : `<span class="w-9 h-9 rounded-full bg-[var(--secondary)] text-[var(--foreground)] inline-flex items-center justify-center shrink-0">${ICO.arrowUR}</span>`;
    return `
      <div ${idAttr} ${emptyInteractiveAttrs} class="ed-card ${emptyInteractiveCls} bg-[var(--card)] border border-[var(--border)] ${padCls} flex flex-col justify-between ${fadeCls} ${ringCls}">
        <div class="flex flex-wrap items-start justify-between gap-2.5">
          <div class="min-w-0">
            <div class="text-xs font-semibold text-[var(--muted-foreground)]">${subtitlePrefix} · ${uk ? 'Без записів' : 'No entries'}</div>
            <h3 class="text-lg font-extrabold tracking-tight mt-0.5">${heading}</h3>
          </div>
          ${rightEmpty}
        </div>
        <div class="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[var(--muted-foreground)]">
          <span class="px-2.5 py-1 rounded-full bg-[var(--background)] border border-[var(--border)]">${tr('noEntriesDay')}</span>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          ${!ui.guestShare ? `<button type="button" data-action="open-quick-add" data-date="${dateStr}" class="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition hover:opacity-90" style="background:var(--ed-matcha);color:#1c1c1e">+ ${tr('addEntry')}</button>` : '<span></span>'}
          ${interactive ? `<button type="button" data-action="select-date" data-date="${dateStr}" class="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--background)] text-xs font-semibold text-[var(--foreground)] cursor-pointer transition hover:opacity-85">${tr('dashOpenDay')}</button>` : ''}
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
    : `<span class="relative w-9 h-9 rounded-full bg-white text-[#1c1c1e] inline-flex items-center justify-center shrink-0 shadow-xs">
          ${ICO.arrowUR}
          ${hasAlert ? `<span aria-hidden="true" class="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#dc2626] text-white text-[10px] font-black leading-none inline-flex items-center justify-center shadow">!</span>` : ''}
        </span>`;

  const pillsHtml = pills.map(p => {
    if (interactivePills && p.cat) {
      const isOn = Array.isArray(activeFilters) && activeFilters.includes(p.cat);
      return `<button type="button" data-action="day-pill-filter" data-cat="${p.cat}" aria-pressed="${isOn ? 'true' : 'false'}" class="summary-pill ${isOn ? 'bg-[#1c1c1e] text-white' : 'bg-white/65 hover:bg-white/90 text-[#1c1c1e]'} min-h-[32px] px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums cursor-pointer transition-all active:scale-95">${p.text}</button>`;
    }
    return `<span class="bg-white/65 text-[#1c1c1e] px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums">${p.text}</span>`;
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

function renderDayCircleCell(ds, { mutedOutside = false } = {}) {
  const dt = parseDate(ds);
  const day = dt.getDate();
  const m = dt.getMonth();
  const td = todayStr();
  const st = getDayStats(ds);
  const isSel = ds === ui.selectedDate;
  const isToday = ds === td;
  const hasAlert = Object.values(st.dots).some(x => x && x.alert);
  const hasEntries = st.list.length > 0;
  const uk = store.state.lang === 'uk';

  let circleStyle = 'background:var(--card);color:var(--foreground);';
  let statusDesc = hasEntries ? (uk ? 'є записи' : 'logged') : (uk ? 'без записів' : 'no entries');
  let opacityCls = mutedOutside ? 'opacity-40' : '';
  let showAlertBadge = false;

  if (ui.activeFilters.length > 0) {
    const matchCats = ui.activeFilters.filter(c => st.dots[c]?.present);
    if (matchCats.length > 0) {
      const firstCat = matchCats[0];
      const fg = (firstCat === 'spo2' || firstCat === 'weight' || firstCat === 'mood') ? '#1c1c1e' : '#ffffff';
      circleStyle = `background:${CAT_MAP[firstCat].color};color:${fg};`;
      showAlertBadge = matchCats.some(c => st.dots[c]?.alert);
      if (showAlertBadge) statusDesc = uk ? 'є попередження' : 'alert';
    } else {
      circleStyle = 'background:var(--card);color:var(--foreground);';
      opacityCls = 'opacity-45';
    }
  } else if (isSel) {
    circleStyle = 'background:var(--ed-lavender);color:#1c1c1e;';
    if (hasAlert) statusDesc = uk ? 'обраний день, є попередження' : 'selected day, alert';
  } else if (hasAlert) {
    circleStyle = 'background:var(--ed-charcoal);color:#ffffff;border:1px solid var(--border);';
    statusDesc = uk ? 'попередження (тиск/температура/діурез)' : 'alert (BP/temp/diuresis)';
    showAlertBadge = true;
  } else if (hasEntries) {
    circleStyle = 'background:var(--ed-matcha);color:#1c1c1e;';
  }

  const ringCls = isSel ? 'cal-ring-selected' : (isToday ? 'cal-ring-today' : '');
  const dayAria = `${day} ${tr('months')[m]} — ${statusDesc}`;

  return `
    <button type="button" data-action="select-month-date" data-date="${ds}" style="${circleStyle}" aria-label="${esc(dayAria)}" aria-pressed="${isSel ? 'true' : 'false'}"
      class="cal-day-dot w-full max-w-[38px] sm:max-w-[46px] mx-auto cursor-pointer transition hover:scale-105 active:scale-95 ${ringCls} ${opacityCls}">
      <span>${day}</span>
      ${showAlertBadge ? `<span aria-hidden="true" class="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#ef4444] text-white text-[9px] font-black leading-none inline-flex items-center justify-center shadow">!</span>` : ''}
    </button>`;
}

function renderCalendarLegendRow() {
  const uk = store.state.lang === 'uk';
  return `
    <div class="flex flex-wrap items-center justify-center gap-3 mt-2 sm:mt-3 text-[10px] font-medium text-[var(--muted-foreground)]">
      <span class="inline-flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-full" style="background:var(--ed-matcha)"></i>${uk ? 'Активний день' : 'Logged'}</span>
      <span class="inline-flex items-center gap-1"><i class="w-3.5 h-3.5 rounded-full inline-flex items-center justify-center text-[8px] font-black text-white" style="background:var(--ed-charcoal)">!</i>${uk ? 'Увага (тиск/темп.)' : 'Alert'}</span>
      <span class="inline-flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-full" style="background:var(--ed-lavender)"></i>${uk ? 'Обраний / Сьогодні' : 'Selected / Today'}</span>
    </div>
    <div class="flex justify-center pt-1.5 sm:pt-2 pb-0.5" aria-hidden="true">
      <span class="w-8 h-1 rounded-full" style="background:var(--cal-handle)"></span>
    </div>`;
}

function renderCalendarSwipeArea({ titleHtml, showWeekdays, gridCls, gridHtml, prevLabel, nextLabel }) {
  const animCls = consumePendingAnim();
  return `
    <div id="calendar-swipe-area" class="select-none overflow-hidden" style="touch-action:none;">
      <div class="flex items-center justify-between mb-2 sm:mb-3 px-0.5">
        <h3 id="grid-month-title" class="text-base font-extrabold tracking-tight text-[var(--foreground)]">${titleHtml}</h3>
        <div class="flex items-center gap-1.5">
          <button id="grid-prev-month" type="button" data-action="cal-prev" aria-label="${prevLabel}"
            class="w-8 h-8 rounded-full bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] active:scale-95 transition-all cursor-pointer">
            ${ICO.chevL}
          </button>
          <button id="grid-next-month" type="button" data-action="cal-next" aria-label="${nextLabel}"
            class="w-8 h-8 rounded-full bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] active:scale-95 transition-all cursor-pointer">
            ${ICO.chevR}
          </button>
        </div>
      </div>
      ${showWeekdays ? `
        <div id="grid-weekday-header" class="grid grid-cols-7 gap-1.5 sm:gap-2 mb-1.5 sm:mb-2 text-center text-[11px] font-bold text-[var(--muted-foreground)] uppercase">
          ${tr('weekdays').map(w => `<div>${w}</div>`).join('')}
        </div>` : ''}
      <div id="calendar-days-grid" class="${gridCls} ${animCls}">${gridHtml}</div>
      ${renderCalendarLegendRow()}
    </div>`;
}

export function renderMonthGrid() {
  const uk = store.state.lang === 'uk';
  const d = parseDate(ui.cursorDate);
  const y = d.getFullYear(), m = d.getMonth();
  const first = new Date(y, m, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(y, m + 1, 0).getDate();

  let cells = '';
  for (let i = 0; i < startOffset; i++) cells += '<div></div>';
  for (let day = 1; day <= daysInMonth; day++) {
    const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells += renderDayCircleCell(ds);
  }

  const selSt = getDayStats(ui.selectedDate);
  const selDt = parseDate(ui.selectedDate);
  const selHeading = `${selDt.getDate()} ${tr('months')[selDt.getMonth()]} ${selDt.getFullYear()}`;

  return `
    <div class="grid grid-cols-1 md:grid-cols-[1fr_320px] md:items-start gap-2.5 sm:gap-4">
      ${renderCalendarSwipeArea({
        titleHtml: `${tr('months')[m]} <span class="text-[var(--muted-foreground)] font-semibold">${y}</span>`,
        showWeekdays: true,
        gridCls: 'grid grid-cols-7 gap-1.5 sm:gap-2',
        gridHtml: cells,
        prevLabel: uk ? 'Попередній місяць' : 'Previous month',
        nextLabel: uk ? 'Наступний місяць' : 'Next month'
      })}

      ${renderDaySummaryCard({
        dateStr: ui.selectedDate,
        st: selSt,
        heading: selHeading,
        subtitlePrefix: uk ? 'Обраний день' : 'Selected day',
        id: 'month-day-preview',
        compact: true,
        uk
      })}
    </div>
  `;
}

export function renderWeekView() {
  const uk = store.state.lang === 'uk';
  const start = getWeekStart(ui.cursorDate);
  const mid = parseDate(addDays(start, 3));
  const headerMonth = mid.getMonth();
  const headerYear = mid.getFullYear();

  let cells = '';
  for (let i = 0; i < 7; i++) {
    const ds = addDays(start, i);
    const dt = parseDate(ds);
    cells += renderDayCircleCell(ds, { mutedOutside: dt.getMonth() !== headerMonth });
  }

  const selSt = getDayStats(ui.selectedDate);
  const selDt = parseDate(ui.selectedDate);
  const selHeading = `${selDt.getDate()} ${tr('months')[selDt.getMonth()]} ${selDt.getFullYear()}`;

  return `
    <div class="grid grid-cols-1 md:grid-cols-[1fr_320px] md:items-start gap-2.5 sm:gap-4">
      ${renderCalendarSwipeArea({
        titleHtml: `${tr('months')[headerMonth]} <span class="text-[var(--muted-foreground)] font-semibold">${headerYear}</span>`,
        showWeekdays: true,
        gridCls: 'grid grid-cols-7 gap-1.5 sm:gap-2',
        gridHtml: cells,
        prevLabel: uk ? 'Попередній тиждень' : 'Previous week',
        nextLabel: uk ? 'Наступний тиждень' : 'Next week'
      })}

      ${renderDaySummaryCard({
        dateStr: ui.selectedDate,
        st: selSt,
        heading: selHeading,
        subtitlePrefix: uk ? 'Обраний день' : 'Selected day',
        id: 'month-day-preview',
        compact: true,
        uk
      })}
    </div>
  `;
}

export function renderYearView() {
  const uk = store.state.lang === 'uk';
  const year = parseDate(ui.cursorDate).getFullYear();
  const td = todayStr();
  const tdDt = parseDate(td);
  const selDt = parseDate(ui.selectedDate);
  const selYear = selDt.getFullYear();
  const selMonth = selDt.getMonth();
  const selDay = selDt.getDate();

  let monthsHtml = '';
  for (let m = 0; m < 12; m++) {
    const isSelMonth = year === selYear && m === selMonth;
    const isCurMonth = year === tdDt.getFullYear() && m === tdDt.getMonth();
    const firstWeekday = (new Date(year, m, 1).getDay() + 6) % 7;
    const totalDays = new Date(year, m + 1, 0).getDate();

    const cardStateCls = isSelMonth
      ? 'cal-year-card-selected'
      : (isCurMonth ? 'cal-year-card-current' : '');
    const titleColor = isSelMonth
      ? 'var(--ed-lavender)'
      : (isCurMonth ? 'var(--ed-matcha)' : 'var(--foreground)');

    let miniDots = '';
    for (let i = 0; i < firstWeekday; i++) miniDots += '<span></span>';
    for (let day = 1; day <= totalDays; day++) {
      const ds = `${year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const st = getDayStats(ds);
      const isSelDay = isSelMonth && day === selDay;
      const isToday = ds === td;
      const hasAlert = Object.values(st.dots).some(x => x && x.alert);
      const hasEntries = st.list.length > 0;

      let bg = 'var(--cal-dot-empty)';
      if (ui.activeFilters.length > 0) {
        const matchCats = ui.activeFilters.filter(c => st.dots[c]?.present);
        bg = matchCats.length > 0 ? CAT_MAP[matchCats[0]].color : 'var(--cal-dot-dim)';
      } else if (hasAlert) {
        bg = '#ef4444';
      } else if (isSelDay || isToday) {
        bg = 'var(--ed-lavender)';
      } else if (hasEntries) {
        bg = 'var(--ed-matcha)';
      }

      const ring = isSelDay ? 'box-shadow:0 0 0 1.5px var(--cal-ring-selected);' : '';
      miniDots += `<span class="w-[5px] h-[5px] rounded-full mx-auto" style="background:${bg};${ring}"></span>`;
    }

    monthsHtml += `
      <button type="button" data-action="jump-month" data-year="${year}" data-month="${m}"
        aria-label="${esc(`${tr('months')[m]} ${year}`)}"
        class="text-left rounded-2xl bg-[var(--card)] border border-[var(--border)] p-2.5 cursor-pointer hover:opacity-90 active:scale-[0.97] transition-all ${cardStateCls}">
        <div class="text-[11px] font-extrabold tracking-tight mb-1.5" style="color:${titleColor}">${tr('months')[m]}</div>
        <div class="grid grid-cols-7 gap-y-[3px] gap-x-[2px]">${miniDots}</div>
      </button>`;
  }

  return renderCalendarSwipeArea({
    titleHtml: `<span class="text-[var(--foreground)] font-extrabold tabular-nums">${year}</span>`,
    showWeekdays: false,
    gridCls: 'grid grid-cols-3 sm:grid-cols-4 gap-2',
    gridHtml: monthsHtml,
    prevLabel: uk ? 'Попередній рік' : 'Previous year',
    nextLabel: uk ? 'Наступний рік' : 'Next year'
  });
}

// Delegated horizontal & vertical swipe gestures on #calendar-swipe-area
export function initCalendarInteractions({ onStepPeriod, onSwitchView }) {
  if (_calGesturesBound) return;
  _calGesturesBound = true;

  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let dx = 0;
  let dy = 0;
  let swipeAxis = null; // 'x' | 'y' | null
  let activeArea = null;
  let activeGrid = null;

  const snapBack = (grid) => {
    if (!grid) return;
    grid.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease';
    grid.style.transform = 'translate3d(0px, 0, 0)';
    grid.style.opacity = '1';
  };

  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const area = e.target.closest?.('#calendar-swipe-area');
    if (!area) return;
    if (e.target.closest('#grid-prev-month, #grid-next-month')) return;
    const grid = area.querySelector('#calendar-days-grid');
    if (!grid) return;

    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    dx = 0;
    dy = 0;
    swipeAxis = null;
    activeArea = area;
    activeGrid = grid;
    grid.style.transition = 'none';
  });

  document.addEventListener('pointermove', (e) => {
    if (pointerId === null || e.pointerId !== pointerId || !activeGrid) return;
    const moveX = e.clientX - startX;
    const moveY = e.clientY - startY;

    if (!swipeAxis) {
      if (Math.abs(moveX) < 8 && Math.abs(moveY) < 8) return;
      swipeAxis = Math.abs(moveX) >= Math.abs(moveY) ? 'x' : 'y';
      try { activeArea.setPointerCapture(e.pointerId); } catch (_) {}
    }

    if (swipeAxis === 'x') {
      dx = moveX;
      const dampedX = Math.max(-72, Math.min(72, dx * 0.45));
      const fade = Math.max(0.55, 1 - Math.abs(dampedX) / 140);
      activeGrid.style.transform = `translate3d(${dampedX.toFixed(1)}px, 0, 0)`;
      activeGrid.style.opacity = fade.toFixed(3);
    } else if (swipeAxis === 'y') {
      dy = moveY;
      const dampedY = Math.max(-44, Math.min(44, dy * 0.38));
      const fade = Math.max(0.65, 1 - Math.abs(dampedY) / 120);
      activeGrid.style.transform = `translate3d(0, ${dampedY.toFixed(1)}px, 0)`;
      activeGrid.style.opacity = fade.toFixed(3);
    }
  });

  const endSwipe = (e) => {
    if (pointerId === null || e.pointerId !== pointerId) return;
    if (activeArea && activeArea.hasPointerCapture && activeArea.hasPointerCapture(e.pointerId)) {
      try { activeArea.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    const axis = swipeAxis;
    const grid = activeGrid;
    const finalDx = dx;
    const finalDy = dy;

    pointerId = null;
    swipeAxis = null;
    activeArea = null;
    activeGrid = null;

    if (!axis) {
      if (grid) grid.style.transition = '';
      return;
    }

    if (axis === 'x') {
      if (finalDx < -44) {
        onStepPeriod?.(1);
      } else if (finalDx > 44) {
        onStepPeriod?.(-1);
      } else {
        snapBack(grid);
      }
      return;
    }

    if (axis === 'y') {
      const view = ui.calView === 'day' ? 'month' : ui.calView;
      if (finalDy < -36) {
        if (view === 'year') { onSwitchView?.('month', -1); return; }
        if (view === 'month') { onSwitchView?.('week', -1); return; }
      } else if (finalDy > 36) {
        if (view === 'week') { onSwitchView?.('month', 1); return; }
        if (view === 'month') { onSwitchView?.('year', 1); return; }
      }
      snapBack(grid);
    }
  };

  document.addEventListener('pointerup', endSwipe);
  document.addEventListener('pointercancel', endSwipe);
}
