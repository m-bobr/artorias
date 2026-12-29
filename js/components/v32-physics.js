// Artorias v3.2 / v2 — Damped-spring liquid slosh physics & vertical drag-to-fill for Water, Diuresis, and Temperature hero stages
let _rafId = 0;
let _abort = null;

export function stopV32HeroPhysics() {
  if (_rafId) {
    cancelAnimationFrame(_rafId);
    _rafId = 0;
  }
  if (_abort) {
    _abort.abort();
    _abort = null;
  }
}

function getTempColor(t) {
  if (t < 36.0) return '#38bdf8';
  if (t <= 37.1) return '#b8cc72';
  if (t < 38.0) return '#fbbf24';
  return '#ef4444';
}

export function initV32HeroPhysics(opts) {
  stopV32HeroPhysics();

  const { cat, onCommit } = opts || {};
  const svg = document.getElementById('qa-v32-svg');
  const stage = document.getElementById('qa-hero-stage');
  if (!svg || !stage) return;

  const prefersReducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (cat === 'temp') {
    const { getTempC, setTempC, isEmptyTemp } = opts;
    let targetTilt = 0;
    let currentTilt = 0;
    let tiltVelocity = 0;
    let wavePhase = 0;
    let isDragging = false;
    let activePointerId = null;
    let dragStartY = 0;
    let dragStartTemp = 36.6;

    const computeTempY = (t) => {
      const clamped = Math.min(40.5, Math.max(35.0, Number(t) || 36.6));
      return 94 - ((clamped - 35.0) / 5.5) * 74;
    };
    let currentMercuryY = isEmptyTemp() ? 120 : computeTempY(getTempC());

    const ac = new AbortController();
    _abort = ac;
    const sig = ac.signal;

    const animate = () => {
      if (sig.aborted || !document.body.contains(svg)) {
        stopV32HeroPhysics();
        return;
      }
      if (document.hidden) {
        _rafId = 0;
        return;
      }
      const stiffness = 0.09;
      const damping = 0.84;
      const force = (targetTilt - currentTilt) * stiffness;
      tiltVelocity = (tiltVelocity + force) * damping;
      currentTilt += tiltVelocity;
      wavePhase += 0.065;

      const waveShiftX = Math.sin(wavePhase) * 3.5 + currentTilt * 0.45;
      const sloshGroup = svg.querySelector('#mercury-slosh-group');
      const waveGroup = svg.querySelector('#v2t-wave');
      if (sloshGroup) {
        sloshGroup.setAttribute('transform', `rotate(${currentTilt.toFixed(2)} 64 ${currentMercuryY.toFixed(1)})`);
      }
      if (waveGroup) {
        waveGroup.setAttribute('transform', `translate(${waveShiftX.toFixed(2)}, ${currentMercuryY.toFixed(1)})`);
      }
      _rafId = requestAnimationFrame(animate);
    };
    if (!prefersReducedMotion && !document.hidden) {
      _rafId = requestAnimationFrame(animate);
    }
    document.addEventListener('visibilitychange', () => {
      if (sig.aborted) return;
      if (document.hidden) {
        if (_rafId) { cancelAnimationFrame(_rafId); _rafId = 0; }
      } else if (!prefersReducedMotion && !_rafId && document.body.contains(svg)) {
        _rafId = requestAnimationFrame(animate);
      }
    }, { signal: sig });

    svg.addEventListener('pointerdown', (e) => {
      if (e.target && e.target.closest('.temp-tick')) return;
      activePointerId = e.pointerId;
      isDragging = true;
      dragStartY = e.clientY;
      dragStartTemp = isEmptyTemp() ? 36.6 : (Number(getTempC()) || 36.6);
      const rectEl = svg.querySelector('#v2t-rect');
      if (rectEl) rectEl.style.transition = 'none';
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    }, { signal: sig });

    svg.addEventListener('pointermove', (e) => {
      if (!isDragging || e.pointerId !== activePointerId) return;
      const r = svg.getBoundingClientRect();
      if (!r.height) return;
      const stemPx = Math.max(60, r.height * (74 / 158));
      const dy = dragStartY - e.clientY;
      const next = Math.round(Math.max(34.0, Math.min(42.0, dragStartTemp + (dy / stemPx) * 5.5)) * 10) / 10;
      setTempC(next);

      const col = getTempColor(next);
      const clamped = Math.min(40.5, Math.max(35.0, next));
      const colY = 94 - ((clamped - 35.0) / 5.5) * 74;
      const colH = Math.max(20, 120 - colY);
      currentMercuryY = colY;

      const rectEl = svg.querySelector('#v2t-rect');
      if (rectEl) {
        rectEl.setAttribute('y', colY.toFixed(1));
        rectEl.setAttribute('height', colH.toFixed(1));
        rectEl.setAttribute('fill', col);
        rectEl.setAttribute('fill-opacity', '0.90');
      }
      const bulbEl = svg.querySelector('#v2t-bulb');
      if (bulbEl) {
        bulbEl.setAttribute('fill', col);
        bulbEl.setAttribute('fill-opacity', '0.90');
      }
      const volEl = stage.querySelector('#qa-v32-vol');
      if (volEl) volEl.textContent = next.toFixed(1);
      const inp = document.getElementById('qa-temp-input');
      if (inp && document.activeElement !== inp) inp.value = next.toFixed(1);

      const normX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      targetTilt = Math.max(-11, Math.min(11, normX * 6 + Math.max(-5, Math.min(5, -dy * 0.04))));
    }, { signal: sig });

    const finishDrag = (e) => {
      if (!isDragging || e.pointerId !== activePointerId) return;
      isDragging = false;
      activePointerId = null;
      targetTilt = 0;
      const rectEl = svg.querySelector('#v2t-rect');
      if (rectEl) rectEl.style.transition = '';
      try { svg.releasePointerCapture(e.pointerId); } catch (_) {}
      if (typeof onCommit === 'function') onCommit();
    };
    svg.addEventListener('pointerup', finishDrag, { signal: sig });
    svg.addEventListener('pointercancel', finishDrag, { signal: sig });

    stage.addEventListener('pointermove', (e) => {
      if (isDragging) return;
      const r = stage.getBoundingClientRect();
      if (!r.width) return;
      const normX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      targetTilt = Math.max(-10, Math.min(10, normX * 8));
    }, { signal: sig });
    stage.addEventListener('pointerleave', () => {
      if (!isDragging) targetTilt = 0;
    }, { signal: sig });

    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', (e) => {
        if (typeof e.gamma === 'number') {
          targetTilt = Math.max(-14, Math.min(14, e.gamma * 0.35));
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
  const goal = Math.max(50, Math.round(Number(dailyGoal) || (isDiuresis ? 1500 : 2100)));
  const base = Math.max(0, Math.round(Number(savedMl) || 0));

  let targetTilt = 0;
  let currentTilt = 0;
  let tiltVelocity = 0;
  let wavePhase = 0;
  let isDragging = false;

  const computeY = (total) => {
    const ratio = Math.min(1, Math.max(0, total) / goal);
    return isDiuresis ? (128 - ratio * 96) : (153 - ratio * 129);
  };

  let currentLiquidY = computeY(base + Math.max(0, Number(getDraftMl()) || 0));
  let currentSpillY = (() => {
    const over = Math.max(0, base + Math.max(0, Number(getDraftMl()) || 0) - goal);
    return 294 - Math.min(1, over / Math.max(250, goal * 0.4)) * 64;
  })();

  const ac = new AbortController();
  _abort = ac;
  const sig = ac.signal;

  const animate = () => {
    if (sig.aborted || !document.body.contains(svg)) {
      stopV32HeroPhysics();
      return;
    }
    if (document.hidden) {
      _rafId = 0;
      return;
    }
    const stiffness = 0.09;
    const damping = 0.84;
    const force = (targetTilt - currentTilt) * stiffness;
    tiltVelocity = (tiltVelocity + force) * damping;
    currentTilt += tiltVelocity;

    wavePhase += 0.055 + Math.min(0.18, Math.abs(tiltVelocity) * 0.05);
    const waveShiftX = Math.sin(wavePhase) * (3.5 + Math.min(9, Math.abs(currentTilt) * 0.4));

    const sloshGroup = svg.querySelector('#liquid-slosh-group');
    const waveGroup = svg.querySelector('#' + waveId);
    if (sloshGroup) {
      sloshGroup.setAttribute('transform', `rotate(${(-currentTilt).toFixed(2)} 76 ${currentLiquidY.toFixed(1)})`);
    }
    if (waveGroup) {
      waveGroup.setAttribute('transform', `translate(${waveShiftX.toFixed(1)}, ${currentLiquidY.toFixed(1)})`);
    }

    const spillPuddle = stage.querySelector('#spill-puddle-group');
    const spillWave = stage.querySelector('#spill-wave');
    if (spillPuddle) {
      spillPuddle.setAttribute('transform', `rotate(${(-currentTilt * 0.65).toFixed(2)} 170 ${currentSpillY.toFixed(1)})`);
    }
    if (spillWave) {
      spillWave.setAttribute('transform', `translate(${(waveShiftX * 1.5).toFixed(1)}, ${currentSpillY.toFixed(1)})`);
    }

    _rafId = requestAnimationFrame(animate);
  };
  if (!prefersReducedMotion && !document.hidden) {
    _rafId = requestAnimationFrame(animate);
  }
  document.addEventListener('visibilitychange', () => {
    if (sig.aborted) return;
    if (document.hidden) {
      if (_rafId) { cancelAnimationFrame(_rafId); _rafId = 0; }
    } else if (!prefersReducedMotion && !_rafId && document.body.contains(svg)) {
      _rafId = requestAnimationFrame(animate);
    }
  }, { signal: sig });

  const applyDragLive = (clientY) => {
    const r = svg.getBoundingClientRect();
    if (!r.height) return;
    const relY = (clientY - r.top) / r.height;
    const topFrac = isDiuresis ? (32 / 184) : (24 / 170);
    const botFrac = isDiuresis ? (128 / 184) : (153 / 170);
    const norm = Math.max(0, Math.min(1.35, 1 - (relY - topFrac) / (botFrac - topFrac)));
    const targetTotal = Math.round((norm * goal) / 10) * 10;
    const draftMl = Math.max(0, targetTotal - base);
    setDraftMl(draftMl);

    const total = base + draftMl;
    const y = computeY(total);
    currentLiquidY = y;
    const h = Math.max(0, (isDiuresis ? 150 : 175) - y);
    const rectEl = svg.querySelector('#' + rectId);
    if (rectEl) {
      rectEl.setAttribute('y', y.toFixed(1));
      rectEl.setAttribute('height', h.toFixed(1));
    }

    const volEl = stage.querySelector('#qa-v32-vol');
    if (volEl) {
      volEl.textContent = String(total);
      volEl.style.color = total > goal ? '#ef4444' : 'var(--foreground)';
    }

    const over = Math.max(0, total - goal);
    currentSpillY = 294 - Math.min(1, over / Math.max(250, goal * 0.4)) * 64;
    const spillRect = stage.querySelector('#spill-rect');
    if (spillRect) spillRect.setAttribute('y', currentSpillY.toFixed(1));
  };

  svg.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.cup-tick')) return;
    isDragging = true;
    try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    applyDragLive(e.clientY);
  }, { signal: sig });

  svg.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    applyDragLive(e.clientY);
  }, { signal: sig });

  const finishDrag = (e) => {
    if (!isDragging) return;
    isDragging = false;
    try { svg.releasePointerCapture(e.pointerId); } catch (_) {}
    if (typeof onCommit === 'function') onCommit();
  };
  svg.addEventListener('pointerup', finishDrag, { signal: sig });
  svg.addEventListener('pointercancel', finishDrag, { signal: sig });

  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    targetTilt = Math.max(-18, Math.min(18, nx * 14));
  }, { signal: sig });

  stage.addEventListener('pointerleave', () => {
    targetTilt = 0;
  }, { signal: sig });

  if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
    window.addEventListener('deviceorientation', (e) => {
      if (typeof e.gamma === 'number') {
        targetTilt = Math.max(-22, Math.min(22, e.gamma * 0.6));
      }
    }, { signal: sig });
  }
}
