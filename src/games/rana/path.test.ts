import { describe, expect, it } from 'vitest';
import { GENERATORS } from '../../core/generators';
import { createRng } from '../../core/rng';
import { compensation, tensJumps } from '../../core/strategies';
import type { Problem } from '../../core/types';
import { tripFor } from './path';

const binary = (a: number, op: '+' | '-', b: number, strategy: Problem['strategy']): Problem => ({
  key: `${a}${op}${b}`,
  skill: 'B4',
  prompt: { kind: 'binary', op, a, b },
  answer: op === '+' ? a + b : a - b,
  strategy,
  countingGap: 0,
});

describe('frog trips', () => {
  it('47 + 30 hops 47, 57, 67, 77', () => {
    expect(tripFor(binary(47, '+', 30, tensJumps(47, '+', 30))).points).toEqual([47, 57, 67, 77]);
  });
  it('49 + 26: imagine 49 → 50, then 76, then back to 75', () => {
    const t = tripFor({ ...binary(49, '+', 26, compensation(49, '+', 26)), skill: 'B7' });
    expect(t).toMatchObject({ points: [49, 50, 76, 75], dashed: [0], tappable: false });
  });
  it('52 − 19: 52 → 32 → 33', () => {
    const t = tripFor({ ...binary(52, '-', 19, compensation(52, '-', 19)), skill: 'B7' });
    expect(t.points).toEqual([52, 32, 33]);
  });
  it('every trip ends on the answer', () => {
    for (const id of ['B2', 'B4', 'B7'] as const) {
      for (let s = 0; s < 200; s++) {
        const p = GENERATORS[id].generate(
          createRng(`${id}-${s}`),
          GENERATORS[id].defaults as never,
        );
        expect(tripFor(p).points.at(-1), p.key).toBe(p.answer);
      }
    }
  });
});
