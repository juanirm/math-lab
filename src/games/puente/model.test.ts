import { describe, expect, it } from 'vitest';
import { GENERATORS } from '../../core/generators';
import { createRng } from '../../core/rng';
import { framesAt, setupFor } from './model';

const count = (xs: readonly unknown[]) => xs.filter(Boolean).length;

describe('Puente del Diez frames', () => {
  it('addition: moving the gap fills frame 1 to exactly 10, the rest stays', () => {
    for (let s = 0; s < 500; s++) {
      const p = GENERATORS.A8.generate(createRng(`p${s}`), GENERATORS.A8.defaults);
      const set = setupFor(p);
      const start = framesAt(set, 0);
      expect(count(start.f1) + count(start.f2)).toBe(p.answer);
      const bridged = framesAt(set, set.gap);
      expect(count(bridged.f1)).toBe(10);
      expect(count(bridged.f2)).toBe(set.rest);
      expect(10 + set.rest).toBe(p.answer);
    }
  });

  it('subtraction: removing the gap leaves exactly 10, then the rest', () => {
    for (let s = 0; s < 500; s++) {
      const p = GENERATORS.A9.generate(createRng(`q${s}`), GENERATORS.A9.defaults);
      const set = setupFor(p);
      expect(count(framesAt(set, 0).f1) + count(framesAt(set, 0).f2)).toBe(set.a);
      const ten = framesAt(set, set.gap);
      expect(count(ten.f1)).toBe(10);
      expect(count(ten.f2)).toBe(0);
      const end = framesAt(set, set.b);
      expect(count(end.f1) + count(end.f2)).toBe(p.answer);
      expect(end.ghost1.length + end.ghost2.length).toBe(set.b);
    }
  });

  it('lifts the frames one decade up for B5: 38 + 5 and 42 − 7', () => {
    const base = GENERATORS.B5.generate(createRng('b'), GENERATORS.B5.defaults);
    const add = setupFor({
      ...base,
      prompt: { kind: 'binary', op: '+', a: 38, b: 5 },
      answer: 43,
    });
    expect(add).toMatchObject({ base: 30, a: 8, b: 5, gap: 2, rest: 3, answer: 43 });
    const sub = setupFor({
      ...base,
      prompt: { kind: 'binary', op: '-', a: 42, b: 7 },
      answer: 35,
    });
    expect(sub).toMatchObject({ base: 30, a: 12, gap: 2, rest: 5, answer: 35 });
    for (let k = 0; k < 300; k++) {
      const p = GENERATORS.B5.generate(createRng(`d${k}`), GENERATORS.B5.defaults);
      const set = setupFor(p);
      const end = framesAt(set, set.op === '+' ? set.gap : set.b);
      expect(set.base + count(end.f1) + count(end.f2)).toBe(p.answer);
    }
  });
});
