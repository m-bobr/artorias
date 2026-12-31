// Hybrid local food database + Open Food Facts live API integration
import { LOCAL_FOODS } from '../data/foods.js';
import { uid } from './clinical.js';
import { tr } from './i18n.js';
import { store, ui } from './state.js';

export function getAllLocalFoods() {
  return [...store.state.customFoods, ...LOCAL_FOODS];
}

export function searchLocalFoods(q) {
  const clean = (q || '').trim().toLowerCase();
  const all = getAllLocalFoods();
  if (!clean) return all.slice(0, 14);
  return all.filter(f =>
    (f.uk && f.uk.toLowerCase().includes(clean)) ||
    (f.en && f.en.toLowerCase().includes(clean))
  ).slice(0, 20);
}

export async function searchOpenFoodFacts(query, onRender, onToast) {
  if (!query || query.trim().length < 2) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    ui.foodApiStatus = 'offline';
    if (onToast) onToast(tr('offlineApiHint'));
    if (onRender) onRender();
    return;
  }
  ui.foodApiStatus = 'loading';
  ui.foodApiResults = [];
  if (onRender) onRender();
  try {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query.trim())}&search_simple=1&action=process&json=1&page_size=10&fields=code,product_name,product_name_uk,brands,nutriments,serving_size`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const products = (data.products || []).filter(p => p.nutriments && (p.product_name_uk || p.product_name));
    ui.foodApiResults = products.map(p => {
      const n = p.nutriments || {};
      const name = p.product_name_uk || p.product_name;
      const label = p.brands ? `${name} (${p.brands.split(',')[0].trim()})` : name;
      return {
        id: 'off_' + (p.code || uid()),
        uk: label, en: label,
        kcal: Math.round(Number(n['energy-kcal_100g'] || n['energy-kcal'] || (Number(n.energy_100g || 0) / 4.184) || 0)),
        p: Math.round(Number(n.proteins_100g || 0) * 10) / 10,
        f: Math.round(Number(n.fat_100g || 0) * 10) / 10,
        c: Math.round(Number(n.carbohydrates_100g || 0) * 10) / 10,
        fiber: Math.round(Number(n.fiber_100g || 0) * 10) / 10,
        unitUk: '1 порція', unitEn: '1 serving', unitG: 100, portionG: 150,
        source: 'openfoodfacts'
      };
    });
    ui.foodApiStatus = 'ok';
  } catch (err) {
    ui.foodApiStatus = 'offline';
  }
  if (onRender) onRender();
}

export async function lookupBarcodeOFF(code, onRender, onToast) {
  const clean = (code || '').replace(/\D/g, '');
  if (clean.length < 6) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    ui.foodApiStatus = 'offline';
    if (onToast) onToast(tr('offlineApiHint'));
    if (onRender) onRender();
    return;
  }
  ui.foodApiStatus = 'loading';
  ui.foodApiResults = [];
  if (onRender) onRender();
  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(clean)}.json?fields=code,product_name,product_name_uk,brands,nutriments`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data.status === 1 && data.product) {
      const p = data.product;
      const n = p.nutriments || {};
      const name = p.product_name_uk || p.product_name || ('Barcode ' + clean);
      const item = {
        id: 'off_' + clean,
        uk: p.brands ? `${name} (${p.brands.split(',')[0]})` : name,
        en: p.brands ? `${name} (${p.brands.split(',')[0]})` : name,
        kcal: Math.round(Number(n['energy-kcal_100g'] || 0)),
        p: Math.round(Number(n.proteins_100g || 0) * 10) / 10,
        f: Math.round(Number(n.fat_100g || 0) * 10) / 10,
        c: Math.round(Number(n.carbohydrates_100g || 0) * 10) / 10,
        fiber: Math.round(Number(n.fiber_100g || 0) * 10) / 10,
        unitUk: '1 порція', unitEn: '1 serving', unitG: 100, portionG: 100,
        source: 'openfoodfacts'
      };
      ui.selectedFood = item;
      ui.foodGrams = 100;
      ui.foodApiResults = [item];
      ui.foodApiStatus = 'ok';
    } else {
      ui.foodApiStatus = 'ok';
      if (onToast) onToast(store.state.lang === 'uk' ? 'Товар за штрих-кодом не знайдено' : 'Barcode not found');
    }
  } catch (err) {
    ui.foodApiStatus = 'offline';
  }
  if (onRender) onRender();
}
