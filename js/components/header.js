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
    { id: 'profile',   label: tr('navProfile'),   icon: ICO.user,  minRank: 1 }
  ].filter(t => rank >= t.minRank && (!ui.guestShare || t.id !== 'profile'));
}


export function renderCriticalVitalsAlert(st) {
  if (!hasCriticalVitals(st)) return '';
  return `
    <div role="alert" class="p-4 rounded-2xl border-2 border-[#dc2626] bg-[#dc2626]/12 text-[var(--foreground)] space-y-1">
      <div class="flex items-center gap-2 text-xs font-extrabold text-[#dc2626]">
        <span aria-hidden="true">🚨</span>
        <span>${tr('criticalAlertTitle')}</span>
      </div>
      <p class="text-xs leading-relaxed">${tr('criticalAlertBody')}</p>
    </div>
  `;
}

export function renderHeader() {
  const rank = versionRank(store.state.activeVersion);
  const tabs = getAvailableTabs();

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

    <header class="sticky top-0 z-30 bg-[var(--background)]/92 backdrop-blur-md shrink-0">
      <div class="max-w-4xl mx-auto px-3 sm:px-4 md:px-6 h-14 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 shrink-0">
          <div class="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style="background:var(--ed-charcoal)">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 12.5H7L9.5 7.5L12.5 17L15.2 6.5L17.4 12.5H21" stroke="#c5d882" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <h1 class="text-base font-extrabold tracking-tight leading-none">Artorias</h1>
              ${!ui.guestShare ? `
                <button data-action="open-versions" class="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-full bg-[var(--card)] text-[11px] font-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer transition" title="${tr('versionManager')}">
                  <span>${esc(store.state.activeVersion)}</span>
                </button>
              ` : ''}
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          ${rank >= 4 && store.state.profile.sickMode && !ui.guestShare ? `
            <button data-action="toggle-sick" class="h-10 px-3 rounded-full text-xs font-bold cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">
              🌡 ${store.state.lang === 'uk' ? 'Хворію' : 'Sick'}
            </button>
          ` : ''}
          ${!ui.guestShare ? `
            <button data-action="open-quick-add" class="w-10 h-10 rounded-full inline-flex items-center justify-center text-white cursor-pointer transition hover:scale-105 active:scale-95 border border-white/10" style="background:var(--ed-charcoal)" aria-label="${tr('addEntry')}" title="${tr('addEntry')}">
              ${ICO.plus}
            </button>
          ` : ''}
        </div>
      </div>
    </header>

    <!-- Floating Dark Pill Navigation Dock (Editorial v1.2) -->
    ${!ui.guestShareExpired ? `
      <div class="fixed bottom-0 inset-x-0 z-40 pointer-events-none flex justify-center ed-dock-wrap px-4">
        <nav class="ed-dock pointer-events-auto rounded-full p-1.5 flex items-center gap-1" aria-label="Primary navigation">
          ${tabs.map(t => {
            const active = ui.tab === t.id || (t.id === 'dashboard' && (ui.tab === 'widget' || ui.tab === 'achievements'));
            return `
              <button data-action="set-tab" data-tab="${t.id}" title="${t.label}" aria-label="${t.label}" ${active ? 'aria-current="page"' : ''}
                class="relative h-11 ${active ? 'px-4 bg-white text-[#1c1c1e]' : 'w-11 text-white/80 hover:text-white hover:bg-white/10'} rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer transition-all">
                ${active ? `<span class="w-2 h-2 rounded-full absolute top-1.5 left-2" style="background:#c5d882" aria-hidden="true"></span>` : ''}
                ${t.icon}
                ${active ? `<span class="whitespace-nowrap">${t.label}</span>` : ''}
              </button>
            `;
          }).join('')}
        </nav>
      </div>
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
