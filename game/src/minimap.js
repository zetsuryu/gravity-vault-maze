// The map that fills as you go: only cells the marble has rolled through
// (and their immediate neighbours) are inked in; the rest stays blank parchment.
// The exit gate is always marked so the way out is worth hunting for.

export function markExploredCells(explored, vault, path) {
  for (const index of path) {
    const x = index % vault.size, y = Math.floor(index / vault.size);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < vault.size && ny < vault.size) explored.add(ny * vault.size + nx);
    }
  }
  return explored;
}

export function exploredPercent(explored, vault) {
  return Math.round((explored.size / (vault.size * vault.size)) * 100);
}

export function drawFillingMinimap(ctx, vault, explored, marbleIndex, coreMask, x, y, box) {
  const cell = box / vault.size;
  ctx.save();
  ctx.fillStyle = '#fff6df';
  ctx.strokeStyle = '#173f3a'; ctx.lineWidth = 3;
  roundRect(ctx, x, y, box, box, 10); ctx.fill(); ctx.stroke();
  for (let i = 0; i < vault.size * vault.size; i++) {
    const cx = x + (i % vault.size) * cell, cy = y + Math.floor(i / vault.size) * cell;
    if (explored.has(i)) {
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(cx, cy, cell, cell);
    } else {
      ctx.fillStyle = 'rgba(23,63,58,0.10)';
      ctx.fillRect(cx + cell * 0.32, cy + cell * 0.32, cell * 0.36, cell * 0.36);
    }
  }
  ctx.strokeStyle = '#173f3a'; ctx.lineWidth = Math.max(1.4, cell * 0.16); ctx.lineCap = 'round';
  for (const i of explored) {
    const cx = x + (i % vault.size) * cell, cy = y + Math.floor(i / vault.size) * cell;
    const w = vault.walls[i];
    ctx.beginPath();
    if (w & 1) { ctx.moveTo(cx, cy); ctx.lineTo(cx + cell, cy); }
    if (w & 2) { ctx.moveTo(cx + cell, cy); ctx.lineTo(cx + cell, cy + cell); }
    if (w & 4) { ctx.moveTo(cx, cy + cell); ctx.lineTo(cx + cell, cy + cell); }
    if (w & 8) { ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + cell); }
    ctx.stroke();
  }
  vault.cores.forEach((core, n) => {
    if (coreMask & (1 << n)) return;
    const cx = x + (core % vault.size + 0.5) * cell, cy = y + (Math.floor(core / vault.size) + 0.5) * cell;
    ctx.fillStyle = '#e8862e';
    ctx.beginPath(); ctx.arc(cx, cy, cell * 0.30, 0, Math.PI * 2); ctx.fill();
  });
  const ex = x + (vault.exit % vault.size + 0.5) * cell;
  const ey = y + (Math.floor(vault.exit / vault.size) + 0.5) * cell;
  ctx.fillStyle = '#1d9e6c';
  ctx.beginPath(); ctx.arc(ex, ey, cell * 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = `900 ${Math.max(9, cell * 0.72)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', ex - cell * 0.9, ey + cell * 0.1);
  const mx = x + (marbleIndex % vault.size + 0.5) * cell;
  const my = y + (Math.floor(marbleIndex / vault.size) + 0.5) * cell;
  ctx.fillStyle = '#e33f4e'; ctx.strokeStyle = '#fff6df'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(mx, my, cell * 0.40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
