// Dedicated Day view tab (Artorias v1.2 — Matcha summary card, filter chips, swipeable timeline & day swipe)
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { parseDate, addDays, todayStr } from '../core/clinical.js';
import { store, ui, versionRank, getActiveCategories } from '../core/state.js';
import { getDayStats } from '../core/analytics.js';
import { renderSickModeBanner } from '../components/header.js';
import { renderTempSvgChart } from '../components/charts.js';
import { renderTimelineItem } from '../components/timeline.js';
import { renderDaySummaryCard, formatEntriesCount } from './calendar.js';

function getShortCatLabel(catId) {
  if (catId === 'temp') return store.state.lang === 'uk' ? 'Темп.' : 'Temp';
  if (catId === 'spo2') return 'SpO₂';
  return tr('cat_' + catId);
}

export function renderDayTab() {
  const rank = versionRank(store.state.activeVersion);
  const ds = ui.selectedDate;
  const dt = parseDate(ds);
  const st = getDayStats(ds);
  const uk = store.state.lang === 'uk';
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
  const ctrlCls = isMatcha
    ? 'bg-white/65 border border-[#1c1c1e]/15 text-[#1c1c1e] hover:bg-white/85'
    : 'bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--card)]';

  const navControls = `
    <div class="flex items-center gap-1 shrink-0">
      ${!isToday ? `
        <button type="button" data-action="dash-today" class="h-10 px-3 rounded-xl text-[11px] font-bold cursor-pointer transition-all active:scale-95 ${ctrlCls}">${tr('today')}</button>
      ` : ''}
      <button type="button" data-action="go-calendar" aria-label="${tr('dashOpenCalendar')}" class="w-10 h-10 rounded-xl inline-flex items-center justify-center cursor-pointer transition-all active:scale-95 ${ctrlCls}">
        ${ICO.cal}
      </button>
    </div>`;

  const allOn = ui.activeFilters.length === 0;
  const reversedList = [...filteredList].reverse();

  return `
    <div id="day-swipe-area" class="space-y-3 animate-fade select-none" style="touch-action:pan-y">
      ${renderSickModeBanner()}

      <!-- Unified Matcha Day Summary Card -->
      ${renderDaySummaryCard({
        dateStr: ds,
        st,
        heading: dateHeading,
        subtitlePrefix: dayBadge,
        interactive: false,
        interactivePills: true,
        activeFilters: ui.activeFilters,
        compact: true,
        showDots: true,
        headerRightHtml: navControls,
        extraPills: (rank >= 4 && st.hasFever) ? [`💧 ${tr('adaptiveBoost')}`] : [],
        uk
      })}

      <!-- Day Timeline Card (Matching 28px ed-card radius) -->
      <section class="ed-card bg-[var(--card)] border border-[var(--border)] p-3.5 sm:p-4 space-y-2.5">
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-extrabold">${tr('timelineTitle')}</h3>
            <span id="timeline-count-label" class="text-[11px] font-semibold text-[var(--muted-foreground)] tabular-nums">${formatEntriesCount(filteredList.length, store.state.lang)}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" data-action="filter-clear" class="filter-chip px-2.5 py-1 rounded-full text-[11px] shrink-0 cursor-pointer transition-all active:scale-95 ${allOn ? 'font-bold' : 'bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]'}" style="${allOn ? 'background:var(--ed-matcha);color:#1c1c1e;border-color:transparent' : ''}">${tr('allCategories')}</button>
            <div id="filter-bar" class="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar" style="touch-action:pan-x">
              ${activeCats.map(c => {
                const on = ui.activeFilters.includes(c.id);
                return `
                  <button type="button" data-action="filter-toggle" data-cat="${c.id}" class="filter-chip inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] shrink-0 cursor-pointer transition-all active:scale-95 ${on ? 'font-bold' : 'bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]'}"
                    style="${on ? 'background:var(--ed-matcha);color:#1c1c1e;border-color:transparent' : ''}">
                    <i class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${on ? '#1c1c1e' : c.color}"></i>
                    <span>${getShortCatLabel(c.id)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        ${rank >= 4 ? renderTempSvgChart(st.byCat.temp) : ''}

        <div id="timeline-list" class="space-y-1.5">
          ${st.list.length === 0 ? `
            <div class="py-8 text-center space-y-1.5">
              <p class="text-sm font-medium text-[var(--muted-foreground)]">${tr('noEntriesDay')}</p>
              <p class="text-xs text-[var(--muted-foreground)]">${tr('noEntriesHint')}</p>
            </div>
          ` : filteredList.length === 0 ? `
            <div class="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-center space-y-2">
              <div class="text-xs font-bold text-[var(--muted-foreground)]">${uk ? 'Немає записів за цим фільтром' : 'No entries for this filter'}</div>
              <button type="button" data-action="filter-clear" class="px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition-all active:scale-95" style="background:var(--ed-matcha);color:#1c1c1e">${uk ? 'Показати всі' : 'Show all'}</button>
            </div>
          ` : reversedList.map(e => renderTimelineItem(e, rank)).join('')}
        </div>
      </section>
    </div>
  `;
}

let _dayGesturesInit = false;

export function initDayInteractions({ onShiftDay, onDeleteEntry, onEditEntry }) {
  if (_dayGesturesInit) return;
  _dayGesturesInit = true;

  let entrySwipe = null;
  let swipeStartX = null;
  let swipeStartY = null;
  let swipeIgnore = false;
  let justSwiped = false;

  function markSwiped() {
    justSwiped = true;
    setTimeout(() => { justSwiped = false; }, 260);
  }

  function startEntrySwipe(x, y, target) {
    if (ui.guestShare) return false;
    if (!target || !target.closest) return false;
    if (target.closest('button[data-action="edit-entry"]')) return false;
    if (!document.getElementById('day-swipe-area') && !target.closest('.timeline-item-wrap')) return false;
    const wrap = target.closest('.timeline-item-wrap');
    if (!wrap) return false;
    const card = wrap.querySelector('.timeline-item-card');
    if (!card) return false;
    entrySwipe = {
      wrap,
      card,
      delBg: wrap.querySelector('.swipe-bg-delete'),
      editBg: wrap.querySelector('.swipe-bg-edit'),
      id: wrap.dataset.entryId,
      startX: x,
      startY: y,
      dx: 0,
      active: false,
      cancelled: false
    };
    card.style.transition = 'none';
    return true;
  }

  function moveEntrySwipe(x, y) {
    if (!entrySwipe || entrySwipe.cancelled) return;
    if (!entrySwipe.wrap.isConnected) { entrySwipe = null; return; }
    const dx = x - entrySwipe.startX;
    const dy = y - entrySwipe.startY;
    if (!entrySwipe.active) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        entrySwipe.cancelled = true;
        return;
      }
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        entrySwipe.active = true;
      } else {
        return;
      }
    }
    entrySwipe.dx = Math.max(-160, Math.min(160, dx));
    entrySwipe.card.style.transform = `translateX(${entrySwipe.dx}px)`;
    const ratio = Math.min(1, Math.abs(entrySwipe.dx) / 84);
    if (entrySwipe.dx > 0) {
      entrySwipe.wrap.style.background = `rgba(239, 68, 68, ${0.22 * ratio})`;
      if (entrySwipe.delBg) entrySwipe.delBg.style.opacity = String(ratio);
      if (entrySwipe.editBg) entrySwipe.editBg.style.opacity = '0';
    } else {
      entrySwipe.wrap.style.background = `rgba(184, 204, 114, ${0.22 * ratio})`;
      if (entrySwipe.editBg) entrySwipe.editBg.style.opacity = String(ratio);
      if (entrySwipe.delBg) entrySwipe.delBg.style.opacity = '0';
    }
  }

  function endEntrySwipe() {
    if (!entrySwipe) return;
    const s = entrySwipe;
    entrySwipe = null;
    if (!s.wrap.isConnected) return;
    if (!s.active || s.cancelled) {
      s.card.style.transition = '';
      s.card.style.transform = '';
      return;
    }
    markSwiped();

    if (s.dx > 84) {
      s.card.style.transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease';
      s.card.style.transform = 'translateX(110%)';
      s.card.style.opacity = '0';
      setTimeout(() => {
        s.wrap.style.maxHeight = '0px';
        s.wrap.style.opacity = '0';
        s.wrap.style.marginTop = '0px';
        s.wrap.style.marginBottom = '0px';
      }, 120);
      setTimeout(() => {
        onDeleteEntry?.(s.id);
      }, 280);
    } else if (s.dx < -84) {
      s.card.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease';
      s.card.style.transform = 'translateX(-100%)';
      s.card.style.opacity = '0.35';
      setTimeout(() => {
        onEditEntry?.(s.id);
      }, 180);
    } else {
      s.card.style.transition = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)';
      s.card.style.transform = 'translateX(0)';
      s.wrap.style.background = '';
      if (s.delBg) s.delBg.style.opacity = '0';
      if (s.editBg) s.editBg.style.opacity = '0';
    }
  }

  function isDaySwipeBlocked(target) {
    if (!document.getElementById('day-swipe-area')) return true;
    if (!target || !target.closest) return true;
    if (target.closest('#filter-bar, .timeline-item-wrap, #modal-root, input, textarea, select')) return true;
    const modalRoot = document.getElementById('modal-root');
    if (modalRoot && modalRoot.innerHTML.trim().length > 0) return true;
    return false;
  }

  function startDaySwipe(x, y, target) {
    if (isDaySwipeBlocked(target)) {
      swipeIgnore = true;
      return;
    }
    swipeIgnore = false;
    swipeStartX = x;
    swipeStartY = y;
  }

  function resetDaySwipe() {
    swipeStartX = null;
    swipeStartY = null;
    swipeIgnore = false;
  }

  function endDaySwipe(x, y) {
    if (swipeIgnore || swipeStartX === null || swipeStartY === null) {
      resetDaySwipe();
      return;
    }
    const dx = x - swipeStartX;
    const dy = y - swipeStartY;
    resetDaySwipe();
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      markSwiped();
      onShiftDay?.(dx < 0 ? 1 : -1);
    }
  }

  document.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      if (!startEntrySwipe(t.clientX, t.clientY, e.target)) {
        startDaySwipe(t.clientX, t.clientY, e.target);
      }
    } else {
      resetDaySwipe();
    }
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (e.touches.length === 1 && entrySwipe) {
      moveEntrySwipe(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (e.changedTouches.length === 1) {
      if (entrySwipe) endEntrySwipe();
      else endDaySwipe(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    }
  }, { passive: true });
  document.addEventListener('touchcancel', () => { endEntrySwipe(); resetDaySwipe(); }, { passive: true });

  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button === 0) {
      if (!startEntrySwipe(e.clientX, e.clientY, e.target)) {
        startDaySwipe(e.clientX, e.clientY, e.target);
      }
    }
  });
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && entrySwipe) {
      moveEntrySwipe(e.clientX, e.clientY);
    }
  });
  document.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') {
      if (entrySwipe) endEntrySwipe();
      else endDaySwipe(e.clientX, e.clientY);
    }
  });
  document.addEventListener('pointercancel', () => { endEntrySwipe(); resetDaySwipe(); });

  document.addEventListener('click', (e) => {
    if (justSwiped) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}
