// Today Dashboard tab — responsive 2-col (mobile) / 3-col (tablet+) zero-scroll grid
import { CAT_MAP, DASH_DEFAULT, DIURESIS_COLORS, BRISTOL_TYPES, STOOL_AMOUNTS } from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import {
  esc, formatElapsedSince, classifyBP, classifyTemp, getTempWidgetStyle, classifySpo2, classifyBristol, moodFromCoords, getDayMoodBackground, getDayDiuresisBarStyle
} from '../core/clinical.js';
import {
  store, ui, versionRank, getActiveCategories,
  loadDashLayout, saveDashLayout, computeDashRows, getDashCols
} from '../core/state.js';
import { getDayStats, getPrevWeightEntry, getStreakStats } from '../core/analytics.js';
import { renderSickModeBanner } from '../components/header.js';
import { renderDashTogglePills } from '../components/forms.js';
import { showToast } from '../components/modals.js';

export function renderDashboardTab() {
  const rank = versionRank(store.state.activeVersion);
  const ds = ui.selectedDate;
  const st = getDayStats(ds);

  const activeCats = getActiveCategories().filter(c => !ui.guestShare || ui.guestShare.categories.includes(c.id));
  const kcalPct = Math.min(100, Math.round((st.kcal / st.kcalGoal) * 100));
  const waterPct = Math.min(100, Math.round((st.waterEff / st.waterGoal) * 100));

  const lastWater = st.byCat.water.length ? st.byCat.water[st.byCat.water.length - 1] : null;
  const lastDiuresis = st.byCat.diuresis.length ? st.byCat.diuresis[st.byCat.diuresis.length - 1] : null;
  const lastTemp = st.byCat.temp.length ? st.byCat.temp[st.byCat.temp.length - 1] : null;
  const lastMed = [...st.byCat.temp].reverse().find(e => e.medTaken) || null;
  const lastBp = st.byCat.bp.length ? st.byCat.bp[st.byCat.bp.length - 1] : null;
  const lastSpo2 = st.byCat.spo2.length ? st.byCat.spo2[st.byCat.spo2.length - 1] : null;
  const lastStool = st.byCat.stool.length ? st.byCat.stool[st.byCat.stool.length - 1] : null;
  const lastWeightToday = st.byCat.weight.length ? st.byCat.weight[st.byCat.weight.length - 1] : null;
  const lastWeightAny = lastWeightToday || getPrevWeightEntry(ds, '23:59');
  const prevWeightBefore = lastWeightAny ? getPrevWeightEntry(lastWeightAny.date, lastWeightAny.time, lastWeightAny.id) : null;
  const weightDelta = (lastWeightAny && prevWeightBefore) ? Math.round((Number(lastWeightAny.weightKg) - Number(prevWeightBefore.weightKg)) * 10) / 10 : null;
  const lastMood = st.byCat.mood.length ? st.byCat.mood[st.byCat.mood.length - 1] : null;

  const lastWaterElapsed = lastWater ? formatElapsedSince(ds, lastWater.time, store.state.lang) : '';
  const lastDiuresisElapsed = lastDiuresis ? formatElapsedSince(ds, lastDiuresis.time, store.state.lang) : '';
  const lastMedElapsed = lastMed ? formatElapsedSince(ds, lastMed.time, store.state.lang) : '';
  const diuresisQuickList = [...new Set([...(store.state.profile.diuresisPresets || [150, 250, 350]), 500])];
  const selDiurColor = DIURESIS_COLORS.find(c => c.id === ui.widgetDiuresisColor) || DIURESIS_COLORS[1];

  const bpCls = lastBp ? classifyBP(lastBp.sys, lastBp.dia) : null;
  const spo2Cls = lastSpo2 ? classifySpo2(lastSpo2.spo2) : null;
  const stoolCls = lastStool ? classifyBristol(lastStool.bristol) : null;
  const stoolAmt = lastStool ? STOOL_AMOUNTS.find(a => a.id === lastStool.stoolAmount) : null;
  const tempCls = lastTemp ? classifyTemp(lastTemp.tempC) : null;
  const tempTheme = getTempWidgetStyle(lastTemp ? lastTemp.tempC : null);
  const moodE = lastMood ? (lastMood.moodEnergy ?? 5) : 5;
  const moodP = lastMood ? (lastMood.moodPleasant ?? 5) : 5;
  const moodLabel = lastMood ? (lastMood.moodLabel || moodFromCoords(moodE, moodP, store.state.lang)) : null;
  const moodBg = getDayMoodBackground(st.byCat.mood);

  const missingCats = activeCats.filter(c => (st.byCat[c.id] || []).length === 0);
  const balSign = st.fluidBalance !== null ? (st.fluidBalance > 0 ? '+' : '') : '';

  const uk = store.state.lang === 'uk';
  const streak = getStreakStats();
  const edit = !!ui.dashEdit && !ui.guestShare;
  const layout = loadDashLayout();
  const has = (id) => !ui.guestShare || ui.guestShare.categories.includes(id);
  const diuGoal = Math.max(50, Math.round(Number(store.state.profile.diuresisGoal) || 1500));
  const diuPct = st.waterRaw > 0
    ? Math.min(100, Math.round((st.diuresisTotal / st.waterRaw) * 100))
    : Math.min(100, Math.round((st.diuresisTotal / diuGoal) * 100));
  const diuBar = getDayDiuresisBarStyle(st.byCat.diuresis);
  const isCatEmpty = (id) => (st.byCat[id] || []).length === 0;
  const bar = (pct, fillStyle, label) => pct <= 0 ? `
    <div class="w-full dash-bar rounded-full hatch-track overflow-hidden flex items-center px-2.5 shrink-0 border border-[var(--border)]" style="background-color:var(--background)">
      <span class="text-[10px] sm:text-[11px] font-bold tabular-nums text-[var(--muted-foreground)]">${label}</span>
    </div>` : `
    <div class="w-full dash-bar rounded-full hatch-track overflow-hidden flex items-center shrink-0" style="background-color:${fillStyle.track || 'var(--secondary)'}">
      <div class="h-full rounded-full ${fillStyle.cls || ''} flex items-center px-2.5 text-[10px] sm:text-[11px] font-extrabold tabular-nums whitespace-nowrap overflow-hidden transition-all duration-300" style="width:${Math.max(22, pct)}%;${fillStyle.style || ''}">${label}</div>
    </div>`;

  const renderEmptyBody = (corner, sz, { id, placeholder, sub }) => {
    const cat = CAT_MAP[id];
    const kpiCls = sz === '1x1' ? 'dash-kpi-sm' : 'dash-kpi-lg';
    return `
      <div class="flex items-start justify-between gap-1.5 min-w-0">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="w-2 h-2 rounded-full shrink-0 opacity-70" style="background:${cat ? cat.color : 'var(--muted-foreground)'}" aria-hidden="true"></span>
          <h2 class="text-sm sm:text-base font-extrabold tracking-tight leading-tight truncate">${tr('cat_' + id)}</h2>
        </div>${corner}
      </div>
      <div class="min-w-0 space-y-0.5">
        <div class="${kpiCls} font-extrabold tracking-tight tabular-nums text-[var(--muted-foreground)] leading-none truncate">${placeholder}</div>
        <div class="text-[11px] sm:text-xs text-[var(--muted-foreground)] truncate">${sub}</div>
      </div>`;
  };

  const WIDGETS = {
    diuresis: {
      show: rank >= 5 && has('diuresis'),
      empty: isCatEmpty('diuresis'),
      cls: 'text-white', style: 'background:var(--ed-charcoal);border:1px solid var(--border)',
      html: (corner, sz) => isCatEmpty('diuresis')
        ? renderEmptyBody(corner, sz, {
            id: 'diuresis',
            placeholder: `— <span class="text-xs sm:text-sm font-semibold">/ ${diuGoal} ${tr('ml')}</span>`,
            sub: tr('dashEmpty')
          })
        : `
        <div class="flex items-start justify-between gap-1.5 min-w-0">
          <div class="min-w-0">
            <h2 class="text-sm sm:text-base font-extrabold tracking-tight leading-tight truncate">${tr('cat_diuresis')}</h2>
            <div class="text-[11px] sm:text-xs font-semibold tabular-nums mt-0.5 truncate" style="color:var(--ed-matcha)">${st.diuresisCount} ${uk ? 'раз(и)' : 'voids'}</div>
          </div>${corner}
        </div>
        <div class="${sz === '1x1' ? 'dash-kpi-sm' : 'dash-kpi-lg'} font-extrabold tracking-tight tabular-nums leading-none truncate">${st.diuresisTotal}<span class="text-xs sm:text-sm font-medium text-white/75"> / ${diuGoal} ${tr('ml')}</span></div>
        ${bar(diuPct, { cls: '', style: `background:${diuBar.background};color:${diuBar.color}`, track: 'rgba(255,255,255,0.12)' }, `${diuPct}%`)}`
    },
    water: {
      show: has('water'),
      empty: isCatEmpty('water'),
      cls: 'bg-[var(--card)]', style: '',
      html: (corner, sz) => isCatEmpty('water')
        ? renderEmptyBody(corner, sz, {
            id: 'water',
            placeholder: `— <span class="text-xs sm:text-sm font-semibold">/ ${st.waterGoal} ${tr('ml')}</span>`,
            sub: tr('dashEmpty')
          })
        : `
        <div class="flex items-start justify-between gap-1.5 min-w-0">
          <div class="min-w-0">
            <h2 class="text-sm sm:text-base font-extrabold tracking-tight leading-tight truncate">${tr('cat_water')}</h2>
            <div class="text-[11px] sm:text-xs text-[var(--muted-foreground)] tabular-nums mt-0.5 truncate">${lastWaterElapsed ? `🕒 ${lastWaterElapsed}` : (st.caffeine > 0 ? `☕ ${st.caffeine} ${tr('mgCaf')}` : '')}</div>
          </div>${corner}
        </div>
        <div class="${sz === '1x1' ? 'dash-kpi-sm' : 'dash-kpi-lg'} font-extrabold tracking-tight tabular-nums leading-none truncate">${st.waterEff}<span class="text-xs sm:text-sm font-semibold text-[var(--muted-foreground)]"> / ${st.waterGoal} ${tr('ml')}</span></div>
        ${bar(waterPct, { cls: 'hatch-matcha', style: 'color:#1c1c1e' }, `${waterPct}%`)}`
    },
    food: {
      show: has('food'),
      empty: isCatEmpty('food'),
      cls: '', style: 'background:var(--ed-matcha);color:#1c1c1e',
      html: (corner, sz) => isCatEmpty('food')
        ? renderEmptyBody(corner, sz, {
            id: 'food',
            placeholder: `— <span class="text-xs sm:text-sm font-semibold">/ ${st.kcalGoal} ${tr('kcal')}</span>`,
            sub: tr('dashEmpty'),
            showEmptyBar: false
          })
        : `
        <div class="flex items-start justify-between gap-1.5 min-w-0">
          <div class="min-w-0">
            <h2 class="text-sm sm:text-base font-extrabold tracking-tight leading-tight truncate">${tr('cat_food')} <span class="text-[11px] sm:text-xs font-bold opacity-70 tabular-nums">${kcalPct}%</span></h2>
          </div>${corner}
        </div>
        <div class="${sz === '1x1' ? 'dash-kpi-sm' : 'dash-kpi-lg'} font-extrabold tracking-tight tabular-nums truncate">${st.kcal} <span class="text-xs sm:text-sm font-semibold opacity-70">/ ${st.kcalGoal} ${tr('kcal')}</span></div>
        <div class="flex items-center gap-1 text-[10px] sm:text-[11px] font-bold tabular-nums overflow-hidden">
          <span class="px-1.5 sm:px-2 py-0.5 rounded-full bg-white/65 whitespace-nowrap">${tr('prot')} ${st.protein}</span>
          <span class="px-1.5 sm:px-2 py-0.5 rounded-full bg-white/65 whitespace-nowrap">${tr('fat')} ${st.fat}</span>
          <span class="px-1.5 sm:px-2 py-0.5 rounded-full bg-white/65 whitespace-nowrap">${tr('carb')} ${st.carbs}</span>
        </div>`
    },
    mood: {
      show: has('mood'),
      empty: isCatEmpty('mood'),
      cls: 'text-white', style: `background:${moodBg}`,
      html: (corner, sz) => isCatEmpty('mood')
        ? renderEmptyBody(corner, sz, {
            id: 'mood',
            placeholder: '—',
            sub: tr('dashEmpty'),
            showEmptyBar: false
          })
        : `
        <div class="flex items-start justify-between gap-1.5 min-w-0">
          <h2 class="text-sm sm:text-base font-extrabold tracking-tight leading-tight truncate">${tr('cat_mood')}</h2>${corner}
        </div>
        <div class="min-w-0">
          <div class="${sz === '1x1' ? 'dash-mood-sm' : 'dash-mood-lg'} font-extrabold line-clamp-2">${esc(moodLabel)}</div>
          <div class="text-[11px] sm:text-xs text-white/95 mt-0.5 tabular-nums truncate">E ${moodE} · P ${moodP} · ${lastMood.time}</div>
        </div>`
    },
    temp: {
      show: has('temp'),
      empty: isCatEmpty('temp'),
      cls: tempTheme.cls, style: tempTheme.style,
      html: (corner, sz) => isCatEmpty('temp')
        ? renderEmptyBody(corner, sz, {
            id: 'temp',
            placeholder: '—°C',
            sub: tr('dashEmpty'),
            showEmptyBar: false
          })
        : `
        <div class="flex items-start justify-between gap-1.5 min-w-0">
          <h2 class="text-sm sm:text-base font-extrabold tracking-tight leading-tight truncate">${tr('cat_temp')}</h2>${corner}
        </div>
        <div class="min-w-0">
          <div class="${sz === '1x1' ? 'dash-kpi-sm' : 'dash-kpi-lg'} font-extrabold tracking-tight tabular-nums">${lastTemp.tempC.toFixed(1)}°C</div>
          <div class="text-[11px] sm:text-xs font-semibold mt-0.5 ${tempTheme.subCls} truncate">${tr('tempStates')[tempCls.key]} · ${lastMed && lastMedElapsed ? `💊 ${lastMedElapsed}` : lastTemp.time}</div>
        </div>`
    },
    bp: {
      show: has('bp'),
      empty: isCatEmpty('bp'),
      cls: 'bg-[var(--card)]', style: '',
      html: (corner, sz) => isCatEmpty('bp')
        ? renderEmptyBody(corner, sz, {
            id: 'bp',
            placeholder: '—/—',
            sub: tr('dashEmpty'),
            showEmptyBar: false
          })
        : `
        <div class="flex items-start justify-between gap-1.5 min-w-0">
          <h2 class="text-sm sm:text-base font-extrabold tracking-tight leading-tight truncate">${tr('cat_bp')}</h2>${corner}
        </div>
        <div class="min-w-0">
          <div class="${sz === '1x1' ? 'dash-kpi-sm' : 'dash-kpi-lg'} font-extrabold tracking-tight tabular-nums">${lastBp.sys}/${lastBp.dia}</div>
          <div class="text-[11px] sm:text-xs font-semibold mt-0.5 truncate" style="color:${bpCls.color}">${tr('bpZones')[bpCls.key]}${lastBp.pulse ? ` · ♥ ${lastBp.pulse}` : ''}</div>
        </div>`
    },
    spo2: {
      show: has('spo2'),
      empty: isCatEmpty('spo2'),
      cls: 'bg-[var(--card)]', style: '',
      html: (corner, sz) => isCatEmpty('spo2')
        ? renderEmptyBody(corner, sz, {
            id: 'spo2',
            placeholder: `— <span class="text-xs sm:text-sm font-semibold">%</span>`,
            sub: tr('dashEmpty'),
            showEmptyBar: false
          })
        : `
        <div class="flex items-start justify-between gap-1.5 min-w-0">
          <h2 class="text-sm sm:text-base font-extrabold tracking-tight leading-tight truncate">${tr('cat_spo2')}</h2>${corner}
        </div>
        <div class="min-w-0">
          <div class="${sz === '1x1' ? 'dash-kpi-sm' : 'dash-kpi-lg'} font-extrabold tracking-tight tabular-nums">${lastSpo2.spo2}<span class="text-xs sm:text-sm font-semibold text-[var(--muted-foreground)]">%</span></div>
          <div class="text-[11px] sm:text-xs font-semibold mt-0.5 truncate" style="color:${spo2Cls.color}">${tr('spo2Zones')[spo2Cls.key]}${lastSpo2.pulse ? ` · ♥ ${lastSpo2.pulse}` : ''}</div>
        </div>`
    },
    stool: {
      show: has('stool'),
      empty: isCatEmpty('stool'),
      cls: 'bg-[var(--card)]', style: '',
      html: (corner, sz) => isCatEmpty('stool')
        ? renderEmptyBody(corner, sz, {
            id: 'stool',
            placeholder: '—',
            sub: tr('dashEmpty'),
            showEmptyBar: false
          })
        : `
        <div class="flex items-start justify-between gap-1.5 min-w-0">
          <div class="min-w-0">
            <h2 class="text-sm sm:text-base font-extrabold tracking-tight leading-tight truncate">${tr('cat_stool')}</h2>
            <div class="text-[11px] sm:text-xs font-semibold tabular-nums mt-0.5 truncate" style="color:var(--stool-text)">${st.stoolCount} ${uk ? 'раз(и)' : 'times'}</div>
          </div>${corner}
        </div>
        ${sz === '1x1' ? `
          <div class="flex flex-col min-w-0">
            <span class="dash-kpi-sm font-extrabold tracking-tight tabular-nums">${tr('stoolTypeShort')} ${lastStool.bristol}</span>
            <span class="text-[11px] sm:text-xs font-semibold mt-0.5 truncate" style="color:${stoolCls.color}">${uk ? stoolCls.zoneUk : stoolCls.zoneEn}</span>
          </div>
        ` : `
          <div class="flex items-baseline gap-2 min-w-0">
            <span class="dash-kpi-lg font-extrabold tracking-tight tabular-nums shrink-0">${tr('stoolTypeShort')} ${lastStool.bristol}</span>
            <span class="text-[11px] sm:text-xs font-semibold truncate" style="color:${stoolCls.color}">${uk ? stoolCls.zoneUk : stoolCls.zoneEn}${stoolAmt ? ` · ${uk ? stoolAmt.uk : stoolAmt.en}` : ''}</span>
          </div>
          <div class="grid grid-cols-7 gap-1 shrink-0" aria-label="${tr('bristolTitle')}">
            ${BRISTOL_TYPES.map(b => {
              const active = b.type === Number(lastStool.bristol);
              return `<span class="h-4 sm:h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold tabular-nums transition" style="${active ? `background:${b.color};color:#fff;` : 'background:var(--background);color:var(--muted-foreground);opacity:0.65;'}">${b.type}</span>`;
            }).join('')}
          </div>
        `}`
    },
    weight: {
      show: has('weight'),
      empty: isCatEmpty('weight'),
      cls: 'bg-[var(--card)]', style: '',
      html: (corner, sz) => isCatEmpty('weight')
        ? renderEmptyBody(corner, sz, {
            id: 'weight',
            placeholder: `— <span class="text-xs sm:text-sm font-semibold">${tr('kgUnit')}</span>`,
            sub: lastWeightAny ? `${tr('dashLastWeight')}: ${Number(lastWeightAny.weightKg).toFixed(1)} ${tr('kgUnit')}` : tr('dashEmpty'),
            showEmptyBar: false
          })
        : `
        <div class="flex items-start justify-between gap-1.5 min-w-0">
          <h2 class="text-sm sm:text-base font-extrabold tracking-tight leading-tight truncate">${tr('cat_weight')}</h2>${corner}
        </div>
        <div class="min-w-0">
          <div class="${sz === '1x1' ? 'dash-kpi-sm' : 'dash-kpi-lg'} font-extrabold tracking-tight tabular-nums">${Number(lastWeightToday.weightKg).toFixed(1)}<span class="text-xs sm:text-sm font-semibold text-[var(--muted-foreground)]"> ${tr('kgUnit')}</span></div>
          <div class="text-[11px] sm:text-xs font-semibold mt-0.5 truncate tabular-nums" style="color:${weightDelta !== null ? (weightDelta <= 0 ? 'var(--success-text)' : 'var(--warning-text)') : 'var(--muted-foreground)'}">${weightDelta !== null ? `${weightDelta > 0 ? '+' : ''}${weightDelta.toFixed(1)} ${tr('kgUnit')} · ` : ''}${lastWeightToday.time}</div>
        </div>`
    }
  };

  const sizeLabel = { '1x1': '▫︎', '2x1': '▭', '2x2': '▣' };
  const visibleWidgets = layout.filter(w => w.enabled !== false && WIDGETS[w.id] && WIDGETS[w.id].show);
  const cols = getDashCols();
  const totalRows = computeDashRows(visibleWidgets, cols);
  const widgetsHtml = visibleWidgets.map(w => {
    const def = WIDGETS[w.id];
    const [rawCs, rs] = w.size.split('x').map(Number);
    const cs = Math.min(cols, Math.max(1, rawCs || 1));
    const isEmpty = !!def.empty;
    const corner = edit
      ? `<div class="flex items-center gap-1 shrink-0">
          <button data-action="dash-resize" data-id="${w.id}" aria-label="${uk ? 'Змінити розмір віджета' : 'Resize widget'}" class="dash-resize tap-expand w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-[#1e1e20] inline-flex items-center justify-center shrink-0 text-sm font-bold cursor-pointer">${sizeLabel[w.size]}</button>
          <button data-action="dash-toggle" data-id="${w.id}" aria-label="${uk ? 'Сховати віджет' : 'Hide widget'}" class="tap-expand w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 text-[#b91c1c] inline-flex items-center justify-center shrink-0 text-xs font-black cursor-pointer">✕</button>
        </div>`
      : isEmpty
      ? `<span class="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)] inline-flex items-center justify-center shrink-0"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M12 5v14M5 12h14"/></svg></span>`
      : `<span class="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-[#1e1e20] inline-flex items-center justify-center shrink-0">${ICO.arrowUR}</span>`;
    const act = (!edit && !ui.guestShare) ? `data-action="open-widget-screen" data-cat="${w.id}" role="button" tabindex="0"` : '';
    const cardCls = isEmpty ? 'dash-widget-empty' : def.cls;
    const cardStyle = isEmpty ? '' : def.style;
    return `
      <section data-widget="${w.id}" ${isEmpty ? 'data-empty="true"' : ''} ${act} class="dash-widget ed-card ${!ui.guestShare && !edit ? 'ed-card-interactive' : ''} ${edit ? 'dash-edit' : ''} ${cardCls} flex flex-col justify-between gap-1"
        style="grid-column:span ${cs};grid-row:span ${rs};${cardStyle}">
        ${def.html(corner, w.size)}
      </section>`;
  }).join('');

  return `
    <div class="flex-1 min-h-0 flex flex-col gap-2 animate-fade">
      ${renderSickModeBanner()}

      <div class="flex items-center gap-2 shrink-0 overflow-x-auto no-scrollbar">
        ${edit ? `
          <span class="text-xs font-semibold text-[var(--muted-foreground)] shrink-0">${uk ? 'Перетягуйте, змінюйте розмір' : 'Drag to reorder, tap to resize'}</span>
          <button data-action="dash-reset" class="ml-auto min-h-[40px] px-3.5 py-1.5 rounded-full bg-[var(--card)] text-xs font-semibold shrink-0 cursor-pointer">${uk ? 'Скинути' : 'Reset'}</button>
          <button data-action="dash-done" class="min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">${uk ? 'Готово' : 'Done'}</button>
        ` : `
          <button data-action="open-achievements" aria-label="${tr('streakTitle')}: ${streak.current}" class="inline-flex items-center gap-1.5 min-h-[40px] pl-3 pr-2 py-1.5 rounded-full bg-[var(--card)] text-xs font-semibold shrink-0 cursor-pointer transition hover:opacity-85">
            <span class="inline-flex items-center shrink-0" style="color:${streak.current > 0 ? 'var(--streak-text)' : 'var(--muted-foreground)'}">${ICO.flame}</span>
            <span>${tr('streakTitle')}</span>
            <span class="min-w-6 h-6 px-1.5 rounded-full inline-flex items-center justify-center text-[11px] font-extrabold tabular-nums" style="${streak.current > 0 && streak.loggedToday ? 'background:rgba(249,115,22,0.18);color:var(--streak-text)' : 'background:var(--background);color:var(--foreground)'}">${streak.current}</span>
          </button>
          ${!ui.guestShare ? `<button data-action="dash-edit" class="ml-auto inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full bg-[var(--card)] text-xs font-semibold shrink-0 cursor-pointer transition hover:opacity-85">✎ <span>${uk ? 'Віджети' : 'Widgets'}</span></button>` : ''}
        `}
      </div>
      ${edit ? `<div class="flex flex-wrap items-center gap-1.5 shrink-0">${renderDashTogglePills(layout)}</div>` : ''}

      <section class="dash-grid flex-1 min-h-0" style="--dash-rows:${totalRows}">${widgetsHtml}</section>
    </div>
  `;
}

export function initDashInteractions(render) {
  let pressTimer = null, startX = 0, startY = 0, dragEl = null, suppressUntil = 0;
  const cancelPress = () => { clearTimeout(pressTimer); pressTimer = null; };

  // Block normal widget clicks while editing / right after a long press
  document.addEventListener('click', (ev) => {
    if (Date.now() < suppressUntil) { ev.stopPropagation(); ev.preventDefault(); return; }
    if (ui.dashEdit && ev.target.closest('.dash-grid') && !ev.target.closest('[data-action^="dash-"]')) {
      ev.stopPropagation(); ev.preventDefault();
    }
  }, true);

  document.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-action^="dash-"]');
    if (!btn) return;
    const act = btn.dataset.action;
    if (act === 'dash-edit') { ui.dashEdit = true; render(); }
    else if (act === 'dash-done') { ui.dashEdit = false; render(); }
    else if (act === 'dash-reset') { saveDashLayout(DASH_DEFAULT.map(d => ({ ...d }))); render(); }
    else if (act === 'dash-resize') {
      const l = loadDashLayout();
      const w = l.find(x => x.id === btn.dataset.id);
      if (w) { const order = ['1x1', '2x1', '2x2']; w.size = order[(order.indexOf(w.size) + 1) % 3]; saveDashLayout(l); render(); }
    }
    else if (act === 'dash-toggle') {
      const l = loadDashLayout();
      const w = l.find(x => x.id === btn.dataset.id);
      if (!w) return;
      const rank = versionRank(store.state.activeVersion);
      const availEnabled = l.filter(x => x.enabled !== false && !(x.id === 'diuresis' && rank < 5) && (!ui.guestShare || ui.guestShare.categories.includes(x.id))).length;
      if (w.enabled !== false && availEnabled <= 1) {
        showToast(store.state.lang === 'uk' ? 'Залиште хоча б 1 віджет' : 'Keep at least 1 widget');
        return;
      }
      w.enabled = w.enabled === false ? true : false;
      saveDashLayout(l);
      render();
    }
  });

  document.addEventListener('contextmenu', (ev) => { if (ev.target.closest('.dash-widget')) ev.preventDefault(); });

  document.addEventListener('pointerdown', (ev) => {
    const w = ev.target.closest('.dash-widget');
    if (!w || ui.guestShare) return;
    if (ui.dashEdit) {
      if (ev.target.closest('[data-action="dash-resize"], [data-action="dash-toggle"]')) return;
      dragEl = w; w.classList.add('dash-dragging');
      return;
    }
    startX = ev.clientX; startY = ev.clientY;
    cancelPress();
    pressTimer = setTimeout(() => {
      pressTimer = null; suppressUntil = Date.now() + 700;
      ui.dashEdit = true; render();
      if (navigator.vibrate) navigator.vibrate(15);
    }, 520);
  });
  document.addEventListener('pointermove', (ev) => {
    if (pressTimer && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) cancelPress();
    if (!dragEl) return;
    const under = document.elementFromPoint(ev.clientX, ev.clientY);
    const target = under && under.closest('.dash-widget');
    if (!target || target === dragEl || target.parentNode !== dragEl.parentNode) return;
    const kids = [...dragEl.parentNode.children];
    if (kids.indexOf(dragEl) < kids.indexOf(target)) target.after(dragEl); else target.before(dragEl);
  });
  const endPress = () => {
    cancelPress();
    if (!dragEl) return;
    const ids = [...dragEl.parentNode.children].map(c => c.dataset.widget);
    dragEl.classList.remove('dash-dragging'); dragEl = null;
    const l = loadDashLayout();
    const next = ids.map(id => l.find(w => w.id === id)).filter(Boolean);
    l.forEach(w => { if (!next.includes(w)) next.push(w); });
    saveDashLayout(next); render();
  };
  document.addEventListener('pointerup', endPress);
  document.addEventListener('pointercancel', endPress);
}
