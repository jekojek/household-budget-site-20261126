// Hearth Ledger — charts.
// One job: turn numbers into small inline SVG pictures (donut, bars).
// No library, no network: every arc and bar is computed here.

function polar(cx, cy, r, angleDeg) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function arcPath(cx, cy, r, startDeg, endDeg) {
  const [sx, sy] = polar(cx, cy, r, startDeg);
  const [ex, ey] = polar(cx, cy, r, endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;
}

// segments: [{ label, value, color }]. Returns an SVG donut with a
// hole in the middle for a centre label.
export function donut(segments, size = 220, thickness = 34) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const cx = size / 2, cy = size / 2, r = (size - thickness) / 2;
  let angle = 0;
  const slices = segments.map((seg) => {
    const sweep = (seg.value / total) * 360;
    // A hairline gap between slices so neighbours stay readable.
    const start = angle + 0.6, end = angle + Math.max(sweep - 1.2, 0.1);
    angle += sweep;
    if (seg.value <= 0) return '';
    return `<path d="${arcPath(cx, cy, r, start, end)}" fill="none" stroke="${seg.color}" stroke-width="${thickness}" />`;
  }).join('');
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category chart">${slices}</svg>`;
}

// Grouped bars: income vs spending per month. rows: [{ label, income, spent }]
export function trendBars(rows, width = 640, height = 220) {
  const max = Math.max(...rows.map((r) => Math.max(r.income, r.spent))) * 1.1;
  const padL = 44, padB = 26, padT = 8;
  const plotW = width - padL - 8, plotH = height - padT - padB;
  const slot = plotW / rows.length, barW = Math.min(22, slot / 3.4);
  const y = (v) => padT + plotH - (v / max) * plotH;
  const grid = [0.25, 0.5, 0.75, 1].map((f) => {
    const gy = padT + plotH * (1 - f);
    return `<line x1="${padL}" y1="${gy}" x2="${width - 8}" y2="${gy}" stroke="#e7e0d3" stroke-width="1" />
      <text x="${padL - 6}" y="${gy + 4}" text-anchor="end" font-size="10" fill="#78716c">$${Math.round((max * f) / 100) * 100}</text>`;
  }).join('');
  const bars = rows.map((r, i) => {
    const cx = padL + slot * i + slot / 2;
    return `<rect x="${(cx - barW - 3).toFixed(1)}" y="${y(r.income).toFixed(1)}" width="${barW}" height="${(padT + plotH - y(r.income)).toFixed(1)}" rx="3" fill="#14532d" />
      <rect x="${(cx + 3).toFixed(1)}" y="${y(r.spent).toFixed(1)}" width="${barW}" height="${(padT + plotH - y(r.spent)).toFixed(1)}" rx="3" fill="#d97706" />
      <text x="${cx}" y="${height - 8}" text-anchor="middle" font-size="11" fill="#57534e">${r.label}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Monthly income versus spending bar chart">
    ${grid}${bars}
    <line x1="${padL}" y1="${padT + plotH}" x2="${width - 8}" y2="${padT + plotH}" stroke="#d6d3d1" stroke-width="1" />
  </svg>`;
}

// A thin horizontal bar: value against a max, with a marker line at a
// second value (used for spent vs planned per category).
export function budgetBar(spent, planned, color) {
  const pct = planned > 0 ? Math.min((spent / planned) * 100, 100) : 0;
  const over = planned > 0 && spent > planned;
  return `<div class="bar" role="img" aria-label="${spent.toFixed(0)} of ${planned.toFixed(0)} dollars spent">
    <div class="bar-fill ${over ? 'over' : ''}" style="width:${pct.toFixed(1)}%;background:${color}"></div>
  </div>`;
}
