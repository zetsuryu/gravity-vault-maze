// Seeded vault generation: a braided maze carved by recursive backtracking,
// star-cores hidden in its far corners, gravity wells dropped in its lanes,
// then proof by the slide solver — a vault is only accepted once BFS shows
// the marble can gather every core and reach the exit, at a par worth chasing.

import { makeSeededRandom, shuffledCopy } from './seeded-random.js';
import { solveSlideMazeBfs, cellIndex } from './slide-solver.js';

export const VAULT_PLANS = [
  { name: 'Vault I · First Tilt', size: 11, cores: 2, wells: 1, seed: 3337, minPar: 8, maxPar: 18 },
  { name: 'Vault II · Crosswind', size: 13, cores: 3, wells: 2, seed: 1370, minPar: 11, maxPar: 26 },
  { name: 'Vault III · The Deep Well', size: 15, cores: 3, wells: 3, seed: 3141, minPar: 14, maxPar: 32 },
];

const DIRS = [
  { dx: 0, dy: -1, wall: 1, opposite: 4 },
  { dx: 1, dy: 0, wall: 2, opposite: 8 },
  { dx: 0, dy: 1, wall: 4, opposite: 1 },
  { dx: -1, dy: 0, wall: 8, opposite: 2 },
];

function carveBraidedMaze(size, random) {
  const walls = new Array(size * size).fill(15);
  const visited = new Array(size * size).fill(false);
  const stack = [{ x: 0, y: size - 1 }];
  visited[(size - 1) * size] = true;
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = cell.x + d.dx, ny = cell.y + d.dy;
      return nx >= 0 && ny >= 0 && nx < size && ny < size && !visited[ny * size + nx];
    });
    if (!options.length) { stack.pop(); continue; }
    const d = options[Math.floor(random() * options.length)];
    const nx = cell.x + d.dx, ny = cell.y + d.dy;
    walls[cell.y * size + cell.x] &= ~d.wall;
    walls[ny * size + nx] &= ~d.opposite;
    visited[ny * size + nx] = true;
    stack.push({ x: nx, y: ny });
  }
  // Braid: knock out some dead-end walls so slides have loops to plan around.
  for (let i = 0; i < size * size; i++) {
    const x = i % size, y = Math.floor(i / size);
    const deadEnd = [1, 2, 4, 8].filter((w) => walls[i] & w).length === 3;
    if (!deadEnd || random() > 0.55) continue;
    const options = DIRS.filter((d) => {
      const nx = x + d.dx, ny = y + d.dy;
      return nx >= 0 && ny >= 0 && nx < size && ny < size && (walls[i] & d.wall);
    });
    if (!options.length) continue;
    const d = options[Math.floor(random() * options.length)];
    walls[i] &= ~d.wall;
    walls[(y + d.dy) * size + x + d.dx] &= ~d.opposite;
  }
  // Open the lanes: knocking out extra interior walls turns corridor-crawling
  // into long marble slides with real stopping-point choices.
  for (let i = 0; i < size * size; i++) {
    const x = i % size, y = Math.floor(i / size);
    for (const d of DIRS) {
      const nx = x + d.dx, ny = y + d.dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      if ((walls[i] & d.wall) && random() < 0.20) {
        walls[i] &= ~d.wall;
        walls[ny * size + nx] &= ~d.opposite;
      }
    }
  }
  return walls;
}

function walkingDistances(size, walls, fromIndex) {
  const dist = new Array(size * size).fill(Infinity);
  dist[fromIndex] = 0;
  const queue = [fromIndex];
  while (queue.length) {
    const i = queue.shift();
    const x = i % size, y = Math.floor(i / size);
    for (const d of DIRS) {
      if (walls[i] & d.wall) continue;
      const j = (y + d.dy) * size + x + d.dx;
      if (dist[j] === Infinity) { dist[j] = dist[i] + 1; queue.push(j); }
    }
  }
  return dist;
}

function placeStarCores(vault, count, random) {
  const dist = walkingDistances(vault.size, vault.walls, vault.start);
  const far = [...Array(vault.size * vault.size).keys()]
    .filter((i) => i !== vault.start && i !== vault.exit && dist[i] > vault.size * 0.7)
    .sort((a, b) => dist[b] - dist[a]);
  const pool = shuffledCopy(far.slice(0, Math.max(14, count * 7)), random);
  const cores = [];
  for (const candidate of pool) {
    if (cores.length >= count) break;
    const cx = candidate % vault.size, cy = Math.floor(candidate / vault.size);
    const spaced = cores.every((c) => Math.abs(c % vault.size - cx) + Math.abs(Math.floor(c / vault.size) - cy) >= 4);
    if (spaced) cores.push(candidate);
  }
  for (const candidate of pool) {
    if (cores.length >= count) break;
    if (!cores.includes(candidate)) cores.push(candidate);
  }
  return cores;
}

function placeGravityWells(vault, count, random) {
  const dist = walkingDistances(vault.size, vault.walls, vault.start);
  const candidates = shuffledCopy(
    [...Array(vault.size * vault.size).keys()].filter(
      (i) => i !== vault.start && i !== vault.exit && !vault.cores.includes(i) && dist[i] >= 4,
    ),
    random,
  );
  const wells = [];
  for (const candidate of candidates) {
    if (wells.length >= count) break;
    const cx = candidate % vault.size, cy = Math.floor(candidate / vault.size);
    const spaced = wells.every((w) => Math.abs(w % vault.size - cx) + Math.abs(Math.floor(w / vault.size) - cy) >= 4);
    if (spaced) wells.push(candidate);
  }
  return wells;
}

export function generateVaultMaze(plan, seedOverride = null) {
  const baseSeed = seedOverride ?? plan.seed;
  for (let attempt = 0; attempt < 400; attempt++) {
    const seed = baseSeed + attempt * 7919;
    const random = makeSeededRandom(seed);
    const size = plan.size;
    const vault = {
      name: plan.name, size, seed,
      walls: carveBraidedMaze(size, random),
      start: cellIndex({ size }, 0, size - 1),
      exit: cellIndex({ size }, size - 1, 0),
      cores: [], wells: [], par: Infinity, solutionMoves: [],
    };
    vault.cores = placeStarCores(vault, plan.cores, random);
    vault.wells = placeGravityWells(vault, plan.wells, random);
    const proof = solveSlideMazeBfs(vault);
    if (!proof.solvable) continue;
    if (proof.parTilts < plan.minPar || proof.parTilts > plan.maxPar) continue;
    vault.par = proof.parTilts;
    vault.solutionMoves = proof.moves;
    vault.provenSolvable = true;
    return vault;
  }
  throw new Error(`no solvable vault found for ${plan.name}`);
}
