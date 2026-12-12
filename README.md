# gravity-vault-maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/zetsuryu/gravity-vault-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/zetsuryu/gravity-vault-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**GRAVITY VAULT — Tilt the Labyrinth.** You never walk this maze: you tilt the
whole vault (WASD, arrow keys, the on-screen gravity compass, or a mouse swipe)
and the marble slides in a straight line until a wall stops it. Plan the stop,
not the step. Roll over every gold star-core to unlock the EXIT gate, dodge the
purple gravity wells that swallow the marble back to START, and beat par — a
par proven by a breadth-first solver over the slide graph, which also powers
the in-game hint arrow. Three seeded vaults of growing size, a parchment map
that fills in as you roll, a timed + tilt-counted run, undo, pause, procedural
WebAudio sound, and a daily-seed mode. Every vault is generated from its seed
and accepted only once the solver proves it beatable.

## Run it

```sh
node serve.ts          # then open http://localhost:8123/
node --test test/gravity-vault.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The game itself is plain static files under `game/` (open `game/index.html` in
desktop Chrome via any static server); it loads nothing over the network.
`main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory
and writes `dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
