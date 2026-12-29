// Artorias v2 — 9 Transparent Glass Character SVG Renderers (from Stitch v2)
// Pure template functions with unique SVG ID prefixes and declarative data-action hooks.

const safeNum = (v, fb = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fb;
};

// 1. Water Measuring Beaker (v3.2 — dynamic daily goal scale, drink color tint, overflow face & slosh group)
export function renderWaterCharacterSvg(ml = 0, mlUnit = 'мл', maxMl = 2100, drinkTheme = null) {
  const scaleMax = Math.max(50, Math.round(safeNum(maxMl, 2100)));
  const val = Math.max(0, Math.round(safeNum(ml, 0)));
  const fillRatio = Math.min(1, val / scaleMax);
  const isOverflow = val > scaleMax;
  const waterY = 153 - fillRatio * 129;
  const waterH = Math.max(0, 175 - waterY);
  const showWave = fillRatio > 0;
  const b1 = fillRatio >= 0.25, b2 = fillRatio >= 0.40, b3 = fillRatio >= 0.12;
  const topHex = drinkTheme?.topHex || '#38bdf8';
  const botHex = drinkTheme?.botHex || '#0284c7';
  const waveHex = drinkTheme?.waveHex || '#7dd3fc';
  const face = val <= 0 ? 'thirsty' : isOverflow ? 'overflow' : val <= scaleMax * 0.35 ? 'sip' : val < scaleMax ? 'happy' : 'joy';

  const tickDefs = [
    { f: 1.0, y: 33, ry: 23, rh: 20, x2: 124, fs: scaleMax >= 1000 ? 9 : 9.5, baseW: 1.6, baseFill: 'var(--foreground)', baseFw: 700, showUnit: true },
    { f: 0.8, y: 57, ry: 47, rh: 20, x2: 122, fs: 9.5, baseW: 1.4, baseFill: 'var(--muted-foreground)', baseFw: 600 },
    { f: 0.6, y: 81, ry: 71, rh: 20, x2: 123, fs: 9.5, baseW: 1.4, baseFill: 'var(--muted-foreground)', baseFw: 600 },
    { f: 0.4, y: 105, ry: 95, rh: 20, x2: 121, fs: 9.5, baseW: 1.4, baseFill: 'var(--muted-foreground)', baseFw: 600 },
    { f: 0.2, y: 129, ry: 119, rh: 16, x2: 120, fs: 9.5, baseW: 1.4, baseFill: 'var(--muted-foreground)', baseFw: 600 },
    { f: 0.1, y: 141, ry: 135, rh: 16, x2: 118, fs: 9, baseW: 1.2, baseFill: 'var(--muted-foreground)', baseFw: 600 }
  ];
  const ticks = tickDefs.map(td => {
    const tv = Math.max(1, Math.round(scaleMax * td.f));
    return { ...td, v: tv, lbl: td.showUnit ? `${tv} ${mlUnit}` : `${tv}` };
  });

  const faceHtml = face === 'thirsty'
    ? `<g>
        <path d="M59 95 Q64 98 69 95" stroke="#e2e8f0" stroke-width="2.3" stroke-linecap="round" fill="none"/>
        <path d="M83 95 Q88 98 93 95" stroke="#e2e8f0" stroke-width="2.3" stroke-linecap="round" fill="none"/>
        <path d="M70 107 Q73 105 76 107 Q79 109 82 107" stroke="#9a9aa3" stroke-width="2" stroke-linecap="round" fill="none"/>
        <circle cx="57" cy="101" r="3" fill="#9c97d1" fill-opacity="0.35"/>
        <circle cx="95" cy="101" r="3" fill="#9c97d1" fill-opacity="0.35"/>
      </g>`
    : face === 'sip'
    ? `<g>
        <circle cx="64" cy="95" r="3.4" fill="#e2e8f0"/>
        <circle cx="88" cy="95" r="3.4" fill="#e2e8f0"/>
        <circle cx="65.2" cy="93.8" r="1.1" fill="#18181c"/>
        <circle cx="89.2" cy="93.8" r="1.1" fill="#18181c"/>
        <path d="M71 105 Q76 109 81 105" stroke="#e2e8f0" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <circle cx="57" cy="101" r="3.2" fill="#f472b6" fill-opacity="0.38"/>
        <circle cx="95" cy="101" r="3.2" fill="#f472b6" fill-opacity="0.38"/>
      </g>`
    : face === 'happy'
    ? `<g>
        <circle cx="64" cy="95" r="3.8" fill="#082f49"/>
        <circle cx="88" cy="95" r="3.8" fill="#082f49"/>
        <circle cx="65.3" cy="93.5" r="1.3" fill="#ffffff"/>
        <circle cx="89.3" cy="93.5" r="1.3" fill="#ffffff"/>
        <path d="M69 104 Q76 111 83 104" stroke="#082f49" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <ellipse cx="56" cy="101" rx="4" ry="2.4" fill="#fb7185" fill-opacity="0.55"/>
        <ellipse cx="96" cy="101" rx="4" ry="2.4" fill="#fb7185" fill-opacity="0.55"/>
      </g>`
    : face === 'overflow'
    ? `<g>
        <path d="M60 91 L68 99 M68 91 L60 99" stroke="#082f49" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M84 91 L92 99 M92 91 L84 99" stroke="#082f49" stroke-width="2.6" stroke-linecap="round"/>
        <ellipse cx="76" cy="107" rx="4.5" ry="3.2" fill="#082f49"/>
        <ellipse cx="56" cy="101" rx="4.2" ry="2.5" fill="#ef4444" fill-opacity="0.65"/>
        <ellipse cx="96" cy="101" rx="4.2" ry="2.5" fill="#ef4444" fill-opacity="0.65"/>
      </g>`
    : `<g>
        <path d="M59 96 Q64 90 69 96" stroke="#082f49" stroke-width="2.6" stroke-linecap="round" fill="none"/>
        <path d="M83 96 Q88 90 93 96" stroke="#082f49" stroke-width="2.6" stroke-linecap="round" fill="none"/>
        <path d="M68 103 Q76 113 84 103 Z" fill="#082f49"/>
        <path d="M72 107 Q76 110 80 107" stroke="#fb7185" stroke-width="1.8" stroke-linecap="round" fill="none"/>
        <ellipse cx="55" cy="101" rx="4.2" ry="2.5" fill="#fb7185" fill-opacity="0.65"/>
        <ellipse cx="97" cy="101" rx="4.2" ry="2.5" fill="#fb7185" fill-opacity="0.65"/>
        <path d="M24 44 L26 49 L31 51 L26 53 L24 58 L22 53 L17 51 L22 49 Z" fill="#b8cc72"/>
        <path d="M127 24 L128.5 27.5 L132 29 L128.5 30.5 L127 34 L125.5 30.5 L122 29 L125.5 27.5 Z" fill="#7dd3fc"/>
      </g>`;

  return `<svg id="qa-v32-svg" data-v32-cat="water" data-v2-cat="water" class="h-full max-h-[250px] w-auto max-w-full cursor-ns-resize" viewBox="0 0 184 170" fill="none" role="img" aria-label="Water beaker ${val} ${mlUnit}">
    <defs>
      <clipPath id="v2w-clip"><path d="M35 22 L117 22 L111 142 C110.4 148.5 105.5 153 99 153 L53 153 C46.5 153 41.6 148.5 41 142 Z"/></clipPath>
      <linearGradient id="v2w-grad" x1="0" y1="0" x2="0" y2="1">
        <stop data-anim-attrs="w-grad-0" offset="0%" stop-color="${topHex}" stop-opacity="0.95"/>
        <stop data-anim-attrs="w-grad-1" offset="100%" stop-color="${botHex}" stop-opacity="0.98"/>
      </linearGradient>
      <linearGradient id="v2w-sheen" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>
        <stop offset="40%" stop-color="#ffffff" stop-opacity="0.02"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.08"/>
      </linearGradient>
    </defs>
    <ellipse data-anim-attrs="w-glow" cx="76" cy="157" rx="44" ry="5" fill="${val <= 0 ? '#9a9aa3' : topHex}" fill-opacity="${val <= 0 ? '0.08' : '0.18'}"/>
    <path d="M35 22 L117 22 L111 142 C110.4 148.5 105.5 153 99 153 L53 153 C46.5 153 41.6 148.5 41 142 Z" fill="#18181c"/>
    <g clip-path="url(#v2w-clip)" data-anim-clip-host="water">
      <g id="liquid-slosh-group" transform="rotate(0.00 76 ${waterY.toFixed(1)})">
        <rect id="v2w-rect" data-anim-rect="liquid" class="v2-liquid-transition" x="-30" y="${waterY.toFixed(1)}" width="212" height="${waterH.toFixed(1)}" fill="url(#v2w-grad)"/>
        ${showWave ? `<g id="v2w-wave" data-anim-wave="water" data-y="${waterY.toFixed(1)}" transform="translate(0, ${waterY.toFixed(1)})">
          <path data-anim-attrs="w-wave-path" d="M-30 0 Q3 -6 36 0 T102 0 T168 0 T212 0 L212 10 L-30 10 Z" fill="${waveHex}" fill-opacity="0.5"/>
          <ellipse cx="76" cy="1" rx="70" ry="3.2" fill="#bae6fd" fill-opacity="0.35"/>
        </g>` : ''}
      </g>
      <g data-anim-slot="bubbles">${b1 ? '<circle class="cup-bubble" cx="55" cy="126" r="2.2" fill="#e0f2fe" fill-opacity="0.7"/>' : ''}${b2 ? '<circle class="cup-bubble-2" cx="95" cy="116" r="1.6" fill="#e0f2fe" fill-opacity="0.6"/>' : ''}${b3 ? '<circle class="cup-bubble" cx="67" cy="140" r="1.4" fill="#e0f2fe" fill-opacity="0.55"/>' : ''}</g>
    </g>
    <path d="M35 22 L117 22 L111 142 C110.4 148.5 105.5 153 99 153 L53 153 C46.5 153 41.6 148.5 41 142 Z" fill="url(#v2w-sheen)"/>
    <path d="M44 32 L48 138" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2.5" stroke-linecap="round"/>
    <g data-anim-slot="face">${faceHtml}</g>
    <path data-anim-attrs="w-rim" d="M26 21 C31 21 34 23 35 28 L41 142 C41.6 148.5 46.5 153 53 153 L99 153 C105.5 153 110.4 148.5 111 142 L117 22 L35 22" stroke="#e2e8f0" stroke-opacity="0.62" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="76" cy="22" rx="41" ry="4" stroke="#e2e8f0" stroke-opacity="0.35" stroke-width="1.4" fill="none"/>
    <g data-anim-slot="ticks">${ticks.map(t => {
      const act = fillRatio > 0 && Math.abs(fillRatio - t.f) < 0.08;
      const actCol = isOverflow ? '#ef4444' : '#38bdf8';
      return `<g class="cup-tick cursor-pointer" data-action="qa-water-tick" data-target-ml="${t.v}">
        <rect x="105" y="${t.ry}" width="76" height="${t.rh}" fill="transparent"/>
        <line x1="${106 + Math.round(t.f * 6)}" y1="${t.y}" x2="${t.x2}" y2="${t.y}" stroke="${act ? actCol : 'var(--muted-foreground)'}" stroke-width="${act ? 2 : t.baseW}" stroke-linecap="round"/>
        <text x="128" y="${t.y + 3}" fill="${act ? (isOverflow ? '#ef4444' : 'var(--foreground)') : t.baseFill}" font-size="${t.fs}" font-weight="${act ? 700 : t.baseFw}" font-variant-numeric="tabular-nums">${t.lbl}</text>
      </g>`;
    }).join('')}</g>
  </svg>`;
}

// 2. Diuresis Medical Urine Bag (v3.2 — dynamic daily goal scale, 8 urine colors, overflow face & slosh group)
export function renderDiuresisCharacterSvg(ml = 0, colorOrObj = null, isAlert = false, mlUnit = 'мл', maxMl = 1500) {
  const scaleMax = Math.max(50, Math.round(safeNum(maxMl, 1500)));
  const val = Math.max(0, Math.round(safeNum(ml, 0)));
  const fillRatio = Math.min(1, val / scaleMax);
  const isOverflow = val > scaleMax;
  const liquidY = 128 - fillRatio * 96;
  const liquidH = Math.max(0, 150 - liquidY);
  const isObj = colorOrObj && typeof colorOrObj === 'object';
  const topHex = isObj ? (colorOrObj.swatch || '#fef08a') : (colorOrObj || '#fef08a');
  const botHex = isObj ? (colorOrObj.botHex || topHex) : topHex;
  const waveHex = isObj ? (colorOrObj.waveHex || '#fef9c3') : '#fef9c3';
  const darkInk = isAlert && (topHex === '#b91c1c' || topHex === '#f87171') ? '#fef2f2' : '#1c1917';
  const face = val <= 0 ? 'empty' : isOverflow ? 'overflow' : isAlert ? 'alert' : val <= scaleMax * 0.35 ? 'small' : val < scaleMax ? 'normal' : 'full';

  const faceHtml = face === 'empty'
    ? `<g>
        <path d="M59 80 Q64 83 69 80" stroke="#e2e8f0" stroke-width="2.3" stroke-linecap="round" fill="none"/>
        <path d="M83 80 Q88 83 93 80" stroke="#e2e8f0" stroke-width="2.3" stroke-linecap="round" fill="none"/>
        <path d="M71 92 L81 92" stroke="#9a9aa3" stroke-width="2" stroke-linecap="round"/>
        <circle cx="57" cy="86" r="3" fill="#9c97d1" fill-opacity="0.32"/>
        <circle cx="95" cy="86" r="3" fill="#9c97d1" fill-opacity="0.32"/>
      </g>`
    : face === 'small'
    ? `<g>
        <circle cx="64" cy="80" r="3.4" fill="#e2e8f0"/>
        <circle cx="88" cy="80" r="3.4" fill="#e2e8f0"/>
        <circle cx="65.2" cy="78.8" r="1.1" fill="#18181c"/>
        <circle cx="89.2" cy="78.8" r="1.1" fill="#18181c"/>
        <path d="M71 90 Q76 94 81 90" stroke="#e2e8f0" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      </g>`
    : face === 'normal'
    ? `<g>
        <circle cx="64" cy="80" r="3.8" fill="#1c1917"/>
        <circle cx="88" cy="80" r="3.8" fill="#1c1917"/>
        <circle cx="65.3" cy="78.5" r="1.3" fill="#ffffff"/>
        <circle cx="89.3" cy="78.5" r="1.3" fill="#ffffff"/>
        <path d="M69 89 Q76 96 83 89" stroke="#1c1917" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <ellipse cx="56" cy="86" rx="4" ry="2.4" fill="#fb7185" fill-opacity="0.45"/>
        <ellipse cx="96" cy="86" rx="4" ry="2.4" fill="#fb7185" fill-opacity="0.45"/>
      </g>`
    : face === 'full'
    ? `<g>
        <path d="M59 81 Q64 75 69 81" stroke="#1c1917" stroke-width="2.6" stroke-linecap="round" fill="none"/>
        <path d="M83 81 Q88 75 93 81" stroke="#1c1917" stroke-width="2.6" stroke-linecap="round" fill="none"/>
        <path d="M68 88 Q76 98 84 88 Z" fill="#1c1917"/>
        <ellipse cx="55" cy="86" rx="4.2" ry="2.5" fill="#fb7185" fill-opacity="0.55"/>
        <ellipse cx="97" cy="86" rx="4.2" ry="2.5" fill="#fb7185" fill-opacity="0.55"/>
        <path d="M22 44 L24 49 L29 51 L24 53 L22 58 L20 53 L15 51 L20 49 Z" fill="#9c97d1"/>
      </g>`
    : face === 'overflow'
    ? `<g>
        <path d="M60 76 L68 84 M68 76 L60 84" stroke="#1c1917" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M84 76 L92 84 M92 76 L84 84" stroke="#1c1917" stroke-width="2.6" stroke-linecap="round"/>
        <ellipse cx="76" cy="92" rx="4.5" ry="3.2" fill="#1c1917"/>
        <ellipse cx="56" cy="86" rx="4.2" ry="2.5" fill="#ef4444" fill-opacity="0.65"/>
        <ellipse cx="96" cy="86" rx="4.2" ry="2.5" fill="#ef4444" fill-opacity="0.65"/>
      </g>`
    : `<g>
        <path d="M58 76 L68 79" stroke="${darkInk}" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M94 76 L84 79" stroke="${darkInk}" stroke-width="2.1" stroke-linecap="round"/>
        <circle cx="64" cy="82" r="3.4" fill="${darkInk}"/>
        <circle cx="88" cy="82" r="3.4" fill="${darkInk}"/>
        <path d="M70 92 Q76 88 82 92" stroke="${darkInk}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      </g>`;

  const tickDefs = [
    { f: 1.0, y: 34, x2: 131, fs: scaleMax >= 1000 ? 9 : 9.5, baseW: 1.6, baseFill: 'var(--foreground)', baseFw: 700, showUnit: true },
    { f: 0.8, y: 52, x2: 129, fs: 9.5, baseW: 1.4, baseFill: 'var(--muted-foreground)', baseFw: 600 },
    { f: 0.6, y: 70, x2: 130, fs: 9.5, baseW: 1.4, baseFill: 'var(--muted-foreground)', baseFw: 600 },
    { f: 0.4, y: 88, x2: 129, fs: 9.5, baseW: 1.4, baseFill: 'var(--muted-foreground)', baseFw: 600 },
    { f: 0.2, y: 106, x2: 129, fs: 9.5, baseW: 1.4, baseFill: 'var(--muted-foreground)', baseFw: 600 },
    { f: 0.1, y: 117, x2: 127, fs: 9, baseW: 1.2, baseFill: 'var(--muted-foreground)', baseFw: 600 }
  ];
  const ticks = tickDefs.map(td => {
    const tv = Math.max(1, Math.round(scaleMax * td.f));
    return { ...td, v: tv, lbl: td.showUnit ? `${tv} ${mlUnit}` : `${tv}` };
  });

  return `<svg id="qa-v32-svg" data-v32-cat="diuresis" data-v2-cat="diuresis" class="h-full max-h-[245px] w-auto max-w-full cursor-ns-resize" viewBox="0 0 196 184" fill="none" role="img" aria-label="Diuresis bag ${val} ${mlUnit}">
    <defs>
      <clipPath id="v2d-clip"><path d="M48 28 L104 28 C110 28 114 32 114 38 L114 118 C114 124 110 128 104 128 L48 128 C42 128 38 124 38 118 L38 38 C38 32 42 28 48 28 Z"/></clipPath>
      <linearGradient id="v2d-grad" x1="0" y1="0" x2="0" y2="1">
        <stop data-anim-attrs="d-grad-0" offset="0%" stop-color="${topHex}" stop-opacity="0.94"/>
        <stop data-anim-attrs="d-grad-1" offset="100%" stop-color="${botHex}" stop-opacity="0.96"/>
      </linearGradient>
      <linearGradient id="v2d-sheen" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>
        <stop offset="40%" stop-color="#ffffff" stop-opacity="0.02"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.08"/>
      </linearGradient>
    </defs>
    <ellipse data-anim-attrs="d-glow" cx="76" cy="176" rx="44" ry="4.5" fill="${val <= 0 ? '#9a9aa3' : (isAlert ? '#ef4444' : '#9c97d1')}" fill-opacity="${val <= 0 ? '0.08' : '0.18'}"/>
    <path d="M66 20 C66 11 70 7 76 7 C82 7 86 11 86 20 L86 23 L106 23 C114 23 119 28 119 36 L119 120 C119 128 114 133 106 133 L84 133 L82 137 L70 137 L68 133 L46 133 C38 133 33 128 33 120 L33 36 C33 28 38 23 46 23 L66 23 Z" fill="#18181c"/>
    <path d="M48 28 L104 28 C110 28 114 32 114 38 L114 118 C114 124 110 128 104 128 L48 128 C42 128 38 124 38 118 L38 38 C38 32 42 28 48 28 Z" fill="#141418"/>
    <g clip-path="url(#v2d-clip)" data-anim-clip-host="diuresis">
      <g id="liquid-slosh-group" transform="rotate(0.00 76 ${liquidY.toFixed(1)})">
        <rect id="v2d-rect" data-anim-rect="liquid" class="v2-liquid-transition" x="-30" y="${liquidY.toFixed(1)}" width="212" height="${liquidH.toFixed(1)}" fill="url(#v2d-grad)"/>
        ${fillRatio > 0 ? `<g id="v2d-wave" data-anim-wave="diuresis" data-y="${liquidY.toFixed(1)}" transform="translate(0, ${liquidY.toFixed(1)})">
          <path data-anim-attrs="d-wave-path" d="M-30 0 Q3 -6 36 0 T102 0 T168 0 T212 0 L212 10 L-30 10 Z" fill="${waveHex}" fill-opacity="0.52"/>
          <ellipse cx="76" cy="1" rx="70" ry="3.2" fill="#ffffff" fill-opacity="0.28"/>
        </g>` : ''}
      </g>
      <g data-anim-slot="bubbles">${fillRatio >= 0.25 ? '<circle class="cup-bubble" cx="55" cy="108" r="2.2" fill="#ffffff" fill-opacity="0.55"/>' : ''}${fillRatio >= 0.40 ? '<circle class="cup-bubble-2" cx="95" cy="98" r="1.6" fill="#ffffff" fill-opacity="0.48"/>' : ''}${fillRatio >= 0.12 ? '<circle class="cup-bubble" cx="67" cy="118" r="1.4" fill="#ffffff" fill-opacity="0.45"/>' : ''}</g>
    </g>
    <path d="M48 28 L104 28 C110 28 114 32 114 38 L114 118 C114 124 110 128 104 128 L48 128 C42 128 38 124 38 118 L38 38 C38 32 42 28 48 28 Z" fill="url(#v2d-sheen)"/>
    <path d="M44 38 L44 114" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2.5" stroke-linecap="round"/>
    <g data-anim-slot="face">${faceHtml}</g>
    <path data-anim-attrs="d-rim" d="M66 20 C66 11 70 7 76 7 C82 7 86 11 86 20 L86 23 L106 23 C114 23 119 28 119 36 L119 120 C119 128 114 133 106 133 L84 133 L82 137 L70 137 L68 133 L46 133 C38 133 33 128 33 120 L33 36 C33 28 38 23 46 23 L66 23 Z" stroke="#e2e8f0" stroke-opacity="0.62" stroke-width="2.1" stroke-linejoin="round" fill="none"/>
    <path d="M48 28 L104 28 C110 28 114 32 114 38 L114 118 C114 124 110 128 104 128 L48 128 C42 128 38 124 38 118 L38 38 C38 32 42 28 48 28 Z" stroke="#e2e8f0" stroke-opacity="0.28" stroke-width="1.2" fill="none"/>
    <circle cx="76" cy="14.5" r="4" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.62" stroke-width="1.8"/>
    <rect x="69" y="135" width="14" height="5" rx="2" fill="#26262a" stroke="#e2e8f0" stroke-opacity="0.58" stroke-width="1.5"/>
    <rect x="71" y="140" width="10" height="7" rx="1.5" fill="#26262a" stroke="#e2e8f0" stroke-opacity="0.52" stroke-width="1.4"/>
    <path d="M76 147 L76 160 C76 175 103 175 105 159 L109 140 C112 127 132 127 134 140 L136 157" stroke="#e2e8f0" stroke-opacity="0.52" stroke-width="5.2" stroke-linecap="round" fill="none"/>
    <path d="M76 147 L76 160 C76 175 103 175 105 159 L109 140 C112 127 132 127 134 140 L136 157" stroke="#18181c" stroke-opacity="0.85" stroke-width="2.4" stroke-linecap="round" fill="none"/>
    <g transform="rotate(8 107 146)">
      <rect x="101" y="137" width="12" height="18" rx="3.5" fill="#6d67b8" stroke="#9c97d1" stroke-width="1.4"/>
      <rect x="105.5" y="141" width="3" height="10" rx="1.5" fill="#18181c" fill-opacity="0.65"/>
    </g>
    <rect x="131.5" y="155" width="9" height="8" rx="2" fill="#26262a" stroke="#e2e8f0" stroke-opacity="0.58" stroke-width="1.4"/>
    <rect x="133.5" y="163" width="5" height="5" rx="1" fill="#26262a" stroke="#e2e8f0" stroke-opacity="0.5" stroke-width="1.2"/>
    <g data-anim-slot="ticks">${ticks.map(t => {
      const act = fillRatio > 0 && Math.abs(fillRatio - t.f) < 0.08;
      const actCol = isOverflow ? '#ef4444' : '#9c97d1';
      return `<g class="cup-tick cursor-pointer" data-action="qa-diuresis-tick" data-target-ml="${t.v}">
        <rect x="114" y="${t.y - 10}" width="76" height="18" fill="transparent"/>
        <line x1="119" y1="${t.y}" x2="${t.x2}" y2="${t.y}" stroke="${act ? actCol : 'var(--muted-foreground)'}" stroke-width="${act ? 2 : t.baseW}" stroke-linecap="round"/>
        <text x="135" y="${t.y + 3}" fill="${act ? (isOverflow ? '#ef4444' : 'var(--foreground)') : t.baseFill}" font-size="${t.fs}" font-weight="${act ? 700 : t.baseFw}" font-variant-numeric="tabular-nums">${t.lbl}</text>
      </g>`;
    }).join('')}</g>
  </svg>`;
}

// 3. Stool Character (0..5+ daily entries, Bristol 1–7 shape morph, 5 colors)
export function renderStoolCharacterSvg(count = 0, bristolType = 4, colorHex = '#8b5a2b', waveHex = '#a16b38', isAlert = false) {
  const c = Math.max(0, Math.round(safeNum(count, 0)));
  const clamped = Math.min(5, c);
  const bt = Math.max(1, Math.min(7, Math.round(safeNum(bristolType, 4))));
  const fillY = (138 - (clamped / 5) * 114).toFixed(1);
  const fillH = Math.max(0, 142 - Number(fillY)).toFixed(1);
  const glow = isAlert ? '#ef4444' : colorHex;
  const face = c <= 0 ? 'empty' : isAlert ? 'dizzy' : bt <= 2 ? 'strained' : bt === 4 ? 'ideal' : bt >= 6 ? 'dizzy' : 'calm';

  const faceHtml = face === 'empty'
    ? `<g>
        <path d="M49 95 Q54 98 59 95" stroke="#e2e8f0" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <path d="M77 95 Q82 98 87 95" stroke="#e2e8f0" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <path d="M63 107 L73 107" stroke="#9a9aa3" stroke-width="2" stroke-linecap="round"/>
      </g>`
    : face === 'strained'
    ? `<g>
        <path d="M48 90 L57 94 L48 98" stroke="#fef3c7" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M88 90 L79 94 L88 98" stroke="#fef3c7" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M60 107 Q64 104 68 107 Q72 110 76 107" stroke="#fef3c7" stroke-width="2.1" stroke-linecap="round" fill="none"/>
        <path d="M104 75 C104 75 108 80 108 83 A4 4 0 1 1 100 83 C100 80 104 75 104 75 Z" fill="#38bdf8" fill-opacity="0.9"/>
      </g>`
    : face === 'calm'
    ? `<g>
        <circle cx="53" cy="94" r="3.8" fill="#f5f5f7"/>
        <circle cx="83" cy="94" r="3.8" fill="#f5f5f7"/>
        <circle cx="54.2" cy="92.8" r="1.2" fill="#18181c"/>
        <circle cx="84.2" cy="92.8" r="1.2" fill="#18181c"/>
        <path d="M61 105 Q68 110 75 105" stroke="#f5f5f7" stroke-width="2.3" stroke-linecap="round" fill="none"/>
        <ellipse cx="44" cy="100" rx="4" ry="2.3" fill="#fb7185" fill-opacity="0.52"/>
        <ellipse cx="92" cy="100" rx="4" ry="2.3" fill="#fb7185" fill-opacity="0.52"/>
      </g>`
    : face === 'ideal'
    ? `<g>
        <circle cx="53" cy="94" r="4.2" fill="#f5f5f7"/>
        <circle cx="83" cy="94" r="4.2" fill="#f5f5f7"/>
        <circle cx="54.4" cy="92.4" r="1.4" fill="#18181c"/>
        <circle cx="84.4" cy="92.4" r="1.4" fill="#18181c"/>
        <path d="M60 103 Q68 112 76 103 Z" fill="#f5f5f7"/>
        <path d="M64 106 Q68 109 72 106" stroke="#fb7185" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        <ellipse cx="43" cy="100" rx="4.4" ry="2.5" fill="#fb7185" fill-opacity="0.62"/>
        <ellipse cx="93" cy="100" rx="4.4" ry="2.5" fill="#fb7185" fill-opacity="0.62"/>
        <path d="M18 54 L20 58.5 L24.5 60.5 L20 62.5 L18 67 L16 62.5 L11.5 60.5 L16 58.5 Z" fill="#b8cc72"/>
        <path d="M112 34 L113.5 37.5 L117 39 L113.5 40.5 L112 44 L110.5 40.5 L107 39 L110.5 37.5 Z" fill="#fbbf24"/>
      </g>`
    : `<g>
        <path d="M49 90 L57 98 M57 90 L49 98" stroke="#fef3c7" stroke-width="2.3" stroke-linecap="round"/>
        <path d="M79 90 L87 98 M87 90 L79 98" stroke="#fef3c7" stroke-width="2.3" stroke-linecap="round"/>
        <ellipse cx="68" cy="107" rx="5" ry="3.6" fill="#18181c" stroke="#fef3c7" stroke-width="1.8"/>
        <path d="M104 75 C104 75 108 80 108 83 A4 4 0 1 1 100 83 C100 80 104 75 104 75 Z" fill="#38bdf8" fill-opacity="0.9"/>
      </g>`;

  const ticks = [
    { v: 5, y: 24, lbl: '5+' }, { v: 4, y: 47, lbl: '4' }, { v: 3, y: 70, lbl: '3' },
    { v: 2, y: 91, lbl: '2' }, { v: 1, y: 115, lbl: '1' }, { v: 0, y: 138, lbl: '0' }
  ];

  return `<svg data-v2-cat="stool" class="w-full max-w-[260px] h-full max-h-[235px]" viewBox="11 18 144 128" fill="none" role="img" aria-label="Stool count ${c} Bristol ${bt}">
    <defs>
      <clipPath id="v2st-clip"><path d="M68 20 C73 28 84 36 92 44 C99 51 101 59 98 66 C108 71 112 80 109 89 C118 95 122 106 120 118 C118 131 103 138 68 138 C33 138 18 131 16 118 C14 106 18 95 27 89 C24 80 28 71 38 66 C35 59 38 50 48 44 C56 39 63 32 68 20 Z"/></clipPath>
      <linearGradient id="v2st-sheen" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>
        <stop offset="45%" stop-color="#ffffff" stop-opacity="0.02"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.09"/>
      </linearGradient>
      <radialGradient id="v2st-glow" cx="50%" cy="50%" r="50%">
        <stop data-anim-attrs="st-glow-0" offset="0%" stop-color="${glow}" stop-opacity="${c <= 0 ? '0' : '0.24'}"/>
        <stop data-anim-attrs="st-glow-1" offset="100%" stop-color="${glow}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="68" cy="142" rx="50" ry="10" fill="url(#v2st-glow)"/>
    <ellipse cx="68" cy="140" rx="42" ry="5" fill="#000000" fill-opacity="0.45"/>
    <g data-anim-class="body" class="${c > 0 ? 'poop-float' : ''}">
      <path d="M68 20 C73 28 84 36 92 44 C99 51 101 59 98 66 C108 71 112 80 109 89 C118 95 122 106 120 118 C118 131 103 138 68 138 C33 138 18 131 16 118 C14 106 18 95 27 89 C24 80 28 71 38 66 C35 59 38 50 48 44 C56 39 63 32 68 20 Z" fill="#18181c"/>
      <g clip-path="url(#v2st-clip)">
        <rect data-anim-rect="liquid" class="v2-liquid-transition" x="10" y="${fillY}" width="120" height="${fillH}" fill="${colorHex}" fill-opacity="0.92"/>
        <g data-anim-slot="wave">${clamped > 0 ? `<g data-anim-y="wave" data-y="${fillY}" class="v2-wave-transition" transform="translate(0, ${fillY})">
          <path data-anim-attrs="st-wave-path" d="M10 0 Q39 -5 68 0 T126 0 L126 8 L10 8 Z" fill="${waveHex}" fill-opacity="0.65"/>
          <ellipse cx="68" cy="1" rx="46" ry="2.8" fill="#fef3c7" fill-opacity="0.22"/>
        </g>` : ''}</g>
      </g>
      <path d="M68 20 C73 28 84 36 92 44 C99 51 101 59 98 66 C108 71 112 80 109 89 C118 95 122 106 120 118 C118 131 103 138 68 138 C33 138 18 131 16 118 C14 106 18 95 27 89 C24 80 28 71 38 66 C35 59 38 50 48 44 C56 39 63 32 68 20 Z" fill="url(#v2st-sheen)"/>
      <path d="M36 90 Q68 95 100 90" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      <path d="M44 66 Q68 70 92 66" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      <path d="M27 116 C27 109 31 105 36 103" stroke="#ffffff" stroke-opacity="0.24" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M36 86 C37 81 40 78 44 76" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2" stroke-linecap="round"/>
      <path d="M48 58 C49 54 52 51 56 49" stroke="#ffffff" stroke-opacity="0.2" stroke-width="1.8" stroke-linecap="round"/>
      <g data-anim-slot="texture">${c > 0 && bt <= 2 ? `<g>
        <circle cx="42" cy="116" r="6.5" fill="#ffffff" fill-opacity="0.10" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1"/>
        <circle cx="94" cy="118" r="5.5" fill="#ffffff" fill-opacity="0.10" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1"/>
        <circle cx="50" cy="83" r="4.5" fill="#ffffff" fill-opacity="0.10" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1"/>
      </g>` : ''}${bt >= 6 && clamped > 0 ? `<ellipse cx="68" cy="136" rx="50" ry="6" fill="${colorHex}" fill-opacity="0.55" stroke="#e2e8f0" stroke-opacity="0.35" stroke-width="1.2"/>` : ''}</g>
      <path d="M68 20 C73 28 84 36 92 44 C99 51 101 59 98 66 C108 71 112 80 109 89 C118 95 122 106 120 118 C118 131 103 138 68 138 C33 138 18 131 16 118 C14 106 18 95 27 89 C24 80 28 71 38 66 C35 59 38 50 48 44 C56 39 63 32 68 20 Z" stroke="#e2e8f0" stroke-opacity="0.62" stroke-width="2.1" stroke-linejoin="round"/>
      <g data-anim-slot="face">${faceHtml}</g>
    </g>
    <line x1="130" y1="22" x2="130" y2="138" stroke="var(--foreground)" stroke-opacity="0.14" stroke-width="1.2" stroke-linecap="round"/>
    <g data-anim-slot="ticks">${ticks.map(t => {
      const act = c > 0 && t.v === clamped;
      const stroke = act ? (isAlert ? '#ef4444' : '#fbbf24') : 'var(--muted-foreground)';
      const fill = act ? (isAlert ? '#ef4444' : 'var(--foreground)') : 'var(--muted-foreground)';
      return `<g>
        <line x1="126" y1="${t.y}" x2="${act ? 139 : 137}" y2="${t.y}" stroke="${stroke}" stroke-width="${act ? 2 : 1.4}" stroke-linecap="round"/>
        <text x="142" y="${t.y + 3}" fill="${fill}" font-size="9.5" font-weight="${act ? 700 : 600}" font-variant-numeric="tabular-nums">${t.lbl}</text>
      </g>`;
    }).join('')}</g>
  </svg>`;
}

// 4. Glass Thermometer (v2 — slosh, bubbles, swipe-to-change, 35.5°..40.0°C clickable ticks)
export function renderTempCharacterSvg(tempC = null) {
  const isEmpty = tempC === null || tempC === undefined || tempC === '';
  const t = isEmpty ? 36.6 : safeNum(tempC, 36.6);
  const clamped = Math.min(40.5, Math.max(35.0, t));
  const color = isEmpty ? '#9a9aa3' : t < 36.0 ? '#38bdf8' : t <= 37.1 ? '#b8cc72' : t < 38.0 ? '#fbbf24' : '#ef4444';
  const waveColor = isEmpty ? '#9a9aa3' : t < 36.0 ? '#bae6fd' : t <= 37.1 ? '#d9f99d' : t < 38.0 ? '#fde68a' : '#fecaca';
  const face = isEmpty ? 'empty' : t < 36.0 ? 'cold' : t <= 37.1 ? 'normal' : t < 38.0 ? 'warm' : 'fever';
  const colY = isEmpty ? 120 : (94 - ((clamped - 35.0) / 5.5) * 74);
  const colH = isEmpty ? 0 : Math.max(20, 120 - colY);
  const shiverCls = !isEmpty && face === 'cold' ? 'is-freezing' : '';

  const faceHtml = face === 'empty'
    ? `<g>
        <path d="M51 112.5 Q55 115.5 59 112.5" stroke="#e2e8f0" stroke-opacity="0.78" stroke-width="2.1" stroke-linecap="round" fill="none"/>
        <path d="M69 112.5 Q73 115.5 77 112.5" stroke="#e2e8f0" stroke-opacity="0.78" stroke-width="2.1" stroke-linecap="round" fill="none"/>
        <line x1="60" y1="122" x2="68" y2="122" stroke="#9a9aa3" stroke-width="1.9" stroke-linecap="round"/>
      </g>`
    : face === 'cold'
    ? `<g>
        <path d="M51 109 L58 112.5 L51 116" stroke="#18181c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M77 109 L70 112.5 L77 116" stroke="#18181c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <ellipse cx="48" cy="117.5" rx="3.5" ry="2" fill="#e0f2fe" fill-opacity="0.72"/>
        <ellipse cx="80" cy="117.5" rx="3.5" ry="2" fill="#e0f2fe" fill-opacity="0.72"/>
        <rect x="56" y="120.5" width="16" height="6" rx="2.8" fill="#18181c"/>
        <path d="M58 123.5 H70 M60 121.2 V125.8 M64 121.2 V125.8 M68 121.2 V125.8" stroke="#f8fafc" stroke-width="1.25" stroke-linecap="round"/>
        <g stroke="#bae6fd" stroke-width="1.4" stroke-linecap="round">
          <line x1="86" y1="97" x2="86" y2="105"/><line x1="82.5" y1="99" x2="89.5" y2="103"/><line x1="89.5" y1="99" x2="82.5" y2="103"/>
        </g>
      </g>`
    : face === 'normal'
    ? `<g>
        <circle cx="55" cy="112" r="3.4" fill="#18181c"/>
        <circle cx="73" cy="112" r="3.4" fill="#18181c"/>
        <circle cx="56.2" cy="110.8" r="1.2" fill="#ffffff"/>
        <circle cx="74.2" cy="110.8" r="1.2" fill="#ffffff"/>
        <path d="M59 121 Q64 126 69 121" stroke="#18181c" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="48" cy="117" rx="3.4" ry="2" fill="#fb7185" fill-opacity="0.55"/>
        <ellipse cx="80" cy="117" rx="3.4" ry="2" fill="#fb7185" fill-opacity="0.55"/>
      </g>`
    : face === 'warm'
    ? `<g>
        <circle cx="55" cy="113" r="3.2" fill="#18181c"/>
        <circle cx="73" cy="113" r="3.2" fill="#18181c"/>
        <circle cx="56" cy="112" r="1" fill="#ffffff"/>
        <circle cx="74" cy="112" r="1" fill="#ffffff"/>
        <path d="M60 123 L68 123" stroke="#18181c" stroke-width="2.2" stroke-linecap="round"/>
        <ellipse cx="48" cy="118" rx="3.6" ry="2" fill="#ef4444" fill-opacity="0.45"/>
        <ellipse cx="80" cy="118" rx="3.6" ry="2" fill="#ef4444" fill-opacity="0.45"/>
      </g>`
    : `<g>
        <path d="M51 109 L59 115 M59 109 L51 115" stroke="#fef2f2" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M69 109 L77 115 M77 109 L69 115" stroke="#fef2f2" stroke-width="2.1" stroke-linecap="round"/>
        <ellipse cx="64" cy="123" rx="4.2" ry="3" fill="#18181c" stroke="#fef2f2" stroke-width="1.5"/>
        <path d="M85 98 C85 98 88.5 102.5 88.5 105 A3.5 3.5 0 1 1 81.5 105 C81.5 102.5 85 98 85 98 Z" fill="#38bdf8" fill-opacity="0.92"/>
      </g>`;

  const ticks = [
    { v: 40.0, y: 22 }, { v: 38.5, y: 40 }, { v: 37.5, y: 58 }, { v: 36.6, y: 74.8 }, { v: 35.5, y: 94 }
  ];
  let closest = ticks[0].v, minD = Infinity;
  ticks.forEach(tk => { const d = Math.abs(tk.v - t); if (d < minD) { minD = d; closest = tk.v; } });

  return `<svg id="qa-v32-svg" data-v32-cat="temp" data-v2-cat="temp" class="w-full max-w-[270px] h-full max-h-[240px] cursor-ns-resize touch-none" viewBox="0 0 176 158" fill="none" role="img" aria-label="Thermometer ${isEmpty ? 'empty' : t.toFixed(1) + '°C'}">
    <defs>
      <clipPath id="v2t-clip"><path d="M52 28 C52 21.4 57.4 16 64 16 C70.6 16 76 21.4 76 28 L76 92.8 C84.5 97.2 90 105.9 90 116 C90 130.4 78.4 142 64 142 C49.6 142 38 130.4 38 116 C38 105.9 43.5 97.2 52 92.8 Z"/></clipPath>
      <linearGradient id="v2t-sheen" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.18"/>
        <stop offset="45%" stop-color="#ffffff" stop-opacity="0.02"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.09"/>
      </linearGradient>
      <radialGradient id="v2t-glow" cx="50%" cy="50%" r="50%">
        <stop data-anim-attrs="t-glow-0" offset="0%" stop-color="${color}" stop-opacity="${isEmpty ? 0 : 0.28}"/>
        <stop data-anim-attrs="t-glow-1" offset="100%" stop-color="${color}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="64" cy="144" rx="44" ry="8" fill="url(#v2t-glow)"/>
    <g data-anim-class="tube" class="${shiverCls}">
      <path d="M52 28 C52 21.4 57.4 16 64 16 C70.6 16 76 21.4 76 28 L76 92.8 C84.5 97.2 90 105.9 90 116 C90 130.4 78.4 142 64 142 C49.6 142 38 130.4 38 116 C38 105.9 43.5 97.2 52 92.8 Z" fill="#18181c"/>
      <g clip-path="url(#v2t-clip)" data-anim-clip-host="temp">
        <g id="mercury-slosh-group" transform="rotate(0.00 64 ${colY.toFixed(1)})">
          <circle id="v2t-bulb" data-anim-attrs="t-bulb" class="v2-color-transition" cx="64" cy="116" r="28" fill="${color}" fill-opacity="${isEmpty ? 0 : 0.90}"/>
          <rect id="v2t-rect" data-anim-rect="liquid" class="v2-liquid-transition" x="34" y="${colY.toFixed(1)}" width="60" height="${colH.toFixed(1)}" fill="${color}" fill-opacity="${isEmpty ? 0 : 0.90}"/>
          ${!isEmpty ? `<g id="v2t-wave" data-anim-wave="temp" data-y="${colY.toFixed(1)}" transform="translate(0, ${colY.toFixed(1)})">
            <path data-anim-attrs="t-wave-path" d="M24 0 Q38 -3.4 52 0 T80 0 T108 0 L108 8 L24 8 Z" fill="${waveColor}" fill-opacity="0.58"/>
            <ellipse cx="64" cy="0.8" rx="14" ry="1.8" fill="#ffffff" fill-opacity="0.32"/>
          </g>` : ''}
        </g>
        <g data-anim-slot="bubbles">${!isEmpty ? `<circle class="thermo-bubble" cx="56" cy="105" r="1.8" fill="#ffffff" fill-opacity="0.52"/>
        <circle class="thermo-bubble-2" cx="72" cy="98" r="1.4" fill="#ffffff" fill-opacity="0.45"/>
        <circle class="thermo-bubble" cx="63" cy="87" r="1.3" fill="#ffffff" fill-opacity="0.48"/>` : ''}</g>
        <rect x="56" y="18" width="3.5" height="80" rx="1.75" fill="#ffffff" fill-opacity="0.16"/>
      </g>
      <g stroke="#e2e8f0" stroke-opacity="0.62" stroke-linecap="round">
        <line x1="68" y1="26" x2="76" y2="26" stroke-width="1.5"/><line x1="71" y1="32" x2="76" y2="32" stroke-width="1.2"/>
        <line x1="68" y1="38" x2="76" y2="38" stroke-width="1.5"/><line x1="71" y1="44" x2="76" y2="44" stroke-width="1.2"/>
        <line x1="68" y1="50" x2="76" y2="50" stroke-width="1.5"/><line x1="71" y1="56" x2="76" y2="56" stroke-width="1.2"/>
        <line x1="68" y1="62" x2="76" y2="62" stroke-width="1.5"/><line x1="71" y1="68" x2="76" y2="68" stroke-width="1.2"/>
        <line x1="68" y1="74" x2="76" y2="74" stroke-width="1.5"/><line x1="71" y1="80" x2="76" y2="80" stroke-width="1.2"/>
        <line x1="68" y1="86" x2="76" y2="86" stroke-width="1.5"/>
      </g>
      <path d="M52 28 C52 21.4 57.4 16 64 16 C70.6 16 76 21.4 76 28 L76 92.8 C84.5 97.2 90 105.9 90 116 C90 130.4 78.4 142 64 142 C49.6 142 38 130.4 38 116 C38 105.9 43.5 97.2 52 92.8 Z" fill="url(#v2t-sheen)" stroke="#e2e8f0" stroke-opacity="0.65" stroke-width="2.1"/>
      <path d="M45 108 C43 113 43 120 46 125" stroke="#ffffff" stroke-opacity="0.30" stroke-width="2.2" stroke-linecap="round"/>
    </g>
    <g data-anim-class="face-shiver" data-anim-slot="face" class="${shiverCls}">${faceHtml}</g>
    <line x1="128" y1="20" x2="128" y2="100" stroke="var(--foreground)" stroke-opacity="0.14" stroke-width="1.2" stroke-linecap="round"/>
    <g data-anim-slot="ticks">${ticks.map(tk => {
      const act = !isEmpty && tk.v === closest && minD <= 0.45;
      return `<g class="temp-tick cursor-pointer" data-action="qa-temp-set" data-temp="${tk.v}">
        <rect x="122" y="${tk.y - 9}" width="52" height="18" fill="transparent"/>
        <line x1="124" y1="${tk.y}" x2="${act ? 137 : 135}" y2="${tk.y}" stroke="${act ? color : 'var(--muted-foreground)'}" stroke-width="${act ? 1.9 : 1.4}" stroke-linecap="round"/>
        <text x="139" y="${tk.y + 3}" fill="${act ? 'var(--foreground)' : 'var(--muted-foreground)'}" font-size="${act ? 9.5 : 9}" font-weight="${act ? 700 : 600}" font-variant-numeric="tabular-nums">${tk.v.toFixed(1)}°</text>
      </g>`;
    }).join('')}</g>
  </svg>`;
}

// 5. Blood Pressure Monitor (95/60..160/100 clickable ticks)
export function renderBpCharacterSvg(sys = 120, dia = 80) {
  const isEmpty = sys === null || sys === undefined || sys === '';
  const s = isEmpty ? 120 : safeNum(sys, 120);
  const d = isEmpty ? 80 : safeNum(dia, 80);
  const color = isEmpty ? '#9a9aa3' : (s < 100 || d < 60) ? '#38bdf8' : (s >= 140 || d >= 90) ? '#ef4444' : (s >= 130 || d >= 85) ? '#fbbf24' : '#b8cc72';
  const face = isEmpty ? 'empty' : (s < 100 || d < 60) ? 'low' : (s >= 140 || d >= 90) ? 'high' : (s >= 130 || d >= 85) ? 'elevated' : 'normal';
  const clamped = Math.min(180, Math.max(80, s));
  const fillY = isEmpty ? 132 : (116 - ((clamped - 80) / 100) * 82);
  const fillH = isEmpty ? 0 : Math.max(18, 138 - fillY);
  const ecgStroke = isEmpty ? '#9a9aa3' : face === 'high' ? '#fef2f2' : '#18181c';

  const faceHtml = face === 'empty'
    ? `<g>
        <path d="M57 54 Q61 57 65 54" stroke="#e2e8f0" stroke-opacity="0.78" stroke-width="2.1" stroke-linecap="round" fill="none"/>
        <path d="M83 54 Q87 57 91 54" stroke="#e2e8f0" stroke-opacity="0.78" stroke-width="2.1" stroke-linecap="round" fill="none"/>
        <line x1="69" y1="64.5" x2="79" y2="64.5" stroke="#9a9aa3" stroke-width="1.9" stroke-linecap="round"/>
      </g>`
    : face === 'low'
    ? `<g>
        <path d="M57 54 Q61 57 65 54" stroke="#18181c" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <path d="M83 54 Q87 57 91 54" stroke="#18181c" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="74" cy="66" rx="3.6" ry="2.2" fill="#18181c"/>
        <ellipse cx="55" cy="61" rx="3.2" ry="1.8" fill="#e0f2fe" fill-opacity="0.72"/>
        <ellipse cx="93" cy="61" rx="3.2" ry="1.8" fill="#e0f2fe" fill-opacity="0.72"/>
      </g>`
    : face === 'normal'
    ? `<g>
        <circle cx="62" cy="54" r="3.4" fill="#18181c"/>
        <circle cx="86" cy="54" r="3.4" fill="#18181c"/>
        <circle cx="63.2" cy="52.8" r="1.2" fill="#ffffff"/>
        <circle cx="87.2" cy="52.8" r="1.2" fill="#ffffff"/>
        <path d="M68 63.5 Q74 68.5 80 63.5" stroke="#18181c" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="55" cy="59.5" rx="3.4" ry="2" fill="#fb7185" fill-opacity="0.55"/>
        <ellipse cx="93" cy="59.5" rx="3.4" ry="2" fill="#fb7185" fill-opacity="0.55"/>
      </g>`
    : face === 'elevated'
    ? `<g>
        <circle cx="62" cy="54" r="3.2" fill="#18181c"/>
        <circle cx="86" cy="54" r="3.2" fill="#18181c"/>
        <circle cx="63" cy="53" r="1" fill="#ffffff"/>
        <circle cx="87" cy="53" r="1" fill="#ffffff"/>
        <path d="M68 64.5 L80 64.5" stroke="#18181c" stroke-width="2.2" stroke-linecap="round"/>
        <ellipse cx="55" cy="60" rx="3.6" ry="2" fill="#ef4444" fill-opacity="0.45"/>
        <ellipse cx="93" cy="60" rx="3.6" ry="2" fill="#ef4444" fill-opacity="0.45"/>
      </g>`
    : `<g>
        <path d="M58 51 L65 55.5 L58 58" stroke="#fef2f2" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M90 51 L83 55.5 L90 58" stroke="#fef2f2" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M67 65.5 Q70.5 62.5 74 65.5 Q77.5 68.5 81 65.5" stroke="#fef2f2" stroke-width="2" stroke-linecap="round" fill="none"/>
        <path d="M96 42 C96 42 98.5 45.5 98.5 47.5 A2.5 2.5 0 1 1 93.5 47.5 C93.5 45.5 96 42 96 42 Z" fill="#38bdf8" fill-opacity="0.95"/>
      </g>`;

  const ticks = [
    { sys: 160, dia: 100, p: 88, y: 30 }, { sys: 140, dia: 90, p: 80, y: 54 },
    { sys: 120, dia: 80, p: 72, y: 84 }, { sys: 95, dia: 60, p: 64, y: 111 }
  ];
  let closest = ticks[0].sys, minD = Infinity;
  ticks.forEach(tk => { const df = Math.abs(tk.sys - s); if (df < minD) { minD = df; closest = tk.sys; } });

  return `<svg data-v2-cat="bp" class="w-full max-w-[270px] h-full max-h-[235px]" viewBox="0 0 184 156" fill="none" role="img" aria-label="Blood pressure monitor ${isEmpty ? 'empty' : s + '/' + d}">
    <defs>
      <clipPath id="v2bp-clip"><rect x="36" y="18" width="76" height="114" rx="18"/></clipPath>
      <linearGradient id="v2bp-sheen" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.18"/>
        <stop offset="45%" stop-color="#ffffff" stop-opacity="0.02"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.09"/>
      </linearGradient>
      <radialGradient id="v2bp-glow" cx="50%" cy="50%" r="50%">
        <stop data-anim-attrs="bp-glow-0" offset="0%" stop-color="${color}" stop-opacity="${isEmpty ? 0 : 0.28}"/>
        <stop data-anim-attrs="bp-glow-1" offset="100%" stop-color="${color}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="74" cy="142" rx="50" ry="8" fill="url(#v2bp-glow)"/>
    <path d="M19 124 C19 139 30 139 36 122" stroke="#9a9aa3" stroke-opacity="0.55" stroke-width="3" stroke-linecap="round" fill="none"/>
    <g data-anim-class="bulb" class="${isEmpty ? '' : 'bulb-pump'}">
      <rect x="15.5" y="90" width="7" height="6.5" rx="2" fill="#26262a" stroke="#e2e8f0" stroke-opacity="0.55" stroke-width="1.3"/>
      <ellipse cx="19" cy="110" rx="10" ry="14" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.6" stroke-width="1.8"/>
      <ellipse data-anim-attrs="bp-bulb-fill" class="v2-color-transition" cx="19" cy="110" rx="6.2" ry="9.5" fill="${color}" fill-opacity="${isEmpty ? 0 : 0.26}"/>
      <path d="M13.5 104 C12.5 108 12.5 113 14.5 116" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.5" stroke-linecap="round"/>
    </g>
    <g data-anim-class="body" class="${!isEmpty && face === 'high' ? 'is-high-bp' : ''}">
      <rect x="36" y="18" width="76" height="114" rx="18" fill="#18181c"/>
      <g clip-path="url(#v2bp-clip)">
        <rect data-anim-rect="liquid" class="v2-liquid-transition" x="36" y="${fillY.toFixed(1)}" width="76" height="${fillH.toFixed(1)}" fill="${color}" fill-opacity="${isEmpty ? 0 : 0.45}"/>
        <rect x="41" y="24" width="4" height="102" rx="2" fill="#ffffff" fill-opacity="0.14"/>
      </g>
      <rect x="44" y="26" width="60" height="56" rx="10" fill="none" stroke="#ffffff" stroke-opacity="0.14" stroke-width="1.2"/>
      <rect data-anim-attrs="bp-screen" class="v2-color-transition" x="47" y="29" width="54" height="50" rx="7.5" fill="${isEmpty ? '#18181c' : color}" fill-opacity="${isEmpty ? 0.45 : 0.88}"/>
      <path data-anim-attrs="bp-ecg" d="M53 38 H60 L63 33 L67 43 L71 35 L74 38 H95" stroke="${ecgStroke}" stroke-opacity="${isEmpty ? 0.28 : face === 'high' ? 0.72 : 0.55}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <g data-anim-slot="face">${faceHtml}</g>
      <circle cx="51" cy="94" r="4.5" fill="#26262a" stroke="#e2e8f0" stroke-opacity="0.45" stroke-width="1.2"/>
      <rect x="61" y="89.5" width="24" height="9" rx="4.5" fill="#26262a" stroke="#e2e8f0" stroke-opacity="0.45" stroke-width="1.2"/>
      <circle cx="95" cy="94" r="4.5" fill="#26262a" stroke="#e2e8f0" stroke-opacity="0.45" stroke-width="1.2"/>
      <rect x="46" y="106" width="22" height="12" rx="6" fill="#e2e8f0" fill-opacity="0.22" stroke="#e2e8f0" stroke-opacity="0.45" stroke-width="1.1"/>
      <rect x="48" y="108" width="9" height="8" rx="4" fill="#f5f5f7" fill-opacity="0.75"/>
      <rect data-anim-attrs="bp-btn" class="v2-color-transition" x="72" y="105" width="30" height="14" rx="6" fill="${isEmpty ? '#26262a' : color}" fill-opacity="0.92"/>
      <line x1="78" y1="112" x2="96" y2="112" stroke="#18181c" stroke-opacity="0.65" stroke-width="1.4" stroke-linecap="round"/>
      <rect x="36" y="18" width="76" height="114" rx="18" fill="url(#v2bp-sheen)" stroke="#e2e8f0" stroke-opacity="0.65" stroke-width="2.1"/>
    </g>
    <line x1="126" y1="28" x2="126" y2="118" stroke="var(--foreground)" stroke-opacity="0.14" stroke-width="1.2" stroke-linecap="round"/>
    <g data-anim-slot="ticks">${ticks.map(tk => {
      const act = !isEmpty && tk.sys === closest && minD <= 12;
      return `<g class="cursor-pointer" data-action="qa-bp-preset" data-sys="${tk.sys}" data-dia="${tk.dia}" data-pulse="${tk.p}">
        <rect x="120" y="${tk.y - 9}" width="62" height="18" fill="transparent"/>
        <line x1="122" y1="${tk.y}" x2="${act ? 136 : 134}" y2="${tk.y}" stroke="${act ? color : 'var(--muted-foreground)'}" stroke-width="${act ? 1.9 : 1.4}" stroke-linecap="round"/>
        <text x="138" y="${tk.y + 3}" fill="${act ? 'var(--foreground)' : 'var(--muted-foreground)'}" font-size="${act ? 9.5 : 9}" font-weight="${act ? 700 : 600}" font-variant-numeric="tabular-nums">${tk.sys}/${tk.dia}</text>
      </g>`;
    }).join('')}</g>
  </svg>`;
}

// 6. Glass Smart Scale (supports 1..635 kg, centered visual ratio around target)
export function renderWeightCharacterSvg(weightKg = 70, targetKg = 70, kgUnit = 'кг') {
  const isEmpty = weightKg === null || weightKg === undefined || weightKg === '';
  const w = isEmpty ? safeNum(targetKg, 70) : safeNum(weightKg, 70);
  const tgt = Math.max(1, safeNum(targetKg, 70));
  const delta = w - tgt;
  const color = isEmpty ? '#9a9aa3' : w < tgt - 10 ? '#38bdf8' : w >= tgt + 20 ? '#ef4444' : w >= tgt + 6 ? '#fbbf24' : '#b8cc72';
  const face = isEmpty ? 'empty' : w < tgt - 10 ? 'low' : w >= tgt + 20 ? 'high' : w >= tgt + 6 ? 'elevated' : 'normal';
  const minS = Math.max(1, Math.round(tgt - 20));
  const maxS = Math.round(tgt + 28);
  const ratio = Math.min(1, Math.max(0, (w - minS) / Math.max(1, maxS - minS)));
  const fillY = isEmpty ? 128 : (114 - ratio * 76);
  const fillH = isEmpty ? 0 : Math.max(16, 134 - fillY);
  const lcdW = isEmpty ? 0 : Math.max(8, 8 + ratio * 36);

  const faceHtml = face === 'empty'
    ? `<g>
        <path d="M55 72 Q60 75.5 65 72" stroke="#e2e8f0" stroke-opacity="0.78" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <path d="M83 72 Q88 75.5 93 72" stroke="#e2e8f0" stroke-opacity="0.78" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <line x1="68" y1="83" x2="80" y2="83" stroke="#9a9aa3" stroke-width="2" stroke-linecap="round"/>
      </g>`
    : face === 'low'
    ? `<g>
        <path d="M55 72 Q60 76 65 72" stroke="#f5f5f7" stroke-width="2.3" stroke-linecap="round" fill="none"/>
        <path d="M83 72 Q88 76 93 72" stroke="#f5f5f7" stroke-width="2.3" stroke-linecap="round" fill="none"/>
        <ellipse cx="74" cy="84" rx="3.6" ry="2.4" fill="#f5f5f7"/>
        <ellipse cx="52" cy="79" rx="3.4" ry="2" fill="#38bdf8" fill-opacity="0.55"/>
        <ellipse cx="96" cy="79" rx="3.4" ry="2" fill="#38bdf8" fill-opacity="0.55"/>
      </g>`
    : face === 'normal'
    ? `<g>
        <circle cx="60" cy="72" r="3.6" fill="#f5f5f7"/>
        <circle cx="88" cy="72" r="3.6" fill="#f5f5f7"/>
        <circle cx="61.3" cy="70.7" r="1.3" fill="#18181c"/>
        <circle cx="89.3" cy="70.7" r="1.3" fill="#18181c"/>
        <path d="M67 82 Q74 88 81 82" stroke="#f5f5f7" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <ellipse cx="52" cy="78.5" rx="3.8" ry="2.1" fill="#fb7185" fill-opacity="0.58"/>
        <ellipse cx="96" cy="78.5" rx="3.8" ry="2.1" fill="#fb7185" fill-opacity="0.58"/>
      </g>`
    : face === 'elevated'
    ? `<g>
        <circle cx="60" cy="72" r="3.4" fill="#f5f5f7"/>
        <circle cx="88" cy="72" r="3.4" fill="#f5f5f7"/>
        <circle cx="61" cy="71" r="1.1" fill="#18181c"/>
        <circle cx="89" cy="71" r="1.1" fill="#18181c"/>
        <path d="M67 83.5 L81 83.5" stroke="#f5f5f7" stroke-width="2.3" stroke-linecap="round"/>
        <ellipse cx="52" cy="78.5" rx="3.8" ry="2.1" fill="#fbbf24" fill-opacity="0.48"/>
        <ellipse cx="96" cy="78.5" rx="3.8" ry="2.1" fill="#fbbf24" fill-opacity="0.48"/>
      </g>`
    : `<g>
        <path d="M56 69 L63 73.5 L56 76" stroke="#fecaca" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M92 69 L85 73.5 L92 76" stroke="#fecaca" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M66 84.5 Q70 81.5 74 84.5 Q78 87.5 82 84.5" stroke="#fecaca" stroke-width="2.1" stroke-linecap="round" fill="none"/>
        <path d="M101 58 C101 58 103.5 61.5 103.5 63.5 A2.5 2.5 0 1 1 98.5 63.5 C98.5 61.5 101 58 101 58 Z" fill="#38bdf8" fill-opacity="0.95"/>
      </g>`;

  const ticks = [
    { v: Math.min(635, Math.round(tgt + 25)), y: 30 },
    { v: Math.min(635, Math.round(tgt + 10)), y: 58 },
    { v: Math.round(tgt), y: 86 },
    { v: Math.max(1, Math.round(tgt - 15)), y: 114 }
  ];
  let closest = ticks[2].v, minD = Infinity;
  ticks.forEach(tk => { const df = Math.abs(tk.v - w); if (df < minD) { minD = df; closest = tk.v; } });

  return `<svg data-v2-cat="weight" class="w-full max-w-[270px] h-full max-h-[235px]" viewBox="0 0 184 156" fill="none" role="img" aria-label="Weight scale ${isEmpty ? 'empty' : w.toFixed(1) + ' ' + kgUnit}">
    <defs>
      <clipPath id="v2wt-clip"><rect x="24" y="20" width="100" height="108" rx="22"/></clipPath>
      <linearGradient id="v2wt-sheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.20"/>
        <stop offset="45%" stop-color="#ffffff" stop-opacity="0.03"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.10"/>
      </linearGradient>
      <radialGradient id="v2wt-glow" cx="50%" cy="50%" r="50%">
        <stop data-anim-attrs="wt-glow-0" offset="0%" stop-color="${color}" stop-opacity="${isEmpty ? 0 : 0.28}"/>
        <stop data-anim-attrs="wt-glow-1" offset="100%" stop-color="${color}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="74" cy="142" rx="56" ry="8" fill="url(#v2wt-glow)"/>
    <rect x="36" y="126" width="14" height="6" rx="3" fill="#26262a" stroke="#e2e8f0" stroke-opacity="0.45" stroke-width="1.2"/>
    <rect x="98" y="126" width="14" height="6" rx="3" fill="#26262a" stroke="#e2e8f0" stroke-opacity="0.45" stroke-width="1.2"/>
    <g data-anim-class="body" class="${isEmpty ? '' : (face === 'high' ? 'is-heavy' : 'scale-idle')}">
      <rect x="24" y="20" width="100" height="108" rx="22" fill="#18181c"/>
      <g clip-path="url(#v2wt-clip)">
        <rect data-anim-rect="liquid" class="v2-liquid-transition" x="24" y="${fillY.toFixed(1)}" width="100" height="${fillH.toFixed(1)}" fill="${color}" fill-opacity="${isEmpty ? 0 : 0.42}"/>
        <rect x="29" y="26" width="4.5" height="96" rx="2.25" fill="#ffffff" fill-opacity="0.14"/>
      </g>
      <path d="M31 44 V35 A8 8 0 0 1 39 27 H48" stroke="#e2e8f0" stroke-opacity="0.24" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      <path d="M100 27 H109 A8 8 0 0 1 117 35 V44" stroke="#e2e8f0" stroke-opacity="0.24" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      <path d="M31 104 V113 A8 8 0 0 0 39 121 H48" stroke="#e2e8f0" stroke-opacity="0.24" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      <path d="M100 121 H109 A8 8 0 0 0 117 113 V104" stroke="#e2e8f0" stroke-opacity="0.24" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      <rect x="46" y="28" width="56" height="19" rx="6" fill="#121214" fill-opacity="0.82" stroke="#ffffff" stroke-opacity="0.14" stroke-width="1.1"/>
      <rect data-anim-attrs="wt-lcd-bg" class="v2-color-transition" x="52" y="34" width="44" height="7" rx="3.5" fill="${color}" fill-opacity="${isEmpty ? 0.12 : 0.28}"/>
      <rect data-anim-rect="lcd" class="v2-liquid-transition" x="52" y="34" width="${lcdW.toFixed(1)}" height="7" rx="3.5" fill="${color}" fill-opacity="${isEmpty ? 0 : 0.92}"/>
      <g data-anim-slot="face">${faceHtml}</g>
      <path d="M35 62 C32 70 32 84 35 92" stroke="#ffffff" stroke-opacity="0.14" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      <path d="M113 62 C116 70 116 84 113 92" stroke="#ffffff" stroke-opacity="0.14" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      <rect x="24" y="20" width="100" height="108" rx="22" fill="url(#v2wt-sheen)" stroke="#e2e8f0" stroke-opacity="0.65" stroke-width="2.1"/>
    </g>
    <line x1="136" y1="28" x2="136" y2="120" stroke="var(--foreground)" stroke-opacity="0.14" stroke-width="1.2" stroke-linecap="round"/>
    <g data-anim-slot="ticks">${ticks.map(tk => {
      const act = !isEmpty && tk.v === closest && minD <= 8;
      return `<g class="cursor-pointer" data-action="qa-weight-set" data-weight="${tk.v}">
        <rect x="130" y="${tk.y - 9}" width="54" height="18" fill="transparent"/>
        <line x1="132" y1="${tk.y}" x2="${act ? 146 : 144}" y2="${tk.y}" stroke="${act ? color : 'var(--muted-foreground)'}" stroke-width="${act ? 1.9 : 1.4}" stroke-linecap="round"/>
        <text x="148" y="${tk.y + 3}" fill="${act ? 'var(--foreground)' : 'var(--muted-foreground)'}" font-size="${act ? 9.5 : 9}" font-weight="${act ? 700 : 600}" font-variant-numeric="tabular-nums">${tk.v} ${kgUnit}</text>
      </g>`;
    }).join('')}</g>
  </svg>`;
}

// 7. Glass Pulse Oximeter (88%..100% clickable ticks)
export function renderSpo2CharacterSvg(spo2 = 98) {
  const isEmpty = spo2 === null || spo2 === undefined || spo2 === '';
  const v = isEmpty ? 98 : Math.max(50, Math.min(100, Math.round(safeNum(spo2, 98))));
  const color = isEmpty ? '#9a9aa3' : v < 91 ? '#ef4444' : v <= 94 ? '#fbbf24' : '#b8cc72';
  const face = isEmpty ? 'empty' : v < 91 ? 'low' : v <= 94 ? 'elevated' : 'normal';
  const clamped = Math.min(100, Math.max(80, v));
  const ratio = (clamped - 80) / 20;
  const fillY = isEmpty ? 142 : (124 - ratio * 102);
  const fillH = isEmpty ? 0 : Math.max(16, 146 - fillY);
  const plethStroke = isEmpty ? '#9a9aa3' : face === 'low' ? '#fef2f2' : '#18181c';

  const faceHtml = face === 'empty'
    ? `<g>
        <path d="M51 57 Q56 61 61 57" stroke="#e2e8f0" stroke-opacity="0.78" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <path d="M75 57 Q80 61 85 57" stroke="#e2e8f0" stroke-opacity="0.78" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <line x1="61" y1="78" x2="75" y2="78" stroke="#9a9aa3" stroke-width="2.2" stroke-linecap="round"/>
      </g>`
    : face === 'normal'
    ? `<g>
        <ellipse cx="56" cy="57" rx="4.4" ry="5.6" fill="#18181c"/>
        <ellipse cx="80" cy="57" rx="4.4" ry="5.6" fill="#18181c"/>
        <circle cx="57.4" cy="54.8" r="1.7" fill="#ffffff"/>
        <circle cx="81.4" cy="54.8" r="1.7" fill="#ffffff"/>
        <path d="M59 77 Q68 87 77 77" stroke="#18181c" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        <ellipse cx="49" cy="68.5" rx="4.2" ry="2.4" fill="#fb7185" fill-opacity="0.60"/>
        <ellipse cx="87" cy="68.5" rx="4.2" ry="2.4" fill="#fb7185" fill-opacity="0.60"/>
      </g>`
    : face === 'elevated'
    ? `<g>
        <ellipse cx="56" cy="57" rx="4.2" ry="5.2" fill="#18181c"/>
        <ellipse cx="80" cy="57" rx="4.2" ry="5.2" fill="#18181c"/>
        <circle cx="57.3" cy="55" r="1.5" fill="#ffffff"/>
        <circle cx="81.3" cy="55" r="1.5" fill="#ffffff"/>
        <path d="M59 79 L77 79" stroke="#18181c" stroke-width="2.8" stroke-linecap="round"/>
        <ellipse cx="49" cy="68.5" rx="4.2" ry="2.4" fill="#fbbf24" fill-opacity="0.48"/>
        <ellipse cx="87" cy="68.5" rx="4.2" ry="2.4" fill="#fbbf24" fill-opacity="0.48"/>
      </g>`
    : `<g>
        <path d="M51 52 L59 57.5 L51 62" stroke="#fef2f2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M85 52 L77 57.5 L85 62" stroke="#fef2f2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M58 79 Q63 74.5 68 79 Q73 83.5 78 79" stroke="#fef2f2" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path d="M86 41 C86 41 89 45 89 47.5 A3 3 0 1 1 83 47.5 C83 45 86 41 86 41 Z" fill="#38bdf8" fill-opacity="0.95"/>
      </g>`;

  const ticks = [
    { v: 100, y: 30 }, { v: 97, y: 54 }, { v: 94, y: 83 }, { v: 88, y: 111 }
  ];
  let closest = ticks[1].v, minD = Infinity;
  ticks.forEach(tk => { const df = Math.abs(tk.v - v); if (df < minD) { minD = df; closest = tk.v; } });

  return `<svg data-v2-cat="spo2" class="w-full max-w-[270px] h-full max-h-[235px]" viewBox="0 0 184 158" fill="none" role="img" aria-label="Pulse oximeter ${isEmpty ? 'empty' : v + '%'}">
    <defs>
      <clipPath id="v2sp-clip"><path d="M 34 24 A 14 14 0 0 1 48 10 H 88 A 14 14 0 0 1 102 24 V 116 A 34 26 0 0 1 34 116 Z"/></clipPath>
      <linearGradient id="v2sp-sheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>
        <stop offset="45%" stop-color="#ffffff" stop-opacity="0.03"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.11"/>
      </linearGradient>
      <radialGradient id="v2sp-glow" cx="50%" cy="50%" r="50%">
        <stop data-anim-attrs="sp-glow-0" offset="0%" stop-color="${color}" stop-opacity="${isEmpty ? 0 : 0.28}"/>
        <stop data-anim-attrs="sp-glow-1" offset="100%" stop-color="${color}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="v2sp-laser" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ef4444" stop-opacity="0.9"/>
        <stop offset="60%" stop-color="#ef4444" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#ef4444" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="68" cy="148" rx="44" ry="7" fill="url(#v2sp-glow)"/>
    <g data-anim-class="body" class="${!isEmpty && face === 'low' ? 'is-low-spo2' : ''}">
      <path d="M 34 24 A 14 14 0 0 1 48 10 H 88 A 14 14 0 0 1 102 24 V 116 A 34 26 0 0 1 34 116 Z" fill="#18181c"/>
      <g clip-path="url(#v2sp-clip)">
        <rect data-anim-rect="liquid" class="v2-liquid-transition" x="34" y="${fillY.toFixed(1)}" width="68" height="${fillH.toFixed(1)}" fill="${color}" fill-opacity="${isEmpty ? 0 : 0.42}"/>
        <rect x="38.5" y="18" width="4" height="104" rx="2" fill="#ffffff" fill-opacity="0.15"/>
      </g>
      <rect x="40" y="16" width="56" height="94" rx="12" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.2"/>
      <rect data-anim-attrs="sp-screen" class="v2-color-transition" x="42.5" y="18.5" width="51" height="89" rx="9.5" fill="${isEmpty ? '#18181c' : color}" fill-opacity="${isEmpty ? 0.45 : 0.88}"/>
      <path data-anim-attrs="sp-pleth" d="M47 30 H53 L56 24.5 L59.5 34.5 L63 26 L66 30 H89" stroke="${plethStroke}" stroke-opacity="${isEmpty ? 0.28 : face === 'low' ? 0.72 : 0.55}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <g data-anim-slot="face">${faceHtml}</g>
      <circle cx="68" cy="125" r="9" fill="#26262a" stroke="#e2e8f0" stroke-opacity="0.45" stroke-width="1.3"/>
      <g data-anim-slot="laser">${!isEmpty ? `<g>
        <circle cx="68" cy="125" r="11" fill="url(#v2sp-laser)" class="laser-core"/>
        <circle cx="68" cy="125" r="5.5" fill="none" stroke="#ef4444" stroke-width="1.5" class="laser-ring"/>
        <circle cx="68" cy="125" r="3.6" fill="#ef4444" class="laser-core"/>
        <circle cx="68" cy="125" r="1.4" fill="#fef2f2" class="laser-core"/>
      </g>` : ''}</g>
      <path d="M 34 24 A 14 14 0 0 1 48 10 H 88 A 14 14 0 0 1 102 24 V 116 A 34 26 0 0 1 34 116 Z" fill="url(#v2sp-sheen)" stroke="#e2e8f0" stroke-opacity="0.65" stroke-width="2.1"/>
    </g>
    <line x1="130" y1="28" x2="130" y2="118" stroke="var(--foreground)" stroke-opacity="0.14" stroke-width="1.2" stroke-linecap="round"/>
    <g data-anim-slot="ticks">${ticks.map(tk => {
      const act = !isEmpty && tk.v === closest && minD <= 3;
      return `<g class="cursor-pointer" data-action="qa-spo2-preset" data-val="${tk.v}">
        <rect x="124" y="${tk.y - 9}" width="54" height="18" fill="transparent"/>
        <line x1="126" y1="${tk.y}" x2="${act ? 140 : 138}" y2="${tk.y}" stroke="${act ? color : 'var(--muted-foreground)'}" stroke-width="${act ? 1.9 : 1.4}" stroke-linecap="round"/>
        <text x="142" y="${tk.y + 3}" fill="${act ? 'var(--foreground)' : 'var(--muted-foreground)'}" font-size="${act ? 9.5 : 9}" font-weight="${act ? 700 : 600}" font-variant-numeric="tabular-nums">${tk.v}%</text>
      </g>`;
    }).join('')}</g>
  </svg>`;
}

// 8. Glass Food Plate (dynamic plateLimit scale, macro-clipped bread/salad/egg, red >plateLimit)
export function renderFoodCharacterSvg(kcal = 450, protein = 26, carbs = 50, fiber = 8, plateLimit = 1000) {
  const lim = Math.max(100, Math.round(safeNum(plateLimit, 1000)));
  const scale = lim / 1000;
  const k = Math.max(0, Math.round(safeNum(kcal, 0)));
  const p = Math.max(0, safeNum(protein, 0));
  const c = Math.max(0, safeNum(carbs, 0));
  const fib = Math.max(0, safeNum(fiber, 0));
  const isEmpty = k <= 0;
  const isOver = k > lim;
  const color = isEmpty ? '#9a9aa3' : isOver ? '#ef4444' : k > lim * 0.7 ? '#fbbf24' : k < lim * 0.25 ? '#38bdf8' : '#b8cc72';
  const face = isEmpty ? 'empty' : isOver ? 'high' : k > lim * 0.7 ? 'elevated' : k < lim * 0.25 ? 'low' : 'normal';

  const clipRect = (bottomY, maxH, ratio) => {
    const r = Math.min(1, Math.max(0, ratio));
    const h = Math.round(maxH * r);
    return { y: bottomY - h, h };
  };
  const plateR = isEmpty ? 0 : Math.min(1, k / lim);
  const plateC = clipRect(136, 112, plateR);
  const carbC = clipRect(74, 42, isEmpty ? 0 : c / (80 * scale));
  const fibC = clipRect(117, 86, isEmpty ? 0 : fib / (16 * scale));
  const protC = clipRect(115, 76, isEmpty ? 0 : p / (45 * scale));
  const showMeniscus = !isEmpty && plateR > 0.02 && plateR < 0.98;

  const faceHtml = face === 'empty'
    ? `<g>
        <path d="M61 65.5 Q63.5 67.5 66 65.5" stroke="#e2e8f0" stroke-width="1.8" stroke-linecap="round" fill="none"/>
        <path d="M72 65.5 Q74.5 67.5 77 65.5" stroke="#e2e8f0" stroke-width="1.8" stroke-linecap="round" fill="none"/>
        <path d="M66 71.5 L72 71.5" stroke="#9a9aa3" stroke-width="1.7" stroke-linecap="round"/>
      </g>`
    : face === 'low'
    ? `<g>
        <circle cx="63.5" cy="65" r="2.2" fill="#18181c"/><circle cx="74.5" cy="65" r="2.2" fill="#18181c"/>
        <circle cx="64.2" cy="64.2" r="0.8" fill="#ffffff"/><circle cx="75.2" cy="64.2" r="0.8" fill="#ffffff"/>
        <ellipse cx="69" cy="71.5" rx="2.2" ry="1.6" fill="#18181c"/>
      </g>`
    : face === 'normal'
    ? `<g>
        <circle cx="63.5" cy="65" r="2.3" fill="#18181c"/><circle cx="74.5" cy="65" r="2.3" fill="#18181c"/>
        <circle cx="64.2" cy="64.2" r="0.85" fill="#ffffff"/><circle cx="75.2" cy="64.2" r="0.85" fill="#ffffff"/>
        <path d="M65 70.5 Q69 74.5 73 70.5" stroke="#18181c" stroke-width="1.9" stroke-linecap="round" fill="none"/>
        <ellipse cx="59.5" cy="68.5" rx="2.3" ry="1.3" fill="#ef4444" fill-opacity="0.45"/>
        <ellipse cx="78.5" cy="68.5" rx="2.3" ry="1.3" fill="#ef4444" fill-opacity="0.45"/>
      </g>`
    : face === 'elevated'
    ? `<g>
        <path d="M61 65.5 Q63.5 62.5 66 65.5" stroke="#18181c" stroke-width="1.9" stroke-linecap="round" fill="none"/>
        <path d="M72 65.5 Q74.5 62.5 77 65.5" stroke="#18181c" stroke-width="1.9" stroke-linecap="round" fill="none"/>
        <path d="M65.5 71 Q69 74 72.5 71" stroke="#18181c" stroke-width="1.9" stroke-linecap="round" fill="none"/>
      </g>`
    : `<g>
        <path d="M61 62.5 L65.5 65.5 L61 68" stroke="#18181c" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M77 62.5 L72.5 65.5 L77 68" stroke="#18181c" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M64.5 72.5 Q66.8 70 69 72.5 Q71.2 75 73.5 72.5" stroke="#18181c" stroke-width="1.8" stroke-linecap="round" fill="none"/>
        <path d="M79 54 C79 54 81 56.8 81 58.5 A2 2 0 1 1 77 58.5 C77 56.8 79 54 79 54 Z" fill="#38bdf8" fill-opacity="0.95"/>
      </g>`;

  const topTickVal = Math.round(lim * 1.15);
  const ticks = [
    { v: topTickVal, y: 26 },
    { v: Math.round(lim * 0.75), y: 52 },
    { v: Math.round(lim * 0.45), y: 78 },
    { v: Math.round(lim * 0.20), y: 104 },
    { v: 0, y: 130 }
  ];
  let closest = ticks[2].v, minD = Infinity;
  ticks.forEach(tk => { const df = Math.abs(tk.v - k); if (df < minD) { minD = df; closest = tk.v; } });

  return `<svg data-v2-cat="food" class="w-full max-w-[260px] h-full max-h-[215px]" viewBox="0 0 184 160" fill="none" role="img" aria-label="Food plate ${k} kcal">
    <defs>
      <clipPath id="v2f-well"><circle cx="72" cy="80" r="56"/></clipPath>
      <clipPath id="v2f-plate"><rect data-anim-rect="plate" class="v2-liquid-transition" x="14" y="${plateC.y}" width="116" height="${plateC.h}"/></clipPath>
      <clipPath id="v2f-carbs"><rect data-anim-rect="carbs" class="v2-liquid-transition" x="28" y="${carbC.y}" width="44" height="${carbC.h}"/></clipPath>
      <clipPath id="v2f-fiber"><rect data-anim-rect="fiber" class="v2-liquid-transition" x="34" y="${fibC.y}" width="74" height="${fibC.h}"/></clipPath>
      <clipPath id="v2f-prot"><rect data-anim-rect="prot" class="v2-liquid-transition" x="38" y="${protC.y}" width="74" height="${protC.h}"/></clipPath>
      <linearGradient id="v2f-sheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.18"/>
        <stop offset="45%" stop-color="#ffffff" stop-opacity="0.02"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.09"/>
      </linearGradient>
      <radialGradient id="v2f-glow" cx="50%" cy="50%" r="50%">
        <stop data-anim-attrs="f-glow-0" offset="0%" stop-color="${isEmpty ? '#9a9aa3' : isOver ? '#ef4444' : '#b8cc72'}" stop-opacity="${isEmpty ? 0 : isOver ? 0.42 : 0.28}"/>
        <stop data-anim-attrs="f-glow-1" offset="100%" stop-color="${isOver ? '#ef4444' : '#b8cc72'}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="72" cy="82" r="68" fill="url(#v2f-glow)"/>
    <g data-anim-class="body" class="${face === 'high' ? 'is-full-food' : ''}">
      <circle cx="72" cy="80" r="58" fill="#18181c"/>
      <g clip-path="url(#v2f-well)">
        <g clip-path="url(#v2f-plate)">
          <circle data-anim-attrs="f-fill" cx="72" cy="80" r="56" fill="${isEmpty ? '#18181c' : isOver ? '#ef4444' : '#b8cc72'}" fill-opacity="${isEmpty ? 0 : isOver ? 0.32 : 0.26}"/>
        </g>
        <g data-anim-slot="meniscus">${showMeniscus ? `<line data-anim-line="plate-meniscus" data-anim-attrs="f-meniscus" x1="16" y1="${plateC.y}" x2="128" y2="${plateC.y}" stroke="${isOver ? '#ef4444' : '#b8cc72'}" stroke-opacity="0.55" stroke-width="1.4" stroke-dasharray="3 2"/>` : ''}</g>
      </g>
      <circle data-anim-attrs="f-inner" cx="72" cy="80" r="44" fill="#121214" fill-opacity="0.35" stroke="${isOver ? '#ef4444' : '#e2e8f0'}" stroke-opacity="${isEmpty ? 0.18 : isOver ? 0.45 : 0.22}" stroke-width="1.3"/>
      <g>
        <path d="M 33 56 C 28 49 34 39 44 35 C 54 31 63 35 67 42 L 45 73 C 39 71 36 63 33 56 Z" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.62" stroke-width="1.8" stroke-linejoin="round"/>
        <g clip-path="url(#v2f-carbs)">
          <path d="M 36 56 C 32 50 37 42 45 38 C 53 35 60 38 63 44 L 45 69 C 40 67 38 61 36 56 Z" fill="#d97706" fill-opacity="0.92"/>
          <path d="M 35 55 C 32 49 37 41 46 37 C 53 34 60 37 64 42" stroke="#fcd34d" stroke-opacity="0.7" stroke-width="1.4" stroke-linecap="round" fill="none"/>
          <circle cx="45" cy="48" r="1" fill="#fef3c7" fill-opacity="0.65"/><circle cx="51" cy="44" r="0.9" fill="#fef3c7" fill-opacity="0.6"/>
        </g>
      </g>
      <g>
        <path d="M 76 38 C 80 31 87 33 88 38 C 93 34 99 39 96 45 C 102 46 104 54 98 58 C 104 61 101 69 95 69 L 76 52 Z" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.58" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M 48 101 C 46 108 53 113 58 109 C 61 115 69 116 72 110 C 76 116 84 114 86 107 L 68 96 Z" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.58" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="45" cy="84" r="9.5" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.62" stroke-width="1.6"/>
        <circle cx="51" cy="96" r="9" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.62" stroke-width="1.6"/>
        <g clip-path="url(#v2f-fiber)">
          <path d="M 76 38 C 80 31 87 33 88 38 C 93 34 99 39 96 45 C 102 46 104 54 98 58 C 104 61 101 69 95 69 L 76 52 Z" fill="#7da632" fill-opacity="0.92" stroke="#e2e8f0" stroke-opacity="0.58" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M 48 101 C 46 108 53 113 58 109 C 61 115 69 116 72 110 C 76 116 84 114 86 107 L 68 96 Z" fill="#7da632" fill-opacity="0.92" stroke="#e2e8f0" stroke-opacity="0.58" stroke-width="1.6" stroke-linejoin="round"/>
          <circle cx="45" cy="84" r="9.5" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.62" stroke-width="1.6"/>
          <circle cx="45" cy="84" r="7.6" fill="#ef4444" fill-opacity="0.94"/>
          <path d="M41 84 H49 M45 80 V88" stroke="#fecaca" stroke-opacity="0.7" stroke-width="1.1" stroke-linecap="round"/>
          <circle cx="51" cy="96" r="9" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.62" stroke-width="1.6"/>
          <circle cx="51" cy="96" r="7.2" fill="#ef4444" fill-opacity="0.94"/>
          <path d="M47.5 96 H54.5 M51 92.5 V99.5" stroke="#fecaca" stroke-opacity="0.7" stroke-width="1.1" stroke-linecap="round"/>
        </g>
      </g>
      <g>
        <path d="M 88 64 C 93 62 96 68 93 78 C 90 90 83 102 74 106 C 69 108 66 103 69 97 C 75 88 81 74 88 64 Z" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.62" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M 101 70 C 107 70 110 77 107 88 C 104 99 97 109 89 112 C 84 114 81 109 84 103 C 90 93 95 79 101 70 Z" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.62" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M 68 42 C 78 39 87 47 93 54 C 98 60 95 69 87 73 C 81 76 77 86 68 90 C 59 94 49 87 47 78 C 45 70 39 64 43 56 C 47 48 58 45 68 42 Z" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.72" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="69" cy="66" r="15.5" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.42" stroke-width="1.3"/>
        <g clip-path="url(#v2f-prot)">
          <path d="M 88 66 C 91.5 65 94 70 91 79 C 88.5 89 82 100 74.5 103.5 C 71 105 69 101 71 96.5 C 76.5 88 82 75 88 66 Z" fill="#e11d48" fill-opacity="0.92"/>
          <path d="M 101 70 C 107 70 110 77 107 88 C 104 99 97 109 89 112 C 84 114 81 109 84 103 C 90 93 95 79 101 70 Z" fill="#18181c" stroke="#e2e8f0" stroke-opacity="0.62" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M 101 72 C 105 72 107.5 78 105 88 C 102 97.5 96 107 89.5 109.5 C 86 111 84 107 86 102.5 C 91.5 93 96 80 101 72 Z" fill="#f43f5e" fill-opacity="0.94"/>
          <path d="M98 81 L94 91" stroke="#ffffff" stroke-opacity="0.38" stroke-width="1.4" stroke-linecap="round"/>
          <path d="M 68 42 C 78 39 87 47 93 54 C 98 60 95 69 87 73 C 81 76 77 86 68 90 C 59 94 49 87 47 78 C 45 70 39 64 43 56 C 47 48 58 45 68 42 Z" fill="#f5f5f7" fill-opacity="0.96" stroke="#e2e8f0" stroke-opacity="0.72" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="69" cy="66" r="15.5" fill="#18181c"/>
          <circle cx="69" cy="66" r="15.5" fill="#fbbf24" fill-opacity="0.96" stroke="#d97706" stroke-opacity="0.45" stroke-width="1.4"/>
          <ellipse cx="63" cy="59.5" rx="4" ry="2.2" transform="rotate(-25 63 59.5)" fill="#ffffff" fill-opacity="0.55"/>
        </g>
      </g>
      <g data-anim-slot="face">${faceHtml}</g>
      <circle data-anim-attrs="f-rim" cx="72" cy="80" r="58" fill="url(#v2f-sheen)" stroke="${isOver ? '#ef4444' : '#e2e8f0'}" stroke-opacity="${isEmpty ? 0.55 : isOver ? 0.92 : 0.68}" stroke-width="${isOver ? 2.8 : 2.2}"/>
    </g>
    <line x1="138" y1="26" x2="138" y2="130" stroke="var(--foreground)" stroke-opacity="0.14" stroke-width="1.2" stroke-linecap="round"/>
    <g data-anim-slot="ticks">${ticks.map(tk => {
      const act = !isEmpty && tk.v === closest && minD <= Math.max(25, Math.round(lim * 0.11));
      const stroke = act ? color : tk.v === topTickVal ? '#ef4444' : 'var(--muted-foreground)';
      const fill = act ? 'var(--foreground)' : tk.v === topTickVal ? '#ef4444' : 'var(--muted-foreground)';
      return `<g class="cursor-pointer" data-action="qa-food-kcal" data-kcal="${tk.v}">
        <rect x="132" y="${tk.y - 9}" width="52" height="18" fill="transparent"/>
        <line x1="134" y1="${tk.y}" x2="${act ? 148 : 146}" y2="${tk.y}" stroke="${stroke}" stroke-width="${act ? 1.9 : 1.4}" stroke-linecap="round"/>
        <text x="149" y="${tk.y + 3}" fill="${fill}" font-size="${act ? 9.5 : 9}" font-weight="${act || tk.v === topTickVal ? 700 : 600}" font-variant-numeric="tabular-nums">${tk.v}</text>
      </g>`;
    }).join('')}</g>
  </svg>`;
}

// 9. Glass Human Mood Character (1..5 clickable ticks, sliding multi-color gradient of today's entries)
export function renderMoodCharacterSvg(selectedLevel = null, todayColors = [], latestLevel = null, showSparkles = true) {
  const hasSel = selectedLevel !== null && selectedLevel !== undefined && selectedLevel !== '';
  const sel = hasSel ? Math.max(1, Math.min(5, Math.round(safeNum(selectedLevel, 4)))) : null;
  const cols = Array.isArray(todayColors) ? todayColors.filter(Boolean) : [];
  const count = cols.length;
  const isEmpty = count === 0;
  const recent = cols.slice(-3);
  const c1 = isEmpty ? '#9a9aa3' : recent[0];
  const c2 = isEmpty ? '#9a9aa3' : (recent[1] || recent[0]);
  const c3 = isEmpty ? '#9a9aa3' : (recent[2] || c2);
  const off2 = recent.length === 2 ? '100%' : '50%';
  const fillTopY = isEmpty ? 130 : Math.round(128 - 106 * (Math.min(count, 3) / 3));
  const fillH = Math.max(0, 130 - fillTopY);
  const latestColor = isEmpty ? '#9a9aa3' : cols[cols.length - 1];
  const faceLvl = isEmpty ? 0 : Math.max(1, Math.min(5, Math.round(safeNum(latestLevel ?? sel ?? 3, 3))));
  const selCol = sel ? ({ 1: '#ef4444', 2: '#38bdf8', 3: '#9c97d1', 4: '#b8cc72', 5: '#fbbf24' }[sel] || '#b8cc72') : '#9a9aa3';

  const faceHtml = faceLvl === 0
    ? `<g>
        <path d="M44 65 Q50 68.5 56 65" stroke="#e2e8f0" stroke-opacity="0.78" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <path d="M80 65 Q86 68.5 92 65" stroke="#e2e8f0" stroke-opacity="0.78" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <line x1="63" y1="74.5" x2="73" y2="74.5" stroke="#9a9aa3" stroke-width="2" stroke-linecap="round"/>
      </g>`
    : faceLvl === 1
    ? `<g>
        <path d="M44 59 L54 62.5" stroke="#fecaca" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M92 59 L82 62.5" stroke="#fecaca" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="50" cy="66" r="4" fill="#f5f5f7"/><circle cx="86" cy="66" r="4" fill="#f5f5f7"/>
        <path d="M43 71 C43 71 45.5 74.2 45.5 75.6 A2.3 2.3 0 1 1 40.9 75.6 C40.9 74.2 43 71 43 71 Z" fill="#38bdf8" fill-opacity="0.95"/>
        <path d="M63 76 Q68 71.5 73 76" stroke="#fecaca" stroke-width="2.1" stroke-linecap="round" fill="none"/>
      </g>`
    : faceLvl === 2
    ? `<g>
        <path d="M45 65.5 Q50 68.5 55 65.5" stroke="#f5f5f7" stroke-width="2.3" stroke-linecap="round" fill="none"/>
        <path d="M81 65.5 Q86 68.5 91 65.5" stroke="#f5f5f7" stroke-width="2.3" stroke-linecap="round" fill="none"/>
        <path d="M64 74.5 Q68 72.5 72 74.5" stroke="#f5f5f7" stroke-width="2" stroke-linecap="round" fill="none"/>
        <ellipse cx="42" cy="70.5" rx="3.4" ry="1.9" fill="#38bdf8" fill-opacity="0.46"/>
        <ellipse cx="94" cy="70.5" rx="3.4" ry="1.9" fill="#38bdf8" fill-opacity="0.46"/>
      </g>`
    : faceLvl === 3
    ? `<g>
        <circle cx="50" cy="66" r="4.3" fill="#f5f5f7"/><circle cx="86" cy="66" r="4.3" fill="#f5f5f7"/>
        <line x1="65" y1="74.5" x2="71" y2="74.5" stroke="#f5f5f7" stroke-width="2.1" stroke-linecap="round"/>
      </g>`
    : faceLvl === 4
    ? `<g>
        <circle cx="50" cy="66" r="4.4" fill="#f5f5f7"/><circle cx="86" cy="66" r="4.4" fill="#f5f5f7"/>
        <circle cx="51.3" cy="64.5" r="1.4" fill="#18181c"/><circle cx="87.3" cy="64.5" r="1.4" fill="#18181c"/>
        <path d="M63 73.5 Q68 78 73 73.5" stroke="#f5f5f7" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="42" cy="70.5" rx="3.5" ry="1.9" fill="#fb7185" fill-opacity="0.54"/>
        <ellipse cx="94" cy="70.5" rx="3.5" ry="1.9" fill="#fb7185" fill-opacity="0.54"/>
      </g>`
    : `<g>
        <path d="M44.5 66.5 Q50 60.5 55.5 66.5" stroke="#f5f5f7" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path d="M80.5 66.5 Q86 60.5 91.5 66.5" stroke="#f5f5f7" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path d="M62 72.5 Q68 79.5 74 72.5 Z" fill="#f5f5f7"/>
        <ellipse cx="42" cy="70.5" rx="3.8" ry="2.1" fill="#fbbf24" fill-opacity="0.62"/>
        <ellipse cx="94" cy="70.5" rx="3.8" ry="2.1" fill="#fbbf24" fill-opacity="0.62"/>
      </g>`;

  const ticks = [
    { v: 5, y: 35 }, { v: 4, y: 54 }, { v: 3, y: 74 }, { v: 2, y: 93 }, { v: 1, y: 112 }
  ];

  return `<svg data-v2-cat="mood" class="w-full max-w-[240px] h-full max-h-[195px]" viewBox="0 0 184 156" fill="none" role="img" aria-label="Mood level ${sel ?? 'empty'}">
    <defs>
      <linearGradient id="v2m-grad" data-anim-y2="grad" gradientUnits="userSpaceOnUse" x1="0" y1="128" x2="0" y2="${Math.min(126, fillTopY)}">
        <stop data-anim-attrs="m-grad-0" offset="0%" stop-color="${c1}"/>
        <stop data-anim-attrs="m-grad-1" offset="${off2}" stop-color="${c2}"/>
        <stop data-anim-attrs="m-grad-2" offset="100%" stop-color="${c3}"/>
      </linearGradient>
      <linearGradient id="v2m-sheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.24"/>
        <stop offset="45%" stop-color="#ffffff" stop-opacity="0.03"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.10"/>
      </linearGradient>
      <radialGradient id="v2m-glow" cx="50%" cy="50%" r="50%">
        <stop data-anim-attrs="m-glow-0" offset="0%" stop-color="${latestColor}" stop-opacity="${isEmpty ? 0 : 0.32}"/>
        <stop data-anim-attrs="m-glow-1" offset="100%" stop-color="${latestColor}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="v2m-head"><ellipse cx="68" cy="56" rx="37" ry="34"/></clipPath>
      <clipPath id="v2m-body"><path d="M 48 87 C 46 98 46 113 48 124 C 49 129 58 129 60 123 C 62 119 74 119 76 123 C 78 129 87 129 88 124 C 90 113 90 98 88 87 Z"/></clipPath>
      <clipPath id="v2m-arm-r"><path d="M 86 88 C 97 95 101 106 94 109 C 89 111 86 106 85 100 Z"/></clipPath>
      <clipPath id="v2m-arm-l"><path d="M 50 88 C 38 94 35 104 42 107 C 47 109 52 103 55 98 Z"/></clipPath>
    </defs>
    <ellipse cx="68" cy="133" rx="36" ry="7" fill="url(#v2m-glow)"/>
    <ellipse cx="68" cy="130" rx="28" ry="5.5" fill="#09090b" fill-opacity="0.65"/>
    <g data-anim-class="body" class="${isEmpty ? '' : 'mood-float'}">
      <g data-anim-slot="sparkles">${!isEmpty && showSparkles ? `<g>
        <path class="mood-sparkle-1" d="M21 28 L22.4 32.2 L26.6 33.6 L22.4 35 L21 39.2 L19.6 35 L15.4 33.6 L19.6 32.2 Z" fill="${latestColor}" fill-opacity="0.85"/>
        <path class="mood-sparkle-2" d="M113 33 L114.2 36.6 L117.8 37.8 L114.2 39 L113 42.6 L111.8 39 L108.2 37.8 L111.8 36.6 Z" fill="${latestColor}" fill-opacity="0.75"/>
      </g>` : ''}</g>
      <g>
        <path d="M 86 88 C 97 95 101 106 94 109 C 89 111 86 106 85 100 Z" fill="#18181c"/>
        <g clip-path="url(#v2m-arm-r)"><rect data-anim-rect="arm-r" class="v2-liquid-transition" x="80" y="${fillTopY}" width="26" height="${fillH}" fill="url(#v2m-grad)" fill-opacity="${isEmpty ? 0 : 0.46}"/></g>
        <path d="M 86 88 C 97 95 101 106 94 109 C 89 111 86 106 85 100 Z" fill="none" stroke="#e2e8f0" stroke-opacity="0.70" stroke-width="2.1" stroke-linejoin="round"/>
      </g>
      <g>
        <path d="M 48 87 C 46 98 46 113 48 124 C 49 129 58 129 60 123 C 62 119 74 119 76 123 C 78 129 87 129 88 124 C 90 113 90 98 88 87 Z" fill="#18181c"/>
        <g clip-path="url(#v2m-body)">
          <rect data-anim-rect="body" class="v2-liquid-transition" x="44" y="${fillTopY}" width="48" height="${fillH}" fill="url(#v2m-grad)" fill-opacity="${isEmpty ? 0 : 0.48}"/>
          <path d="M 52 96 Q 50 107 52 118" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        </g>
        <path d="M 48 87 C 46 98 46 113 48 124 C 49 129 58 129 60 123 C 62 119 74 119 76 123 C 78 129 87 129 88 124 C 90 113 90 98 88 87 Z" fill="url(#v2m-sheen)" stroke="#e2e8f0" stroke-opacity="0.70" stroke-width="2.1" stroke-linejoin="round"/>
        <path d="M 61 118 Q 68 121 75 118" stroke="#e2e8f0" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      </g>
      <g>
        <path d="M 50 88 C 38 94 35 104 42 107 C 47 109 52 103 55 98 Z" fill="#18181c"/>
        <g clip-path="url(#v2m-arm-l)"><rect data-anim-rect="arm-l" class="v2-liquid-transition" x="32" y="${fillTopY}" width="26" height="${fillH}" fill="url(#v2m-grad)" fill-opacity="${isEmpty ? 0 : 0.46}"/></g>
        <path d="M 50 88 C 38 94 35 104 42 107 C 47 109 52 103 55 98" fill="none" stroke="#e2e8f0" stroke-opacity="0.70" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <g>
        <ellipse cx="68" cy="56" rx="37" ry="34" fill="#18181c"/>
        <g clip-path="url(#v2m-head)">
          <rect data-anim-rect="head" class="v2-liquid-transition" x="30" y="${fillTopY}" width="76" height="${fillH}" fill="url(#v2m-grad)" fill-opacity="${isEmpty ? 0 : 0.50}"/>
          <g data-anim-slot="meniscus">${count === 1 || count === 2 ? `<line data-anim-line="mood-meniscus" x1="30" y1="${fillTopY}" x2="106" y2="${fillTopY}" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.4" stroke-dasharray="3 2"/>` : ''}</g>
          <path d="M 39 42 Q 46 28 60 25" stroke="#ffffff" stroke-opacity="0.24" stroke-width="3.4" stroke-linecap="round" fill="none"/>
        </g>
        <g data-anim-slot="face">${faceHtml}</g>
        <ellipse cx="68" cy="56" rx="37" ry="34" fill="url(#v2m-sheen)" stroke="#e2e8f0" stroke-opacity="0.72" stroke-width="2.3"/>
      </g>
    </g>
    <line x1="128" y1="34" x2="128" y2="114" stroke="var(--foreground)" stroke-opacity="0.14" stroke-width="1.2" stroke-linecap="round"/>
    <g data-anim-slot="ticks">${ticks.map(tk => {
      const act = sel !== null && tk.v === sel;
      return `<g class="cursor-pointer" data-action="qa-mood-level" data-level="${tk.v}">
        <rect x="122" y="${tk.y - 8}" width="54" height="17" fill="transparent"/>
        <line x1="124" y1="${tk.y}" x2="${act ? 138 : 136}" y2="${tk.y}" stroke="${act ? selCol : 'var(--muted-foreground)'}" stroke-width="${act ? 1.9 : 1.4}" stroke-linecap="round"/>
        <text x="141" y="${tk.y + 3.5}" fill="${act ? 'var(--foreground)' : 'var(--muted-foreground)'}" font-size="${act ? 10 : 9.5}" font-weight="${act ? 700 : 600}" font-variant-numeric="tabular-nums">${tk.v}</text>
      </g>`;
    }).join('')}</g>
  </svg>`;
}

// Small crisp face icons for the 5 Mood preset buttons
export function renderMoodMiniIcon(level, color = 'currentColor') {
  const l = Number(level);
  if (l === 1) return `<svg class="w-5 h-5" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" d="M8.5 16c1-1.5 2.2-2 3.5-2s2.5.5 3.5 2"/><circle cx="9" cy="10" r="1" fill="${color}"/><circle cx="15" cy="10" r="1" fill="${color}"/></svg>`;
  if (l === 2) return `<svg class="w-5 h-5" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" d="M8 10.5q1 1 2 0M14 10.5q1 1 2 0M9.5 15.5h5"/></svg>`;
  if (l === 3) return `<svg class="w-5 h-5" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1" fill="${color}"/><circle cx="15" cy="10" r="1" fill="${color}"/><path stroke-linecap="round" d="M9.5 15h5"/></svg>`;
  if (l === 4) return `<svg class="w-5 h-5" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1" fill="${color}"/><circle cx="15" cy="10" r="1" fill="${color}"/><path stroke-linecap="round" d="M8.5 14.5c1 1.5 2.2 2 3.5 2s2.5-.5 3.5-2"/></svg>`;
  return `<svg class="w-5 h-5" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" d="M8 10.5q1.2-1.5 2.4 0M13.6 10.5q1.2-1.5 2.4 0M8 14c1.2 2.2 2.5 3 4 3s2.8-.8 4-3"/></svg>`;
}
