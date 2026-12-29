// Advanced Settings — per-category customization of quick sets, drinks, tags & presets
import { CAT_MAP, STOOL_COLORS, WEIGHT_MIN_KG, WEIGHT_MAX_KG } from '../core/constants.js';
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { esc } from '../core/clinical.js';
import { store, ui, versionRank, loadDashLayout, getEntrySettings } from '../core/state.js';

const SECTION_ORDER = ['water', 'diuresis', 'food', 'stool', 'temp', 'bp', 'weight', 'spo2', 'mood'];

function renderChip(label, cat, field, idx, minCount = 0, totalCount = 0) {
  const canRemove = totalCount > minCount;
  return `
    <span class="inline-flex items-center gap-1.5 pl-3 ${canRemove ? 'pr-1.5' : 'pr-3'} py-1 rounded-full bg-[var(--background)] border border-[var(--border)] text-xs font-semibold">
      <span class="tabular-nums">${esc(label)}</span>
      ${canRemove ? `<button type="button" data-action="adv-remove-item" data-cat="${cat}" data-field="${field}" data-idx="${idx}" aria-label="${tr('delete')} ${esc(label)}" class="tap-expand w-6 h-6 rounded-full bg-[var(--card)] hover:bg-[#ef4444]/20 hover:text-[var(--danger-text)] inline-flex items-center justify-center text-xs font-bold cursor-pointer transition">×</button>` : ''}
    </span>`;
}

function renderSectionCard(cat, title, enabled, focused, bodyHtml) {
  const c = CAT_MAP[cat] || { color: '#b8cc72', bgSoft: 'rgba(184,204,114,0.16)' };
  const uk = store.state.lang === 'uk';
  return `
    <section id="adv-sec-${cat}" class="ed-card bg-[var(--card)] border border-[var(--border)] p-4 sm:p-5 space-y-3.5 scroll-mt-4" style="${focused ? `border-color:${c.color};box-shadow:0 0 0 2px ${c.color}` : ''}">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-3 h-3 rounded-full shrink-0" style="background:${c.color}"></span>
          <h3 class="text-sm sm:text-base font-extrabold tracking-tight truncate">${title}</h3>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" data-action="dash-toggle" data-id="${cat}" aria-pressed="${enabled ? 'true' : 'false'}"
            class="min-h-[40px] px-3 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer transition"
            style="${enabled ? `background:${c.bgSoft};border-color:${c.color};color:var(--foreground)` : 'background:var(--background);border-color:var(--border-dashed);border-style:dashed;color:var(--muted-foreground)'}">
            ${enabled ? (uk ? '✓ На дашборді' : '✓ On dashboard') : (uk ? '+ На дашборд' : '+ Show widget')}
          </button>
          <button type="button" data-action="adv-reset-cat" data-cat="${cat}" class="min-h-[40px] px-3 py-1.5 rounded-full bg-[var(--background)] border border-[var(--border)] text-[11px] font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer transition">
            ${tr('resetSectionBtn')}
          </button>
        </div>
      </div>
      ${bodyHtml}
    </section>`;
}

export function renderAdvancedSettingsTab() {
  const uk = store.state.lang === 'uk';
  const rank = versionRank(store.state.activeVersion);
  const es = getEntrySettings();
  const layout = loadDashLayout();
  const isEnabled = (id) => {
    const w = layout.find(x => x.id === id);
    return w ? w.enabled !== false : true;
  };
  const cats = SECTION_ORDER.filter(id => !(id === 'diuresis' && rank < 5));
  const focusedCat = ui.advSettingsSection;

  const inputCls = 'flex-1 min-w-0 h-[40px] px-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-semibold';
  const addBtnCls = 'h-[40px] px-3.5 rounded-xl text-xs font-bold cursor-pointer shrink-0 transition hover:opacity-90';
  const addBtnStyle = 'background:var(--ed-matcha);color:#1c1c1e';
  const subLabelCls = 'text-[11px] font-semibold text-[var(--muted-foreground)]';

  const bodies = {
    water: `
      <div class="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <label for="adv-water-daily-goal" class="text-xs font-semibold">${tr('dailyWaterGoal')}</label>
        <input id="adv-water-daily-goal" type="number" min="50" max="10000" step="50" value="${Number(store.state.profile.waterGoal) || 2100}" class="w-24 h-[40px] px-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-extrabold text-center tabular-nums" />
      </div>
      <div class="space-y-2">
        <div class="${subLabelCls}">${uk ? 'Швидкі обʼєми (мл)' : 'Quick volumes (ml)'}</div>
        <div class="flex flex-wrap gap-1.5">
          ${es.water.presets.map((v, i) => renderChip(`+${v} ${tr('ml')}`, 'water', 'presets', i, 1, es.water.presets.length)).join('')}
        </div>
        <div class="flex items-center gap-2">
          <input id="adv-in-water-presets" type="number" min="10" max="2000" step="10" placeholder="${uk ? 'Напр. 300' : 'e.g. 300'}" class="${inputCls}" data-adv-enter="water:presets" />
          <button type="button" data-action="adv-add-item" data-cat="water" data-field="presets" class="${addBtnCls}" style="${addBtnStyle}">+ ${tr('addBtn')}</button>
        </div>
      </div>
      <div class="space-y-2 pt-2 border-t border-[var(--border)]">
        <div class="${subLabelCls}">${uk ? 'Категорії напоїв' : 'Drink categories'}</div>
        <div class="flex flex-wrap gap-1.5">
          ${es.water.drinks.map((d, i) => renderChip(uk ? d.uk : d.en, 'water', 'drinks', i, 1, es.water.drinks.length)).join('')}
        </div>
        <div class="flex items-center gap-2">
          <input id="adv-in-water-drinks" type="text" maxlength="32" placeholder="${uk ? 'Напр. Компот, Кефір...' : 'e.g. Kefir, Smoothie...'}" class="${inputCls}" data-adv-enter="water:drinks" />
          <button type="button" data-action="adv-add-item" data-cat="water" data-field="drinks" class="${addBtnCls}" style="${addBtnStyle}">+ ${tr('addBtn')}</button>
        </div>
      </div>`,

    diuresis: `
      <div class="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <label for="adv-diuresis-daily-goal" class="text-xs font-semibold">${tr('dailyDiuresisGoal')}</label>
        <input id="adv-diuresis-daily-goal" type="number" min="50" max="6000" step="50" value="${Number(store.state.profile.diuresisGoal) || 1500}" class="w-24 h-[40px] px-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-extrabold text-center tabular-nums" />
      </div>
      <div class="space-y-2">
        <div class="${subLabelCls}">${uk ? 'Швидкі обʼєми (мл)' : 'Quick volumes (ml)'}</div>
        <div class="flex flex-wrap gap-1.5">
          ${es.diuresis.presets.map((v, i) => renderChip(`+${v} ${tr('ml')}`, 'diuresis', 'presets', i, 1, es.diuresis.presets.length)).join('')}
        </div>
        <div class="flex items-center gap-2">
          <input id="adv-in-diuresis-presets" type="number" min="10" max="2000" step="10" placeholder="${uk ? 'Напр. 350' : 'e.g. 350'}" class="${inputCls}" data-adv-enter="diuresis:presets" />
          <button type="button" data-action="adv-add-item" data-cat="diuresis" data-field="presets" class="${addBtnCls}" style="${addBtnStyle}">+ ${tr('addBtn')}</button>
        </div>
      </div>`,

    food: `
      <div class="space-y-2">
        <div class="${subLabelCls}">${uk ? 'Швидкі пресети калорій (ккал)' : 'Quick calorie presets (kcal)'}</div>
        <div class="flex flex-wrap gap-1.5">
          ${es.food.kcalPresets.map((v, i) => renderChip(`${v} ${tr('kcal')}`, 'food', 'kcalPresets', i, 1, es.food.kcalPresets.length)).join('')}
        </div>
        <div class="flex items-center gap-2">
          <input id="adv-in-food-kcalPresets" type="number" min="0" max="5000" step="50" placeholder="${uk ? 'Напр. 600' : 'e.g. 600'}" class="${inputCls}" data-adv-enter="food:kcalPresets" />
          <button type="button" data-action="adv-add-item" data-cat="food" data-field="kcalPresets" class="${addBtnCls}" style="${addBtnStyle}">+ ${tr('addBtn')}</button>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border)]">
        <div class="flex items-center justify-between gap-2">
          <label for="adv-food-plate-limit" class="text-xs font-semibold">${tr('charMaxFoodLabel')}</label>
          <input id="adv-food-plate-limit" type="number" min="100" max="5000" step="50" value="${es.food.plateLimit}" class="w-24 h-[40px] px-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-extrabold text-center tabular-nums" />
        </div>
        <div class="flex items-center justify-between gap-2">
          <label for="adv-food-daily-goal" class="text-xs font-semibold">${tr('dailyKcalGoal')}</label>
          <input id="adv-food-daily-goal" type="number" min="500" max="10000" step="50" value="${Number(store.state.profile.kcalGoal) || 2000}" class="w-24 h-[40px] px-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-extrabold text-center tabular-nums" />
        </div>
      </div>`,

    stool: `
      <div class="space-y-2">
        <div class="${subLabelCls}">${uk ? 'Видимі кольори' : 'Visible colors'}</div>
        <div class="flex flex-wrap gap-1.5">
          ${STOOL_COLORS.map(c => {
            const on = (es.stool.colors || []).includes(c.id);
            return `<button type="button" data-action="adv-toggle-stool-color" data-color="${c.id}" aria-pressed="${on ? 'true' : 'false'}"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition"
              style="${on ? 'background:rgba(217,119,6,0.22);border-color:#d97706;color:var(--foreground)' : 'background:var(--background);border-color:var(--border);border-style:dashed;color:var(--muted-foreground);opacity:0.65'}">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${c.swatch}"></span>
              <span>${on ? '✓' : '+'} ${uk ? c.uk : c.en}</span>
            </button>`;
          }).join('')}
        </div>
      </div>
      <div class="space-y-2 pt-2 border-t border-[var(--border)]">
        <div class="${subLabelCls}">${tr('stoolTagsLabel')}</div>
        <div class="flex flex-wrap gap-1.5">
          ${es.stool.tags.length > 0
            ? es.stool.tags.map((tg, i) => renderChip(uk ? tg.uk : tg.en, 'stool', 'tags', i, 0, es.stool.tags.length)).join('')
            : `<span class="text-xs text-[var(--muted-foreground)]">${uk ? 'Поки немає власних тегів' : 'No custom tags yet'}</span>`}
        </div>
        <div class="flex items-center gap-2">
          <input id="adv-in-stool-tags" type="text" maxlength="32" placeholder="${uk ? 'Напр. Після кави, Слиз...' : 'e.g. After coffee, Mucus...'}" class="${inputCls}" data-adv-enter="stool:tags" />
          <button type="button" data-action="adv-add-item" data-cat="stool" data-field="tags" class="${addBtnCls}" style="${addBtnStyle}">+ ${tr('addBtn')}</button>
        </div>
      </div>`,

    temp: `
      <div class="space-y-2">
        <div class="${subLabelCls}">${uk ? 'Швидкі значення (°C)' : 'Quick values (°C)'}</div>
        <div class="flex flex-wrap gap-1.5">
          ${es.temp.presets.map((v, i) => renderChip(`${Number(v).toFixed(1)} °C`, 'temp', 'presets', i, 1, es.temp.presets.length)).join('')}
        </div>
        <div class="flex items-center gap-2">
          <input id="adv-in-temp-presets" type="number" min="34" max="43" step="0.1" placeholder="${uk ? 'Напр. 37.2' : 'e.g. 37.2'}" class="${inputCls}" data-adv-enter="temp:presets" />
          <button type="button" data-action="adv-add-item" data-cat="temp" data-field="presets" class="${addBtnCls}" style="${addBtnStyle}">+ ${tr('addBtn')}</button>
        </div>
      </div>
      <div class="space-y-2 pt-2 border-t border-[var(--border)]">
        <div class="${subLabelCls}">${tr('symptoms')}</div>
        <div class="flex flex-wrap gap-1.5">
          ${es.temp.symptoms.map((s, i) => renderChip(uk ? s.uk : s.en, 'temp', 'symptoms', i, 0, es.temp.symptoms.length)).join('')}
        </div>
        <div class="flex items-center gap-2">
          <input id="adv-in-temp-symptoms" type="text" maxlength="32" placeholder="${uk ? 'Новий симптом...' : 'New symptom...'}" class="${inputCls}" data-adv-enter="temp:symptoms" />
          <button type="button" data-action="adv-add-item" data-cat="temp" data-field="symptoms" class="${addBtnCls}" style="${addBtnStyle}">+ ${tr('addBtn')}</button>
        </div>
      </div>
      <div class="space-y-2 pt-2 border-t border-[var(--border)]">
        <div class="${subLabelCls}">${uk ? 'Жарознижувальні препарати' : 'Antipyretics'}</div>
        <div class="flex flex-wrap gap-1.5">
          ${es.temp.antipyretics.map((a, i) => renderChip(`${uk ? a.nameUk : a.nameEn}${a.dose ? ' ' + a.dose : ''}`, 'temp', 'antipyretics', i, 0, es.temp.antipyretics.length)).join('')}
        </div>
        <div class="flex items-center gap-2">
          <input id="adv-in-temp-antipyretics-name" type="text" maxlength="32" placeholder="${tr('drugName')}" class="${inputCls}" data-adv-enter="temp:antipyretics" />
          <input id="adv-in-temp-antipyretics-dose" type="text" maxlength="20" placeholder="${tr('drugDose')}" aria-label="${tr('drugDose')}" class="w-24 h-[40px] px-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-semibold" data-adv-enter="temp:antipyretics" />
          <button type="button" data-action="adv-add-item" data-cat="temp" data-field="antipyretics" class="${addBtnCls}" style="${addBtnStyle}">+ ${tr('addBtn')}</button>
        </div>
      </div>`,

    bp: `
      <div class="space-y-2">
        <div class="${subLabelCls}">${uk ? 'Швидкі пресети тиску (SYS/DIA)' : 'Quick BP presets (SYS/DIA)'}</div>
        <div class="flex flex-wrap gap-1.5">
          ${es.bp.presets.map((pr, i) => renderChip(`${pr.s}/${pr.d}`, 'bp', 'presets', i, 1, es.bp.presets.length)).join('')}
        </div>
        <div class="flex items-center gap-2">
          <input id="adv-in-bp-sys" type="number" min="50" max="260" placeholder="SYS" aria-label="SYS" class="${inputCls}" data-adv-enter="bp:presets" />
          <span class="text-xs font-bold text-[var(--muted-foreground)]">/</span>
          <input id="adv-in-bp-dia" type="number" min="30" max="180" placeholder="DIA" aria-label="DIA" class="${inputCls}" data-adv-enter="bp:presets" />
          <button type="button" data-action="adv-add-item" data-cat="bp" data-field="presets" class="${addBtnCls}" style="${addBtnStyle}">+ ${tr('addBtn')}</button>
        </div>
      </div>`,

    weight: `
      <div class="flex items-center justify-between gap-3 pb-2 border-b border-[var(--border)]">
        <label for="adv-weight-goal" class="text-xs font-semibold">${tr('weightGoalKg')}</label>
        <input id="adv-weight-goal" type="number" min="${WEIGHT_MIN_KG}" max="${WEIGHT_MAX_KG}" step="0.1" value="${Number(store.state.profile.weightGoalKg ?? store.state.profile.weightKg) || 70}" class="w-24 h-[40px] px-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-extrabold text-center tabular-nums" />
      </div>
      <div class="space-y-2">
        <div class="${subLabelCls}">${uk ? 'Власні швидкі пресети (кг)' : 'Custom quick presets (kg)'}</div>
        <p class="text-[11px] text-[var(--muted-foreground)]">${uk ? 'Якщо список порожній — кнопки підбираються автоматично від цільової ваги.' : 'When empty, buttons are generated automatically from your goal weight.'}</p>
        <div class="flex flex-wrap gap-1.5">
          ${es.weight.presets.length > 0
            ? es.weight.presets.map((v, i) => renderChip(`${Number(v).toFixed(1)} ${tr('kgUnit')}`, 'weight', 'presets', i, 0, es.weight.presets.length)).join('')
            : `<span class="text-xs text-[var(--muted-foreground)]">${uk ? 'Автоматичний режим' : 'Auto mode'}</span>`}
        </div>
        <div class="flex items-center gap-2">
          <input id="adv-in-weight-presets" type="number" min="${WEIGHT_MIN_KG}" max="${WEIGHT_MAX_KG}" step="0.1" placeholder="${uk ? 'Напр. 70.0' : 'e.g. 70.0'}" class="${inputCls}" data-adv-enter="weight:presets" />
          <button type="button" data-action="adv-add-item" data-cat="weight" data-field="presets" class="${addBtnCls}" style="${addBtnStyle}">+ ${tr('addBtn')}</button>
        </div>
      </div>`,

    spo2: `
      <div class="space-y-2">
        <div class="${subLabelCls}">${uk ? 'Швидкі значення (%)' : 'Quick values (%)'}</div>
        <div class="flex flex-wrap gap-1.5">
          ${es.spo2.presets.map((v, i) => renderChip(`${v}%`, 'spo2', 'presets', i, 1, es.spo2.presets.length)).join('')}
        </div>
        <div class="flex items-center gap-2">
          <input id="adv-in-spo2-presets" type="number" min="50" max="100" step="1" placeholder="${uk ? 'Напр. 95' : 'e.g. 95'}" class="${inputCls}" data-adv-enter="spo2:presets" />
          <button type="button" data-action="adv-add-item" data-cat="spo2" data-field="presets" class="${addBtnCls}" style="${addBtnStyle}">+ ${tr('addBtn')}</button>
        </div>
      </div>`,

    mood: `
      <div class="space-y-2">
        <div class="${subLabelCls}">${uk ? 'Фактори впливу (тригери)' : 'Impact triggers'}</div>
        <div class="flex flex-wrap gap-1.5">
          ${es.mood.triggers.map((tg, i) => renderChip(uk ? tg.uk : tg.en, 'mood', 'triggers', i, 0, es.mood.triggers.length)).join('')}
        </div>
        <div class="flex items-center gap-2">
          <input id="adv-in-mood-triggers" type="text" maxlength="32" placeholder="${uk ? 'Напр. Медитація, Кава...' : 'e.g. Meditation, Coffee...'}" class="${inputCls}" data-adv-enter="mood:triggers" />
          <button type="button" data-action="adv-add-item" data-cat="mood" data-field="triggers" class="${addBtnCls}" style="${addBtnStyle}">+ ${tr('addBtn')}</button>
        </div>
      </div>`
  };

  return `
    <div id="advanced-settings-screen-root" class="space-y-4 animate-fade">
      <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <button type="button" data-action="close-advanced-settings" aria-label="${uk ? 'Назад' : 'Back'}" class="justify-self-start w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center hover:opacity-85 cursor-pointer shrink-0">
          ${ICO.chevL}
        </button>
        <h2 class="justify-self-center text-base sm:text-lg font-extrabold tracking-tight text-center truncate">${tr('advancedSettingsTitle')}</h2>
        <div></div>
      </div>

      <p class="text-xs text-[var(--muted-foreground)] text-center px-2">${tr('advancedSettingsDesc')}</p>

      <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        ${cats.map(id => {
          const c = CAT_MAP[id];
          const on = focusedCat === id;
          return `
            <button type="button" data-action="adv-jump-cat" data-cat="${id}" aria-pressed="${on ? 'true' : 'false'}"
              class="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
              style="${on ? `background:${c.bgSoft};border-color:${c.color};color:var(--foreground)` : 'background:var(--card);border-color:var(--border);color:var(--muted-foreground)'}">
              <span class="w-2 h-2 rounded-full" style="background:${c.color}"></span>
              <span>${tr('cat_' + id)}</span>
            </button>`;
        }).join('')}
      </div>

      <div class="space-y-3">
        ${cats.map(id => renderSectionCard(id, tr('cat_' + id), isEnabled(id), focusedCat === id, bodies[id])).join('')}
      </div>
    </div>
  `;
}
