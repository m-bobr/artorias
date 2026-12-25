// Responsive SVG charts (Intra-day temperature & dual-metric analytics)
import { tr } from '../core/i18n.js';
import { esc } from '../core/clinical.js';

export function renderTempSvgChart(tempEntries) {
  if (tempEntries.length < 2) return '';
  const W = 380, H = 136, padL = 38, padR = 16, padT = 18, padB = 26;
  const tVals = tempEntries.map(e => Number(e.tempC));
  const minT = Math.min(36.0, Math.min(...tVals) - 0.3);
  const maxT = Math.max(38.5, Math.max(...tVals) + 0.3);
  const spanT = Math.max(1.5, maxT - minT);

  const timeToMin = t => {
    const [h, m] = (t || '12:00').split(':').map(Number);
    return h * 60 + m;
  };
  const mins = tempEntries.map(e => timeToMin(e.time));
  const minM = Math.min(...mins);
  const maxM = Math.max(...mins, minM + 60);

  const xOf = m => padL + ((m - minM) / Math.max(1, maxM - minM)) * (W - padL - padR);
  const yOf = t => padT + (1 - (t - minT) / spanT) * (H - padT - padB);

  const pts = tempEntries.map(e => ({ x: xOf(timeToMin(e.time)), y: yOf(e.tempC), e }));
  const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const feverY = yOf(37.3);

  return `
    <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
      <div class="flex items-center justify-between gap-2 mb-1 text-xs">
        <span class="font-semibold">${tr('tempChartTitle')}</span>
        <span class="text-[var(--muted-foreground)] flex items-center gap-1"><span class="inline-block w-2.5 h-2.5 rounded-full" style="background:#ef4444"></span>${tr('medMarkerLegend')}</span>
      </div>
      <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto overflow-visible">
        <!-- Fever threshold 37.3 -->
        <line x1="${padL}" y1="${feverY}" x2="${W - padR}" y2="${feverY}" stroke="#eab308" stroke-dasharray="4 3" stroke-width="1" opacity="0.7" />
        <text x="2" y="${feverY + 4}" fill="currentColor" opacity="0.65" font-size="12">37.3</text>
        <text x="2" y="${padT + 4}" fill="currentColor" opacity="0.55" font-size="12">${maxT.toFixed(1)}</text>
        <text x="2" y="${H - padB}" fill="currentColor" opacity="0.55" font-size="12">${minT.toFixed(1)}</text>
        <!-- Curve -->
        <path d="${pathD}" fill="none" stroke="#eab308" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        ${pts.map(p => `
          <circle cx="${p.x}" cy="${p.y}" r="${p.e.medTaken ? 6 : 4.5}" fill="${p.e.medTaken ? '#ef4444' : '#d97706'}" stroke="var(--card)" stroke-width="2" />
          <text x="${p.x}" y="${p.y - 9}" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">${Number(p.e.tempC).toFixed(1)}</text>
          <text x="${p.x}" y="${H - 6}" text-anchor="middle" fill="currentColor" opacity="0.65" font-size="12">${esc(p.e.time)}</text>
        `).join('')}
      </svg>
    </div>
  `;
}

export function renderDualMetricChart(seriesA, seriesB, metaA, metaB) {
  const W = 560, H = 200, padL = 44, padR = 44, padT = 20, padB = 30;
  const valsA = seriesA.map(d => d.val).filter(v => v !== null);
  const valsB = seriesB.map(d => d.val).filter(v => v !== null);
  const minA = valsA.length ? (metaA.id === 'temp' ? 35.5 : metaA.id === 'bpSys' ? 90 : metaA.id === 'spo2' ? 85 : metaA.id === 'bristol' ? 1 : metaA.id === 'weight' ? Math.floor(Math.min(...valsA) - 1) : Math.min(0, ...valsA)) : 0;
  const maxA = valsA.length ? (metaA.id === 'spo2' ? Math.max(100, ...valsA) : metaA.id === 'bristol' ? 7 : metaA.id === 'weight' ? Math.ceil(Math.max(...valsA) + 1) : Math.max(minA + 1, ...valsA)) : 100;
  const minB = valsB.length ? (metaB.id === 'temp' ? 35.5 : metaB.id === 'bpSys' ? 90 : metaB.id === 'spo2' ? 85 : metaB.id === 'bristol' ? 1 : metaB.id === 'weight' ? Math.floor(Math.min(...valsB) - 1) : Math.min(0, ...valsB)) : 0;
  const maxB = valsB.length ? (metaB.id === 'spo2' ? Math.max(100, ...valsB) : metaB.id === 'bristol' ? 7 : metaB.id === 'weight' ? Math.ceil(Math.max(...valsB) + 1) : Math.max(minB + 1, ...valsB)) : 100;

  const xOf = i => padL + (i / Math.max(1, seriesA.length - 1)) * (W - padL - padR);
  const yA = v => padT + (1 - (v - minA) / Math.max(1, maxA - minA)) * (H - padT - padB);
  const yB = v => padT + (1 - (v - minB) / Math.max(1, maxB - minB)) * (H - padT - padB);

  const buildPath = (ser, yFn) => {
    let d = '', started = false;
    ser.forEach((pt, i) => {
      if (pt.val === null) { started = false; return; }
      d += `${started ? 'L' : 'M'}${xOf(i).toFixed(1)},${yFn(pt.val).toFixed(1)} `;
      started = true;
    });
    return d;
  };

  const stepX = Math.max(1, Math.ceil(seriesA.length / 6));

  return `
    <div class="w-full overflow-x-auto">
      <svg viewBox="0 0 ${W} ${H}" class="w-full min-w-[320px] h-auto">
        <!-- Horizontal guides -->
        ${[0, 0.5, 1].map(f => {
          const y = padT + f * (H - padT - padB);
          return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border)" stroke-width="1" />`;
        }).join('')}

        <!-- Left axis (Metric A) -->
        <text x="4" y="${padT + 4}" fill="${metaA.color}" font-size="12" font-weight="600">${metaA.id === 'temp' ? maxA.toFixed(1) : Math.round(maxA)}</text>
        <text x="4" y="${H - padB}" fill="${metaA.color}" font-size="12">${metaA.id === 'temp' ? minA.toFixed(1) : Math.round(minA)}</text>

        <!-- Right axis (Metric B) -->
        <text x="${W - 4}" y="${padT + 4}" text-anchor="end" fill="${metaB.color}" font-size="12" font-weight="600">${metaB.id === 'temp' ? maxB.toFixed(1) : Math.round(maxB)}</text>
        <text x="${W - 4}" y="${H - padB}" text-anchor="end" fill="${metaB.color}" font-size="12">${metaB.id === 'temp' ? minB.toFixed(1) : Math.round(minB)}</text>

        <!-- Series A line -->
        <path d="${buildPath(seriesA, yA)}" fill="none" stroke="${metaA.color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        ${seriesA.map((pt, i) => pt.val !== null ? `<circle cx="${xOf(i)}" cy="${yA(pt.val)}" r="3.5" fill="${metaA.color}"><title>${pt.date}: ${pt.val} ${metaA.unit}</title></circle>` : '').join('')}

        <!-- Series B line -->
        <path d="${buildPath(seriesB, yB)}" fill="none" stroke="${metaB.color}" stroke-width="2.5" stroke-dasharray="6 3" stroke-linecap="round" stroke-linejoin="round" />
        ${seriesB.map((pt, i) => pt.val !== null ? `<circle cx="${xOf(i)}" cy="${yB(pt.val)}" r="3.5" fill="${metaB.color}"><title>${pt.date}: ${pt.val} ${metaB.unit}</title></circle>` : '').join('')}

        <!-- X Labels -->
        ${seriesA.map((pt, i) => (i % stepX === 0 || i === seriesA.length - 1) ? `<text x="${xOf(i)}" y="${H - 6}" text-anchor="middle" fill="currentColor" opacity="0.6" font-size="12">${pt.label}</text>` : '').join('')}
      </svg>
    </div>
  `;
}
