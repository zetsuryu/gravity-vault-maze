// Adversarial tests outside the harness: determinism, slide-solvability of
// every vault and stray seeds, par sanity, wells, locked exit, hint validity.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VAULT_PLANS, generateVaultMaze } from '../game/src/maze-generator.js';
import { slideMarbleUntilWall, solveSlideMazeBfs, nextHintTilt, directionByName } from '../game/src/slide-solver.js';

test('generator is deterministic per seed', () => {
  const a = generateVaultMaze(VAULT_PLANS[1]);
  const b = generateVaultMaze(VAULT_PLANS[1]);
  assert.deepEqual(a.walls, b.walls);
  assert.deepEqual(a.cores, b.cores);
  assert.deepEqual(a.wells, b.wells);
  assert.equal(a.par, b.par);
});

test('all three vaults are proven solvable with sane par', () => {
  for (const plan of VAULT_PLANS) {
    const vault = generateVaultMaze(plan);
    const proof = solveSlideMazeBfs(vault);
    assert.equal(proof.solvable, true, plan.name);
    assert.equal(proof.parTilts, vault.par);
    assert.ok(vault.par >= plan.minPar && vault.par <= plan.maxPar, `${plan.name} par ${vault.par}`);
    assert.equal(vault.cores.length, plan.cores);
    assert.equal(vault.wells.length, plan.wells);
  }
});

test('stray daily-style seeds all generate solvable vaults', () => {
  for (const seed of [1, 42, 999, 20261213, 777777]) {
    for (const plan of VAULT_PLANS) {
      const vault = generateVaultMaze(plan, seed);
      assert.equal(solveSlideMazeBfs(vault).solvable, true, `${plan.name} seed ${seed}`);
    }
  }
});

test('replaying the solver moves wins and collects every core', () => {
  for (const plan of VAULT_PLANS) {
    const vault = generateVaultMaze(plan);
    let pos = vault.start, mask = 0, outcome = '';
    for (const move of vault.solutionMoves) {
      const slide = slideMarbleUntilWall(vault, pos, directionByName(move), mask);
      assert.ok(slide.moved, `${plan.name} move ${move} must move`);
      pos = slide.endIndex; mask = slide.coreMask; outcome = slide.outcome;
    }
    assert.equal(outcome, 'exit', plan.name);
    assert.equal(mask, (1 << vault.cores.length) - 1);
    assert.equal(pos, vault.exit);
  }
});

test('locked exit gate blocks the slide until cores are held', () => {
  const vault = generateVaultMaze(VAULT_PLANS[0]);
  // Stand next to the exit with no cores: no tilt may enter the exit cell.
  const ex = vault.exit % vault.size, ey = Math.floor(vault.exit / vault.size);
  for (const [dx, dy, name] of [[-1, 0, 'east'], [0, 1, 'north']]) {
    const from = (ey - dy) * vault.size + (ex - dx);
    if (from < 0 || from >= vault.size * vault.size) continue;
    const slide = slideMarbleUntilWall(vault, from, directionByName(name), 0);
    assert.notEqual(slide.endIndex, vault.exit);
    assert.notEqual(slide.outcome, 'exit');
  }
});

test('gravity well returns the marble to the start pad, cores kept', () => {
  const vault = generateVaultMaze(VAULT_PLANS[2]);
  let checked = false;
  for (let i = 0; i < vault.size * vault.size && !checked; i++) {
    for (const name of ['north', 'east', 'south', 'west']) {
      const slide = slideMarbleUntilWall(vault, i, directionByName(name), 1);
      if (slide.outcome === 'well') {
        assert.equal(slide.endIndex, vault.start);
        assert.ok(slide.coreMask & 1, 'held core survives the well');
        checked = true;
        break;
      }
    }
  }
  assert.ok(checked, 'some slide must reach a well');
});

test('hint always names a legal first tilt of an optimal route', () => {
  const vault = generateVaultMaze(VAULT_PLANS[1]);
  let pos = vault.start, mask = 0, steps = 0;
  while (steps < 60) {
    const hint = nextHintTilt(vault, pos, mask);
    assert.ok(hint, 'hint exists while unsolved');
    const slide = slideMarbleUntilWall(vault, pos, directionByName(hint), mask);
    assert.ok(slide.moved);
    pos = slide.endIndex; mask = slide.coreMask; steps++;
    if (slide.outcome === 'exit') break;
  }
  assert.equal(steps, vault.par, 'following hints finishes exactly at par');
});
