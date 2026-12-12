// GRAVITY VAULT — Tilt the Labyrinth.
// You never walk this maze: you tilt the whole vault and the marble slides
// until a wall stops it. Gather the star-cores, dodge the gravity wells,
// unlock the exit gate, and beat the solver-proven par in tilts and time.

import { VAULT_PLANS, generateVaultMaze } from './maze-generator.js';
import { slideMarbleUntilWall, nextHintTilt, directionByName } from './slide-solver.js';
import { MarbleSlideAnimation, spawnCoreSparkles, updateParticles } from './tilt-physics.js';
import { markExploredCells, exploredPercent } from './minimap.js';
import { drawGameScene, cellCenter, VIEW } from './render-vault.js';
import { VaultAudio } from './audio.js';
import { dailySeedText, hashSeedText } from './seeded-random.js';

const canvas = document.getElementById('vault-canvas');
const ctx = canvas.getContext('2d');

const state = {
  screen: 'play', paused: false, tickMs: 0,
  vaultIndex: 0, vault: null, dailyMode: false, seedLabel: '',
  marbleIndex: 0, coreMask: 0, tilts: 0, hints: 0,
  elapsedSeconds: 0, timerRunning: false, frozenClock: false,
  explored: new Set(), routePoints: [], undoStack: [],
  lastTilt: null, hintDirection: null, hintUntilMs: 0,
  message: '', particles: [], animation: new MarbleSlideAnimation(),
  audio: new VaultAudio(), lastResult: null,
  totalSeconds: 0, totalTilts: 0, allVaultsDone: false,
  buttons: [],
};

function loadVault(index, seedOverride = null, seedLabel = null) {
  state.vaultIndex = index;
  state.vault = generateVaultMaze(VAULT_PLANS[index], seedOverride);
  state.seedLabel = seedLabel ?? String(state.vault.seed);
  state.marbleIndex = state.vault.start;
  state.coreMask = 0;
  state.tilts = 0; state.hints = 0;
  state.elapsedSeconds = 0; state.timerRunning = false;
  state.explored = markExploredCells(new Set(), state.vault, [state.vault.start]);
  state.routePoints = [cellCenter(state.vault, state.vault.start)];
  state.undoStack = [];
  state.lastTilt = null; state.hintDirection = null; state.hintUntilMs = 0;
  state.paused = false; state.screen = 'play'; state.allVaultsDone = false;
  state.animation = new MarbleSlideAnimation();
  state.particles = [];
  state.message = `Tilt with WASD, arrows, the compass or a swipe. Solver par: ${state.vault.par} tilts.`;
}

function snapshotForUndo() {
  state.undoStack.push({
    marbleIndex: state.marbleIndex, coreMask: state.coreMask,
    tilts: state.tilts, routeLength: state.routePoints.length,
  });
  if (state.undoStack.length > 80) state.undoStack.shift();
}

function applySlideResult(slide, direction) {
  const beforeMask = state.coreMask;
  state.marbleIndex = slide.endIndex;
  state.coreMask = slide.coreMask;
  markExploredCells(state.explored, state.vault, slide.path);
  for (const index of slide.path.slice(1)) state.routePoints.push(cellCenter(state.vault, index));
  const gained = state.vault.cores.filter((_, n) => (slide.coreMask & (1 << n)) && !(beforeMask & (1 << n))).length;
  if (gained) {
    const held = state.vault.cores.filter((_, n) => state.coreMask & (1 << n)).length;
    state.audio.playCoreChime(held - 1);
    const p = cellCenter(state.vault, slide.path[slide.path.length - 1]);
    spawnCoreSparkles(state.particles, p.x, p.y);
    state.message = held === state.vault.cores.length
      ? 'All star-cores held — the EXIT gate is OPEN!'
      : `Star-core captured! ${held}/${state.vault.cores.length} held.`;
    if (held === state.vault.cores.length) state.audio.playGateUnlock();
  }
  if (slide.outcome === 'well') {
    state.audio.playWellGulp();
    state.routePoints.push(null, cellCenter(state.vault, state.vault.start));
    state.message = 'Gravity well! The marble drops back to START — cores kept.';
  } else if (slide.outcome === 'exit') {
    finishVault();
  } else {
    state.audio.playWallThock();
    if (!gained) state.message = `Tilted ${direction.name}. ${state.tilts} tilts vs par ${state.vault.par}.`;
  }
}

function tiltVault(directionName, instant = false) {
  if (state.screen !== 'play' || state.paused || state.animation.active) return false;
  const direction = directionByName(directionName);
  const slide = slideMarbleUntilWall(state.vault, state.marbleIndex, direction, state.coreMask);
  if (!slide.moved) {
    state.message = `A wall blocks that tilt — the marble cannot roll ${directionName} from here.`;
    state.audio.playWallThock();
    return false;
  }
  snapshotForUndo();
  state.tilts += 1;
  state.lastTilt = directionName;
  state.hintDirection = null;
  if (!state.timerRunning) state.timerRunning = true;
  state.audio.playTiltWhoosh();
  const points = slide.path.map((index) => cellCenter(state.vault, index));
  if (slide.outcome === 'well') points.push(cellCenter(state.vault, state.vault.start));
  if (instant) {
    applySlideResult(slide, direction);
  } else {
    state.animation.startSlide(points, direction, () => applySlideResult(slide, direction));
  }
  return true;
}

function finishVault() {
  state.timerRunning = false;
  state.audio.playVaultFanfare();
  const held = state.vault.cores.length;
  state.lastResult = {
    vaultName: state.vault.name, seconds: state.elapsedSeconds,
    tilts: state.tilts, par: state.vault.par, cores: held,
    mapPercent: exploredPercent(state.explored, state.vault), hints: state.hints,
  };
  state.totalSeconds += state.elapsedSeconds;
  state.totalTilts += state.tilts;
  state.allVaultsDone = state.vaultIndex === VAULT_PLANS.length - 1 && !state.dailyMode;
  state.screen = 'won';
  const p = cellCenter(state.vault, state.vault.exit);
  spawnCoreSparkles(state.particles, p.x, p.y, '#1d9e6c');
  spawnCoreSparkles(state.particles, p.x, p.y, '#f2c14e');
}

function undoLastTilt() {
  const snap = state.undoStack.pop();
  if (!snap || state.animation.active) return;
  state.marbleIndex = snap.marbleIndex;
  state.coreMask = snap.coreMask;
  state.tilts = snap.tilts;
  state.routePoints.length = snap.routeLength;
  if (state.screen === 'won') state.screen = 'play';
  state.message = 'Undone. The vault leans back.';
  state.audio.playUndoClick();
}

function showSolverHint() {
  const hint = nextHintTilt(state.vault, state.marbleIndex, state.coreMask);
  if (!hint) { state.message = 'No route from here — undo a tilt.'; return; }
  state.hints += 1;
  state.hintDirection = hint;
  state.hintUntilMs = state.tickMs + 4000;
  state.message = `Solver hint: tilt ${hint.toUpperCase()} next (BFS over the slide graph).`;
  state.audio.playUndoClick();
}

function handleButton(id) {
  if (id.startsWith('tilt-')) return tiltVault(id.slice(5));
  if (id.startsWith('vault-')) {
    state.dailyMode = false;
    if (id === 'vault-0') { state.totalSeconds = 0; state.totalTilts = 0; }
    return loadVault(Number(id.slice(6)));
  }
  switch (id) {
    case 'undo': return undoLastTilt();
    case 'hint': return showSolverHint();
    case 'pause': state.paused = !state.paused; return;
    case 'help': state.screen = 'help'; return;
    case 'close-help': state.screen = 'play'; return;
    case 'sound': state.audio.muted = !state.audio.muted; return;
    case 'restart': return loadVault(state.vaultIndex, state.dailyMode ? hashSeedText(state.seedLabel) : null, state.seedLabel);
    case 'next-vault': return loadVault(Math.min(VAULT_PLANS.length - 1, state.vaultIndex + 1));
    case 'daily': {
      state.dailyMode = true;
      const label = dailySeedText();
      return loadVault(state.vaultIndex, hashSeedText(label), label);
    }
  }
}

const KEY_TILTS = {
  ArrowUp: 'north', KeyW: 'north', ArrowRight: 'east', KeyD: 'east',
  ArrowDown: 'south', KeyS: 'south', ArrowLeft: 'west', KeyA: 'west',
};
window.addEventListener('keydown', (event) => {
  if (KEY_TILTS[event.code]) { event.preventDefault(); tiltVault(KEY_TILTS[event.code]); }
  else if (event.code === 'KeyU' || event.code === 'Backspace') undoLastTilt();
  else if (event.code === 'KeyH') showSolverHint();
  else if (event.code === 'KeyP' || event.code === 'Escape') {
    if (state.screen === 'help') state.screen = 'play'; else state.paused = !state.paused;
  }
  else if (event.code === 'KeyM') state.audio.muted = !state.audio.muted;
  else if (event.code === 'KeyR') handleButton('restart');
  else if (event.code === 'Enter' && state.screen === 'won') handleButton(state.allVaultsDone ? 'vault-0' : 'next-vault');
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * VIEW.w / rect.width,
    y: (event.clientY - rect.top) * VIEW.h / rect.height,
  };
}
let dragStart = null;
canvas.addEventListener('pointerdown', (event) => { dragStart = canvasPoint(event); });
canvas.addEventListener('pointerup', (event) => {
  const point = canvasPoint(event);
  if (dragStart) {
    const dx = point.x - dragStart.x, dy = point.y - dragStart.y;
    if (Math.hypot(dx, dy) > 42) { // swipe = tilt the whole vault
      tiltVault(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north'));
      dragStart = null;
      return;
    }
  }
  dragStart = null;
  const button = [...state.buttons].reverse().find(
    (b) => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h,
  );
  if (button) handleButton(button.id);
});

// Deterministic screenshot staging: ?scene=cover|vault2|win|help replays real
// solver tilts through the same tiltVault() a player uses, then freezes time.
function stageScreenshotScene(scene) {
  state.frozenClock = true;
  const playUntilCores = (targetCores, minTilts) => {
    for (const move of state.vault.solutionMoves) {
      const held = state.vault.cores.filter((_, n) => state.coreMask & (1 << n)).length;
      if (held >= targetCores && state.tilts >= minTilts) break;
      if (state.screen !== 'play') break;
      // Never stage past the last core: the cover must show a locked exit.
      const peek = slideMarbleUntilWall(state.vault, state.marbleIndex, directionByName(move), state.coreMask);
      const peekHeld = state.vault.cores.filter((_, n) => peek.coreMask & (1 << n)).length;
      if (peekHeld >= state.vault.cores.length && held >= 1) break;
      tiltVault(move, true);
    }
  };
  if (scene === 'cover') {
    loadVault(0);
    playUntilCores(1, 5);
    state.elapsedSeconds = 42;
    showSolverHint(); state.hints = 1;
    const heldNow = state.vault.cores.filter((_, n) => state.coreMask & (1 << n)).length;
    state.message = heldNow >= 1
      ? 'One star-core held, exit still locked — solver hint lit in gold!'
      : 'Roll over both star-cores to unlock the exit — solver hint lit in gold!';
  } else if (scene === 'vault2') {
    loadVault(1);
    playUntilCores(2, 7);
    state.elapsedSeconds = 96;
    showSolverHint(); state.hints = 2;
    state.message = 'Vault II: two wells guard the lanes. Solver hint lit on the compass.';
  } else if (scene === 'win') {
    loadVault(1);
    for (const move of state.vault.solutionMoves) tiltVault(move, true);
    state.elapsedSeconds = 118;
    if (state.lastResult) state.lastResult.seconds = 118;
    state.totalSeconds = 118; state.totalTilts = state.tilts;
  } else if (scene === 'help') {
    loadVault(2);
    const moves = state.vault.solutionMoves;
    for (const move of moves.slice(0, 4)) tiltVault(move, true);
    state.elapsedSeconds = 57;
    state.screen = 'help';
  }
  state.animation = new MarbleSlideAnimation();
}

let lastFrameMs = performance.now();
function frame(nowMs) {
  const dtMs = Math.min(80, nowMs - lastFrameMs);
  lastFrameMs = nowMs;
  if (!state.paused) {
    state.tickMs += dtMs;
    state.animation.update(dtMs);
    state.particles = updateParticles(state.particles, dtMs);
    if (state.timerRunning && !state.frozenClock && state.screen === 'play') {
      state.elapsedSeconds += dtMs / 1000;
    }
  }
  state.buttons = drawGameScene(ctx, state);
  requestAnimationFrame(frame);
}

const scene = new URLSearchParams(window.location.search).get('scene');
if (scene) stageScreenshotScene(scene); else loadVault(0);
requestAnimationFrame(frame);
