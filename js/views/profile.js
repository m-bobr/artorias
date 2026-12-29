// Profile & daily goals view
import { WEIGHT_MIN_KG, WEIGHT_MAX_KG } from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { esc } from '../core/clinical.js';
import { store, versionRank, getEntrySettings } from '../core/state.js';

export function renderProfileTab() {
  const rank = versionRank(store.state.activeVersion);
  const p = store.state.profile;
  const es = getEntrySettings();
  const weightGoal = Number(p.weightGoalKg ?? p.weightKg) || 70;
  const diuresisGoal = Number(p.diuresisGoal) || 1500;

  return `
    <div class="space-y-4 animate-fade">
      <h2 class="text-xl font-extrabold tracking-tight">${tr('profileTitle')}</h2>

      <div class="ed-card bg-[var(--card)] border border-[var(--border)] p-5 space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label class="space-y-1">
            <span class="text-[var(--muted-foreground)] font-medium">${tr('userName')}</span>
            <input id="prof-name" type="text" value="${esc(p.name)}" class="w-full min-h-[42px] px-3.5 py-2 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-sm" />
          </label>
          <label class="space-y-1">
            <span class="text-[var(--muted-foreground)] font-medium">${tr('weightKg')}</span>
            <input id="prof-weight" type="number" min="${WEIGHT_MIN_KG}" max="${WEIGHT_MAX_KG}" step="0.1" value="${Number(p.weightKg) || 70}" class="w-full min-h-[42px] px-3.5 py-2 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-sm tabular-nums" />
          </label>
        </div>

        <div class="pt-4 border-t border-[var(--border)] space-y-3">
          <h3 class="text-sm font-extrabold tracking-tight">${tr('goalsSectionTitle')}</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label class="space-y-1">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[var(--muted-foreground)] font-medium">💧 ${tr('dailyWaterGoal')}</span>
                <button type="button" data-action="auto-water" class="tap-expand text-[var(--link)] hover:underline font-semibold cursor-pointer rounded-md px-1">${tr('autoWaterBtn')}</button>
              </div>
              <input id="prof-water" type="number" min="50" max="10000" step="50" value="${Number(p.waterGoal) || 2100}" class="w-full min-h-[42px] px-3.5 py-2 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-sm tabular-nums" />
            </label>
            <label class="space-y-1">
              <span class="text-[var(--muted-foreground)] font-medium">🟣 ${tr('dailyDiuresisGoal')}</span>
              <input id="prof-diuresis-day" type="number" min="50" max="6000" step="50" value="${diuresisGoal}" class="w-full min-h-[42px] px-3.5 py-2 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-sm tabular-nums" />
            </label>
            <label class="space-y-1">
              <span class="text-[var(--muted-foreground)] font-medium">🥗 ${tr('dailyKcalGoal')}</span>
              <input id="prof-kcal" type="number" min="500" max="10000" step="50" value="${Number(p.kcalGoal) || 2000}" class="w-full min-h-[42px] px-3.5 py-2 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-sm tabular-nums" />
            </label>
            <label class="space-y-1">
              <span class="text-[var(--muted-foreground)] font-medium">🥗 ${tr('charMaxFoodLabel')}</span>
              <input id="prof-food-plate" type="number" min="100" max="5000" step="50" value="${Number(es.food.plateLimit) || 1000}" class="w-full min-h-[42px] px-3.5 py-2 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-sm tabular-nums" />
            </label>
            <label class="space-y-1 sm:col-span-2">
              <span class="text-[var(--muted-foreground)] font-medium">⚖️ ${tr('weightGoalKg')}</span>
              <input id="prof-weight-goal" type="number" min="${WEIGHT_MIN_KG}" max="${WEIGHT_MAX_KG}" step="0.1" value="${weightGoal}" class="w-full min-h-[42px] px-3.5 py-2 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-sm tabular-nums" />
            </label>
          </div>
        </div>

        <button data-action="save-profile" class="min-h-[42px] px-6 py-2 rounded-full text-xs font-bold hover:opacity-90 cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">${tr('save')}</button>

        ${rank >= 4 ? `
          <div class="pt-4 border-t border-[var(--border)] flex items-center justify-between gap-3">
            <div>
              <div class="text-sm font-bold">🌡 ${tr('sickModeToggle')}</div>
              <p class="text-xs text-[var(--muted-foreground)] mt-0.5">${tr('sickModeToggleDesc')}</p>
            </div>
            <button data-action="toggle-sick" role="switch" aria-checked="${p.sickMode ? 'true' : 'false'}" aria-label="${tr('sickModeToggle')}" class="tap-expand w-12 h-7 rounded-full p-0.5 transition cursor-pointer shrink-0 ${p.sickMode ? 'bg-[#d97706]' : 'bg-[var(--secondary)] border border-[var(--border-dashed)]'}">
              <div class="w-5 h-5 rounded-full bg-white shadow transition-transform ${p.sickMode ? 'translate-x-5' : 'translate-x-0.5'}"></div>
            </button>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}
