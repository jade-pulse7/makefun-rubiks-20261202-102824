// Rubik's Cube solver entry for make.fun's "Build the best Rubik's Cube solver,
// 29 November 2026" bounty ($175 in USDC): Herbert Kociemba's two-phase algorithm
// as cubejs 1.3.2 implements it (cube.mjs, twophase.mjs: MIT, see NOTICE), driven
// to keep searching past its first solution for shorter ones until a fixed node
// budget is spent. The budget counts search nodes, never the clock, so two runs
// write identical bytes.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// One node budget per cube, fixed: 10 x 60M nodes is a few seconds per cube on
// the graded 1-CPU box, well inside the 60 s wall for the whole set.
const NODES = 60_000_000;
const MAX_LEN = 22;

initTables();

const ids = readdirSync(I).sort();
for (const id of ids) {
  const start = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (start === null) throw new Error(`${id}/cube.txt names no cube`);

  let moves = null;
  const deep = solve(start, { maxLength: MAX_LEN, nodes: NODES, first: false });
  if (deep.moves) moves = deep.moves;

  // Never leave an instance unanswered: fall back to the first solution within a
  // wider cap, still node-bounded and deterministic.
  if (moves === null) {
    const wide = solve(start, { maxLength: 30, nodes: 20_000_000, first: true });
    moves = wide.moves ?? [];
  }

  // Sanity: the answer must actually solve the cube.
  const check = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  check.apply(moves);
  if (!check.isSolved()) throw new Error(`${id}: produced answer does not solve the cube`);

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
