import { deriveSeed, createRng } from '../rng';
import type { Generator, Problem, Seed, SkillId } from '../types';
import { A1, A2, A3, A4, A5, A6, A7, A8, A9, A11 } from './trackA';
import { B1, B2, B3, B4, B5, B6, B7, B8, B9 } from './trackB';
import { C1, C2, C3, C4, C5, C6, C7 } from './trackC';
import { D1, D2, D3, D4 } from './trackD';
import { E1, E2, E3, E4 } from './trackE';
import { F1, F2, F3, F4, F5, F6 } from './trackF';
import { G1, G2, G3, G4, G5 } from './trackG';

export * from './trackA';
export * from './trackB';
export * from './trackC';
export * from './trackD';
export * from './trackE';
export * from './trackF';
export * from './trackG';

/** The registry every consumer reads from (ARCHITECTURE §4.2). */
export const GENERATORS = {
  A1,
  A2,
  A3,
  A4,
  A5,
  A6,
  A7,
  A8,
  A9,
  A11,
  B1,
  B2,
  B3,
  B4,
  B5,
  B6,
  B7,
  B8,
  B9,
  C1,
  C2,
  C3,
  C4,
  C5,
  C6,
  C7,
  D1,
  D2,
  D3,
  D4,
  E1,
  E2,
  E3,
  E4,
  F1,
  F2,
  F3,
  F4,
  F5,
  F6,
  G1,
  G2,
  G3,
  G4,
  G5,
} as const;
export type GeneratedSkill = keyof typeof GENERATORS;

export function getGenerator(skill: SkillId): Generator<unknown> | undefined {
  return (GENERATORS as Partial<Record<SkillId, Generator<unknown>>>)[skill];
}

// High enough that a small space (e.g. 9 teen numbers) almost never misses its last problem.
const MAX_TRIES = 200;

/**
 * A block of problems with no repeats (dedupe on `key`). If the generator has
 * fewer distinct problems than `count`, it starts a fresh round of the same
 * problems rather than failing, but never repeats the previous problem.
 */
export function generateBlock<P>(
  gen: Generator<P>,
  seed: Seed,
  params: P,
  count: number,
): Problem[] {
  const rng = createRng(deriveSeed(seed, gen.id));
  const out: Problem[] = [];
  let seen = new Set<string>();
  while (out.length < count) {
    let problem: Problem | undefined;
    for (let i = 0; i < MAX_TRIES && !problem; i++) {
      const p = gen.generate(rng, params);
      if (!seen.has(p.key)) problem = p;
    }
    if (!problem) {
      // Space exhausted: new round, but don't repeat the last one back to back.
      const last = out.at(-1)?.key;
      seen = new Set(last ? [last] : []);
      continue;
    }
    seen.add(problem.key);
    out.push(problem);
  }
  return out;
}
