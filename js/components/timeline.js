// Timeline entry card & comprehensive day summary card
import {
  CAT_MAP, DRINK_TYPES, DIURESIS_COLORS, DIURESIS_TAGS, MEAL_SLOTS,
  TEMP_METHODS, TEMP_SYMPTOMS, BP_CONTEXTS, SPO2_CONTEXTS,
  STOOL_AMOUNTS, STOOL_COLORS, STOOL_TAGS, WEIGHT_CONTEXTS, MOOD_TRIGGERS
} from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import {
  esc, parseDate, addDays, todayStr, classifyBP, classifyTemp, classifySpo2, classifyBristol, moodFromCoords, normalizeDiuresisColor
} from '../core/clinical.js';
import { store, ui, versionRank, getEntrySettings } from '../core/state.js';
import { getDayStats, getPrevWeightEntry } from '../core/analytics.js';
import { renderTempSvgChart } from './charts.js';
import { renderCriticalVitalsAlert } from './header.js';
import { renderDaySummaryCard } from '../views/calendar.js';

export function renderDayCard() {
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
  const filteredList = ui.activeFilters.length
    ? st.list.filter(e => ui.activeFilters.includes(e.category))
    : st.list;

  const addBtnHtml = (!ui.guestShare && st.list.length > 0) ? `
    <button data-action="open-quick-add" data-date="${ds}" class="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-full bg-[#1c1c1e] text-white text-xs font-bold hover:opacity-90 cursor-pointer shrink-0">
      ${ICO.plus}<span>${tr('addEntry')}</span>
    </button>
  ` : null;

  return `
    <div class="space-y-4 animate-fade">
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
        headerRightHtml: addBtnHtml,
        extraPills: (rank >= 4 && st.hasFever) ? [`💧 ${tr('adaptiveBoost')}`] : [],
        uk: store.state.lang === 'uk'
      })}

      <section class="ed-card bg-[var(--card)] border border-[var(--border)] p-5 space-y-4">
        ${renderCriticalVitalsAlert(st)}
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-sm font-bold">${rank === 1 ? tr('summaryTitle') : tr('timelineTitle')}</h3>
        </div>

      <!-- 1-Tap Water & Diuresis Bars -->
      ${rank >= 3 && !ui.guestShare ? `
        <div class="space-y-1.5">
          <div class="flex flex-wrap items-center gap-1.5 text-xs">
            <span class="text-[var(--muted-foreground)] mr-1">💧 ${tr('waterPresets')}:</span>
            ${(store.state.profile.vessels || [200, 350, 500]).map(v => `
              <button data-action="quick-water" data-ml="${v}" class="min-h-[40px] px-3 py-1.5 rounded-full bg-[var(--background)] border border-[var(--border)] hover:border-[#0ea5e9] font-semibold tabular-nums cursor-pointer transition">+${v} ${tr('ml')}</button>
            `).join('')}
          </div>
          ${rank >= 5 ? `
            <div class="flex flex-wrap items-center gap-1.5 text-xs">
              <span class="text-[var(--muted-foreground)] mr-1">🟣 ${tr('diuresisPresets')}:</span>
              ${(store.state.profile.diuresisPresets || [150, 250, 350]).map(v => `
                <button data-action="quick-diuresis" data-ml="${v}" class="min-h-[40px] px-3 py-1.5 rounded-full bg-[var(--background)] border border-[var(--border)] hover:border-[#6d67b8] font-semibold tabular-nums cursor-pointer transition">+${v} ${tr('ml')}</button>
              `).join('')}
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- Intra-day Temperature Curve (v1.0.0) -->
      ${rank >= 4 ? renderTempSvgChart(st.byCat.temp) : ''}

      <!-- Entries List (v0.1.0 simple summary vs v0.2.0+ chronological timeline) -->
      ${filteredList.length === 0 ? `
        <div class="py-8 text-center space-y-1.5">
          <p class="text-sm font-medium text-[var(--muted-foreground)]">${tr('noEntriesDay')}</p>
          <p class="text-xs text-[var(--muted-foreground)]">${tr('noEntriesHint')}</p>
        </div>
      ` : `
        <div class="space-y-1.5">
          ${[...filteredList].reverse().map(e => renderTimelineItem(e, rank)).join('')}
        </div>
      `}

      <!-- End-of-Day Summary Card (v1.1.0) -->
      ${rank >= 5 && st.list.length > 0 ? (() => {
        const balSign = st.fluidBalance !== null ? (st.fluidBalance > 0 ? '+' : '') : '';
        const balColor = st.fluidBalance === null ? 'var(--foreground)' : (Math.abs(st.fluidBalance) > 1000 ? '#f59e0b' : '#10b981');
        return `
          <div class="pt-3 border-t border-[var(--border)] space-y-2.5">
            <div class="flex items-center justify-between">
              <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">${tr('eodTitle')}</h3>
              <span class="text-xs text-[var(--muted-foreground)] tabular-nums">${st.list.length} ${store.state.lang === 'uk' ? 'записів' : 'entries'}</span>
            </div>
            <div class="grid grid-cols-2 gap-2 text-xs">
              ${(!ui.guestShare || ui.guestShare.categories.includes('temp')) ? `
                <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                  <div class="text-[var(--muted-foreground)] flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full" style="background:#eab308"></span>
                    <span>${tr('eodAvgTemp')}</span>
                  </div>
                  <div class="text-sm font-bold tabular-nums mt-1">${st.avgTemp !== null ? `${st.avgTemp.toFixed(1)} ${tr('tempUnit')}` : '—'}</div>
                  ${st.byCat.temp.length > 1 ? `<div class="text-[var(--muted-foreground)] tabular-nums mt-0.5">${st.minTemp}–${st.maxTemp}°C (${st.byCat.temp.length})</div>` : ''}
                </div>
              ` : ''}

              ${(!ui.guestShare || ui.guestShare.categories.includes('bp')) ? `
                <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                  <div class="text-[var(--muted-foreground)] flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full" style="background:#ef4444"></span>
                    <span>${tr('eodAvgBp')}</span>
                  </div>
                  <div class="text-sm font-bold tabular-nums mt-1">${st.avgSys !== null ? `${st.avgSys}/${st.avgDia}${st.avgPulse ? ` <span class="text-xs font-normal text-[var(--muted-foreground)]">♥ ${st.avgPulse}</span>` : ''}` : '—'}</div>
                  ${(st.avgBpMorn || st.avgBpEve) ? `<div class="text-[var(--muted-foreground)] tabular-nums mt-0.5">${st.avgBpMorn ? `${tr('bpAvgMorning')} ${st.avgBpMorn.sys}/${st.avgBpMorn.dia}` : ''}${st.avgBpMorn && st.avgBpEve ? ' · ' : ''}${st.avgBpEve ? `${tr('bpAvgEvening')} ${st.avgBpEve.sys}/${st.avgBpEve.dia}` : ''}</div>` : ''}
                </div>
              ` : ''}

              ${(!ui.guestShare || ui.guestShare.categories.includes('spo2')) ? `
                <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                  <div class="text-[var(--muted-foreground)] flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full" style="background:#06b6d4"></span>
                    <span>${tr('eodAvgSpo2')}</span>
                  </div>
                  <div class="text-sm font-bold tabular-nums mt-1">${st.avgSpo2 !== null ? `${st.avgSpo2}%` : '—'}</div>
                  ${st.byCat.spo2.length > 1 ? `<div class="text-[var(--muted-foreground)] tabular-nums mt-0.5">${st.minSpo2}–${st.maxSpo2}% (${st.byCat.spo2.length})</div>` : ''}
                </div>
              ` : ''}

              ${(!ui.guestShare || ui.guestShare.categories.includes('stool')) ? `
                <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                  <div class="text-[var(--muted-foreground)] flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full" style="background:#b45309"></span>
                    <span>${tr('eodStool')}</span>
                  </div>
                  <div class="text-sm font-bold tabular-nums mt-1">${st.stoolCount > 0 ? `${st.stoolCount} ${store.state.lang === 'uk' ? 'раз(и)' : 'times'}` : '—'}</div>
                  ${st.stoolCount > 0 ? `<div class="text-[var(--muted-foreground)] tabular-nums mt-0.5">${tr('stoolTypeShort')} ${st.lastBristol}${st.stoolCount > 1 ? ` · Ø ${st.avgBristol}` : ''}</div>` : ''}
                </div>
              ` : ''}

              ${(!ui.guestShare || ui.guestShare.categories.includes('weight')) ? `
                <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                  <div class="text-[var(--muted-foreground)] flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full" style="background:#14b8a6"></span>
                    <span>${tr('eodWeight')}</span>
                  </div>
                  <div class="text-sm font-bold tabular-nums mt-1">${st.lastWeight !== null ? `${st.lastWeight.toFixed(1)} ${tr('kgUnit')}` : '—'}</div>
                </div>
              ` : ''}

              ${(!ui.guestShare || ui.guestShare.categories.includes('water')) ? `
                <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                  <div class="text-[var(--muted-foreground)] flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full" style="background:#0ea5e9"></span>
                    <span>${tr('eodTotalFluid')}</span>
                  </div>
                  <div class="text-sm font-bold tabular-nums mt-1">${st.waterRaw} ${tr('ml')}</div>
                  ${st.waterEff !== st.waterRaw ? `<div class="text-[var(--muted-foreground)] tabular-nums mt-0.5">${tr('effectiveHydration')}: ${st.waterEff} ${tr('ml')}</div>` : ''}
                </div>
              ` : ''}

              ${(!ui.guestShare || ui.guestShare.categories.includes('diuresis')) ? `
                <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                  <div class="text-[var(--muted-foreground)] flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full" style="background:#6366f1"></span>
                    <span>${tr('eodTotalDiuresis')}</span>
                  </div>
                  <div class="text-sm font-bold tabular-nums mt-1">${st.diuresisTotal} ${tr('ml')}</div>
                  ${st.diuresisCount > 0 ? `<div class="text-[var(--muted-foreground)] tabular-nums mt-0.5">${st.diuresisCount} ${store.state.lang === 'uk' ? 'раз(и)' : 'voids'}${st.diuresisPct !== null ? ` · ${st.diuresisPct}%` : ''}</div>` : ''}
                </div>
              ` : ''}
            </div>

            ${st.fluidBalance !== null && (!ui.guestShare || (ui.guestShare.categories.includes('water') && ui.guestShare.categories.includes('diuresis'))) ? `
              <div class="px-3.5 py-2.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-2 text-xs">
                <span class="text-[var(--muted-foreground)] font-medium">${tr('eodFluidBalance')} (${tr('totalFluidShort')} ${st.waterRaw} − ${tr('cat_diuresis')} ${st.diuresisTotal})</span>
                <span class="font-bold tabular-nums shrink-0" style="color:${balColor}">${balSign}${st.fluidBalance} ${tr('ml')}</span>
              </div>
            ` : ''}
          </div>
        `;
      })() : ''}
    </section>
    </div>
  `;
}

export function renderTimelineItem(e, rank) {
  const c = CAT_MAP[e.category];
  let title = '', sub = '', badge = '';

  if (e.category === 'food') {
    const slot = MEAL_SLOTS.find(s => s.id === e.mealSlot);
    title = `${esc(e.foodName || tr('cat_food'))} ${e.grams ? `<span class="text-[var(--muted-foreground)] font-normal">(${Number(e.grams) || 0} г)</span>` : ''}`;
    sub = rank >= 3
      ? `${Number(e.kcal) || 0} ${tr('kcal')} · ${tr('prot')} ${Number(e.protein) || 0} · ${tr('fat')} ${Number(e.fat) || 0} · ${tr('carb')} ${Number(e.carbs) || 0}`
      : `${Number(e.kcal) || 0} ${tr('kcal')}`;
    if (slot && rank >= 3) badge = `<span class="px-2 py-0.5 rounded-full bg-[var(--secondary)] text-xs text-[var(--muted-foreground)]">${store.state.lang === 'uk' ? slot.uk : slot.en}</span>`;
  } else if (e.category === 'water') {
    const esDrinks = getEntrySettings().water.drinks || [];
    const dr = esDrinks.find(d => d.id === e.drinkType)
      || DRINK_TYPES.find(d => d.id === e.drinkType)
      || (e.drinkType === 'latte' ? { uk: 'Латте / Капучино', en: 'Latte / Cappuccino' } : null)
      || { uk: e.drinkType || tr('cat_water'), en: e.drinkType || tr('cat_water') };
    title = `${esc(store.state.lang === 'uk' ? dr.uk : dr.en)} · ${Number(e.ml) || 0} ${tr('ml')}`;
    sub = rank >= 3 && e.effectiveMl && e.effectiveMl !== e.ml
      ? `${tr('effectiveHydration')}: ${Number(e.effectiveMl) || 0} ${tr('ml')}${e.caffeineMg ? ` · ☕ ${Number(e.caffeineMg) || 0} ${tr('mgCaf')}` : ''}`
      : (e.caffeineMg ? `☕ ${Number(e.caffeineMg) || 0} ${tr('mgCaf')}` : '');
  } else if (e.category === 'diuresis') {
    const normCol = normalizeDiuresisColor(e.diuresisColor);
    const col = DIURESIS_COLORS.find(x => x.id === normCol) || DIURESIS_COLORS[2];
    title = `${tr('cat_diuresis')} · ${Number(e.ml) || 0} ${tr('ml')}`;
    const tags = (e.diuresisTags || []).map(tid => {
      const tg = DIURESIS_TAGS.find(x => x.id === tid);
      return tg ? (store.state.lang === 'uk' ? tg.uk : tg.en) : esc(tid);
    });
    sub = tags.join(' · ');
    badge = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border border-[var(--border)] bg-[var(--card)]"><span class="w-2 h-2 rounded-full" style="background:${col.swatch}"></span>${store.state.lang === 'uk' ? col.uk : col.en}</span>`;
  } else if (e.category === 'temp') {
    const tc = classifyTemp(e.tempC);
    title = `${Number(e.tempC).toFixed(1)} ${tr('tempUnit')}`;
    const mObj = TEMP_METHODS.find(x => x.id === e.method);
    const esSyms = getEntrySettings().temp.symptoms || [];
    const syms = (e.symptoms || []).map(sid => {
      const s = esSyms.find(x => x.id === sid) || TEMP_SYMPTOMS.find(x => x.id === sid);
      return s ? esc(store.state.lang === 'uk' ? s.uk : s.en) : esc(sid);
    });
    sub = [
      mObj ? (store.state.lang === 'uk' ? mObj.uk : mObj.en) : '',
      syms.length ? syms.join(', ') : '',
      e.medTaken ? `💊 ${esc(e.medName || '')} ${esc(e.medDose || '')}` : ''
    ].filter(Boolean).join(' · ');
    if (rank >= 4) badge = `<span class="px-2 py-0.5 rounded-full text-xs font-medium" style="background:${tc.color}22;color:${tc.color}">${tr('tempStates')[tc.key]}</span>`;
  } else if (e.category === 'bp') {
    const cls = classifyBP(e.sys, e.dia);
    title = `${Number(e.sys) || 0}/${Number(e.dia) || 0} ${e.pulse ? `<span class="text-[var(--muted-foreground)] font-normal">· ♥ ${Number(e.pulse) || 0} ${tr('bpm')}</span>` : ''}`;
    const ctxs = (e.bpContext || []).map(cid => {
      const x = BP_CONTEXTS.find(b => b.id === cid);
      return x ? (store.state.lang === 'uk' ? x.uk : x.en) : esc(cid);
    });
    if (e.bpMedTaken) ctxs.push(store.state.lang === 'uk' ? '💊 Ліки від тиску' : '💊 BP Meds');
    sub = ctxs.join(' · ');
    if (rank >= 4) badge = `<span class="px-2 py-0.5 rounded-full text-xs font-medium" style="background:${cls.color}22;color:${cls.color}">${tr('bpZones')[cls.key]}</span>`;
  } else if (e.category === 'spo2') {
    const cls = classifySpo2(e.spo2);
    title = `SpO₂ ${Number(e.spo2) || 0}% ${e.pulse ? `<span class="text-[var(--muted-foreground)] font-normal">· ♥ ${Number(e.pulse) || 0} ${tr('bpm')}</span>` : ''}`;
    const ctxs = (e.spo2Context || []).map(cid => {
      const x = SPO2_CONTEXTS.find(b => b.id === cid);
      return x ? (store.state.lang === 'uk' ? x.uk : x.en) : esc(cid);
    });
    sub = ctxs.join(' · ');
    badge = `<span class="px-2 py-0.5 rounded-full text-xs font-medium" style="background:${cls.color}22;color:${cls.color}">${tr('spo2Zones')[cls.key]}</span>`;
  } else if (e.category === 'stool') {
    const cls = classifyBristol(e.bristol);
    const amt = STOOL_AMOUNTS.find(a => a.id === e.stoolAmount);
    title = `${tr('cat_stool')} · ${tr('stoolTypeShort')} ${cls.type}${amt ? ` <span class="text-[var(--muted-foreground)] font-normal">· ${store.state.lang === 'uk' ? amt.uk : amt.en}</span>` : ''}`;
    const esStoolTags = getEntrySettings().stool.tags || [];
    const tags = (e.stoolTags || []).map(tid => {
      const tg = esStoolTags.find(x => x.id === tid)
        || STOOL_TAGS.find(x => x.id === tid)
        || (tid === 'blood' ? { uk: 'Домішки крові', en: 'Blood traces' } : null);
      return tg ? esc(store.state.lang === 'uk' ? tg.uk : tg.en) : esc(tid);
    });
    sub = [store.state.lang === 'uk' ? cls.uk : cls.en, ...tags].filter(Boolean).join(' · ');
    const sc = e.stoolColor ? STOOL_COLORS.find(x => x.id === e.stoolColor) : null;
    const scDot = sc && sc.id !== 'brown' ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border border-[var(--border)] bg-[var(--card)]"><span class="w-2 h-2 rounded-full" style="background:${sc.swatch}"></span>${store.state.lang === 'uk' ? sc.uk : sc.en}</span>` : '';
    badge = `<span class="px-2 py-0.5 rounded-full text-xs font-medium" style="background:${cls.color}22;color:${cls.color}">${store.state.lang === 'uk' ? cls.zoneUk : cls.zoneEn}</span>${scDot}`;
  } else if (e.category === 'weight') {
    title = `${Number(e.weightKg).toFixed(1)} ${tr('kgUnit')}`;
    const ctxs = (e.weightContext || []).map(cid => {
      const x = WEIGHT_CONTEXTS.find(b => b.id === cid);
      return x ? (store.state.lang === 'uk' ? x.uk : x.en) : esc(cid);
    });
    sub = ctxs.join(' · ');
    const prevW = getPrevWeightEntry(e.date, e.time, e.id);
    if (prevW) {
      const dW = Math.round((Number(e.weightKg) - Number(prevW.weightKg)) * 10) / 10;
      const dCol = dW <= 0 ? '#14b8a6' : '#f59e0b';
      badge = `<span class="px-2 py-0.5 rounded-full text-xs font-medium tabular-nums" style="background:${dCol}22;color:${dCol}">${dW > 0 ? '+' : ''}${dW.toFixed(1)} ${tr('kgUnit')}</span>`;
    } else {
      badge = `<span class="px-2 py-0.5 rounded-full text-xs font-medium" style="background:#14b8a622;color:#14b8a6">${tr('cat_weight')}</span>`;
    }
  } else if (e.category === 'mood') {
    title = esc(e.moodLabel || moodFromCoords(e.moodEnergy || 5, e.moodPleasant || 5, store.state.lang));
    const esTrigs = getEntrySettings().mood.triggers || [];
    const trigs = (e.moodTriggers || []).map(tid => {
      const x = esTrigs.find(m => m.id === tid) || MOOD_TRIGGERS.find(m => m.id === tid);
      return x ? esc(store.state.lang === 'uk' ? x.uk : x.en) : esc(tid);
    });
    sub = rank >= 4
      ? `${store.state.lang === 'uk' ? 'Енергія' : 'Energy'} ${Number(e.moodEnergy) || 5}/10 · ${store.state.lang === 'uk' ? 'Приємність' : 'Pleasant'} ${Number(e.moodPleasant) || 5}/10${trigs.length ? ' · ' + trigs.join(', ') : ''}`
      : trigs.join(', ');
  }

  const hideNotes = ui.guestShare && ui.guestShare.hideNotes;
  const noteHtml = e.note
    ? (hideNotes
      ? `<div class="text-xs italic text-[var(--muted-foreground)] mt-1">🔒 ${tr('hiddenNote')}</div>`
      : `<div class="text-xs text-[var(--muted-foreground)] mt-1">“${esc(e.note)}”</div>`)
    : '';

  const uk = store.state.lang === 'uk';
  const canEdit = !ui.guestShare;
  const swipeReveal = canEdit ? `
      <div class="absolute inset-0 flex items-center justify-between px-4 pointer-events-none">
        <div class="swipe-bg-delete flex items-center gap-1.5 text-red-400 font-bold text-xs opacity-0 transition-opacity duration-150">
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14"/></svg>
          <span>${tr('delete')}</span>
        </div>
        <div class="swipe-bg-edit flex items-center gap-1.5 text-[#c5d882] font-bold text-xs opacity-0 transition-opacity duration-150">
          <span>${uk ? 'Редагувати' : 'Edit'}</span>
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>
        </div>
      </div>` : '';

  return `
    <div class="timeline-item-wrap relative overflow-hidden rounded-2xl transition-[max-height,opacity,margin] duration-200 ease-out" data-entry-id="${esc(e.id)}" data-entry-cat="${e.category}" style="max-height:160px">
      ${swipeReveal}
      <div ${canEdit ? `data-action="open-entry-edit" data-id="${esc(e.id)}"` : ''} class="timeline-item-card relative z-10 p-2.5 sm:p-3 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-2 transition-colors ${canEdit ? 'cursor-pointer hover:border-[var(--muted-foreground)]/40' : ''}" style="will-change:transform">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="flex flex-col items-center shrink-0 w-9">
            <span class="w-2.5 h-2.5 rounded-full" style="background:${c.color}"></span>
            ${rank >= 2 ? `<span class="text-[11px] font-mono text-[var(--muted-foreground)] mt-0.5 tabular-nums">${esc(e.time || '')}</span>` : ''}
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-xs sm:text-[13px] font-bold leading-snug">${title}</span>
              ${badge}
            </div>
            ${sub ? `<div class="text-[11px] text-[var(--muted-foreground)] tabular-nums mt-0.5 leading-snug">${sub}</div>` : ''}
            ${noteHtml}
          </div>
        </div>
        ${canEdit ? `
          <button type="button" data-action="edit-entry" data-id="${esc(e.id)}" aria-label="${tr('editEntry')}" class="w-9 h-9 rounded-xl bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--muted-foreground)]/40 text-sm shrink-0 transition-colors cursor-pointer" title="${tr('editEntry')}">✎</button>
        ` : ''}
      </div>
    </div>
  `;
}
