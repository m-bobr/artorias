// Data queries, statistics, smart alerts, correlations & time-series
import { DIURESIS_COLORS } from './constants.js';
import { addDays, todayStr, parseDate, classifyBristol } from './clinical.js';
import { store, ui, getActiveCategories, getStateRevision } from './state.js';

const DIURESIS_ALERT_COLOR_IDS = new Set(DIURESIS_COLORS.filter(c => c.alert).map(c => c.id));
const EMPTY_LIST = [];

let _cache = null;

export function invalidateAnalyticsCache() {
  _cache = null;
}

function getGuestShareKey(sh) {
  if (!sh) return '';
  return `${sh.days || ''}|${Array.isArray(sh.categories) ? sh.categories.join(',') : ''}|${sh.hideNotes ? 1 : 0}`;
}

function getProfileGoalKey() {
  const p = store.state.profile || {};
  return `${p.waterGoal || 2100}|${p.kcalGoal || 2000}|${p.sickMode ? 1 : 0}`;
}

function ensureIndex() {
  const entries = store.state.entries || EMPTY_LIST;
  const rev = getStateRevision();
  const activeVersion = store.state.activeVersion;
  const sh = ui.guestShare;
  const guestShareKey = getGuestShareKey(sh);
  const td = todayStr();

  if (
    _cache &&
    _cache.entriesRef === entries &&
    _cache.entriesLen === entries.length &&
    _cache.rev === rev &&
    _cache.activeVersion === activeVersion &&
    _cache.guestShareRef === sh &&
    _cache.guestShareKey === guestShareKey &&
    _cache.today === td
  ) {
    return _cache;
  }

  const activeCatSet = new Set(getActiveCategories().map(c => c.id));
  const guestCatSet = sh ? new Set(sh.categories || EMPTY_LIST) : null;
  const cutoff = sh && sh.days ? addDays(td, -(sh.days - 1)) : '0000-01-01';

  const visible = [];
  const byDate = new Map();
  const weightRaw = [];

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (!e || !activeCatSet.has(e.category)) continue;
    if (guestCatSet && (!guestCatSet.has(e.category) || e.date < cutoff)) continue;
    const vIdx = visible.length;
    visible.push(e);
    const ds = e.date;
    let bucket = byDate.get(ds);
    if (!bucket) {
      bucket = [];
      byDate.set(ds, bucket);
    }
    bucket.push(e);
    if (e.category === 'weight' && Number(e.weightKg) > 0) {
      weightRaw.push({ e, idx: vIdx });
    }
  }

  _cache = {
    entriesRef: entries,
    entriesLen: entries.length,
    rev,
    activeVersion,
    guestShareRef: sh,
    guestShareKey,
    today: td,
    visible,
    byDate,
    sortedDates: new Set(),
    weightRaw,
    sortedWeights: null,
    profileKey: '',
    dayStats: new Map(),
    emptyDayStats: null,
    streak: null
  };
  return _cache;
}

export function getSortedWeightEntries() {
  const idx = ensureIndex();
  if (idx.sortedWeights !== null) return idx.sortedWeights;
  idx.sortedWeights = idx.weightRaw
    .slice()
    .sort((a, b) => {
      const cmp = `${a.e.date}T${a.e.time || '00:00'}`.localeCompare(`${b.e.date}T${b.e.time || '00:00'}`);
      return cmp !== 0 ? cmp : a.idx - b.idx;
    })
    .map(x => x.e);
  return idx.sortedWeights;
}

export function getPrevWeightEntry(dateStr, timeStr, excludeId = null) {
  const all = getSortedWeightEntries();
  const excludeIdx = excludeId ? all.findIndex(e => e.id === excludeId) : -1;
  const key = `${dateStr}T${timeStr || '23:59'}`;
  let found = null;
  for (let i = 0; i < all.length; i++) {
    const e = all[i];
    if (e.id === excludeId) continue;
    if (excludeIdx >= 0 && i >= excludeIdx) break;
    const eKey = `${e.date}T${e.time || '00:00'}`;
    if (eKey <= key) found = e;
  }
  return found;
}

export function getVisibleEntries() {
  return ensureIndex().visible;
}

export function getDayEntries(dateStr) {
  const idx = ensureIndex();
  const bucket = idx.byDate.get(dateStr);
  if (!bucket) return EMPTY_LIST;
  if (!idx.sortedDates.has(dateStr)) {
    bucket.sort((a, b) => (a.time || '00:00').localeCompare(b.time || '00:00'));
    idx.sortedDates.add(dateStr);
  }
  return bucket;
}

function buildEmptyDayStats() {
  const p = store.state.profile || {};
  return {
    list: EMPTY_LIST,
    byCat: { food: [], water: [], diuresis: [], temp: [], bp: [], spo2: [], stool: [], weight: [], mood: [] },
    kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0,
    kcalGoal: p.kcalGoal || 2000,
    waterRaw: 0, waterEff: 0,
    waterGoal: (p.waterGoal || 2100) + (p.sickMode ? 400 : 0),
    caffeine: 0,
    diuresisTotal: 0, diuresisCount: 0, diuresisAlert: false, fluidBalance: null, diuresisPct: null,
    minTemp: null, maxTemp: null, avgTemp: null, hasFever: false,
    avgSys: null, avgDia: null, avgPulse: null, avgBpMorn: null, avgBpEve: null, maxBpAlert: false,
    minSpo2: null, maxSpo2: null, avgSpo2: null, spo2Alert: false,
    stoolCount: 0, avgBristol: null, lastBristol: null, stoolAlert: false,
    lastWeight: null, avgWeight: null,
    avgMoodP: null, avgMoodE: null,
    dots: {}
  };
}

export function getDayStats(dateStr) {
  const idx = ensureIndex();
  const pKey = getProfileGoalKey();
  if (idx.profileKey !== pKey) {
    idx.profileKey = pKey;
    idx.dayStats.clear();
    idx.emptyDayStats = null;
  }

  const cached = idx.dayStats.get(dateStr);
  if (cached) return cached;

  const list = getDayEntries(dateStr);
  if (list.length === 0) {
    if (!idx.emptyDayStats) idx.emptyDayStats = buildEmptyDayStats();
    return idx.emptyDayStats;
  }

  const byCat = { food: [], water: [], diuresis: [], temp: [], bp: [], spo2: [], stool: [], weight: [], mood: [] };
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (byCat[e.category]) byCat[e.category].push(e);
  }

  let kcal = 0, proteinSum = 0, fatSum = 0, carbsSum = 0, fiberSum = 0;
  for (let i = 0; i < byCat.food.length; i++) {
    const e = byCat.food[i];
    kcal += Number(e.kcal) || 0;
    proteinSum += Number(e.protein) || 0;
    fatSum += Number(e.fat) || 0;
    carbsSum += Number(e.carbs) || 0;
    fiberSum += Number(e.fiber) || 0;
  }
  const protein = Math.round(proteinSum * 10) / 10;
  const fat = Math.round(fatSum * 10) / 10;
  const carbs = Math.round(carbsSum * 10) / 10;
  const fiber = Math.round(fiberSum * 10) / 10;

  let waterRaw = 0, waterEffSum = 0, cafSum = 0;
  for (let i = 0; i < byCat.water.length; i++) {
    const e = byCat.water[i];
    waterRaw += Number(e.ml) || 0;
    waterEffSum += Number(e.effectiveMl ?? e.ml) || 0;
    cafSum += Number(e.caffeineMg) || 0;
  }
  const waterEff = Math.round(waterEffSum);
  const caffeine = Math.round(cafSum);

  let diuresisTotal = 0;
  let diuresisEntryAlert = false;
  const diuresisCount = byCat.diuresis.length;
  for (let i = 0; i < diuresisCount; i++) {
    const e = byCat.diuresis[i];
    diuresisTotal += Number(e.ml) || 0;
    if (!diuresisEntryAlert && (DIURESIS_ALERT_COLOR_IDS.has(e.diuresisColor) || (e.diuresisTags || []).includes('discomfort'))) {
      diuresisEntryAlert = true;
    }
  }
  const diuresisAlert = diuresisEntryAlert || (diuresisCount > 0 && (diuresisTotal > 3000 || (waterRaw >= 1200 && diuresisTotal < 400)));
  const fluidBalance = (byCat.water.length || diuresisCount) ? (waterRaw - diuresisTotal) : null;
  const diuresisPct = waterRaw > 0 && diuresisTotal > 0 ? Math.round((diuresisTotal / waterRaw) * 100) : null;

  let tempSum = 0, tempCount = 0, minTemp = null, maxTemp = null;
  for (let i = 0; i < byCat.temp.length; i++) {
    const n = Number(byCat.temp[i].tempC);
    if (!isNaN(n)) {
      tempSum += n;
      tempCount++;
      if (minTemp === null || n < minTemp) minTemp = n;
      if (maxTemp === null || n > maxTemp) maxTemp = n;
    }
  }
  const avgTemp = tempCount ? Math.round((tempSum / tempCount) * 10) / 10 : null;
  const hasFever = maxTemp !== null && maxTemp >= 37.3;

  const waterGoal = (store.state.profile.waterGoal || 2100) + ((hasFever || store.state.profile.sickMode) ? 400 : 0);
  const kcalGoal = store.state.profile.kcalGoal || 2000;

  const bps = byCat.bp;
  let sysSum = 0, diaSum = 0, pulseSum = 0, pulseCount = 0, maxBpAlert = false;
  let mornSys = 0, mornDia = 0, mornCount = 0;
  let eveSys = 0, eveDia = 0, eveCount = 0;
  for (let i = 0; i < bps.length; i++) {
    const e = bps[i];
    const sys = Number(e.sys), dia = Number(e.dia), pulse = Number(e.pulse);
    sysSum += sys;
    diaSum += dia;
    if (!isNaN(pulse) && pulse > 0) { pulseSum += pulse; pulseCount++; }
    if (sys >= 140 || dia >= 90) maxBpAlert = true;
    if ((e.time || '12:00') < '14:00') { mornSys += sys; mornDia += dia; mornCount++; }
    else { eveSys += sys; eveDia += dia; eveCount++; }
  }
  const avgSys = bps.length ? Math.round(sysSum / bps.length) : null;
  const avgDia = bps.length ? Math.round(diaSum / bps.length) : null;
  const avgPulse = pulseCount ? Math.round(pulseSum / pulseCount) : null;
  const avgBpMorn = mornCount ? { sys: Math.round(mornSys / mornCount), dia: Math.round(mornDia / mornCount) } : null;
  const avgBpEve = eveCount ? { sys: Math.round(eveSys / eveCount), dia: Math.round(eveDia / eveCount) } : null;

  let moodPSum = 0, moodESum = 0;
  for (let i = 0; i < byCat.mood.length; i++) {
    moodPSum += Number(byCat.mood[i].moodPleasant || 5);
    moodESum += Number(byCat.mood[i].moodEnergy || 5);
  }
  const avgMoodP = byCat.mood.length ? Math.round((moodPSum / byCat.mood.length) * 10) / 10 : null;
  const avgMoodE = byCat.mood.length ? Math.round((moodESum / byCat.mood.length) * 10) / 10 : null;

  let spo2Sum = 0, spo2Count = 0, minSpo2 = null, maxSpo2 = null;
  for (let i = 0; i < byCat.spo2.length; i++) {
    const n = Number(byCat.spo2[i].spo2);
    if (!isNaN(n) && n > 0) {
      spo2Sum += n;
      spo2Count++;
      if (minSpo2 === null || n < minSpo2) minSpo2 = n;
      if (maxSpo2 === null || n > maxSpo2) maxSpo2 = n;
    }
  }
  const avgSpo2 = spo2Count ? Math.round(spo2Sum / spo2Count) : null;
  const spo2Alert = minSpo2 !== null && minSpo2 < 95;

  const stoolCount = byCat.stool.length;
  let bristolSum = 0, bristolCount = 0, lastBristol = null, stoolAlert = false;
  for (let i = 0; i < stoolCount; i++) {
    const e = byCat.stool[i];
    const n = Number(e.bristol);
    if (n >= 1 && n <= 7) {
      bristolSum += n;
      bristolCount++;
      lastBristol = n;
    }
    if (!stoolAlert && (classifyBristol(e.bristol).alert || (e.stoolTags || []).includes('blood') || (e.stoolTags || []).includes('pain'))) {
      stoolAlert = true;
    }
  }
  const avgBristol = bristolCount ? Math.round((bristolSum / bristolCount) * 10) / 10 : null;

  let weightSum = 0, weightCount = 0, lastWeight = null;
  for (let i = 0; i < byCat.weight.length; i++) {
    const n = Number(byCat.weight[i].weightKg);
    if (!isNaN(n) && n > 0) {
      weightSum += n;
      weightCount++;
      lastWeight = n;
    }
  }
  const avgWeight = weightCount ? Math.round((weightSum / weightCount) * 10) / 10 : null;

  // Smart dots status per category
  const dots = {};
  if (byCat.food.length) {
    const ratio = kcal / kcalGoal;
    dots.food = { present: true, partial: ratio < 0.55, alert: !store.state.profile.sickMode && ratio > 1.25 };
  }
  if (byCat.water.length) {
    const ratio = waterEff / waterGoal;
    dots.water = { present: true, partial: ratio < 0.75, alert: false };
  }
  if (diuresisCount) {
    dots.diuresis = { present: true, partial: diuresisTotal < 800, alert: diuresisAlert };
  }
  if (byCat.temp.length) {
    dots.temp = { present: true, partial: false, alert: hasFever };
  }
  if (bps.length) {
    dots.bp = { present: true, partial: false, alert: maxBpAlert };
  }
  if (byCat.spo2.length) {
    dots.spo2 = { present: true, partial: false, alert: spo2Alert };
  }
  if (stoolCount) {
    dots.stool = { present: true, partial: false, alert: stoolAlert };
  }
  if (byCat.weight.length) {
    dots.weight = { present: true, partial: false, alert: false };
  }
  if (byCat.mood.length) {
    dots.mood = { present: true, partial: avgMoodP !== null && avgMoodP < 4.5, alert: false };
  }

  const stats = {
    list, byCat, kcal, protein, fat, carbs, fiber, kcalGoal,
    waterRaw, waterEff, waterGoal, caffeine,
    diuresisTotal, diuresisCount, diuresisAlert, fluidBalance, diuresisPct,
    minTemp, maxTemp, avgTemp, hasFever,
    avgSys, avgDia, avgPulse, avgBpMorn, avgBpEve, maxBpAlert,
    minSpo2, maxSpo2, avgSpo2, spo2Alert,
    stoolCount, avgBristol, lastBristol, stoolAlert,
    lastWeight, avgWeight,
    avgMoodP, avgMoodE, dots
  };
  idx.dayStats.set(dateStr, stats);
  return stats;
}

export function hasCriticalVitals(st) {
  if (!st) return false;
  const critTemp = st.maxTemp !== null && Number(st.maxTemp) >= 40.0;
  const critBp = (st.byCat?.bp || []).some(e => Number(e.sys) >= 180 || Number(e.dia) >= 120);
  const critSpo2 = st.minSpo2 !== null && Number(st.minSpo2) < 90;
  return critTemp || critBp || critSpo2;
}

export function countOverlayMatches() {
  if (ui.activeFilters.length < 2) return 0;
  const d = parseDate(ui.cursorDate);
  const y = d.getFullYear(), m = d.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  let count = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const st = getDayStats(ds);
    if (ui.activeFilters.every(cat => st.dots[cat]?.present)) count++;
  }
  return count;
}

export function getMetricSeries(metric, days) {
  const td = todayStr();
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const ds = addDays(td, -i);
    const st = getDayStats(ds);
    let val = null;
    if (metric === 'caffeine') val = st.caffeine || 0;
    else if (metric === 'water') val = st.waterRaw || 0;
    else if (metric === 'diuresis') val = st.diuresisTotal || 0;
    else if (metric === 'balance') val = st.fluidBalance;
    else if (metric === 'kcal') val = st.kcal || 0;
    else if (metric === 'temp') val = st.avgTemp;
    else if (metric === 'bpSys') val = st.avgSys;
    else if (metric === 'bpDia') val = st.avgDia;
    else if (metric === 'spo2') val = st.avgSpo2;
    else if (metric === 'stoolCount') val = st.stoolCount || 0;
    else if (metric === 'bristol') val = st.avgBristol;
    else if (metric === 'weight') val = st.lastWeight;
    else if (metric === 'mood') val = st.avgMoodP;
    out.push({ date: ds, label: ds.slice(5), val });
  }
  return out;
}

export function computeInsights(days) {
  const td = todayStr();
  const dayStats = [];
  for (let i = 0; i < days; i++) dayStats.push(getDayStats(addDays(td, -i)));
  const insights = [];

  // 0. Fluid Balance / Diuresis Insight (v1.1.0)
  const fluidDays = dayStats.filter(d => d.waterRaw > 0 && d.diuresisTotal > 0);
  if (fluidDays.length) {
    const avgIn = Math.round(fluidDays.reduce((s, d) => s + d.waterRaw, 0) / fluidDays.length);
    const avgOut = Math.round(fluidDays.reduce((s, d) => s + d.diuresisTotal, 0) / fluidDays.length);
    const bal = avgIn - avgOut;
    const pct = Math.round((avgOut / Math.max(1, avgIn)) * 100);
    insights.push({
      color: '#6366f1',
      text: store.state.lang === 'uk'
        ? `Водний баланс (${fluidDays.length} дн.): випито ~${avgIn} мл/день, діурез ~${avgOut} мл/день (${pct}%), середній баланс ${bal > 0 ? '+' : ''}${bal} мл.`
        : `Fluid balance (${fluidDays.length}d): avg intake ~${avgIn} ml/day, diuresis ~${avgOut} ml/day (${pct}%), avg balance ${bal > 0 ? '+' : ''}${bal} ml.`
    });
  }

  // 1. Caffeine/Stress vs BP
  const highCafBp = dayStats.filter(d => d.avgSys && (d.caffeine >= 120 || d.byCat.bp.some(b => (b.bpContext || []).includes('stress')))).map(d => d.avgSys);
  const calmBp = dayStats.filter(d => d.avgSys && d.caffeine < 120 && !d.byCat.bp.some(b => (b.bpContext || []).includes('stress'))).map(d => d.avgSys);
  if (highCafBp.length && calmBp.length) {
    const avgHi = Math.round(highCafBp.reduce((a, b) => a + b, 0) / highCafBp.length);
    const avgLo = Math.round(calmBp.reduce((a, b) => a + b, 0) / calmBp.length);
    const diff = avgHi - avgLo;
    if (Math.abs(diff) >= 3) {
      insights.push({
        color: '#ef4444',
        text: store.state.lang === 'uk'
          ? `У дні з високим кофеїном (≥120 мг) або стресом середній систолічний тиск ${diff > 0 ? 'вищий на +' + diff : 'нижчий на ' + diff} мм рт. ст. (${avgHi} проти ${avgLo}).`
          : `On high-caffeine (≥120 mg) or stress days, average systolic BP is ${diff > 0 ? '+' + diff + ' mmHg higher' : diff + ' mmHg lower'} (${avgHi} vs ${avgLo}).`
      });
    }
  }

  // 2. Hydration vs Mood
  const goodWaterMood = dayStats.filter(d => d.avgMoodP !== null && d.waterEff >= d.waterGoal * 0.7).map(d => d.avgMoodP);
  const lowWaterMood = dayStats.filter(d => d.avgMoodP !== null && d.waterEff < d.waterGoal * 0.7).map(d => d.avgMoodP);
  if (goodWaterMood.length && lowWaterMood.length) {
    const gAvg = (goodWaterMood.reduce((a, b) => a + b, 0) / goodWaterMood.length).toFixed(1);
    const lAvg = (lowWaterMood.reduce((a, b) => a + b, 0) / lowWaterMood.length).toFixed(1);
    insights.push({
      color: '#0ea5e9',
      text: store.state.lang === 'uk'
        ? `У дні з хорошою гідратацією (≥70% цілі) середній рівень приємності настрою становить ${gAvg}/10 проти ${lAvg}/10 у дні з дефіцитом води.`
        : `On well-hydrated days (≥70% water goal), average mood pleasantness is ${gAvg}/10 compared to ${lAvg}/10 on low-water days.`
    });
  }

  // 3. Morning vs Evening BP over period
  const allBp = [];
  for (let i = 0; i < dayStats.length; i++) {
    const bps = dayStats[i].byCat.bp;
    for (let j = 0; j < bps.length; j++) allBp.push(bps[j]);
  }
  const morn = allBp.filter(e => (e.time || '12:00') < '14:00');
  const eve = allBp.filter(e => (e.time || '12:00') >= '14:00');
  if (morn.length && eve.length) {
    const mS = Math.round(morn.reduce((s, e) => s + Number(e.sys), 0) / morn.length);
    const mD = Math.round(morn.reduce((s, e) => s + Number(e.dia), 0) / morn.length);
    const eS = Math.round(eve.reduce((s, e) => s + Number(e.sys), 0) / eve.length);
    const eD = Math.round(eve.reduce((s, e) => s + Number(e.dia), 0) / eve.length);
    insights.push({
      color: '#ec4899',
      text: store.state.lang === 'uk'
        ? `Середній тиск за ${days} дн.: Ранок ${mS}/${mD} · Вечір ${eS}/${eD} мм рт. ст.`
        : `${days}-day BP average: Morning ${mS}/${mD} · Evening ${eS}/${eD} mmHg.`
    });
  }

  // 4. Average Macros
  const foodDays = dayStats.filter(d => d.kcal > 0);
  if (foodDays.length) {
    const avgK = Math.round(foodDays.reduce((s, d) => s + d.kcal, 0) / foodDays.length);
    const avgP = Math.round(foodDays.reduce((s, d) => s + d.protein, 0) / foodDays.length);
    insights.push({
      color: '#10b981',
      text: store.state.lang === 'uk'
        ? `Середнє споживання за активні дні: ${avgK} ккал/день, білки ~${avgP} г/день.`
        : `Average intake across logged days: ${avgK} kcal/day, protein ~${avgP} g/day.`
    });
  }

  // 5. Temperature summary
  const tempDays = dayStats.filter(d => d.avgTemp !== null);
  if (tempDays.length) {
    const avgT = (tempDays.reduce((s, d) => s + Number(d.avgTemp), 0) / tempDays.length).toFixed(1);
    const maxT = Math.max(...tempDays.map(d => Number(d.maxTemp))).toFixed(1);
    const feverCount = tempDays.filter(d => d.hasFever).length;
    insights.push({
      color: '#eab308',
      text: store.state.lang === 'uk'
        ? `Температура (${tempDays.length} дн.): середня ${avgT}°C, макс ${maxT}°C${feverCount > 0 ? ` · днів із ≥37.3°C: ${feverCount}` : ''}.`
        : `Temperature (${tempDays.length}d): avg ${avgT}°C, max ${maxT}°C${feverCount > 0 ? ` · fever days (≥37.3°C): ${feverCount}` : ''}.`
    });
  }

  // 6. SpO₂ summary
  const spo2Days = dayStats.filter(d => d.avgSpo2 !== null);
  if (spo2Days.length) {
    const avgS = Math.round(spo2Days.reduce((s, d) => s + Number(d.avgSpo2), 0) / spo2Days.length);
    const minS = Math.min(...spo2Days.map(d => Number(d.minSpo2)));
    const lowDays = spo2Days.filter(d => Number(d.minSpo2) < 95).length;
    insights.push({
      color: '#06b6d4',
      text: store.state.lang === 'uk'
        ? `Сатурація SpO₂ (${spo2Days.length} дн.): середня ${avgS}%, мін ${minS}%${lowDays > 0 ? ` · днів нижче 95%: ${lowDays}` : ''}.`
        : `SpO₂ (${spo2Days.length}d): avg ${avgS}%, min ${minS}%${lowDays > 0 ? ` · days below 95%: ${lowDays}` : ''}.`
    });
  }

  // 7. Stool / Bristol summary
  const stoolDays = dayStats.filter(d => d.stoolCount > 0);
  if (stoolDays.length) {
    const totalStool = stoolDays.reduce((s, d) => s + d.stoolCount, 0);
    const avgB = (stoolDays.reduce((s, d) => s + Number(d.avgBristol || 4), 0) / stoolDays.length).toFixed(1);
    insights.push({
      color: '#b45309',
      text: store.state.lang === 'uk'
        ? `Стілець (${stoolDays.length} дн.): всього ${totalStool} раз(и), середній тип за Бристолем ${avgB}.`
        : `Stool (${stoolDays.length}d): ${totalStool} total entries, avg Bristol type ${avgB}.`
    });
  }

  // 8. Weight trend (earliest -> latest)
  const weightDays = [...dayStats].reverse().filter(d => d.lastWeight !== null);
  if (weightDays.length) {
    const firstW = Number(weightDays[0].lastWeight);
    const lastW = Number(weightDays[weightDays.length - 1].lastWeight);
    const delta = Math.round((lastW - firstW) * 10) / 10;
    const dStr = delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1);
    insights.push({
      color: '#14b8a6',
      text: store.state.lang === 'uk'
        ? weightDays.length > 1
          ? `Вага (${weightDays.length} дн.): ${firstW.toFixed(1)} → ${lastW.toFixed(1)} кг (Δ ${dStr} кг).`
          : `Вага: ${lastW.toFixed(1)} кг (1 вимір за період).`
        : weightDays.length > 1
          ? `Weight (${weightDays.length}d): ${firstW.toFixed(1)} → ${lastW.toFixed(1)} kg (Δ ${dStr} kg).`
          : `Weight: ${lastW.toFixed(1)} kg (1 reading in period).`
    });
  }

  return insights;
}

export function getStreakStats() {
  const idx = ensureIndex();
  if (idx.streak) return idx.streak;
  const td = idx.today;
  const dateSet = new Set();
  for (const e of idx.visible) {
    if (e && typeof e.date === 'string' && e.date <= td) {
      dateSet.add(e.date);
    }
  }

  const loggedToday = dateSet.has(td);
  let current = 0;
  let cursor = loggedToday ? td : (dateSet.has(addDays(td, -1)) ? addDays(td, -1) : null);
  while (cursor && dateSet.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }

  const sorted = [...dateSet].sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const ds of sorted) {
    if (prev && addDays(prev, 1) === ds) run++;
    else run = 1;
    if (run > best) best = run;
    prev = ds;
  }

  idx.streak = { current, best, totalDays: dateSet.size, loggedToday };
  return idx.streak;
}
