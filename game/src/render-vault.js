// Rendering the vault board: thick teal walls on warm parchment, the coral
// marble with its slide trail, gold star-cores, purple gravity wells, the
// locked/open exit gate, plus title, objective, overlays and win screen.
// Everything is drawn big and high-contrast so one screenshot tells the game.

import { drawFillingMinimap, exploredPercent, roundRect } from './minimap.js';
import { drawStatCard, drawGravityCompass, drawButton, drawStarCorePips, drawStar, formatRunTime, INK, CREAM, CORAL, GOLD, TEAL } from './hud.js';

export const BOARD = { x: 16, y: 16, size: 448 };
export const VIEW = { w: 1280, h: 480 };

export function cellCenter(vault, index) {
  const cell = BOARD.size / vault.size;
  return {
    x: BOARD.x + (index % vault.size + 0.5) * cell,
    y: BOARD.y + (Math.floor(index / vault.size) + 0.5) * cell,
    cell,
  };
}

function drawBackground(ctx, tickMs) {
  const grad = ctx.createLinearGradient(0, 0, VIEW.w, VIEW.h);
  grad.addColorStop(0, '#f9e7bd');
  grad.addColorStop(0.55, '#f3d894');
  grad.addColorStop(1, '#eec27a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = 'rgba(20,125,114,0.10)';
  for (let x = 24; x < VIEW.w; x += 48) for (let y = 24; y < VIEW.h; y += 48) {
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  }
  void tickMs;
}

function drawVaultBoard(ctx, state) {
  const { vault } = state;
  const cell = BOARD.size / vault.size;
  ctx.save();
  // The board physically leans toward the last tilt.
  const lean = state.animation.boardLeanRadians();
  ctx.translate(BOARD.x + BOARD.size / 2, BOARD.y + BOARD.size / 2);
  ctx.transform(1, lean.y, lean.x, 1, 0, 0);
  ctx.translate(-(BOARD.x + BOARD.size / 2), -(BOARD.y + BOARD.size / 2));
  ctx.fillStyle = 'rgba(23,63,58,0.30)';
  roundRect(ctx, BOARD.x + 7, BOARD.y + 9, BOARD.size, BOARD.size, 18); ctx.fill();
  ctx.fillStyle = '#fff9e8'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  roundRect(ctx, BOARD.x, BOARD.y, BOARD.size, BOARD.size, 18); ctx.fill(); ctx.stroke();
  ctx.save();
  roundRect(ctx, BOARD.x, BOARD.y, BOARD.size, BOARD.size, 18); ctx.clip();
  for (let i = 0; i < vault.size * vault.size; i++) {
    const x = BOARD.x + (i % vault.size) * cell, y = BOARD.y + Math.floor(i / vault.size) * cell;
    const checker = (i % vault.size + Math.floor(i / vault.size)) % 2 === 0;
    ctx.fillStyle = state.explored.has(i) ? (checker ? '#ffe9a8' : '#ffdf8e') : (checker ? '#fff9e8' : '#fdf0cd');
    ctx.fillRect(x, y, cell, cell);
  }
  // Explored slide trail: the route the marble has actually rolled.
  if (state.routePoints.length > 1) {
    ctx.strokeStyle = 'rgba(227,63,78,0.55)'; ctx.lineWidth = cell * 0.30;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    let penDown = false;
    for (const p of state.routePoints) {
      if (!p) { penDown = false; continue; } // well teleport breaks the trail
      if (!penDown) { ctx.moveTo(p.x, p.y); penDown = true; } else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
  drawStartPad(ctx, vault);
  drawExitGate(ctx, state);
  drawGravityWells(ctx, state);
  drawStarCores(ctx, state);
  drawMazeWalls(ctx, vault);
  drawHintArrowOnBoard(ctx, state);
  drawMarbleWithTrail(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 5;
  roundRect(ctx, BOARD.x, BOARD.y, BOARD.size, BOARD.size, 18); ctx.stroke();
  ctx.restore();
}

function drawMazeWalls(ctx, vault) {
  const cell = BOARD.size / vault.size;
  ctx.strokeStyle = '#0f5f57';
  ctx.lineWidth = Math.max(7, cell * 0.27);
  ctx.lineCap = 'round';
  for (let i = 0; i < vault.size * vault.size; i++) {
    const x = BOARD.x + (i % vault.size) * cell, y = BOARD.y + Math.floor(i / vault.size) * cell;
    const w = vault.walls[i];
    ctx.beginPath();
    if (w & 1) { ctx.moveTo(x, y); ctx.lineTo(x + cell, y); }
    if (w & 2) { ctx.moveTo(x + cell, y); ctx.lineTo(x + cell, y + cell); }
    if (w & 4) { ctx.moveTo(x, y + cell); ctx.lineTo(x + cell, y + cell); }
    if (w & 8) { ctx.moveTo(x, y); ctx.lineTo(x, y + cell); }
    ctx.stroke();
  }
}

function drawStartPad(ctx, vault) {
  const p = cellCenter(vault, vault.start);
  ctx.fillStyle = TEAL; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.cell * 0.40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = CREAM; ctx.font = `900 ${Math.max(9, p.cell * 0.26)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('START', p.x + p.cell * 0.10, p.y - p.cell * 0.08);
}

function drawExitGate(ctx, state) {
  const { vault } = state;
  const p = cellCenter(vault, vault.exit);
  const open = state.coreMask === (1 << vault.cores.length) - 1;
  const pulse = 1 + Math.sin(state.tickMs / 260) * 0.06;
  ctx.save();
  ctx.fillStyle = open ? '#1d9e6c' : '#8a8f98';
  ctx.strokeStyle = INK; ctx.lineWidth = 4;
  roundRect(ctx, p.x - p.cell * 0.46, p.y - p.cell * 0.46, p.cell * 0.92, p.cell * 0.92, 8);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (open) {
    ctx.font = `900 ${Math.max(10, p.cell * 0.34 * pulse)}px system-ui, sans-serif`;
    ctx.fillText('EXIT', p.x, p.y - p.cell * 0.14);
    ctx.font = `900 ${Math.max(9, p.cell * 0.28)}px system-ui, sans-serif`;
    ctx.fillText('OPEN →', p.x, p.y + p.cell * 0.24);
  } else {
    // Drawn padlock (no emoji): shackle arc + body + keyhole.
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(3, p.cell * 0.10);
    ctx.beginPath(); ctx.arc(p.x, p.y - p.cell * 0.16, p.cell * 0.17, Math.PI, 0); ctx.stroke();
    ctx.fillRect(p.x - p.cell * 0.24, p.y - p.cell * 0.16, p.cell * 0.48, p.cell * 0.36);
    ctx.fillStyle = '#5c6068';
    ctx.beginPath(); ctx.arc(p.x, p.y + p.cell * 0.02, p.cell * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(10, p.cell * 0.30)}px system-ui, sans-serif`;
    ctx.fillText('EXIT', p.x, p.y + p.cell * 0.34);
  }
  ctx.restore();
}

function drawGravityWells(ctx, state) {
  for (const well of state.vault.wells) {
    const p = cellCenter(state.vault, well);
    ctx.save();
    for (let ring = 3; ring >= 1; ring--) {
      ctx.fillStyle = ring % 2 ? '#5b2a86' : '#8b4fc4';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.cell * 0.16 * ring, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#1c0f2e';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.cell * 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.cell * 0.36, state.tickMs / 700, state.tickMs / 700 + 4.2);
    ctx.stroke();
    ctx.fillStyle = '#5b2a86'; ctx.font = `900 ${Math.max(9, p.cell * 0.27)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const labelY = p.y > BOARD.y + BOARD.size - p.cell ? p.y - p.cell * 0.58 : p.y + p.cell * 0.60;
    ctx.fillText('WELL', p.x, labelY);
    ctx.restore();
  }
}

function drawStarCores(ctx, state) {
  state.vault.cores.forEach((core, n) => {
    if (state.coreMask & (1 << n)) return;
    const p = cellCenter(state.vault, core);
    const bob = Math.sin(state.tickMs / 320 + n * 2) * 2.5;
    ctx.fillStyle = 'rgba(242,193,78,0.45)';
    ctx.beginPath(); ctx.arc(p.x, p.y + bob, p.cell * 0.44, 0, Math.PI * 2); ctx.fill();
    drawStar(ctx, p.x, p.y + bob, p.cell * 0.38, GOLD, '#9a6206');
  });
}

function drawHintArrowOnBoard(ctx, state) {
  if (!state.hintDirection || state.tickMs > state.hintUntilMs) return;
  const dirs = { north: [0, -1, '▲'], east: [1, 0, '▶'], south: [0, 1, '▼'], west: [-1, 0, '◀'] };
  const [dx, dy, arrow] = dirs[state.hintDirection];
  const p = cellCenter(state.vault, state.marbleIndex);
  ctx.save();
  ctx.fillStyle = GOLD; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  const ax = p.x + dx * p.cell * 1.05, ay = p.y + dy * p.cell * 1.05;
  ctx.beginPath(); ctx.arc(ax, ay, p.cell * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.font = `900 ${p.cell * 0.55}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(arrow, ax, ay + 1);
  ctx.restore();
}

function drawMarbleWithTrail(ctx, state) {
  const cell = BOARD.size / state.vault.size;
  for (const t of state.animation.trail) {
    ctx.fillStyle = `rgba(227,63,78,${0.35 * (1 - t.age / 900)})`;
    ctx.beginPath(); ctx.arc(t.x, t.y, cell * 0.20, 0, Math.PI * 2); ctx.fill();
  }
  const pos = state.animation.marblePixelPosition(cellCenter(state.vault, state.marbleIndex));
  const r = cell * 0.36;
  const squash = state.animation.squash;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(1 + squash * 0.18, 1 - squash * 0.18);
  const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.15, 0, 0, r);
  grad.addColorStop(0, '#ffb3ab'); grad.addColorStop(0.45, CORAL); grad.addColorStop(1, '#9e1b2c');
  ctx.fillStyle = grad; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(-r * 0.34, -r * 0.40, r * 0.20, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = 1 - p.age / 750;
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSidePanel(ctx, state, buttons) {
  const x = 484;
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK;
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText('GRAVITY VAULT', x, 58);
  ctx.fillStyle = '#0f5f57';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('Tilt the labyrinth — the marble slides till it hits a wall.', x, 88);
  ctx.restore();

  const cards = [
    ['⏱ TIME', formatRunTime(state.elapsedSeconds), CORAL],
    ['TILTS', String(state.tilts), TEAL],
    ['PAR (SOLVER)', String(state.vault.par), '#5b2a86'],
    ['MAP FILLED', `${exploredPercent(state.explored, state.vault)}%`, '#e8862e'],
  ];
  cards.forEach(([label, value, accent], i) => {
    drawStatCard(ctx, x + i * 196, 102, 184, label, value, accent);
  });

  drawGravityCompass(ctx, x + 104, 268, 82, state.lastTilt, state.tickMs <= state.hintUntilMs ? state.hintDirection : null, buttons);

  ctx.save();
  ctx.fillStyle = INK; ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('MAP FILLS AS YOU GO', x + 330, 186);
  ctx.restore();
  drawFillingMinimap(ctx, state.vault, state.explored, state.marbleIndex, state.coreMask, x + 248, 196, 164);

  // Objective / exit status card.
  const held = state.vault.cores.filter((_, n) => state.coreMask & (1 << n)).length;
  const open = held === state.vault.cores.length;
  ctx.save();
  ctx.fillStyle = open ? '#d8f5e3' : CREAM; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  roundRect(ctx, x + 432, 196, 348, 164, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.textAlign = 'left';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText(state.vault.name.toUpperCase(), x + 452, 228);
  drawStarCorePips(ctx, x + 452, 256, state.vault.cores.length, held);
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillStyle = open ? '#117a4c' : '#8a5a06';
  ctx.fillText(open ? 'EXIT GATE OPEN — roll out! →' : `EXIT LOCKED — need ${state.vault.cores.length - held} more core${state.vault.cores.length - held === 1 ? '' : 's'}`, x + 452, 292);
  ctx.fillStyle = INK; ctx.font = '700 16.5px system-ui, sans-serif';
  wrapText(ctx, state.message, x + 452, 320, 312, 21, 2);
  ctx.restore();

  const labels = [
    ['undo', '↩ UNDO'], ['hint', '★ HINT'], ['pause', state.paused ? '▶ RESUME' : '❚❚ PAUSE'],
    ['help', '? HELP'], ['sound', state.audio.muted ? 'SOUND OFF' : 'SOUND ON'], ['restart', '⟳ RESTART'],
  ];
  labels.forEach(([id, label], i) => {
    drawButton(ctx, buttons, id, x + i * 131, 392, 122, 40, label, { fontSize: 16 });
  });
  const vaultTabs = [['vault-0', 'VAULT I'], ['vault-1', 'VAULT II'], ['vault-2', 'VAULT III'], ['daily', 'DAILY SEED']];
  vaultTabs.forEach(([id, label], i) => {
    const active = id === `vault-${state.vaultIndex}` && !state.dailyMode;
    drawButton(ctx, buttons, id, x + i * 131, 440, 122, 32, label, {
      fontSize: 14.5, fill: active ? GOLD : 'rgba(255,246,223,0.75)',
    });
  });
  ctx.save();
  ctx.fillStyle = INK; ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`seed ${state.seedLabel}`, x + 532, 461);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text).split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++; line = word;
      if (lines >= maxLines) return;
    } else line = trial;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

function drawOverlayPanel(ctx, title, lines) {
  ctx.save();
  ctx.fillStyle = 'rgba(15,45,41,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = CREAM; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  roundRect(ctx, 240, 52, 800, 376, 22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText(title, 640, 116);
  ctx.font = '700 20px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 640, 162 + i * 34));
  ctx.restore();
}

function drawWinOverlay(ctx, state, buttons) {
  const r = state.lastResult;
  const stars = r.tilts <= r.par ? '★★★' : r.tilts <= Math.ceil(r.par * 1.5) ? '★★☆' : '★☆☆';
  drawOverlayPanel(ctx, state.allVaultsDone ? '🏆 ALL VAULTS CRACKED!' : '🎉 VAULT CRACKED!', [
    `${r.vaultName} — solved by tilting, not walking.`,
    '',
    `⏱ Time ${formatRunTime(r.seconds)}      Tilts ${r.tilts}      Solver par ${r.par}`,
    `Star-cores ${r.cores}/${r.cores}      Map filled ${r.mapPercent}%      Hints ${r.hints}`,
    `Rating  ${stars}${r.tilts <= r.par ? '   — at or under par!' : ''}`,
    state.allVaultsDone
      ? `Total: ${formatRunTime(state.totalSeconds)} · ${state.totalTilts} tilts across 3 vaults`
      : 'The next vault is bigger, with more wells.',
  ]);
  drawButton(ctx, buttons, state.allVaultsDone ? 'vault-0' : 'next-vault', 470, 386, 340, 52,
    state.allVaultsDone ? '▶ PLAY AGAIN' : '▶ NEXT VAULT', { fill: GOLD, fontSize: 23 });
}

export function drawGameScene(ctx, state) {
  const buttons = [];
  drawBackground(ctx, state.tickMs);
  drawVaultBoard(ctx, state);
  drawSidePanel(ctx, state, buttons);
  if (state.screen === 'help') {
    drawOverlayPanel(ctx, 'HOW TO TILT', [
      'WASD / arrow keys / click the compass / swipe: tilt the whole vault.',
      'The marble slides until a wall stops it — plan the stop, not the step.',
      '★ Collect every star-core to unlock the EXIT gate (top-right).',
      '◉ Gravity wells swallow the marble back to START (cores are kept).',
      'U undo · H solver hint · P pause · M mute · R restart.',
      'Par is proven by a BFS solver over the slide graph. Beat it!',
      'The parchment map fills in as you roll. Timer starts on first tilt.',
    ]);
    drawButton(ctx, buttons, 'close-help', 520, 386, 240, 48, '▶ BACK TO THE VAULT', { fill: GOLD, fontSize: 19 });
  } else if (state.paused && state.screen === 'play') {
    drawOverlayPanel(ctx, '❚❚ PAUSED', ['The vault holds its breath.', '', 'Press P or RESUME to keep tilting.']);
    drawButton(ctx, buttons, 'pause', 520, 330, 240, 52, '▶ RESUME', { fill: GOLD, fontSize: 22 });
  } else if (state.screen === 'won') {
    drawWinOverlay(ctx, state, buttons);
  }
  return buttons;
}
