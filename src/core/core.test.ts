import { describe, expect, it } from 'vitest';
import { createRng, deriveSeed, hashSeed } from './rng';
import { ancestors, SKILLS, SKILL_IDS, topoOrder } from './skills';

describe('rng', () => {
  it('is deterministic per seed and differs across seeds', () => {
    const a = createRng('abc');
    const b = createRng('abc');
    const xs = Array.from({ length: 20 }, () => a.next());
    expect(Array.from({ length: 20 }, () => b.next())).toEqual(xs);
    expect(createRng('abd').next()).not.toBe(xs[0]);
  });
  it('int covers the whole inclusive range evenly enough', () => {
    const rng = createRng('ints');
    const counts = new Array(6).fill(0);
    for (let i = 0; i < 6000; i++) counts[rng.int(0, 5)]++;
    counts.forEach((c) => expect(c).toBeGreaterThan(850));
    expect(() => rng.int(3, 2)).toThrow();
  });
  it('shuffle keeps elements; derived seeds are stable', () => {
    const rng = createRng('s');
    expect(rng.shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
    expect(deriveSeed('a', 'b1')).toBe(deriveSeed('a', 'b1'));
    expect(deriveSeed('a', 'b1')).not.toBe(deriveSeed('a', 'b2'));
    expect(hashSeed('')).toBeTypeOf('number');
  });
});

describe('skill graph', () => {
  it('has no cycles and every prerequisite comes first', () => {
    const order = topoOrder();
    expect(order).toHaveLength(SKILL_IDS.length);
    for (const id of SKILL_IDS) {
      for (const p of SKILLS[id].prereqs) expect(order.indexOf(p)).toBeLessThan(order.indexOf(id));
    }
  });
  it('bridging rests on partners of ten', () => {
    expect(ancestors('A8').has('A4')).toBe(true);
    expect(ancestors('A9').has('A8')).toBe(true);
  });
});
