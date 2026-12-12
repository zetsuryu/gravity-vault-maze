// HUD: timed + counted run cards, the big gravity compass you click to tilt,
// star-core pips, exit-gate status, and every clickable button on the board.

import { roundRect } from './minimap.js';

export const INK = '#173f3a';
export const CREAM = '#fff6df';
export const CORAL = '#e33f4e';
export const GOLD = '#f2c14e';
export const TEAL = '#147d72';

export function formatRunTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawStatCard(ctx, x, y, w, label, value, accent = TEAL) {
  ctx.save();
  ctx.fillStyle = CREAM; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, 62, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = accent; roundRect(ctx, x, y, w, 10, 5); ctx.fill();
  ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(label, x + w / 2, y + 30);
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText(value, x + w / 2, y + 56);
  ctx.restore();
}

export function drawGravityCompass(ctx, cx, cy, radius, activeDirection, hintDirection, buttons) {
  ctx.save();
  ctx.fillStyle = '#0f5f57'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,223,0.35)'; ctx.lineWidth = 2;
  for (const r of [radius * 0.72, radius * 0.44]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  }
  const dirs = [
    { name: 'north', dx: 0, dy: -1, arrow: '▲' },
    { name: 'east', dx: 1, dy: 0, arrow: '▶' },
    { name: 'south', dx: 0, dy: 1, arrow: '▼' },
    { name: 'west', dx: -1, dy: 0, arrow: '◀' },
  ];
  for (const d of dirs) {
    const bx = cx + d.dx * radius * 0.74, by = cy + d.dy * radius * 0.74;
    const isHint = hintDirection === d.name;
    const isActive = activeDirection === d.name;
    ctx.fillStyle = isHint ? GOLD : CREAM;
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bx, by, radius * 0.27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = `900 ${radius * 0.34}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(d.arrow, bx, by + 1);
    buttons.push({ id: `tilt-${d.name}`, x: bx - radius * 0.27, y: by - radius * 0.27, w: radius * 0.54, h: radius * 0.54 });
  }
  // Gravity needle points the way the board last leaned (or the hint).
  const needle = dirs.find((d) => d.name === (hintDirection || activeDirection));
  if (needle) {
    ctx.strokeStyle = GOLD; ctx.fillStyle = GOLD; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + needle.dx * radius * 0.52, cy + needle.dy * radius * 0.52); ctx.stroke();
  }
  ctx.fillStyle = CORAL; ctx.strokeStyle = CREAM; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, radius * 0.20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = CREAM; ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('TILT THE VAULT', cx, cy + radius + 18);
  ctx.restore();
}

export function drawButton(ctx, buttons, id, x, y, w, h, label, options = {}) {
  ctx.save();
  ctx.fillStyle = options.fill || CREAM;
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 11); ctx.fill(); ctx.stroke();
  if (options.shadow !== false) {
    ctx.fillStyle = 'rgba(23,63,58,0.25)';
    roundRect(ctx, x + 3, y + 4, w, h, 11); ctx.fill();
    ctx.fillStyle = options.fill || CREAM;
    roundRect(ctx, x, y, w, h, 11); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = options.text || INK;
  ctx.font = `900 ${options.fontSize || 17}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  buttons.push({ id, x, y, w, h });
}

export function drawStarCorePips(ctx, x, y, total, held) {
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = INK; ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText('STAR-CORES', x, y);
  for (let i = 0; i < total; i++) {
    const cx = x + 118 + i * 38;
    drawStar(ctx, cx, y, 15, i < held ? GOLD : 'rgba(23,63,58,0.18)', INK);
  }
  ctx.restore();
}

export function drawStar(ctx, cx, cy, r, fill, stroke) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.4; ctx.stroke(); }
  ctx.restore();
}
