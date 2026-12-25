// Profile, daily goals, settings (theme/language/widget toggles), sharing & backup
import { WEIGHT_MIN_KG, WEIGHT_MAX_KG } from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { esc } from '../core/clinical.js';
import { store, ui, versionRank, loadDashLayout } from '../core/state.js';
import { loadSnapshots, isDarkActive } from '../core/storage.js';
import { renderDashTogglePills } from '../components/forms.js';

export function renderProfileTab() {
  const rank = versionRank(store.state.activeVersion);
  const p = store.state.profile;
  const snaps = loadSnapshots();

  return `
    <div class="space-y-4 animate-fade">
      <h2 class="text-xl font-extrabold tracking-tight">${tr('profileTitle')}</h2>

      <div class="grid grid-cols-1 md:grid-cols-2 md:items-start gap-4">
      <!-- Profile & Goals -->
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
          <label class="space-y-1">
            <span class="text-[var(--muted-foreground)] font-medium">${tr('dailyKcalGoal')}</span>
            <input id="prof-kcal" type="number" min="500" max="10000" step="50" value="${Number(p.kcalGoal) || 2000}" class="w-full min-h-[42px] px-3.5 py-2 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-sm tabular-nums" />
          </label>
          <label class="space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[var(--muted-foreground)] font-medium">${tr('dailyWaterGoal')}</span>
              <button data-action="auto-water" class="text-[var(--link)] hover:underline font-semibold cursor-pointer">${tr('autoWaterBtn')}</button>
            </div>
            <input id="prof-water" type="number" min="500" max="10000" step="100" value="${Number(p.waterGoal) || 2100}" class="w-full min-h-[42px] px-3.5 py-2 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-sm tabular-nums" />
          </label>
        </div>
        <button data-action="save-profile" class="min-h-[42px] px-6 py-2 rounded-full text-xs font-bold hover:opacity-90 cursor-pointer" style="background:var(--ed-matcha);color:#1c1c1e">${tr('save')}</button>

        ${rank >= 4 ? `
          <div class="pt-4 border-t border-[var(--border)] flex items-center justify-between gap-3">
            <div>
              <div class="text-sm font-bold">🌡 ${tr('sickModeToggle')}</div>
              <p class="text-xs text-[var(--muted-foreground)] mt-0.5">${tr('sickModeToggleDesc')}</p>
            </div>
            <button data-action="toggle-sick" role="switch" aria-checked="${p.sickMode ? 'true' : 'false'}" aria-label="${tr('sickModeToggle')}" class="w-12 h-7 rounded-full p-0.5 transition cursor-pointer shrink-0 ${p.sickMode ? 'bg-[#d97706]' : 'bg-[var(--border)]'}">
              <div class="w-6 h-6 rounded-full bg-white shadow transition-transform ${p.sickMode ? 'translate-x-5' : 'translate-x-0'}"></div>
            </button>
          </div>
        ` : ''}
      </div>

      <!-- Settings (Theme & Language) -->
      <div class="ed-card bg-[var(--card)] border border-[var(--border)] p-5 space-y-3">
        <h3 class="text-base font-extrabold">${store.state.lang === 'uk' ? 'Налаштування' : 'Settings'}</h3>
        <div class="flex items-center justify-between gap-3 py-1">
          <div>
            <div class="text-sm font-bold">${store.state.lang === 'uk' ? 'Тема' : 'Theme'}</div>
            <div class="text-xs text-[var(--muted-foreground)]">${isDarkActive() ? (store.state.lang === 'uk' ? 'Темна' : 'Dark') : (store.state.lang === 'uk' ? 'Світла' : 'Light')}</div>
          </div>
          <button data-action="toggle-theme" aria-label="Toggle theme" class="min-h-[40px] px-4 py-1.5 rounded-full inline-flex items-center gap-2 text-xs font-bold cursor-pointer transition hover:opacity-85" style="background:var(--ed-lav-soft);color:var(--foreground)">
            ${isDarkActive() ? ICO.sun : ICO.moon}
            <span>${isDarkActive() ? (store.state.lang === 'uk' ? 'Темна' : 'Dark') : (store.state.lang === 'uk' ? 'Світла' : 'Light')}</span>
          </button>
        </div>
        <div class="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
          <div>
            <div class="text-sm font-bold">${store.state.lang === 'uk' ? 'Мова' : 'Language'}</div>
            <div class="text-xs text-[var(--muted-foreground)]">${store.state.lang === 'uk' ? 'Українська' : 'English'}</div>
          </div>
          <button data-action="toggle-lang" aria-label="Toggle language" class="min-h-[40px] p-1 rounded-full bg-[var(--background)] border border-[var(--border)] inline-flex items-center gap-1 text-xs font-bold cursor-pointer transition hover:opacity-90">
            <span style="${store.state.lang === 'uk' ? 'background:var(--ed-matcha);color:#1c1c1e;border-radius:999px;padding:4px 10px;' : 'padding:4px 10px;color:var(--muted-foreground);'}">UK</span>
            <span style="${store.state.lang === 'en' ? 'background:var(--ed-matcha);color:#1c1c1e;border-radius:999px;padding:4px 10px;' : 'padding:4px 10px;color:var(--muted-foreground);'}">EN</span>
          </button>
        </div>
        ${(() => {
          const profLayout = loadDashLayout();
          const avail = profLayout.filter(w => !(w.id === 'diuresis' && rank < 5) && (!ui.guestShare || ui.guestShare.categories.includes(w.id)));
          const enabledCount = avail.filter(w => w.enabled !== false).length;
          return `
            <div class="pt-3 border-t border-[var(--border)] space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <div class="text-sm font-bold">${store.state.lang === 'uk' ? 'Віджети на дашборді' : 'Dashboard widgets'}</div>
                  <div class="text-xs text-[var(--muted-foreground)] tabular-nums">${enabledCount}/${avail.length} ${store.state.lang === 'uk' ? 'увімкнено' : 'enabled'}</div>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                ${renderDashTogglePills(profLayout)}
              </div>
            </div>
          `;
        })()}
      </div>

      </div>

      <!-- Read-Only Sharing -->
      <div class="ed-card bg-[var(--card)] border border-[var(--border)] p-5 space-y-4">
        <div>
          <h3 class="text-base font-extrabold flex items-center gap-2">${ICO.share}<span>${tr('sharingTitle')}</span></h3>
          <p class="text-xs text-[var(--muted-foreground)] mt-0.5">${tr('sharingDesc')}</p>
        </div>

        <div class="p-3 rounded-2xl bg-[var(--background)] border border-[#d97706]/40 text-xs leading-relaxed text-[var(--foreground)]">
          ⚠️ ${tr('sharePrivacyWarning')}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          ${[
            { id: 'doctor', title: tr('presetDoctor'), desc: tr('presetDoctorDesc') },
            { id: 'coach',  title: tr('presetCoach'),  desc: tr('presetCoachDesc') },
            { id: 'family', title: tr('presetFamily'), desc: tr('presetFamilyDesc') }
          ].map(pr => `
            <button data-action="select-share-preset" data-preset="${pr.id}" class="p-3 rounded-2xl border text-left cursor-pointer transition ${ui.sharePreset === pr.id ? 'border-[var(--ed-lavender)] ring-1 ring-[var(--ed-lavender)]' : 'border-[var(--border)] bg-[var(--background)]'}" style="${ui.sharePreset === pr.id ? 'background:var(--ed-lav-soft)' : ''}">
              <div class="font-bold">${pr.title}</div>
              <div class="text-[var(--muted-foreground)] mt-0.5">${pr.desc}</div>
            </button>
          `).join('')}
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2">
            <span class="text-[var(--muted-foreground)]">${tr('expiryLabel')}:</span>
            <select id="share-expiry" class="min-h-[40px] px-3 py-1.5 rounded-full bg-[var(--background)] border border-[var(--border)] font-semibold">
              <option class="bg-[var(--card)] text-[var(--foreground)]" value="24h" ${ui.shareExpiry === '24h' ? 'selected' : ''}>${tr('exp24h')}</option>
              <option class="bg-[var(--card)] text-[var(--foreground)]" value="7d" ${ui.shareExpiry === '7d' ? 'selected' : ''}>${tr('exp7d')}</option>
              <option class="bg-[var(--card)] text-[var(--foreground)]" value="forever" ${ui.shareExpiry === 'forever' ? 'selected' : ''}>${tr('expForever')}</option>
            </select>
          </div>
          <label class="flex items-center gap-2 min-h-[40px] cursor-pointer">
            <input id="share-hide-notes" type="checkbox" ${ui.shareHideNotes ? 'checked' : ''} class="w-4 h-4 accent-[var(--primary)]" />
            <span>${tr('hideNotesLabel')}</span>
          </label>
        </div>

        <button data-action="create-share" class="w-full min-h-[44px] py-2.5 rounded-full text-white text-xs font-bold hover:opacity-90 cursor-pointer border border-white/10" style="background:var(--ed-charcoal)">
          ${tr('createShareBtn')}
        </button>

        <div class="space-y-2 pt-2 border-t border-[var(--border)]">
          <div class="text-xs font-bold text-[var(--muted-foreground)]">${tr('activeShares')}</div>
          ${store.state.shares.length === 0 ? `<p class="text-xs text-[var(--muted-foreground)]">${tr('noShares')}</p>` : store.state.shares.map(sh => `
            <div class="p-3 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div class="font-bold">${esc(store.state.lang === 'uk' ? sh.labelUk : sh.labelEn)}</div>
                <div class="text-[var(--muted-foreground)]">${esc((sh.categories || []).map(c => tr('cat_' + c)).join(', '))} · ${sh.hideNotes ? '🔒' : '📝'} · ${esc(sh.expiry)}</div>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                <button data-action="preview-share" data-id="${esc(sh.id)}" class="min-h-[40px] px-3 py-1.5 rounded-full bg-[var(--secondary)] text-[var(--secondary-foreground)] font-semibold cursor-pointer">${tr('previewGuestBtn')}</button>
                <button data-action="copy-share" data-id="${esc(sh.id)}" class="min-h-[40px] px-3 py-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] font-semibold cursor-pointer">${tr('copyLinkBtn')}</button>
                <button data-action="revoke-share" data-id="${esc(sh.id)}" class="min-h-[40px] px-3 py-1.5 rounded-full text-[#ef4444] hover:bg-[var(--card)] font-semibold cursor-pointer">${tr('revokeBtn')}</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Local Data, Backups & Snapshots -->
      <div class="ed-card bg-[var(--card)] border border-[var(--border)] p-5 space-y-4">
        <div>
          <h3 class="text-base font-extrabold">${tr('backupTitle')}</h3>
          <p class="text-xs text-[var(--muted-foreground)] mt-0.5">${store.state.entries.length} ${store.state.lang === 'uk' ? 'локальних записів' : 'local entries'} · ${store.state.customFoods.length} ${store.state.lang === 'uk' ? 'власних страв' : 'custom foods'} · ${snaps.length} ${store.state.lang === 'uk' ? 'знімків' : 'snapshots'}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <button data-action="open-versions" class="min-h-[40px] px-4 py-2 rounded-full bg-[var(--secondary)] text-[var(--secondary-foreground)] font-semibold cursor-pointer">${tr('versionManager')}</button>
          <button data-action="export-json" class="min-h-[40px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] font-semibold cursor-pointer">${tr('exportJsonBtn')}</button>
          <label class="inline-flex items-center min-h-[40px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] font-semibold cursor-pointer">
            ${tr('importJsonBtn')}
            <input id="import-json-input" type="file" accept=".json,application/json" class="hidden" />
          </label>
          <button data-action="seed-demo" class="min-h-[40px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] font-semibold cursor-pointer">${tr('seedDemoBtn')}</button>
          <button data-action="clear-all" class="min-h-[40px] px-4 py-2 rounded-full border border-[#ef4444]/40 text-[#ef4444] font-semibold cursor-pointer">${tr('clearDemoBtn')}</button>
        </div>
      </div>

      <!-- Medical Disclaimer -->
      <div class="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] text-xs text-[var(--muted-foreground)] leading-relaxed">
        ⚕️ ${tr('medicalDisclaimer')}
      </div>
    </div>
  `;
}
