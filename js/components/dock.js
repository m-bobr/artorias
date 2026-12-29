// Persistent Floating Liquid Gooey Navigation Dock + Matcha FAB + Quick Add Popover
import { tr } from '../core/i18n.js';
import { store, ui, getActiveCategories } from '../core/state.js';
import { getAvailableTabs } from './header.js';

const QUICK_ORDER = ['water', 'diuresis', 'temp', 'bp', 'spo2', 'weight', 'food', 'stool', 'mood'];
const PRESS_SCALE_MAX = 52 / 36; // 36px idle droplet -> 52px pressed over 44px dock (< 56px FAB)

let _structKey = '';
let _menuOpen = false;
let _dockEl = null;
let _items = [];
let _blobMain = null;
let _blobTrail = null;
let _blobBridge = null;
let _liquidLayer = null;
let _centers = [];
let _activeIndex = 0;
let _isDragging = false;
let _targetX = 0;
let _mainX = 0;
let _mainVx = 0;
let _trailX = 0;
let _pressScale = 1;
let _pressVx = 0;
let _rafId = 0;
let _resizeObserver = null;
let _resizeBound = false;
let _onSelectTabCb = null;
let _suppressClickUntil = 0;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function prefersReducedMotion() {
  try {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (_) {
    return false;
  }
}

function getShortCatLabel(catId) {
  if (catId === 'temp') return store.state.lang === 'uk' ? 'Темп.' : 'Temp';
  if (catId === 'spo2') return 'SpO₂';
  return tr('cat_' + catId);
}

function resolveTabIndex(tabs) {
  const mapped = (ui.tab === 'widget' || ui.tab === 'achievements') ? 'dashboard' : ui.tab;
  return tabs.findIndex(t => t.id === mapped);
}

function stopRaf() {
  if (_rafId) {
    cancelAnimationFrame(_rafId);
    _rafId = 0;
  }
}

function measureCenters() {
  if (!_dockEl || !_items.length) {
    _centers = [];
    return;
  }
  const dockRect = _dockEl.getBoundingClientRect();
  const rects = _items.map((btn) => btn.getBoundingClientRect());
  const collapsed = dockRect.width < _items.length * 20
    || rects.some((r) => r.width < 10)
    || (rects.length > 1 && Math.abs(rects[1].left - rects[0].left) < 10);
  if (collapsed) {
    // Deterministic fallback matching static CSS: padding 4px, item 36px, gap 4px
    _centers = _items.map((_, i) => 4 + 18 + i * 40);
    return;
  }
  const originLeft = dockRect.left + (_dockEl.clientLeft || 0);
  _centers = rects.map((r) => r.left - originLeft + r.width / 2);
}

function snapToActive() {
  if (!_dockEl || !_dockEl.isConnected || _isDragging) return;
  measureCenters();
  if (_activeIndex >= 0 && _centers[_activeIndex] !== undefined) {
    _targetX = _centers[_activeIndex];
    _mainX = _targetX;
    _trailX = _targetX;
    _mainVx = 0;
    _pressScale = 1;
    _pressVx = 0;
  }
  applyTransformsAndContrast();
}

function nearestIndex(x) {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < _centers.length; i++) {
    const d = Math.abs(_centers[i] - x);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

function applyTransformsAndContrast() {
  if (!_blobMain || !_blobTrail || !_blobBridge) return;
  const gap = Math.abs(_mainX - _trailX);
  const stretchX = 1 + clamp(gap * 0.011, 0, 0.24);
  const stretchY = 1 / Math.sqrt(stretchX);

  _blobMain.style.transform = `translate3d(${(_mainX - 18).toFixed(2)}px, -50%, 0) scale(${(_pressScale * stretchX).toFixed(3)}, ${(_pressScale * stretchY).toFixed(3)})`;
  const trailScale = clamp(0.75 + gap * 0.008, 0.75, 1.0) * _pressScale;
  _blobTrail.style.transform = `translate3d(${(_trailX - 16).toFixed(2)}px, -50%, 0) scale(${trailScale.toFixed(3)})`;
  const bridgeX = (_mainX + _trailX) * 0.5;
  const bridgeScale = clamp(gap / 16, 0, 1) * _pressScale;
  _blobBridge.style.transform = `translate3d(${(bridgeX - 14).toFixed(2)}px, -50%, 0) scale(${bridgeScale.toFixed(3)})`;

  const pressFactor = clamp((_pressScale - 1) / (PRESS_SCALE_MAX - 1), 0, 1);
  const invalidCenters = !_centers.length || (_centers.length > 1 && Math.abs(_centers[1] - _centers[0]) < 10);
  for (let i = 0; i < _items.length; i++) {
    if (invalidCenters || ((_activeIndex < 0 || _menuOpen) && !_isDragging)) {
      _items[i].style.color = 'rgba(255, 255, 255, 0.8)';
      _items[i].style.transform = 'scale(1)';
      continue;
    }
    const c = _centers[i] ?? 0;
    const dist = Math.abs(c - _mainX);
    const t = clamp(1 - (dist - 6) / 20, 0, 1);
    const r = Math.round(255 - (255 - 28) * t);
    const g = Math.round(255 - (255 - 28) * t);
    const b = Math.round(255 - (255 - 30) * t);
    const a = (0.8 + 0.2 * t).toFixed(3);
    _items[i].style.color = `rgba(${r}, ${g}, ${b}, ${a})`;
    const iconScale = 1 + 0.14 * t * pressFactor;
    _items[i].style.transform = `scale(${iconScale.toFixed(3)})`;
  }
}

function tick() {
  _rafId = 0;
  if (!_dockEl || !_dockEl.isConnected || document.hidden) return;

  const stiffness = _isDragging ? 0.28 : 0.16;
  const damping = _isDragging ? 0.70 : 0.74;
  const force = (_targetX - _mainX) * stiffness;
  _mainVx = (_mainVx + force) * damping;
  _mainX += _mainVx;

  const pressTarget = _isDragging ? PRESS_SCALE_MAX : 1;
  _pressVx = (_pressVx + (pressTarget - _pressScale) * 0.24) * 0.70;
  _pressScale += _pressVx;

  const trailLerp = _isDragging ? 0.15 : 0.13;
  _trailX += (_mainX - _trailX) * trailLerp;

  applyTransformsAndContrast();

  const settled = !_isDragging
    && Math.abs(_targetX - _mainX) < 0.05
    && Math.abs(_mainVx) < 0.05
    && Math.abs(_mainX - _trailX) < 0.05
    && Math.abs(_pressScale - 1) < 0.002
    && Math.abs(_pressVx) < 0.002;

  if (settled) {
    _mainX = _targetX;
    _trailX = _targetX;
    _mainVx = 0;
    _pressScale = 1;
    _pressVx = 0;
    applyTransformsAndContrast();
    return;
  }
  _rafId = requestAnimationFrame(tick);
}

function wakeRaf() {
  if (prefersReducedMotion()) {
    stopRaf();
    _mainX = _targetX;
    _trailX = _targetX;
    _mainVx = 0;
    _pressScale = 1;
    _pressVx = 0;
    applyTransformsAndContrast();
    return;
  }
  if (!_rafId && !document.hidden && _dockEl && _dockEl.isConnected) {
    _rafId = requestAnimationFrame(tick);
  }
}

function updateActiveDom() {
  _items.forEach((btn, i) => {
    if (!_menuOpen && i === _activeIndex) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
  if (_liquidLayer) {
    _liquidLayer.style.opacity = ((_activeIndex >= 0 && !_menuOpen) || _isDragging) ? '1' : '0';
  }
}

function renderDockMarkup(tabs, activeCats) {
  const uk = store.state.lang === 'uk';
  const catMap = new Map(activeCats.map(c => [c.id, c]));
  const orderedCats = QUICK_ORDER.filter(id => catMap.has(id)).map(id => catMap.get(id));

  const quickMenuHtml = !ui.guestShare ? `
    <div id="quick-menu" class="${_menuOpen ? 'is-open' : 'is-closed'} pointer-events-auto w-[calc(100vw-24px)] max-w-[366px] rounded-[24px] bg-[var(--card)] border border-[var(--border)] p-3.5 shadow-2xl" role="dialog" aria-label="${uk ? 'Швидкий запис' : 'Quick entry'}">
      <div class="flex items-center justify-between gap-2 mb-2.5 px-1">
        <span class="text-xs font-extrabold tracking-tight text-[var(--foreground)]">${uk ? 'Швидкий запис' : 'Quick entry'}</span>
        <button type="button" data-action="open-quick-add" class="text-[11px] font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer transition-colors">
          ${uk ? 'Усі поля ›' : 'Full form ›'}
        </button>
      </div>
      <div class="grid grid-cols-3 gap-2 text-xs font-bold">
        ${orderedCats.map(c => `
          <button type="button" data-action="dock-quick-pick" data-cat="${c.id}"
            class="dock-quick-tile p-2.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] active:scale-95 flex flex-col items-center gap-1 transition-all cursor-pointer"
            style="--cat-hover:${c.color}">
            <span class="w-2.5 h-2.5 rounded-full" style="background:${c.color}"></span>
            <span class="text-[var(--foreground)]">${getShortCatLabel(c.id)}</span>
          </button>
        `).join('')}
      </div>
    </div>
  ` : '';

  return `
    <div class="fixed bottom-0 inset-x-0 z-40 pointer-events-none flex flex-col items-center gap-2.5 ed-dock-wrap">
      ${quickMenuHtml}
      <div class="flex justify-center items-center gap-2.5 shrink-0">
        <nav id="liquid-dock" class="ed-dock pointer-events-auto relative rounded-full p-1 flex items-center gap-1" aria-label="${uk ? 'Основна навігація' : 'Primary navigation'}">
          <div id="liquid-layer" class="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div id="blob-trail" class="liquid-blob w-8 h-8"></div>
            <div id="blob-bridge" class="liquid-blob w-7 h-7"></div>
            <div id="blob-main" class="liquid-blob w-9 h-9"></div>
          </div>
          ${tabs.map(t => `
            <button type="button" data-action="set-tab" data-tab="${t.id}" title="${t.label}" aria-label="${t.label}"
              class="dock-item w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer">
              <span class="pointer-events-none inline-flex items-center justify-center">${t.icon}</span>
            </button>
          `).join('')}
        </nav>
        ${!ui.guestShare ? `
          <button id="fab-btn" type="button" data-action="toggle-quick-menu" aria-expanded="${_menuOpen ? 'true' : 'false'}" aria-controls="quick-menu" aria-label="${tr('addEntry')}" title="${tr('addEntry')}"
            class="ed-dock pointer-events-auto w-14 h-14 rounded-full inline-flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition-all cursor-pointer"
            style="background:var(--ed-matcha);color:#1c1c1e;border-color:rgba(255,255,255,0.18)">
            <svg id="fab-icon" class="w-5 h-5 transition-transform duration-200 pointer-events-none ${_menuOpen ? 'rotate-45' : ''}" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24">
              <path stroke-linecap="round" d="M12 5v14M5 12h14"></path>
            </svg>
          </button>
        ` : ''}
      </div>
    </div>
  `;
}

function bindDockPointers() {
  if (!_dockEl) return;

  _dockEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (!_items.length) return;
    if (_menuOpen) closeQuickMenu();
    measureCenters();
    _isDragging = true;
    try { _dockEl.setPointerCapture(e.pointerId); } catch (_) {}
    const dockRect = _dockEl.getBoundingClientRect();
    const originLeft = dockRect.left + (_dockEl.clientLeft || 0);
    const localX = clamp(e.clientX - originLeft, _centers[0], _centers[_centers.length - 1]);
    _targetX = localX;
    if (_liquidLayer) _liquidLayer.style.opacity = '1';
    wakeRaf();
  });

  _dockEl.addEventListener('pointermove', (e) => {
    if (!_isDragging || !_centers.length) return;
    const dockRect = _dockEl.getBoundingClientRect();
    const originLeft = dockRect.left + (_dockEl.clientLeft || 0);
    _targetX = clamp(e.clientX - originLeft, _centers[0], _centers[_centers.length - 1]);
    wakeRaf();
  });

  const finishDrag = (e) => {
    if (!_isDragging) return;
    _isDragging = false;
    try {
      if (_dockEl.hasPointerCapture(e.pointerId)) _dockEl.releasePointerCapture(e.pointerId);
    } catch (_) {}
    if (!_centers.length) return;
    const idx = nearestIndex(_targetX);
    _activeIndex = idx;
    _targetX = _centers[idx];
    updateActiveDom();
    wakeRaf();
    const tabId = _items[idx]?.dataset?.tab;
    if (tabId && _onSelectTabCb) {
      _suppressClickUntil = Date.now() + 260;
      _onSelectTabCb(tabId);
    }
  };

  _dockEl.addEventListener('pointerup', finishDrag);
  _dockEl.addEventListener('pointercancel', finishDrag);

  // Prevent duplicate set-tab click right after pointerup while preserving keyboard Enter/Space clicks
  _dockEl.addEventListener('click', (e) => {
    if (Date.now() < _suppressClickUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}

function bindGlobalListenersOnce() {
  if (_resizeBound) return;
  _resizeBound = true;
  window.addEventListener('resize', () => {
    if (!_dockEl || !_dockEl.isConnected) return;
    measureCenters();
    if (!_isDragging && _activeIndex >= 0 && _centers[_activeIndex] !== undefined) {
      _targetX = _centers[_activeIndex];
      wakeRaf();
    }
  });
  window.addEventListener('load', () => {
    snapToActive();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopRaf();
    else if (_dockEl && _dockEl.isConnected) wakeRaf();
  });
}

export function isQuickMenuOpen() {
  return _menuOpen;
}

export function toggleQuickMenu(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !_menuOpen;
  _menuOpen = next;
  const menu = document.getElementById('quick-menu');
  const icon = document.getElementById('fab-icon');
  const fab = document.getElementById('fab-btn');
  if (menu) {
    menu.classList.toggle('is-open', _menuOpen);
    menu.classList.toggle('is-closed', !_menuOpen);
  }
  if (icon) {
    icon.classList.toggle('rotate-45', _menuOpen);
  }
  if (fab) {
    fab.setAttribute('aria-expanded', _menuOpen ? 'true' : 'false');
  }
  updateActiveDom();
  applyTransformsAndContrast();
}

export function closeQuickMenu() {
  if (_menuOpen) toggleQuickMenu(false);
}

export function syncLiquidDock({ onSelectTab } = {}) {
  if (typeof onSelectTab === 'function') _onSelectTabCb = onSelectTab;
  const root = document.getElementById('dock-root');
  if (!root) return;

  if (ui.guestShareExpired) {
    stopRaf();
    _menuOpen = false;
    _structKey = '';
    _dockEl = null;
    _items = [];
    root.innerHTML = '';
    return;
  }

  bindGlobalListenersOnce();

  const tabs = getAvailableTabs();
  const activeCats = getActiveCategories();
  const key = [
    tabs.map(t => t.id).join(','),
    activeCats.map(c => c.id).join(','),
    store.state.lang,
    Boolean(ui.guestShare),
    Boolean(ui.guestShareExpired)
  ].join('|');

  const needsBuild = key !== _structKey || !document.getElementById('liquid-dock');
  if (needsBuild) {
    stopRaf();
    if (_resizeObserver) {
      _resizeObserver.disconnect();
      _resizeObserver = null;
    }
    _structKey = key;
    root.innerHTML = renderDockMarkup(tabs, activeCats);
    _dockEl = document.getElementById('liquid-dock');
    _items = _dockEl ? Array.from(_dockEl.querySelectorAll('.dock-item')) : [];
    _blobMain = document.getElementById('blob-main');
    _blobTrail = document.getElementById('blob-trail');
    _blobBridge = document.getElementById('blob-bridge');
    _liquidLayer = document.getElementById('liquid-layer');
    bindDockPointers();
    measureCenters();
    _activeIndex = resolveTabIndex(tabs);
    const initialX = (_activeIndex >= 0 && _centers[_activeIndex] !== undefined) ? _centers[_activeIndex] : (_centers[0] || 0);
    _targetX = initialX;
    _mainX = initialX;
    _trailX = initialX;
    _mainVx = 0;
    _pressScale = 1;
    _pressVx = 0;
    updateActiveDom();
    applyTransformsAndContrast();
    if (_dockEl && typeof ResizeObserver !== 'undefined') {
      _resizeObserver = new ResizeObserver(() => {
        if (!_isDragging) snapToActive();
      });
      _resizeObserver.observe(_dockEl);
    }
    requestAnimationFrame(() => snapToActive());
    return;
  }

  measureCenters();
  const nextIdx = resolveTabIndex(tabs);
  const changed = nextIdx !== _activeIndex;
  _activeIndex = nextIdx;
  updateActiveDom();

  if (!_isDragging && nextIdx >= 0 && _centers[nextIdx] !== undefined) {
    _targetX = _centers[nextIdx];
    if (changed) wakeRaf();
    else applyTransformsAndContrast();
  } else if (!_isDragging && nextIdx < 0) {
    applyTransformsAndContrast();
  }
}
