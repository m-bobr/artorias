// Toast notifications & secondary modals (Version Manager, Recipe Builder, Reports)
import { VERSIONS, CAT_MAP, DIURESIS_COLORS } from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { esc, addDays, todayStr, calcNutrition, classifyBP } from '../core/clinical.js';
import { store, ui, versionRank } from '../core/state.js';
import { loadSnapshots } from '../core/storage.js';
import { getVisibleEntries, getDayStats } from '../core/analytics.js';
import { searchLocalFoods } from '../core/food-api.js';

export function showToast(msg) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.className = 'max-w-full break-words px-3.5 py-2 rounded-xl bg-[var(--card)] border border-[var(--border)] shadow-lg text-xs font-medium text-[var(--foreground)] animate-sheet';
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.25s'; setTimeout(() => el.remove(), 260); }, 2300);
}

export function renderVersionsModal() {
  const snaps = loadSnapshots();
  return `
    <div class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" data-action="close-modal-bg">
      <div role="dialog" aria-modal="true" aria-labelledby="versions-modal-title" class="w-full sm:max-w-lg bg-[var(--card)] border border-[var(--border)] rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[88vh] flex flex-col animate-sheet">
        <div class="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
          <div class="min-w-0">
            <h3 id="versions-modal-title" class="text-sm font-bold">${tr('versionManager')}</h3>
            <p class="text-xs text-[var(--muted-foreground)] mt-0.5">${tr('versionManagerDesc')}</p>
          </div>
          <button data-action="close-modal" aria-label="${tr('close')}" class="w-10 h-10 rounded-full inline-flex items-center justify-center hover:bg-[var(--background)] cursor-pointer shrink-0">${ICO.close}</button>
        </div>
        <div class="p-4 overflow-y-auto space-y-4">
          <div class="space-y-2">
            ${[...VERSIONS].reverse().map(v => {
              const isCur = store.state.activeVersion === v.id;
              return `
                <div class="p-3 rounded-xl border ${isCur ? 'border-[var(--primary)] bg-[var(--primary-soft)]' : 'border-[var(--border)] bg-[var(--background)]'}">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      <span class="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)]">${v.id}</span>
                      <span class="text-xs font-bold">${store.state.lang === 'uk' ? v.titleUk : v.titleEn}</span>
                    </div>
                    ${isCur
                      ? `<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)]">${tr('activeBadge')}</span>`
                      : `<button data-action="switch-version" data-ver="${v.id}" class="min-h-[40px] px-3.5 py-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] text-xs font-semibold cursor-pointer shrink-0">${tr('switchToBtn')}</button>`
                    }
                  </div>
                  <p class="text-xs text-[var(--muted-foreground)] mt-1.5 leading-relaxed">${store.state.lang === 'uk' ? v.descUk : v.descEn}</p>
                </div>
              `;
            }).join('')}
          </div>

          <div class="pt-3 border-t border-[var(--border)] space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold">${tr('snapshotsTitle')}</span>
              <button data-action="create-snapshot" class="min-h-[40px] px-3.5 py-1.5 rounded-full bg-[var(--secondary)] text-[var(--secondary-foreground)] text-xs font-semibold cursor-pointer">${tr('createSnapshotBtn')}</button>
            </div>
            ${snaps.length === 0 ? `<p class="text-xs text-[var(--muted-foreground)]">—</p>` : snaps.map(sn => `
              <div class="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-2 text-xs">
                <div class="min-w-0">
                  <div class="font-semibold">${esc(sn.label)} <span class="font-mono text-[var(--muted-foreground)]">(${sn.version})</span></div>
                  <div class="text-[var(--muted-foreground)]">${sn.createdAt.slice(0, 16).replace('T', ' ')} · ${sn.entryCount} ${store.state.lang === 'uk' ? 'записів' : 'entries'}</div>
                </div>
                <button data-action="restore-snapshot" data-id="${sn.id}" class="min-h-[40px] px-3 py-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] font-medium cursor-pointer shrink-0">${tr('restoreBtn')}</button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderRecipeModal() {
  const ingSearchResults = searchLocalFoods(ui.recipeIngSearch).slice(0, 6);
  const totalG = ui.recipeIngredients.reduce((s, it) => s + Number(it.grams || 0), 0);
  const sum = ui.recipeIngredients.reduce((acc, it) => {
    const n = calcNutrition(it.food, it.grams);
    acc.kcal += n.kcal; acc.p += n.protein; acc.f += n.fat; acc.c += n.carbs; acc.fiber += n.fiber;
    return acc;
  }, { kcal: 0, p: 0, f: 0, c: 0, fiber: 0 });
  const per100 = totalG > 0 ? {
    kcal: Math.round(sum.kcal / totalG * 100),
    p: Math.round(sum.p / totalG * 1000) / 10,
    f: Math.round(sum.f / totalG * 1000) / 10,
    c: Math.round(sum.c / totalG * 1000) / 10,
    fiber: Math.round(sum.fiber / totalG * 1000) / 10
  } : { kcal: 0, p: 0, f: 0, c: 0, fiber: 0 };

  return `
    <div class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" data-action="close-modal-bg">
      <div role="dialog" aria-modal="true" aria-labelledby="recipe-modal-title" class="w-full sm:max-w-lg bg-[var(--card)] border border-[var(--border)] rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[88vh] flex flex-col animate-sheet">
        <div class="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
          <h3 id="recipe-modal-title" class="text-sm font-bold">${tr('recipeTitle')}</h3>
          <button data-action="back-to-qa" aria-label="${tr('close')}" class="w-10 h-10 rounded-full inline-flex items-center justify-center hover:bg-[var(--background)] cursor-pointer shrink-0">${ICO.close}</button>
        </div>
        <div class="p-4 overflow-y-auto space-y-3 text-xs">
          <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--background)] border border-[var(--border)]">
            <button data-action="recipe-mode" data-mode="multi" aria-pressed="${ui.recipeMode === 'multi' ? 'true' : 'false'}" class="min-h-[40px] py-1.5 rounded-lg font-semibold cursor-pointer ${ui.recipeMode === 'multi' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">${tr('recipeModeMulti')}</button>
            <button data-action="recipe-mode" data-mode="simple" aria-pressed="${ui.recipeMode === 'simple' ? 'true' : 'false'}" class="min-h-[40px] py-1.5 rounded-lg font-semibold cursor-pointer ${ui.recipeMode === 'simple' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)]'}">${tr('recipeModeSimple')}</button>
          </div>
          <input id="rec-name" type="text" value="${esc(ui.recipeName)}" placeholder="${tr('recipeNamePh')}" aria-label="${tr('recipeNamePh')}" class="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm" />

          ${ui.recipeMode === 'simple' ? `
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <label class="space-y-1"><span class="text-[var(--muted-foreground)]">${tr('kcal')}/100г</span><input id="rec-kcal" type="number" value="${ui.recipeSimple.kcal}" class="w-full px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] tabular-nums" /></label>
              <label class="space-y-1"><span class="text-[var(--muted-foreground)]">${tr('prot')}</span><input id="rec-p" type="number" step="0.1" value="${ui.recipeSimple.p}" class="w-full px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] tabular-nums" /></label>
              <label class="space-y-1"><span class="text-[var(--muted-foreground)]">${tr('fat')}</span><input id="rec-f" type="number" step="0.1" value="${ui.recipeSimple.f}" class="w-full px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] tabular-nums" /></label>
              <label class="space-y-1"><span class="text-[var(--muted-foreground)]">${tr('carb')}</span><input id="rec-c" type="number" step="0.1" value="${ui.recipeSimple.c}" class="w-full px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] tabular-nums" /></label>
            </div>
          ` : `
            <div class="space-y-2">
              <input id="rec-ing-search" type="text" value="${esc(ui.recipeIngSearch)}" placeholder="${tr('foodSearchPh')}" aria-label="${tr('foodSearchPh')}" class="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)]" />
              <div class="flex flex-wrap gap-1.5">
                ${ingSearchResults.map(f => `
                  <button data-action="rec-add-ing" data-id="${f.id}" class="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[var(--ed-matcha)] cursor-pointer">+ ${esc(store.state.lang === 'uk' ? f.uk : f.en)}</button>
                `).join('')}
              </div>
              ${ui.recipeIngredients.length ? `
                <div class="space-y-1.5 pt-2">
                  ${ui.recipeIngredients.map((it, idx) => `
                    <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--background)] border border-[var(--border)]">
                      <span class="truncate font-medium">${esc(store.state.lang === 'uk' ? it.food.uk : it.food.en)}</span>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <input data-action="rec-ing-g" data-idx="${idx}" type="number" min="1" value="${it.grams}" aria-label="${esc(store.state.lang === 'uk' ? it.food.uk : it.food.en)} (g)" class="w-16 min-h-[36px] px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] text-right tabular-nums" />
                        <span>г</span>
                        <button data-action="rec-del-ing" data-idx="${idx}" aria-label="${tr('delete')}" class="tap-expand w-7 h-7 rounded-full inline-flex items-center justify-center text-[var(--danger-text)] hover:bg-[var(--card)] cursor-pointer">✕</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
                <div id="rec-total-preview" class="p-2.5 rounded-xl bg-[var(--background)] border border-[#10b981]/40">
                  <div>${store.state.lang === 'uk' ? 'Разом' : 'Total'}: <strong>${totalG} г</strong> → <strong>${per100.kcal} ${tr('kcal')}</strong> / 100 г (${tr('prot')} ${per100.p} · ${tr('fat')} ${per100.f} · ${tr('carb')} ${per100.c})</div>
                </div>
              ` : ''}
            </div>
          `}
        </div>
        <div class="px-4 py-3 border-t border-[var(--border)] flex justify-end gap-2 modal-footer-safe">
          <button data-action="back-to-qa" class="min-h-[40px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] text-xs font-semibold cursor-pointer">${tr('cancel')}</button>
          <button data-action="save-recipe" class="min-h-[40px] px-4 py-2 rounded-full text-xs font-bold cursor-pointer hover:opacity-90" style="background:var(--ed-matcha);color:#1c1c1e">${tr('saveToMyFoods')}</button>
        </div>
      </div>
    </div>
  `;
}

export function renderReportModal() {
  const cutoff = addDays(todayStr(), -(ui.reportDays - 1));
  const entries = getVisibleEntries()
    .filter(e => e.category === ui.reportType && e.date >= cutoff)
    .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));

  const reportHeading = ui.reportType === 'bp'
    ? tr('printBpReport')
    : ui.reportType === 'temp'
      ? tr('printTempReport')
      : tr('printDiuresisReport');

  // Daily fluid balance rows for diuresis report
  const diuresisDays = [];
  if (ui.reportType === 'diuresis') {
    const td = todayStr();
    for (let i = 0; i < ui.reportDays; i++) {
      const ds = addDays(td, -i);
      const st = getDayStats(ds);
      if (st.waterRaw > 0 || st.diuresisTotal > 0) diuresisDays.push({ date: ds, st });
    }
  }

  return `
    <div class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" data-action="close-modal-bg">
      <div id="print-report-area" role="dialog" aria-modal="true" aria-labelledby="report-modal-title" class="w-full max-w-2xl bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl max-h-[88vh] flex flex-col">
        <div class="px-5 py-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div class="min-w-0">
            <h3 id="report-modal-title" class="text-base font-bold">Artorias — ${reportHeading}</h3>
            <p class="text-xs text-[var(--muted-foreground)]">${esc(store.state.profile.name)} · ${cutoff} – ${todayStr()}</p>
          </div>
          <div class="flex items-center gap-2 no-print shrink-0">
            <button data-action="print-now" class="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-semibold cursor-pointer">${ICO.print}<span>PDF / Print</span></button>
            <button data-action="close-modal" aria-label="${tr('close')}" class="w-10 h-10 rounded-full inline-flex items-center justify-center hover:bg-[var(--background)] cursor-pointer shrink-0">${ICO.close}</button>
          </div>
        </div>
        <div class="p-5 overflow-y-auto overflow-x-auto space-y-4">
          ${ui.reportType === 'diuresis' ? (diuresisDays.length === 0 ? `<p class="text-xs text-[var(--muted-foreground)]">—</p>` : `
            <table class="w-full text-xs text-left border-collapse">
              <thead>
                <tr class="border-b border-[var(--border)] text-[var(--muted-foreground)]">
                  <th class="py-2 pr-3">${tr('dateLabel')}</th>
                  <th class="py-2 pr-3">${tr('eodTotalFluid')}</th>
                  <th class="py-2 pr-3">${tr('eodTotalDiuresis')}</th>
                  <th class="py-2 pr-3">${tr('eodFluidBalance')}</th>
                  <th class="py-2">%</th>
                </tr>
              </thead>
              <tbody>
                ${diuresisDays.map(r => `
                  <tr class="border-b border-[var(--border)]">
                    <td class="py-2 pr-3 tabular-nums">${esc(r.date)}</td>
                    <td class="py-2 pr-3 tabular-nums">${r.st.waterRaw} ${tr('ml')}</td>
                    <td class="py-2 pr-3 font-bold tabular-nums">${r.st.diuresisTotal} ${tr('ml')} (${r.st.diuresisCount})</td>
                    <td class="py-2 pr-3 font-semibold tabular-nums">${r.st.fluidBalance > 0 ? '+' : ''}${r.st.fluidBalance} ${tr('ml')}</td>
                    <td class="py-2 tabular-nums">${r.st.diuresisPct !== null ? r.st.diuresisPct + '%' : '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `) : (entries.length === 0 ? `<p class="text-xs text-[var(--muted-foreground)]">—</p>` : `
            <table class="w-full text-xs text-left border-collapse">
              <thead>
                <tr class="border-b border-[var(--border)] text-[var(--muted-foreground)]">
                  <th class="py-2 pr-3">${tr('dateLabel')}</th>
                  <th class="py-2 pr-3">${tr('timeLabel')}</th>
                  ${ui.reportType === 'bp'
                    ? `<th class="py-2 pr-3">SYS / DIA</th><th class="py-2 pr-3">BPM</th><th class="py-2 pr-3">WHO/ESC</th><th class="py-2">${tr('bpContext')}</th>`
                    : `<th class="py-2 pr-3">°C</th><th class="py-2 pr-3">${tr('tempMethod')}</th><th class="py-2 pr-3">💊</th><th class="py-2">${tr('symptoms')}</th>`
                  }
                </tr>
              </thead>
              <tbody>
                ${entries.map(e => {
                  if (ui.reportType === 'bp') {
                    const cls = classifyBP(e.sys, e.dia);
                    return `<tr class="border-b border-[var(--border)]">
                      <td class="py-2 pr-3 tabular-nums">${esc(e.date)}</td>
                      <td class="py-2 pr-3 tabular-nums">${esc(e.time)}</td>
                      <td class="py-2 pr-3 font-bold tabular-nums">${e.sys}/${e.dia}</td>
                      <td class="py-2 pr-3 tabular-nums">${e.pulse || '—'}</td>
                      <td class="py-2 pr-3" style="color:${cls.color}">${tr('bpZones')[cls.key]}</td>
                      <td class="py-2">${esc((e.bpContext || []).join(', '))}${e.bpMedTaken ? ' (meds)' : ''}</td>
                    </tr>`;
                  } else {
                    return `<tr class="border-b border-[var(--border)]">
                      <td class="py-2 pr-3 tabular-nums">${esc(e.date)}</td>
                      <td class="py-2 pr-3 tabular-nums">${esc(e.time)}</td>
                      <td class="py-2 pr-3 font-bold tabular-nums">${e.tempC}°C</td>
                      <td class="py-2 pr-3">${esc(e.method || '—')}</td>
                      <td class="py-2 pr-3">${e.medTaken ? `${esc(e.medName)} ${esc(e.medDose)}` : '—'}</td>
                      <td class="py-2">${esc((e.symptoms || []).join(', ')) || '—'}</td>
                    </tr>`;
                  }
                }).join('')}
              </tbody>
            </table>
          `)}
        </div>
        <div class="px-5 py-3 border-t border-[var(--border)] text-[11px] text-[var(--muted-foreground)] leading-relaxed">
          ⚕️ ${tr('medicalDisclaimer')}
        </div>
      </div>
    </div>
  `;
}
