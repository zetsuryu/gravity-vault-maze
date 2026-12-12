// The slide solver: breadth-first search over the tilt graph.
// A state is (marble cell, which star-cores are held). A move is one tilt:
// the marble slides in a straight line until a wall, a locked exit gate,
// a gravity well (which drops it back on the start pad) or the open exit.
// This proves every vault solvable, sets its par, and powers the hint arrow.

export const TILT_DIRECTIONS = [
  { name: 'north', dx: 0, dy: -1, wall: 1, arrow: '▲' },
  { name: 'east', dx: 1, dy: 0, wall: 2, arrow: '▶' },
  { name: 'south', dx: 0, dy: 1, wall: 4, arrow: '▼' },
  { name: 'west', dx: -1, dy: 0, wall: 8, arrow: '◀' },
];

export const cellIndex = (vault, x, y) => y * vault.size + x;
export const cellX = (vault, index) => index % vault.size;
export const cellY = (vault, index) => Math.floor(index / vault.size);

export function slideMarbleUntilWall(vault, fromIndex, direction, coreMask) {
  const path = [fromIndex];
  let x = cellX(vault, fromIndex);
  let y = cellY(vault, fromIndex);
  let mask = coreMask;
  const fullMask = (1 << vault.cores.length) - 1;
  let outcome = 'stopped'; // stopped | well | exit
  for (;;) {
    const here = vault.walls[cellIndex(vault, x, y)];
    if (here & direction.wall) break;
    const nx = x + direction.dx;
    const ny = y + direction.dy;
    if (nx < 0 || ny < 0 || nx >= vault.size || ny >= vault.size) break;
    const next = cellIndex(vault, nx, ny);
    if (next === vault.exit && mask !== fullMask) break; // locked gate blocks the slide
    x = nx; y = ny;
    path.push(next);
    const coreAt = vault.cores.indexOf(next);
    if (coreAt >= 0) mask |= 1 << coreAt;
    if (next === vault.exit && mask === fullMask) { outcome = 'exit'; break; }
    if (vault.wells.includes(next)) { outcome = 'well'; break; }
  }
  const endIndex = outcome === 'well' ? vault.start : path[path.length - 1];
  return { path, endIndex, coreMask: mask, outcome, moved: path.length > 1 };
}

export function solveSlideMazeBfs(vault, fromIndex = vault.start, coreMask = 0) {
  const fullMask = (1 << vault.cores.length) - 1;
  const key = (index, mask) => index * (fullMask + 1) + mask;
  const queue = [{ index: fromIndex, mask: coreMask, moves: [] }];
  const seen = new Set([key(fromIndex, coreMask)]);
  while (queue.length) {
    const state = queue.shift();
    for (const direction of TILT_DIRECTIONS) {
      const slide = slideMarbleUntilWall(vault, state.index, direction, state.mask);
      if (!slide.moved) continue;
      const moves = [...state.moves, direction.name];
      if (slide.outcome === 'exit') return { solvable: true, parTilts: moves.length, moves };
      const k = key(slide.endIndex, slide.coreMask);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push({ index: slide.endIndex, mask: slide.coreMask, moves });
    }
  }
  return { solvable: false, parTilts: Infinity, moves: [] };
}

export function computeParTilts(vault) {
  return solveSlideMazeBfs(vault).parTilts;
}

export function nextHintTilt(vault, fromIndex, coreMask) {
  const solution = solveSlideMazeBfs(vault, fromIndex, coreMask);
  return solution.solvable && solution.moves.length ? solution.moves[0] : null;
}

export function directionByName(name) {
  return TILT_DIRECTIONS.find((d) => d.name === name);
}
