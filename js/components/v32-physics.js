// Artorias v3.2 / v2 — Frame-rate-independent smooth liquid physics, RAF geometry tweens & in-place SVG hero patcher
const SVG_NS = 'http://www.w3.org/2000/svg';
const PAINT_ATTRS = ['fill', 'fill-opacity', 'stroke', 'stroke-opacity', 'stroke-width', 'stop-color', 'stop-opacity', 'offset', 'opacity'];

const slotSnapshots = new WeakMap();

let _active = null; // Active slosh physics controller for water / diuresis / temp

const _tween = {
  rafId: 0,
  lastTs: 0,
  svg: null,
  rects: new Map(),   // el -> { y, h, w, ty, th, tw }
  lines: new Map(),   // el -> { y, ty }
  transY: new Map(),  // el -> { y, ty }
  gradY2: new Map()   // el -> { y2, ty2 }
};

function isReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getTempColor(t) {
  if (t < 36.0) return '#38bdf8';
  if (t <= 37.1) return '#b8cc72';
  if (t < 38.0) return '#fbbf24';
  return '#ef4444';
}

function getTempWaveColor(t) {
  if (t < 36.0) return '#bae6fd';
  if (t <= 37.1) return '#d9f99d';
  if (t < 38.0) return '#fde68a';
  return '#fecaca';
}

function stopTweenLoop() {
  if (_tween.rafId) {
    cancelAnimationFrame(_tween.rafId);
    _tween.rafId = 0;
  }
  _tween.lastTs = 0;
  _tween.svg = null;
  _tween.rects.clear();
  _tween.lines.clear();
  _tween.transY.clear();
  _tween.gradY2.clear();
}

function stepTween(ts) {
  if (!_tween.svg || !document.body.contains(_tween.svg) || document.hidden) {
    _tween.rafId = 0;
    _tween.lastTs = 0;
    return;
  }
  const dt = _tween.lastTs ? Math.min(0.05, Math.max(0.001, (ts - _tween.lastTs) / 1000)) : 1 / 60;
  _tween.lastTs = ts;
  const alpha = 1 - Math.exp(-12 * dt);
  let moving = false;

  for (const [el, s] of _tween.rects) {
    if (!el.isConnected) { _tween.rects.delete(el); continue; }
    let active = false;
    if (s.ty !== null) {
      const dy = s.ty - s.y;
      if (Math.abs(dy) > 0.08) { s.y += dy * alpha; active = true; } else { s.y = s.ty; }
      el.setAttribute('y', s.y.toFixed(1));
    }
    if (s.th !== null) {
      const dh = s.th - s.h;
      if (Math.abs(dh) > 0.08) { s.h += dh * alpha; active = true; } else { s.h = s.th; }
      el.setAttribute('height', Math.max(0, s.h).toFixed(1));
    }
    if (s.tw !== null) {
      const dw = s.tw - s.w;
      if (Math.abs(dw) > 0.08) { s.w += dw * alpha; active = true; } else { s.w = s.tw; }
      el.setAttribute('width', Math.max(0, s.w).toFixed(1));
    }
    if (active) moving = true;
    else _tween.rects.delete(el);
  }

  for (const [el, s] of _tween.lines) {
    if (!el.isConnected) { _tween.lines.delete(el); continue; }
    const dy = s.ty - s.y;
    if (Math.abs(dy) > 0.08) {
      s.y += dy * alpha;
      moving = true;
    } else {
      s.y = s.ty;
      _tween.lines.delete(el);
    }
    el.setAttribute('y1', s.y.toFixed(1));
    el.setAttribute('y2', s.y.toFixed(1));
  }

  for (const [el, s] of _tween.transY) {
    if (!el.isConnected) { _tween.transY.delete(el); continue; }
    const dy = s.ty - s.y;
    if (Math.abs(dy) > 0.08) {
      s.y += dy * alpha;
      moving = true;
    } else {
      s.y = s.ty;
      _tween.transY.delete(el);
    }
    el.dataset.y = s.y.toFixed(1);
    el.setAttribute('transform', `translate(0, ${s.y.toFixed(1)})`);
  }

  for (const [el, s] of _tween.gradY2) {
    if (!el.isConnected) { _tween.gradY2.delete(el); continue; }
    const dy = s.ty2 - s.y2;
    if (Math.abs(dy) > 0.1) {
      s.y2 += dy * alpha;
      moving = true;
    } else {
      s.y2 = s.ty2;
      _tween.gradY2.delete(el);
    }
    el.setAttribute('y2', s.y2.toFixed(1));
  }

  if (moving) {
    _tween.rafId = requestAnimationFrame(stepTween);
  } else {
    _tween.rafId = 0;
    _tween.lastTs = 0;
  }
}

function ensureTweenLoop(svg) {
  _tween.svg = svg;
  if (!_tween.rafId && !document.hidden && !isReducedMotion()) {
    _tween.lastTs = 0;
    _tween.rafId = requestAnimationFrame(stepTween);
  }
}

function numAttr(el, name, fallback = 0) {
  const v = parseFloat(el.getAttribute(name));
  return Number.isFinite(v) ? v : fallback;
}

function copyPaintAttrs(liveEl, nextEl) {
  for (const attr of PAINT_ATTRS) {
    const nextVal = nextEl.getAttribute(attr);
    const liveVal = liveEl.getAttribute(attr);
    if (nextVal !== null) {
      if (liveVal !== nextVal) liveEl.setAttribute(attr, nextVal);
    } else if (liveVal !== null && attr === 'opacity') {
      liveEl.removeAttribute(attr);
    }
  }
}

function scheduleRectTween(svg, liveEl, nextEl) {
  copyPaintAttrs(liveEl, nextEl);
  const ty = nextEl.hasAttribute('y') ? numAttr(nextEl, 'y') : null;
  const th = nextEl.hasAttribute('height') ? numAttr(nextEl, 'height') : null;
  const tw = nextEl.hasAttribute('width') ? numAttr(nextEl, 'width') : null;

  if (isReducedMotion()) {
    if (ty !== null) liveEl.setAttribute('y', ty.toFixed(1));
    if (th !== null) liveEl.setAttribute('height', th.toFixed(1));
    if (tw !== null) liveEl.setAttribute('width', tw.toFixed(1));
    return;
  }

  const prev = _tween.rects.get(liveEl);
  const entry = {
    y: prev ? prev.y : numAttr(liveEl, 'y', ty ?? 0),
    h: prev ? prev.h : numAttr(liveEl, 'height', th ?? 0),
    w: prev ? prev.w : numAttr(liveEl, 'width', tw ?? 0),
    ty, th, tw
  };
  const changed = (ty !== null && Math.abs(ty - entry.y) > 0.08)
    || (th !== null && Math.abs(th - entry.h) > 0.08)
    || (tw !== null && Math.abs(tw - entry.w) > 0.08);
  if (!changed) {
    _tween.rects.delete(liveEl);
    return;
  }
  _tween.rects.set(liveEl, entry);
  ensureTweenLoop(svg);
}

function scheduleLineTween(svg, liveEl, nextEl) {
  copyPaintAttrs(liveEl, nextEl);
  const ty = numAttr(nextEl, 'y1', 0);
  if (isReducedMotion()) {
    liveEl.setAttribute('y1', ty.toFixed(1));
    liveEl.setAttribute('y2', ty.toFixed(1));
    return;
  }
  const prev = _tween.lines.get(liveEl);
  const y = prev ? prev.y : numAttr(liveEl, 'y1', ty);
  if (Math.abs(ty - y) <= 0.08) {
    _tween.lines.delete(liveEl);
    return;
  }
  _tween.lines.set(liveEl, { y, ty });
  ensureTweenLoop(svg);
}

function scheduleTranslateYTween(svg, liveEl, nextEl) {
  const ty = parseFloat(nextEl.dataset.y ?? '0');
  if (!Number.isFinite(ty)) return;
  if (isReducedMotion()) {
    liveEl.dataset.y = ty.toFixed(1);
    liveEl.setAttribute('transform', `translate(0, ${ty.toFixed(1)})`);
    return;
  }
  const prev = _tween.transY.get(liveEl);
  const y = prev ? prev.y : parseFloat(liveEl.dataset.y ?? String(ty));
  if (Math.abs(ty - y) <= 0.08) {
    _tween.transY.delete(liveEl);
    return;
  }
  _tween.transY.set(liveEl, { y, ty });
  ensureTweenLoop(svg);
}

function scheduleGradY2Tween(svg, liveEl, nextEl) {
  const ty2 = numAttr(nextEl, 'y2', 126);
  if (isReducedMotion()) {
    liveEl.setAttribute('y2', ty2.toFixed(1));
    return;
  }
  const prev = _tween.gradY2.get(liveEl);
  const y2 = prev ? prev.y2 : numAttr(liveEl, 'y2', ty2);
  if (Math.abs(ty2 - y2) <= 0.1) {
    _tween.gradY2.delete(liveEl);
    return;
  }
  _tween.gradY2.set(liveEl, { y2, ty2 });
  ensureTweenLoop(svg);
}

export function stopV32HeroPhysics() {
  if (_active) {
    if (_active.rafId) {
      cancelAnimationFrame(_active.rafId);
      _active.rafId = 0;
    }
    if (_active.abort) {
      _active.abort.abort();
      _active.abort = null;
    }
    _active = null;
  }
  stopTweenLoop();
}

export function initV32HeroPhysics(opts) {
  stopV32HeroPhysics();

  const { cat, onCommit } = opts || {};
  const svg = document.getElementById('qa-v32-svg');
  const stage = document.getElementById('qa-hero-stage');
  if (!svg || !stage) return;

  const ac = new AbortController();
  const sig = ac.signal;

  if (cat === 'temp') {
    const { getTempC, setTempC, isEmptyTemp } = opts;
    const computeTempY = (t) => {
      const clamped = Math.min(40.5, Math.max(35.0, Number(t) || 36.6));
      return 94 - ((clamped - 35.0) / 5.5) * 74;
    };
    const initEmpty = isEmptyTemp();
    const initY = initEmpty ? 120 : computeTempY(getTempC());
    const initH = initEmpty ? 0 : Math.max(20, 120 - initY);

    const state = {
      cat: 'temp',
      svg,
      stage,
      abort: ac,
      rafId: 0,
      lastTs: 0,
      targetTilt: 0,
      currentTilt: 0,
      tiltVelocity: 0,
      wavePhase: 0,
      isDragging: false,
      activePointerId: null,
      dragStartY: 0,
      dragStartTemp: 36.6,
      currentY: initY,
      targetY: initY,
      currentH: initH,
      targetH: initH,
      sloshGroup: null,
      rectEl: null,
      bulbEl: null,
      waveG: null,
      wavePath: null,
      clipHost: null,
      volEl: null,
      refreshRefs() {
        this.sloshGroup = svg.querySelector('#mercury-slosh-group');
        this.rectEl = svg.querySelector('#v2t-rect');
        this.bulbEl = svg.querySelector('#v2t-bulb');
        this.waveG = svg.querySelector('#v2t-wave');
        this.wavePath = this.waveG ? this.waveG.querySelector('path') : null;
        this.clipHost = svg.querySelector('#mercury-slosh-group') || svg.querySelector('[data-anim-clip-host="temp"]');
        this.volEl = stage.querySelector('#qa-v32-vol');
      },
      ensureWaveNode(col) {
        if (this.waveG && this.waveG.isConnected) {
          if (this.wavePath && col) this.wavePath.setAttribute('fill', col);
          return this.waveG;
        }
        const host = this.sloshGroup || svg.querySelector('#mercury-slosh-group');
        if (!host) return null;
        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('id', 'v2t-wave');
        g.setAttribute('data-anim-wave', 'temp');
        g.setAttribute('data-y', this.currentY.toFixed(1));
        g.setAttribute('transform', `translate(0, ${this.currentY.toFixed(1)})`);
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('data-anim-attrs', 't-wave-path');
        p.setAttribute('d', 'M24 0 Q38 -3.4 52 0 T80 0 T108 0 L108 8 L24 8 Z');
        p.setAttribute('fill', col || '#d9f99d');
        p.setAttribute('fill-opacity', '0.58');
        const e = document.createElementNS(SVG_NS, 'ellipse');
        e.setAttribute('cx', '64');
        e.setAttribute('cy', '0.8');
        e.setAttribute('rx', '14');
        e.setAttribute('ry', '1.8');
        e.setAttribute('fill', '#ffffff');
        e.setAttribute('fill-opacity', '0.32');
        g.appendChild(p);
        g.appendChild(e);
        host.appendChild(g);
        this.waveG = g;
        this.wavePath = p;
        return g;
      },
      setLiquidTarget(nextY, nextH, impulse = true) {
        const prevY = this.targetY;
        this.targetY = nextY;
        this.targetH = nextH;
        if (isReducedMotion()) {
          this.currentY = nextY;
          this.currentH = nextH;
          if (this.rectEl) {
            this.rectEl.setAttribute('y', nextY.toFixed(1));
            this.rectEl.setAttribute('height', Math.max(0, nextH).toFixed(1));
          }
          if (this.waveG) this.waveG.setAttribute('transform', `translate(0, ${nextY.toFixed(1)})`);
          if (this.sloshGroup) this.sloshGroup.setAttribute('transform', `rotate(0.00 64 ${nextY.toFixed(1)})`);
          return;
        }
        if (impulse) {
          const deltaY = prevY - nextY;
          if (Math.abs(deltaY) > 0.5) {
            this.tiltVelocity += Math.max(-3.6, Math.min(3.6, deltaY * 0.14));
          }
        }
        this.wake();
      },
      wake() {
        if (sig.aborted || isReducedMotion() || document.hidden || !document.body.contains(svg)) return;
        if (!this.rafId) {
          this.lastTs = 0;
          this.rafId = requestAnimationFrame(animate);
        }
      }
    };
    state.refreshRefs();
    _active = state;

    const animate = (ts) => {
      if (sig.aborted || _active !== state || !document.body.contains(svg)) {
        if (_active === state) stopV32HeroPhysics();
        return;
      }
      if (document.hidden) {
        state.rafId = 0;
        state.lastTs = 0;
        return;
      }
      const dt = state.lastTs ? Math.min(0.05, Math.max(0.001, (ts - state.lastTs) / 1000)) : 1 / 60;
      state.lastTs = ts;
      const step = dt * 60;

      // Smooth exponential level interpolation when not dragging
      let isInterpolating = false;
      if (!state.isDragging) {
        const alpha = 1 - Math.exp(-12 * dt);
        const dy = state.targetY - state.currentY;
        const dh = state.targetH - state.currentH;
        if (Math.abs(dy) > 0.08) { state.currentY += dy * alpha; isInterpolating = true; } else { state.currentY = state.targetY; }
        if (Math.abs(dh) > 0.08) { state.currentH += dh * alpha; isInterpolating = true; } else { state.currentH = state.targetH; }
        if (state.rectEl) {
          state.rectEl.setAttribute('y', state.currentY.toFixed(1));
          state.rectEl.setAttribute('height', Math.max(0, state.currentH).toFixed(1));
        }
      }

      // Frame-rate-independent damped spring tilt
      const force = (state.targetTilt - state.currentTilt) * (0.09 * step);
      state.tiltVelocity = (state.tiltVelocity + force) * Math.pow(0.84, step);
      state.currentTilt += state.tiltVelocity * step;
      if (Math.abs(state.currentTilt) < 0.015 && Math.abs(state.tiltVelocity) < 0.015 && Math.abs(state.targetTilt) < 0.015) {
        state.currentTilt = 0;
        state.tiltVelocity = 0;
      }
      state.wavePhase += 2.8 * dt;

      const waveShiftX = Math.sin(state.wavePhase) * (3.2 + Math.min(5, Math.abs(state.currentTilt) * 0.3));
      if (state.sloshGroup) {
        state.sloshGroup.setAttribute('transform', `rotate(${state.currentTilt.toFixed(2)} 64 ${state.currentY.toFixed(1)})`);
      }
      if (state.waveG) {
        state.waveG.setAttribute('transform', `translate(${waveShiftX.toFixed(2)}, ${state.currentY.toFixed(1)})`);
      }

      const hasLiquid = state.currentH > 0.5 || state.targetH > 0.5 || Boolean(state.waveG);
      const keepAlive = hasLiquid || state.isDragging || isInterpolating
        || Math.abs(state.currentTilt) > 0.02 || Math.abs(state.tiltVelocity) > 0.02 || Math.abs(state.targetTilt) > 0.02;

      if (keepAlive) {
        state.rafId = requestAnimationFrame(animate);
      } else {
        state.rafId = 0;
        state.lastTs = 0;
      }
    };

    if (!isReducedMotion() && !document.hidden && (state.waveG || state.currentH > 0.5)) {
      state.rafId = requestAnimationFrame(animate);
    }

    document.addEventListener('visibilitychange', () => {
      if (sig.aborted) return;
      if (document.hidden) {
        if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = 0; }
        state.lastTs = 0;
      } else if (!isReducedMotion() && (state.waveG || state.currentH > 0.5 || state.isDragging)) {
        state.wake();
      }
    }, { signal: sig });

    svg.addEventListener('pointerdown', (e) => {
      if (e.target && e.target.closest('.temp-tick')) return;
      state.activePointerId = e.pointerId;
      state.isDragging = true;
      state.dragStartY = e.clientY;
      state.dragStartTemp = isEmptyTemp() ? 36.6 : (Number(getTempC()) || 36.6);
      state.refreshRefs();
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
      state.wake();
    }, { signal: sig });

    svg.addEventListener('pointermove', (e) => {
      if (!state.isDragging || e.pointerId !== state.activePointerId) return;
      const r = svg.getBoundingClientRect();
      if (!r.height) return;
      const stemPx = Math.max(60, r.height * (74 / 158));
      const dy = state.dragStartY - e.clientY;
      const next = Math.round(Math.max(34.0, Math.min(42.0, state.dragStartTemp + (dy / stemPx) * 5.5)) * 10) / 10;
      setTempC(next);

      const col = getTempColor(next);
      const waveCol = getTempWaveColor(next);
      const colY = computeTempY(next);
      const colH = Math.max(20, 120 - colY);
      state.currentY = colY;
      state.targetY = colY;
      state.currentH = colH;
      state.targetH = colH;

      if (state.rectEl) {
        state.rectEl.setAttribute('y', colY.toFixed(1));
        state.rectEl.setAttribute('height', colH.toFixed(1));
        state.rectEl.setAttribute('fill', col);
        state.rectEl.setAttribute('fill-opacity', '0.90');
      }
      if (state.bulbEl) {
        state.bulbEl.setAttribute('fill', col);
        state.bulbEl.setAttribute('fill-opacity', '0.90');
      }
      state.ensureWaveNode(waveCol);
      if (state.volEl) state.volEl.textContent = next.toFixed(1);
      const inp = document.getElementById('qa-temp-input');
      if (inp && document.activeElement !== inp) inp.value = next.toFixed(1);

      const normX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      state.targetTilt = Math.max(-11, Math.min(11, normX * 6 + Math.max(-5, Math.min(5, -dy * 0.04))));
      state.wake();
    }, { signal: sig });

    const finishDrag = (e) => {
      if (!state.isDragging || e.pointerId !== state.activePointerId) return;
      state.isDragging = false;
      state.activePointerId = null;
      state.targetTilt = 0;
      try { svg.releasePointerCapture(e.pointerId); } catch (_) {}
      if (typeof onCommit === 'function') onCommit();
    };
    svg.addEventListener('pointerup', finishDrag, { signal: sig });
    svg.addEventListener('pointercancel', finishDrag, { signal: sig });

    stage.addEventListener('pointermove', (e) => {
      if (state.isDragging || (!state.waveG && state.currentH <= 0.5)) return;
      const r = stage.getBoundingClientRect();
      if (!r.width) return;
      const normX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      state.targetTilt = Math.max(-10, Math.min(10, normX * 8));
      state.wake();
    }, { signal: sig });
    stage.addEventListener('pointerleave', () => {
      if (!state.isDragging) state.targetTilt = 0;
    }, { signal: sig });

    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', (e) => {
        if (typeof e.gamma === 'number' && (state.waveG || state.currentH > 0.5)) {
          state.targetTilt = Math.max(-14, Math.min(14, e.gamma * 0.35));
          state.wake();
        }
      }, { signal: sig });
    }
    return;
  }

  if (cat !== 'water' && cat !== 'diuresis') return;

  const { dailyGoal, savedMl, getDraftMl, setDraftMl } = opts;
  const isDiuresis = cat === 'diuresis';
  const rectId = isDiuresis ? 'v2d-rect' : 'v2w-rect';
  const waveId = isDiuresis ? 'v2d-wave' : 'v2w-wave';
  const maxBot = isDiuresis ? 150 : 175;

  const computeY = (total, g = state.goal) => {
    const ratio = Math.min(1, Math.max(0, total) / g);
    return isDiuresis ? (128 - ratio * 96) : (153 - ratio * 129);
  };
  const computeSpillY = (total, g = state.goal) => {
    const over = Math.max(0, total - g);
    return 294 - Math.min(1, over / Math.max(250, g * 0.4)) * 64;
  };

  const initGoal = Math.max(50, Math.round(Number(dailyGoal) || (isDiuresis ? 1500 : 2100)));
  const initBase = Math.max(0, Math.round(Number(savedMl) || 0));
  const initTotal = initBase + Math.max(0, Number(getDraftMl()) || 0);
  const initY = computeY(initTotal, initGoal);
  const initH = Math.max(0, maxBot - initY);
  const initSpillY = computeSpillY(initTotal, initGoal);

  const state = {
    cat,
    svg,
    stage,
    abort: ac,
    rafId: 0,
    lastTs: 0,
    goal: initGoal,
    base: initBase,
    targetTilt: 0,
    currentTilt: 0,
    tiltVelocity: 0,
    wavePhase: 0,
    isDragging: false,
    currentY: initY,
    targetY: initY,
    currentH: initH,
    targetH: initH,
    currentSpillY: initSpillY,
    targetSpillY: initSpillY,
    sloshGroup: null,
    rectEl: null,
    waveG: null,
    spillGroup: null,
    spillRect: null,
    spillWave: null,
    volEl: null,
    refreshRefs() {
      this.sloshGroup = svg.querySelector('#liquid-slosh-group');
      this.rectEl = svg.querySelector('#' + rectId);
      this.waveG = svg.querySelector('#' + waveId);
      this.spillGroup = stage.querySelector('#spill-puddle-group');
      this.spillRect = stage.querySelector('#spill-rect');
      this.spillWave = stage.querySelector('#spill-wave');
      this.volEl = stage.querySelector('#qa-v32-vol');
    },
    setLiquidTarget(nextY, nextH, impulse = true) {
      const prevY = this.targetY;
      this.targetY = nextY;
      this.targetH = nextH;
      if (isReducedMotion()) {
        this.currentY = nextY;
        this.currentH = nextH;
        if (this.rectEl) {
          this.rectEl.setAttribute('y', nextY.toFixed(1));
          this.rectEl.setAttribute('height', Math.max(0, nextH).toFixed(1));
        }
        if (this.waveG) this.waveG.setAttribute('transform', `translate(0, ${nextY.toFixed(1)})`);
        if (this.sloshGroup) this.sloshGroup.setAttribute('transform', `rotate(0.00 76 ${nextY.toFixed(1)})`);
        return;
      }
      if (impulse) {
        const deltaY = prevY - nextY;
        if (Math.abs(deltaY) > 0.5) {
          this.tiltVelocity += Math.max(-3.6, Math.min(3.6, deltaY * 0.14));
        }
      }
      this.wake();
    },
    setSpillTarget(nextY, fromBottom = false) {
      if (fromBottom) this.currentSpillY = 294;
      this.targetSpillY = nextY;
      if (isReducedMotion()) {
        this.currentSpillY = nextY;
        if (this.spillRect) this.spillRect.setAttribute('y', nextY.toFixed(1));
        if (this.spillWave) this.spillWave.setAttribute('transform', `translate(0, ${nextY.toFixed(1)})`);
        if (this.spillGroup) this.spillGroup.setAttribute('transform', `rotate(0.00 170 ${nextY.toFixed(1)})`);
        return;
      }
      this.wake();
    },
    wake() {
      if (sig.aborted || isReducedMotion() || document.hidden || !document.body.contains(svg)) return;
      if (!this.rafId) {
        this.lastTs = 0;
        this.rafId = requestAnimationFrame(animate);
      }
    }
  };
  state.refreshRefs();
  _active = state;

  const animate = (ts) => {
    if (sig.aborted || _active !== state || !document.body.contains(svg)) {
      if (_active === state) stopV32HeroPhysics();
      return;
    }
    if (document.hidden) {
      state.rafId = 0;
      state.lastTs = 0;
      return;
    }
    const dt = state.lastTs ? Math.min(0.05, Math.max(0.001, (ts - state.lastTs) / 1000)) : 1 / 60;
    state.lastTs = ts;
    const step = dt * 60;

    let isInterpolating = false;
    if (!state.isDragging) {
      const alpha = 1 - Math.exp(-12 * dt);
      const dy = state.targetY - state.currentY;
      const dh = state.targetH - state.currentH;
      const ds = state.targetSpillY - state.currentSpillY;
      if (Math.abs(dy) > 0.08) { state.currentY += dy * alpha; isInterpolating = true; } else { state.currentY = state.targetY; }
      if (Math.abs(dh) > 0.08) { state.currentH += dh * alpha; isInterpolating = true; } else { state.currentH = state.targetH; }
      if (Math.abs(ds) > 0.08) { state.currentSpillY += ds * alpha; isInterpolating = true; } else { state.currentSpillY = state.targetSpillY; }
      if (state.rectEl) {
        state.rectEl.setAttribute('y', state.currentY.toFixed(1));
        state.rectEl.setAttribute('height', Math.max(0, state.currentH).toFixed(1));
      }
      if (state.spillRect) {
        state.spillRect.setAttribute('y', state.currentSpillY.toFixed(1));
      }
    }

    const force = (state.targetTilt - state.currentTilt) * (0.09 * step);
    state.tiltVelocity = (state.tiltVelocity + force) * Math.pow(0.84, step);
    state.currentTilt += state.tiltVelocity * step;
    if (Math.abs(state.currentTilt) < 0.015 && Math.abs(state.tiltVelocity) < 0.015 && Math.abs(state.targetTilt) < 0.015) {
      state.currentTilt = 0;
      state.tiltVelocity = 0;
    }

    state.wavePhase += (3.2 + Math.min(9.5, Math.abs(state.tiltVelocity) * 2.4)) * dt;
    const waveShiftX = Math.sin(state.wavePhase) * (3.5 + Math.min(9, Math.abs(state.currentTilt) * 0.4));

    if (state.sloshGroup) {
      state.sloshGroup.setAttribute('transform', `rotate(${(-state.currentTilt).toFixed(2)} 76 ${state.currentY.toFixed(1)})`);
    }
    if (state.waveG) {
      state.waveG.setAttribute('transform', `translate(${waveShiftX.toFixed(1)}, ${state.currentY.toFixed(1)})`);
    }
    if (state.spillGroup) {
      state.spillGroup.setAttribute('transform', `rotate(${(-state.currentTilt * 0.65).toFixed(2)} 170 ${state.currentSpillY.toFixed(1)})`);
    }
    if (state.spillWave) {
      state.spillWave.setAttribute('transform', `translate(${(waveShiftX * 1.5).toFixed(1)}, ${state.currentSpillY.toFixed(1)})`);
    }

    const hasLiquid = state.currentH > 0.5 || state.targetH > 0.5 || Boolean(state.waveG);
    const keepAlive = hasLiquid || state.isDragging || isInterpolating
      || Math.abs(state.currentTilt) > 0.02 || Math.abs(state.tiltVelocity) > 0.02 || Math.abs(state.targetTilt) > 0.02;

    if (keepAlive) {
      state.rafId = requestAnimationFrame(animate);
    } else {
      state.rafId = 0;
      state.lastTs = 0;
    }
  };

  if (!isReducedMotion() && !document.hidden && (state.waveG || state.currentH > 0.5)) {
    state.rafId = requestAnimationFrame(animate);
  }

  document.addEventListener('visibilitychange', () => {
    if (sig.aborted) return;
    if (document.hidden) {
      if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = 0; }
      state.lastTs = 0;
    } else if (!isReducedMotion() && (state.waveG || state.currentH > 0.5 || state.isDragging)) {
      state.wake();
    }
  }, { signal: sig });

  const applyDragLive = (clientY) => {
    const r = svg.getBoundingClientRect();
    if (!r.height) return;
    const relY = (clientY - r.top) / r.height;
    const topFrac = isDiuresis ? (32 / 184) : (24 / 170);
    const botFrac = isDiuresis ? (128 / 184) : (153 / 170);
    const norm = Math.max(0, Math.min(1.35, 1 - (relY - topFrac) / (botFrac - topFrac)));
    const targetTotal = Math.round((norm * state.goal) / 10) * 10;
    const draftMl = Math.max(0, targetTotal - state.base);
    setDraftMl(draftMl);

    const total = state.base + draftMl;
    const y = computeY(total);
    const h = Math.max(0, maxBot - y);
    state.currentY = y;
    state.targetY = y;
    state.currentH = h;
    state.targetH = h;
    if (state.rectEl) {
      state.rectEl.setAttribute('y', y.toFixed(1));
      state.rectEl.setAttribute('height', h.toFixed(1));
    }
    if (state.volEl) {
      state.volEl.textContent = String(total);
      state.volEl.style.color = total > state.goal ? '#ef4444' : 'var(--foreground)';
    }
    const sy = computeSpillY(total);
    state.currentSpillY = sy;
    state.targetSpillY = sy;
    if (state.spillRect) state.spillRect.setAttribute('y', sy.toFixed(1));
  };

  svg.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.cup-tick')) return;
    state.isDragging = true;
    state.refreshRefs();
    try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    applyDragLive(e.clientY);
    state.wake();
  }, { signal: sig });

  svg.addEventListener('pointermove', (e) => {
    if (!state.isDragging) return;
    applyDragLive(e.clientY);
  }, { signal: sig });

  const finishDrag = (e) => {
    if (!state.isDragging) return;
    state.isDragging = false;
    try { svg.releasePointerCapture(e.pointerId); } catch (_) {}
    if (typeof onCommit === 'function') onCommit();
  };
  svg.addEventListener('pointerup', finishDrag, { signal: sig });
  svg.addEventListener('pointercancel', finishDrag, { signal: sig });

  stage.addEventListener('pointermove', (e) => {
    if (!state.waveG && state.currentH <= 0.5 && !state.isDragging) return;
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    state.targetTilt = Math.max(-18, Math.min(18, nx * 14));
    state.wake();
  }, { signal: sig });

  stage.addEventListener('pointerleave', () => {
    state.targetTilt = 0;
  }, { signal: sig });

  if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
    window.addEventListener('deviceorientation', (e) => {
      if (typeof e.gamma === 'number' && (state.waveG || state.currentH > 0.5)) {
        state.targetTilt = Math.max(-22, Math.min(22, e.gamma * 0.6));
        state.wake();
      }
    }, { signal: sig });
  }
}

function patchSlotIfChanged(liveSlot, nextSlot) {
  if (!liveSlot || !nextSlot) return;
  const nextHtml = nextSlot.innerHTML;
  const prevHtml = slotSnapshots.get(liveSlot);
  if (prevHtml !== undefined && prevHtml === nextHtml) return;
  if (prevHtml === undefined && liveSlot.innerHTML === nextHtml) {
    slotSnapshots.set(liveSlot, nextHtml);
    return;
  }
  liveSlot.innerHTML = nextHtml;
  slotSnapshots.set(liveSlot, nextHtml);
}

// Smoothly patches #qa-hero-stage and its live <svg> in place without tearing down DOM or restarting animations.
// Returns true if patched in place, false if caller should perform a full mount.
export function updateV32HeroInPlace(cat, nextHeroHtml, meta = null) {
  const stage = document.getElementById('qa-hero-stage');
  if (!stage || stage.dataset.heroCat !== cat) return false;
  const liveSvg = stage.querySelector(`svg[data-v2-cat="${cat}"]`);
  if (!liveSvg) return false;

  const tpl = document.createElement('template');
  tpl.innerHTML = nextHeroHtml;
  const nextSvg = tpl.content.querySelector(`svg[data-v2-cat="${cat}"]`);
  if (!nextSvg) return false;

  // Update non-SVG header/footer slots
  patchSlotIfChanged(stage.querySelector('[data-hero-slot="top"]'), tpl.content.querySelector('[data-hero-slot="top"]'));
  patchSlotIfChanged(stage.querySelector('[data-hero-slot="bottom"]'), tpl.content.querySelector('[data-hero-slot="bottom"]'));

  // Update spill puddle slot cleanly for water & diuresis
  const liveSpillSlot = stage.querySelector('[data-hero-slot="spill"]');
  const nextSpillSlot = tpl.content.querySelector('[data-hero-slot="spill"]');
  const isSloshActive = Boolean(_active && _active.cat === cat && _active.svg === liveSvg);
  if (isSloshActive && meta) {
    if (typeof meta.dailyGoal === 'number') _active.goal = Math.max(50, Math.round(meta.dailyGoal));
    if (typeof meta.savedMl === 'number') _active.base = Math.max(0, Math.round(meta.savedMl));
  }

  if (liveSpillSlot && nextSpillSlot) {
    const liveSpillSvg = liveSpillSlot.querySelector('#spill-stage-svg');
    const nextSpillSvg = nextSpillSlot.querySelector('#spill-stage-svg');
    if (liveSpillSvg && nextSpillSvg) {
      for (const nextEl of nextSpillSvg.querySelectorAll('[data-anim-attrs]')) {
        const key = nextEl.getAttribute('data-anim-attrs');
        const liveEl = liveSpillSvg.querySelector(`[data-anim-attrs="${key}"]`);
        if (liveEl) copyPaintAttrs(liveEl, nextEl);
      }
      const nextSpillRect = nextSpillSvg.querySelector('#spill-rect');
      if (isSloshActive && nextSpillRect) {
        const sy = parseFloat(nextSpillRect.dataset.spillY || nextSpillRect.getAttribute('y') || '294');
        _active.setSpillTarget(sy, false);
      }
    } else if (liveSpillSlot.innerHTML !== nextSpillSlot.innerHTML) {
      liveSpillSlot.innerHTML = nextSpillSlot.innerHTML;
      if (isSloshActive) {
        _active.refreshRefs();
        const nextSpillRect = liveSpillSlot.querySelector('#spill-rect');
        if (nextSpillRect) {
          const sy = parseFloat(nextSpillRect.dataset.spillY || nextSpillRect.getAttribute('y') || '294');
          _active.setSpillTarget(sy, true);
        }
      }
    }
  }

  // Update root SVG aria-label
  const nextAria = nextSvg.getAttribute('aria-label');
  if (nextAria !== null && liveSvg.getAttribute('aria-label') !== nextAria) {
    liveSvg.setAttribute('aria-label', nextAria);
  }

  // Patch animated class toggles without restarting active CSS keyframes
  for (const nextEl of nextSvg.querySelectorAll('[data-anim-class]')) {
    const key = nextEl.getAttribute('data-anim-class');
    const liveEl = liveSvg.querySelector(`[data-anim-class="${key}"]`);
    if (!liveEl) continue;
    const nextCls = nextEl.getAttribute('class') || '';
    if ((liveEl.getAttribute('class') || '') !== nextCls) {
      liveEl.setAttribute('class', nextCls);
    }
  }

  // Patch paint/stop/stroke attributes
  for (const nextEl of nextSvg.querySelectorAll('[data-anim-attrs]')) {
    const key = nextEl.getAttribute('data-anim-attrs');
    const liveEl = liveSvg.querySelector(`[data-anim-attrs="${key}"]`);
    if (liveEl) copyPaintAttrs(liveEl, nextEl);
  }

  // Patch liquid/geometry rects smoothly via active slosh controller or on-demand RAF tween
  for (const nextEl of nextSvg.querySelectorAll('[data-anim-rect]')) {
    const key = nextEl.getAttribute('data-anim-rect');
    const liveEl = liveSvg.querySelector(`[data-anim-rect="${key}"]`);
    if (!liveEl) continue;
    if (isSloshActive && key === 'liquid') {
      copyPaintAttrs(liveEl, nextEl);
      const nextY = numAttr(nextEl, 'y', _active.targetY);
      const nextH = numAttr(nextEl, 'height', _active.targetH);
      _active.setLiquidTarget(nextY, nextH, true);
    } else {
      scheduleRectTween(liveSvg, liveEl, nextEl);
    }
  }

  // Patch dynamic gradient y2 (mood)
  for (const nextEl of nextSvg.querySelectorAll('[data-anim-y2]')) {
    const key = nextEl.getAttribute('data-anim-y2');
    const liveEl = liveSvg.querySelector(`[data-anim-y2="${key}"]`);
    if (liveEl) scheduleGradY2Tween(liveSvg, liveEl, nextEl);
  }

  // Patch slosh wave node existence & colors (water, diuresis, temp)
  if (cat === 'water' || cat === 'diuresis' || cat === 'temp') {
    const liveWave = liveSvg.querySelector('[data-anim-wave]');
    const nextWave = nextSvg.querySelector('[data-anim-wave]');
    if (liveWave && nextWave) {
      const nextOp = nextWave.getAttribute('opacity');
      if (nextOp !== null && liveWave.getAttribute('opacity') !== nextOp) liveWave.setAttribute('opacity', nextOp);
      if (isSloshActive) _active.refreshRefs();
    } else if (!liveWave && nextWave) {
      const host = liveSvg.querySelector('#liquid-slosh-group') || liveSvg.querySelector('#mercury-slosh-group');
      if (host) {
        const imported = document.importNode(nextWave, true);
        if (isSloshActive) {
          imported.setAttribute('transform', `translate(0, ${_active.currentY.toFixed(1)})`);
        }
        host.appendChild(imported);
        if (isSloshActive) {
          _active.refreshRefs();
          _active.wake();
        }
      }
    } else if (liveWave && !nextWave) {
      liveWave.remove();
      if (isSloshActive) _active.refreshRefs();
    }
  }

  // Patch non-slosh sub-slots, keeping wave & meniscus nodes alive when only level/color changes
  for (const nextSlot of nextSvg.querySelectorAll('[data-anim-slot]')) {
    const slotKey = nextSlot.getAttribute('data-anim-slot');
    const liveSlot = liveSvg.querySelector(`[data-anim-slot="${slotKey}"]`);
    if (!liveSlot) continue;

    if (slotKey === 'wave') {
      const liveW = liveSlot.querySelector('[data-anim-y="wave"]');
      const nextW = nextSlot.querySelector('[data-anim-y="wave"]');
      if (liveW && nextW) {
        scheduleTranslateYTween(liveSvg, liveW, nextW);
        const lp = liveW.querySelector('[data-anim-attrs="st-wave-path"]');
        const np = nextW.querySelector('[data-anim-attrs="st-wave-path"]');
        if (lp && np) copyPaintAttrs(lp, np);
        continue;
      }
      patchSlotIfChanged(liveSlot, nextSlot);
      continue;
    }

    if (slotKey === 'meniscus') {
      const liveL = liveSlot.querySelector('[data-anim-line]');
      const nextL = nextSlot.querySelector('[data-anim-line]');
      if (liveL && nextL && liveL.getAttribute('data-anim-line') === nextL.getAttribute('data-anim-line')) {
        scheduleLineTween(liveSvg, liveL, nextL);
        continue;
      }
      patchSlotIfChanged(liveSlot, nextSlot);
      continue;
    }

    patchSlotIfChanged(liveSlot, nextSlot);
  }

  // Keep cached volEl fresh after top slot updates
  if (isSloshActive) _active.volEl = stage.querySelector('#qa-v32-vol');

  return true;
}
