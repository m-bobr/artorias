// Header, floating dock, smart dots, critical alert & sick-mode banner
import { CAT_MAP } from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { esc, todayStr } from '../core/clinical.js';
import { store, ui, versionRank, getActiveCategories } from '../core/state.js';
import { getDayEntries, getDayStats, getVisibleEntries, hasCriticalVitals } from '../core/analytics.js';

export function renderDotsHtml(dots, sizeClass = 'w-2 h-2') {
  const rank = versionRank(store.state.activeVersion);
  const activeCatIds = getActiveCategories().map(c => c.id);
  const activeCats = ui.activeFilters.length ? ui.activeFilters.filter(id => activeCatIds.includes(id)) : activeCatIds;
  const allowedCats = ui.guestShare ? activeCats.filter(c => ui.guestShare.categories.includes(c)) : activeCats;

  let html = '';
  for (const catId of allowedCats) {
    const info = dots[catId];
    if (!info || !info.present) continue;
    const c = CAT_MAP[catId];
    if (rank === 1) {
      // v0.1.0: simple uniform dots
      html += `<span class="inline-block rounded-full ${sizeClass}" style="background:${c.color}" title="${tr('cat_' + catId)}"></span>`;
    } else {
      // v0.2.0+: smart dots (partial opacity, solid normal, outer ring alert)
      const op = info.partial ? 'opacity-40' : 'opacity-100';
      const ring = info.alert ? 'dot-ring' : '';
      html += `<span class="inline-block rounded-full ${sizeClass} ${op} ${ring} cat-${catId}" style="background:${c.color}" title="${tr('cat_' + catId)}"></span>`;
    }
  }
  return html;
}

export function getAvailableTabs() {
  const rank = versionRank(store.state.activeVersion);
  return [
    { id: 'dashboard', label: tr('navDashboard'), icon: ICO.grid,  minRank: 1 },
    { id: 'day',       label: tr('navDay'),       icon: ICO.day,   minRank: 1 },
    { id: 'calendar',  label: tr('navCalendar'),  icon: ICO.cal,   minRank: 1 },
    { id: 'analytics', label: tr('navAnalytics'), icon: ICO.chart, minRank: 4 },
    { id: 'profile',   label: tr('navProfile'),   icon: ICO.user,     minRank: 1 }
  ].filter(t => rank >= t.minRank && (!ui.guestShare || t.id !== 'profile'));
}


export function renderCriticalVitalsAlert(st) {
  if (!hasCriticalVitals(st)) return '';
  return `
    <div role="alert" class="p-4 rounded-2xl border-2 border-[var(--danger-text)] text-[var(--foreground)] space-y-1" style="background:var(--danger-soft)">
      <div class="flex items-center gap-2 text-xs font-extrabold text-[var(--danger-text)]">
        <span aria-hidden="true">🚨</span>
        <span>${tr('criticalAlertTitle')}</span>
      </div>
      <p class="text-xs leading-relaxed">${tr('criticalAlertBody')}</p>
    </div>
  `;
}

export const SUB_PAGE_TABS = new Set(['add', 'widget', 'settings', 'advancedSettings', 'achievements']);
export function isSubPageTab(tab = ui.tab) {
  return SUB_PAGE_TABS.has(tab);
}

export function renderHeaderStatusHtml() {
  const pills = [];
  if (!ui.isOnline) {
    pills.push(`
      <button id="offline-status-pill" type="button" data-action="offline-status-info" role="status" aria-live="polite"
        class="h-8 px-2.5 rounded-full border inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer transition hover:opacity-90 shrink-0"
        style="background:rgba(245,158,11,0.16);border-color:var(--warning-border);color:var(--warning-text)">
        <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:#f59e0b" aria-hidden="true"></span>
        <span>${tr('offlineBadge')}</span>
      </button>`);
  }
  if (ui.swUpdateAvailable) {
    pills.push(`
      <button id="sw-update-pill" type="button" data-action="apply-sw-update"
        class="h-8 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer transition hover:opacity-90 shrink-0"
        style="background:var(--ed-matcha);color:#1c1c1e">
        <span aria-hidden="true">↻</span>
        <span>${tr('swUpdateBtn')}</span>
      </button>`);
  }
  return pills.join('');
}

export function renderHeader() {
  const rank = versionRank(store.state.activeVersion);

  return `
    ${ui.guestShare ? `
      <div class="bg-[var(--card)] border-b border-[var(--border)] px-4 py-2.5">
        <div class="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2 font-medium">
            <span class="w-2 h-2 rounded-full" style="background:#0ea5e9"></span>
            <span>${tr('guestBanner')}: <strong>${esc(store.state.lang === 'uk' ? ui.guestShare.labelUk : ui.guestShare.labelEn)}</strong></span>
            <span class="text-[var(--muted-foreground)]">(${esc((ui.guestShare.categories || []).map(c => tr('cat_' + c)).join(', '))})</span>
          </div>
          <button data-action="exit-guest" class="min-h-[40px] px-3.5 py-1.5 rounded-full bg-[var(--secondary)] text-[var(--secondary-foreground)] hover:opacity-85 font-semibold cursor-pointer">
            ${tr('guestExit')}
          </button>
        </div>
      </div>
    ` : ''}

    ${!isSubPageTab() ? `
    <header class="sticky top-0 z-30 bg-[var(--header-bg)] backdrop-blur-md shrink-0">
      <div class="max-w-4xl mx-auto px-3 sm:px-4 md:px-6 h-14 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 shrink-0">
          ${!ui.guestShare ? `
            <button data-action="open-settings" aria-label="${tr('navSettings')}" title="${tr('navSettings')}" ${ui.tab === 'settings' ? 'aria-current="page"' : ''}
              class="w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition hover:opacity-90 active:scale-95 ${ui.tab === 'settings' ? 'ring-2 ring-[var(--ed-matcha)]' : ''}"
              style="${ui.tab === 'settings' ? 'background:var(--ed-matcha);color:#1c1c1e' : 'background:var(--ed-charcoal);color:#c5d882'}">
              ${ICO.settings}
            </button>
          ` : `
            <img src="./icons/icon.svg" alt="Artorias" class="w-10 h-10 rounded-full shrink-0" />
          `}
          <div class="min-w-0">
            <h1 class="text-base font-extrabold tracking-tight leading-none">Artorias</h1>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <div id="header-status-slot" class="flex items-center gap-1.5 shrink-0">${renderHeaderStatusHtml()}</div>
          ${rank >= 4 && store.state.profile.sickMode && !ui.guestShare ? `
            <button data-action="toggle-sick" aria-pressed="true" class="h-10 px-3 rounded-full text-xs font-bold cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">
              🌡 ${store.state.lang === 'uk' ? 'Хворію' : 'Sick'}
            </button>
          ` : ''}
        </div>
      </div>
    </header>
    ` : ''}
  `;
}

export function renderSickModeBanner() {
  if (versionRank(store.state.activeVersion) < 4 || !store.state.profile.sickMode) return '';
  if (ui.guestShare && !ui.guestShare.categories.includes('temp') && !ui.guestShare.categories.includes('water')) return '';
  const todayEntries = getDayEntries(todayStr());
  const stats = getDayStats(todayStr());
  const lastTemp = [...todayEntries].reverse().find(e => e.category === 'temp');
  const lastMed = [...getVisibleEntries()].filter(e => e.category === 'temp' && e.medTaken)
    .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`))[0];

  let medStatus = tr('noMedToday');
  if (lastMed) {
    const medDt = new Date(`${lastMed.date}T${lastMed.time}:00`);
    const diffMin = Number.isFinite(medDt.getTime()) ? Math.max(0, Math.floor((Date.now() - medDt.getTime()) / 60000)) : 0;
    const h = Math.floor(diffMin / 60);
    const m = diffMin % 60;
    const agoStr = store.state.lang === 'uk' ? `${h} год ${m} хв тому` : `${h}h ${m}m ago`;
    medStatus = `${esc(lastMed.medName || 'Antipyretic')} ${esc(lastMed.medDose || '')} · ${agoStr}`;
  }

  return `
    <div class="${ui.tab === 'dashboard' ? 'shrink-0' : 'mb-4'} p-4 ed-card border bg-[var(--card)] space-y-3" style="border-color:rgba(217,119,6,0.45)">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div class="flex items-center gap-2 text-xs font-extrabold">
            <span class="w-2.5 h-2.5 rounded-full" style="background:#d97706"></span>
            <span>${tr('sickModeBanner')}</span>
          </div>
          <p class="text-xs text-[var(--muted-foreground)] mt-0.5">${tr('sickModeSub')}</p>
        </div>
        ${!ui.guestShare ? `
          <div class="flex items-center gap-1.5">
            <button data-action="quick-cat" data-cat="temp" class="min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer" style="background:rgba(217,119,6,0.18);color:var(--foreground)">+ ${tr('cat_temp')}</button>
            <button data-action="quick-water" data-ml="250" class="min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer" style="background:rgba(14,165,233,0.16);color:var(--foreground)">+250 ${tr('ml')}</button>
          </div>
        ` : ''}
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <div class="p-3 rounded-2xl bg-[var(--background)] border border-[var(--border)]">
          <div class="text-[var(--muted-foreground)]">${tr('cat_temp')}</div>
          <div class="font-bold text-sm mt-0.5 tabular-nums">${lastTemp ? `${Number(lastTemp.tempC).toFixed(1)} ${tr('tempUnit')} <span class="text-xs font-normal text-[var(--muted-foreground)]">@ ${esc(lastTemp.time)}</span>` : '—'}</div>
        </div>
        <div class="p-3 rounded-2xl bg-[var(--background)] border border-[var(--border)]">
          <div class="text-[var(--muted-foreground)]">${tr('effectiveHydration')} (+400 ${tr('ml')})</div>
          <div class="font-bold text-sm mt-0.5 tabular-nums">${stats.waterEff} / ${stats.waterGoal} ${tr('ml')}</div>
          ${stats.waterRaw !== stats.waterEff ? `<div class="text-[11px] text-[var(--muted-foreground)] tabular-nums">${tr('totalFluidShort')}: ${stats.waterRaw} ${tr('ml')}</div>` : ''}
        </div>
        <div class="p-3 rounded-2xl bg-[var(--background)] border border-[var(--border)]">
          <div class="text-[var(--muted-foreground)]">${tr('lastMedLabel')}</div>
          <div class="font-semibold text-xs mt-0.5 leading-snug">${medStatus}</div>
          ${lastMed ? `<div class="text-[11px] text-[var(--muted-foreground)] mt-1 leading-snug">${tr('medIntervalHint')}</div>` : ''}
        </div>
      </div>
      <p class="text-[11px] text-[var(--muted-foreground)] leading-snug">⚕️ ${tr('medicalDisclaimer')}</p>
    </div>
  `;
}
