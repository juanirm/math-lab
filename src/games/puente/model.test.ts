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
});
