// Settings, theme/language/widget toggles, app version, sharing & local backup
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { esc } from '../core/clinical.js';
import { store, ui, versionRank, loadDashLayout } from '../core/state.js';
import { loadSnapshots, isDarkActive } from '../core/storage.js';
import { renderDashTogglePills } from '../components/forms.js';

export function renderOfflineReadinessStrip() {
  const online = ui.isOnline;
  const connDot = online ? '#10b981' : '#f59e0b';
  const connLabel = online ? tr('onlineBadge') : tr('offlineBadge');
  const cacheLabel = ui.swReady ? tr('swCacheReady') : tr('swLocalMode');
  return `
    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--background)] border border-[var(--border)]">
      <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${connDot}" aria-hidden="true"></span>
      <span>${connLabel}</span>
    </span>
    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--background)] border border-[var(--border)] tabular-nums">
      <span aria-hidden="true" style="color:var(--success-text)">✓</span>
      <span>${tr('savedOnDevice')} · ${esc(ui.lastSavedAt || '')}</span>
    </span>
    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)]">
      <span>${cacheLabel}</span>
    </span>
  `;
}

export function renderSettingsTab() {
  const rank = versionRank(store.state.activeVersion);
  const snaps = loadSnapshots();
  const profLayout = loadDashLayout();
  const avail = profLayout.filter(w => !(w.id === 'diuresis' && rank < 5) && (!ui.guestShare || ui.guestShare.categories.includes(w.id)));
  const enabledCount = avail.filter(w => w.enabled !== false).length;

  return `
    <div id="settings-screen-root" class="space-y-4 animate-fade">
      <div class="flex items-center gap-3">
        <button data-action="close-settings" aria-label="${tr('close')}" class="w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center hover:opacity-85 cursor-pointer shrink-0">
          ${ICO.chevL}
        </button>
        <h2 class="text-xl font-extrabold tracking-tight">${tr('settingsTitle')}</h2>
      </div>

      <!-- Settings (Theme, Language, App Version & Dashboard Widgets) -->
      <div class="ed-card bg-[var(--card)] border border-[var(--border)] p-5 space-y-3">
        <div class="flex items-center justify-between gap-3 py-1">
          <div>
            <div class="text-sm font-bold">${store.state.lang === 'uk' ? 'Тема' : 'Theme'}</div>
            <div class="text-xs text-[var(--muted-foreground)]">${isDarkActive() ? (store.state.lang === 'uk' ? 'Темна' : 'Dark') : (store.state.lang === 'uk' ? 'Світла' : 'Light')}</div>
          </div>
          <button data-action="toggle-theme" aria-pressed="${isDarkActive() ? 'true' : 'false'}" aria-label="${store.state.lang === 'uk' ? 'Перемкнути тему' : 'Toggle theme'}" class="min-h-[40px] px-4 py-1.5 rounded-full inline-flex items-center gap-2 text-xs font-bold cursor-pointer transition hover:opacity-85" style="background:var(--ed-lav-soft);color:var(--foreground)">
            ${isDarkActive() ? ICO.sun : ICO.moon}
            <span>${isDarkActive() ? (store.state.lang === 'uk' ? 'Темна' : 'Dark') : (store.state.lang === 'uk' ? 'Світла' : 'Light')}</span>
          </button>
        </div>

        <div class="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
          <div>
            <div class="text-sm font-bold">${store.state.lang === 'uk' ? 'Мова' : 'Language'}</div>
            <div class="text-xs text-[var(--muted-foreground)]">${store.state.lang === 'uk' ? 'Українська' : 'English'}</div>
          </div>
          <button data-action="toggle-lang" aria-label="${store.state.lang === 'uk' ? 'Змінити мову' : 'Toggle language'}" class="min-h-[40px] p-1 rounded-full bg-[var(--background)] border border-[var(--border)] inline-flex items-center gap-1 text-xs font-bold cursor-pointer transition hover:opacity-90">
            <span style="${store.state.lang === 'uk' ? 'background:var(--ed-matcha);color:#1c1c1e;border-radius:999px;padding:4px 10px;' : 'padding:4px 10px;color:var(--muted-foreground);'}">UK</span>
            <span style="${store.state.lang === 'en' ? 'background:var(--ed-matcha);color:#1c1c1e;border-radius:999px;padding:4px 10px;' : 'padding:4px 10px;color:var(--muted-foreground);'}">EN</span>
          </button>
        </div>

        <div class="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
          <div>
            <div class="text-sm font-bold">${tr('appVersionLabel')}</div>
            <div class="text-xs text-[var(--muted-foreground)]">${tr('versionManager')}</div>
          </div>
          <button data-action="open-versions" class="min-h-[40px] px-4 py-1.5 rounded-full bg-[var(--background)] border border-[var(--border)] inline-flex items-center gap-1.5 text-xs font-mono font-bold hover:opacity-85 cursor-pointer transition" title="${tr('versionManager')}">
            <span>${esc(store.state.activeVersion)}</span>
            ${ICO.chevR}
          </button>
        </div>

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

        <div class="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-sm font-bold">${tr('advancedSettingsTitle')}</div>
            <div class="text-xs text-[var(--muted-foreground)]">${tr('advancedSettingsDesc')}</div>
          </div>
          <button data-action="open-advanced-settings" class="min-h-[40px] px-4 py-1.5 rounded-full inline-flex items-center gap-1.5 text-xs font-bold shrink-0 hover:opacity-90 cursor-pointer transition" style="background:var(--ed-matcha);color:#1c1c1e">
            <span>${tr('customizeBtn')}</span>
            ${ICO.chevR}
          </button>
        </div>
      </div>

      <!-- Read-Only Sharing -->
      <div class="ed-card bg-[var(--card)] border border-[var(--border)] p-5 space-y-4">
        <div>
          <h3 class="text-base font-extrabold flex items-center gap-2">${ICO.share}<span>${tr('sharingTitle')}</span></h3>
          <p class="text-xs text-[var(--muted-foreground)] mt-0.5">${tr('sharingDesc')}</p>
        </div>

        <div class="p-3 rounded-2xl bg-[var(--background)] border border-[var(--warning-border)] text-xs leading-relaxed text-[var(--foreground)]">
          ⚠️ ${tr('sharePrivacyWarning')}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          ${[
            { id: 'doctor', title: tr('presetDoctor'), desc: tr('presetDoctorDesc') },
            { id: 'coach',  title: tr('presetCoach'),  desc: tr('presetCoachDesc') },
            { id: 'family', title: tr('presetFamily'), desc: tr('presetFamilyDesc') }
          ].map(pr => `
            <button data-action="select-share-preset" data-preset="${pr.id}" aria-pressed="${ui.sharePreset === pr.id ? 'true' : 'false'}" class="min-h-[44px] p-3 rounded-2xl border text-left cursor-pointer transition ${ui.sharePreset === pr.id ? 'border-[var(--ed-lavender)] ring-1 ring-[var(--focus-ring)]' : 'border-[var(--border)] bg-[var(--background)]'}" style="${ui.sharePreset === pr.id ? 'background:var(--ed-lav-soft)' : ''}">
              <div class="font-bold">${pr.title}</div>
              <div class="text-[var(--muted-foreground)] mt-0.5">${pr.desc}</div>
            </button>
          `).join('')}
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2">
            <label for="share-expiry" class="text-[var(--muted-foreground)]">${tr('expiryLabel')}:</label>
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

        <button data-action="create-share" class="w-full min-h-[44px] py-2.5 rounded-full text-white text-xs font-bold hover:opacity-90 cursor-pointer border border-[var(--border)]" style="background:var(--ed-charcoal)">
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
                <button data-action="revoke-share" data-id="${esc(sh.id)}" class="min-h-[40px] px-3 py-1.5 rounded-full text-[var(--danger-text)] hover:bg-[var(--card)] font-semibold cursor-pointer">${tr('revokeBtn')}</button>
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
          <div id="offline-readiness-strip" class="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold mt-2.5" role="status" aria-live="polite">
            ${renderOfflineReadinessStrip()}
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <button data-action="open-versions" class="min-h-[40px] px-4 py-2 rounded-full bg-[var(--secondary)] text-[var(--secondary-foreground)] font-semibold cursor-pointer">${tr('versionManager')}</button>
          <button data-action="export-json" class="min-h-[40px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] font-semibold cursor-pointer">${tr('exportJsonBtn')}</button>
          <label class="inline-flex items-center min-h-[40px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] font-semibold cursor-pointer">
            ${tr('importJsonBtn')}
            <input id="import-json-input" type="file" accept=".json,application/json" class="sr-only" />
          </label>
          <button data-action="seed-demo" class="min-h-[40px] px-4 py-2 rounded-full bg-[var(--background)] border border-[var(--border)] font-semibold cursor-pointer">${tr('seedDemoBtn')}</button>
          <button data-action="clear-all" class="min-h-[40px] px-4 py-2 rounded-full border border-[var(--danger-border)] text-[var(--danger-text)] font-semibold cursor-pointer">${tr('clearDemoBtn')}</button>
        </div>
      </div>

      <!-- Medical Disclaimer -->
      <div class="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] text-xs text-[var(--muted-foreground)] leading-relaxed">
        ⚕️ ${tr('medicalDisclaimer')}
      </div>
    </div>
  `;
}
