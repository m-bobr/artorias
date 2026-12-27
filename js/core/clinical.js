// Date, encoding, validation & clinical classification helpers
import { BRISTOL_TYPES, DIURESIS_COLORS, LEGACY_DIURESIS_MAP, MOOD_V2_THEMES } from './constants.js';

export function fmtDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
export function parseDate(str) {
  const [y, m, d] = String(str || '').split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}
export function daysDiff(dateStrA, dateStrB) {
  const [ya, ma, da] = String(dateStrA || '').split('-').map(Number);
  const [yb, mb, db] = String(dateStrB || '').split('-').map(Number);
  return Math.round((Date.UTC(ya, ma - 1, da) - Date.UTC(yb, mb - 1, db)) / 86400000);
}
export function addDays(str, delta) {
  const d = parseDate(str);
  d.setDate(d.getDate() + delta);
  return fmtDate(d);
}
export function todayStr() { return fmtDate(new Date()); }
export function nowTimeStr() {
  const n = new Date();
  return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
}
export function uid() { return 'e_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }
export function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, s => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[s]));
}

export function classifyBP(sys, dia) {
  if (sys >= 160 || dia >= 100) return { key: 'grade2', color: '#dc2626', alert: true };
  if (sys >= 140 || dia >= 90)  return { key: 'grade1', color: '#ef4444', alert: true };
  if (sys >= 130 || dia >= 85)  return { key: 'highNormal', color: '#f59e0b', alert: false };
  if (sys >= 120 || dia >= 80)  return { key: 'normal', color: '#10b981', alert: false };
  return { key: 'optimal', color: '#059669', alert: false };
}

export function classifyTemp(c) {
  if (c >= 38.5) return { key: 'highFever', color: '#ef4444', alert: true };
  if (c >= 37.8) return { key: 'fever',     color: '#f97316', alert: true };
  if (c >= 37.3) return { key: 'lowFever',  color: '#eab308', alert: true };
  return { key: 'normal', color: '#10b981', alert: false };
}

export function getTempWidgetStyle(tempC) {
  if (tempC === null || tempC === undefined || isNaN(Number(tempC))) {
    return { key: null, cls: 'bg-[var(--card)]', style: '', subCls: 'text-[var(--muted-foreground)]' };
  }
  const { key } = classifyTemp(Number(tempC));
  if (key === 'highFever') return { key, cls: 'text-white', style: 'background:#dc2626', subCls: 'text-white/85' };
  if (key === 'fever') return { key, cls: 'text-white', style: 'background:#ea580c', subCls: 'text-white/85' };
  if (key === 'lowFever') return { key, cls: '', style: 'background:#facc15;color:#1c1c1e', subCls: 'opacity-75' };
  return { key, cls: 'text-white', style: 'background:#16a34a', subCls: 'text-white/85' };
}

export function classifySpo2(val) {
  const v = Number(val);
  if (v < 90) return { key: 'critical', color: '#dc2626', alert: true };
  if (v < 92) return { key: 'low', color: '#ef4444', alert: true };
  if (v < 95) return { key: 'borderline', color: '#f59e0b', alert: true };
  return { key: 'normal', color: '#10b981', alert: false };
}

export function classifyBristol(type) {
  const b = BRISTOL_TYPES.find(x => x.type === Number(type)) || BRISTOL_TYPES[3];
  return { type: b.type, color: b.color, alert: b.alert, uk: b.uk, en: b.en, zoneUk: b.zoneUk, zoneEn: b.zoneEn, icon: b.icon };
}


export function moodFromCoords(energy, pleasant, lang) {
  // energy: 1..10, pleasant: 1..10
  const hiE = energy >= 5.5;
  const hiP = pleasant >= 5.5;
  if (hiE && hiP) {
    if (energy >= 8 && pleasant >= 8) return lang === 'uk' ? 'Натхненний' : 'Inspired';
    return lang === 'uk' ? 'Енергійний і радий' : 'Upbeat & Joyful';
  }
  if (!hiE && hiP) {
    if (pleasant >= 8) return lang === 'uk' ? 'Спокійний і вдячний' : 'Peaceful & Grateful';
    return lang === 'uk' ? 'Спокійний' : 'Calm';
  }
  if (hiE && !hiP) {
    if (energy >= 8) return lang === 'uk' ? 'Тривожний / Напружений' : 'Anxious / Tense';
    return lang === 'uk' ? 'Роздратований' : 'Irritable';
  }
  if (energy <= 3) return lang === 'uk' ? 'Виснажений' : 'Exhausted';
  return lang === 'uk' ? 'Сумний / Втомлений' : 'Low / Tired';
}

export function moodColorFromCoords(energy, pleasant) {
  const e = Number(energy ?? 5);
  const p = Number(pleasant ?? 5);
  const hiE = e >= 5.5;
  const hiP = p >= 5.5;
  if (hiE && hiP) return (e >= 8 && p >= 8) ? '#059669' : '#16a34a';
  if (!hiE && hiP) return p >= 8 ? '#0284c7' : '#0ea5e9';
  if (hiE && !hiP) return e >= 8 ? '#dc2626' : '#ef4444';
  return e <= 3 ? '#be185d' : '#db2777';
}

export function getDayMoodBackground(moodEntries) {
  if (!Array.isArray(moodEntries) || moodEntries.length === 0) {
    return 'var(--ed-lavender)';
  }
  const first = moodEntries[0];
  const last = moodEntries[moodEntries.length - 1];
  const c1 = moodColorFromCoords(first.moodEnergy ?? 5, first.moodPleasant ?? 5);
  const c2 = moodColorFromCoords(last.moodEnergy ?? 5, last.moodPleasant ?? 5);
  if (moodEntries.length === 1 || c1 === c2) return c2;
  return `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`;
}

export function moodLevelFromPleasant(pleasant) {
  const p = Number(pleasant ?? 5.5);
  if (p < 2.6) return 1;
  if (p < 4.6) return 2;
  if (p < 6.6) return 3;
  if (p < 8.6) return 4;
  return 5;
}

export function moodColorFromLevel(level) {
  const t = MOOD_V2_THEMES[Number(level)] || MOOD_V2_THEMES[3];
  return t.color;
}

export function normalizeDiuresisColor(colorId) {
  const mapped = LEGACY_DIURESIS_MAP[colorId] || colorId;
  return DIURESIS_COLORS.some(c => c.id === mapped) ? mapped : 'clear_yellow';
}

export function diuresisColorSwatch(colorId) {
  const norm = normalizeDiuresisColor(colorId);
  const found = DIURESIS_COLORS.find(c => c.id === norm);
  return found ? found.swatch : '#fef08a';
}

export function getDayDiuresisBarStyle(diuresisEntries) {
  if (!Array.isArray(diuresisEntries) || diuresisEntries.length === 0) {
    return { background: 'var(--ed-lavender)', color: '#fff' };
  }
  const first = diuresisEntries[0];
  const last = diuresisEntries[diuresisEntries.length - 1];
  const c1 = diuresisColorSwatch(first.diuresisColor);
  const c2 = diuresisColorSwatch(last.diuresisColor);
  if (diuresisEntries.length === 1 || c1 === c2) {
    return { background: c2, color: '#1c1c1e' };
  }
  return { background: `linear-gradient(90deg, ${c1} 0%, ${c2} 100%)`, color: '#1c1c1e' };
}

export function calcNutrition(food, grams) {
  const mult = Math.max(0, Number(grams) || 0) / 100;
  return {
    kcal: Math.round((food.kcal || 0) * mult),
    protein: Math.round((food.p || 0) * mult * 10) / 10,
    fat: Math.round((food.f || 0) * mult * 10) / 10,
    carbs: Math.round((food.c || 0) * mult * 10) / 10,
    fiber: Math.round((food.fiber || 0) * mult * 10) / 10
  };
}

export function safeStr(v, maxLen = 200) {
  return typeof v === 'string' ? v.slice(0, maxLen) : '';
}
export function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function encodeBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function decodeBase64Utf8(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (_) {
    return decodeURIComponent(escape(bin));
  }
}

export function getWeekStart(dateStr) {
  const d = parseDate(dateStr);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return fmtDate(d);
}

export function formatElapsedSince(dateStr, timeStr, lang = 'uk') {
  if (dateStr !== todayStr() || !timeStr) return '';
  const parts = String(timeStr).split(':');
  if (parts.length < 2) return '';
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(parts[0]) || 0, Number(parts[1]) || 0);
  const diffMin = Math.floor((now - target) / 60000);
  if (diffMin < 0) return timeStr;
  if (diffMin < 1) return lang === 'uk' ? 'щойно' : 'just now';
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  if (lang === 'uk') {
    return hrs > 0 ? `${hrs}г ${mins}хв тому` : `${mins} хв тому`;
  }
  return hrs > 0 ? `${hrs}h ${mins}m ago` : `${mins}m ago`;
}

export function renderProgressRing(pct, color, size = 54) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const offset = c - (clamped / 100) * c;
  return `
    <div class="relative inline-flex items-center justify-center shrink-0" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}" class="-rotate-90">
        <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--secondary)" stroke-width="5.5"/>
        <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="5.5" stroke-linecap="round"
          stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" style="transition:stroke-dashoffset 280ms ease"/>
      </svg>
      <span class="absolute text-[11px] font-bold tabular-nums" style="color:${color}">${Math.round(pct)}%</span>
    </div>
  `;
}
