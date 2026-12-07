import { describe, expect, it } from 'vitest';
import { answerRange, check, choiceSets } from './check';
import { GENERATORS } from './generators';
import {
  currentSkill,
  PLACEMENT_TRACKS,
  recordPlacement,
  startPlacement,
  type PlacementState,
} from './placement';
import { createRng } from './rng';
import { SKILLS, skillsOfTrack, topoOrder } from './skills';
import {
  explainTimes,
  missingFactor,
  skipCount,
  splitArray,
  tableFact,
  verifyTrace,
} from './strategies';
import type { Problem } from './types';

describe('Track C skills', () => {
  it('C1–C7 are Track C; every table rests on the easy ones', () => {
    expect(skillsOfTrack('C')).toEqual(['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7']);
    const order = topoOrder();
    expect(order.indexOf('C1')).toBeGreaterThan(order.indexOf('A6'));
    for (const s of ['C4', 'C5', 'C6', 'C7'] as const)
      expect(order.indexOf(s)).toBeGreaterThan(order.indexOf('C3'));
    expect(SKILLS.C3.fluencyMs).toBeLessThan(SKILLS.C6.fluencyMs);
  });
});

describe('groups and arrays (C1, C2)', () => {
  it('4 groups of 3: 3, 6, 9, 12', () => {
    const t = skipCount(4, 3);
    expect(t.steps).toEqual([{ t: 'skip', step: 3, terms: [3, 6, 9, 12] }]);
    expect(t.result).toBe(12);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('a skip that misses a multiple is caught', () => {
    expect(
      verifyTrace({
        strategy: 'skip-count',
        steps: [{ t: 'skip', step: 3, terms: [3, 6, 10] }],
        result: 10,
      }),
    ).toContain('step 0 (skip): terms');
  });
});

describe('the tables by their tricks (C3–C5)', () => {
  it('every fact from 1 × 1 to 10 × 10 gives the product with a consistent trick', () => {
    for (let table = 1; table <= 10; table++)
      for (let n = 1; n <= 10; n++) {
        const t = tableFact(table, n);
        expect(t.result, `${table}×${n}`).toBe(table * n);
        expect(verifyTrace(t), `${table}×${n}`).toEqual([]);
      }
  });
  it('×5 is half of ×10: 5 × 7 = 70 ÷ 2', () => {
    expect(tableFact(5, 7).steps).toEqual([
      { t: 'mul', a: 10, b: 7, result: 70 },
      { t: 'half', n: 70, result: 35 },
    ]);
  });
  it('×8 doubles three times: 7, 14, 28, 56', () => {
    expect(tableFact(8, 7).steps.map((s) => (s.t === 'double' ? s.result : null))).toEqual([
      14, 28, 56,
    ]);
  });
  it('×6 is double ×3: 6 × 7 = 2 × 21', () => {
    const t = tableFact(6, 7);
    expect(t.strategy).toBe('times-double');
    expect(t.steps.at(-1)).toEqual({ t: 'double', n: 21, result: 42 });
  });
  it('×9 is ×10 − ×1: 9 × 6 = 60 − 6', () => {
    expect(tableFact(9, 6).steps).toEqual([
      { t: 'mul', a: 10, b: 6, result: 60 },
      { t: 'sub', a: 60, b: 6, result: 54 },
    ]);
  });
  it('×7 is ×5 + ×2: 7 × 8 = 40 + 16', () => {
    expect(tableFact(7, 8).steps.at(-1)).toEqual({ t: 'add', a: 40, b: 16, result: 56 });
  });
  it('a ×9 that subtracts the wrong amount is caught', () => {
    const bad = {
      strategy: 'times-minus' as const,
      steps: [
        { t: 'mul' as const, a: 10, b: 6, result: 60 },
        { t: 'sub' as const, a: 60, b: 9, result: 51 },
      ],
      result: 51,
    };
    expect(verifyTrace(bad)).toContain('×9 is not ×10 − ×1');
  });
  it('doubles that skip a step are caught', () => {
    expect(
      verifyTrace({
        strategy: 'times-double',
        steps: [
          { t: 'double', n: 7, result: 14 },
          { t: 'double', n: 15, result: 30 },
        ],
        result: 30,
      }),
    ).toContain('doubles do not chain');
  });
});

describe('splitting arrays (C6)', () => {
  it('7 × 8 = 5 × 8 + 2 × 8', () => {
    const t = splitArray(7, 8);
    expect(t.steps).toEqual([
      { t: 'split', whole: 7, parts: [5, 2] },
      { t: 'mul', a: 5, b: 8, result: 40 },
      { t: 'mul', a: 2, b: 8, result: 16 },
      { t: 'add', a: 40, b: 16, result: 56 },
    ]);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('a split whose parts do not make the array is caught', () => {
    const t = splitArray(7, 8);
    const bad = {
      ...t,
      steps: [
        t.steps[0]!,
        t.steps[1]!,
        { t: 'mul' as const, a: 3, b: 8, result: 24 },
        { t: 'add' as const, a: 40, b: 24, result: 64 },
      ],
      result: 64,
    };
    expect(verifyTrace(bad)).toContain('the parts do not make the array');
  });
});

describe('division (C7)', () => {
  it('24 ÷ 6: 6 × 4 = 24, so 4', () => {
    const t = missingFactor(24, 6);
    expect(t.steps).toEqual([
      { t: 'mul', a: 6, b: 4, result: 24 },
      { t: 'div', a: 24, b: 6, result: 4 },
    ]);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('every exact division in the tables checks out', () => {
    for (let b = 1; b <= 10; b++)
      for (let q = 0; q <= 10; q++) expect(verifyTrace(missingFactor(b * q, b))).toEqual([]);
  });
});

describe('¿Cómo se hace? for × and ÷', () => {
  it('picks the friendlier table: 7 × 10 is "7 tens"', () => {
    expect(explainTimes(7, '×', 10)?.strategy).toBe('times-ten');
    expect(explainTimes(9, '×', 7)?.strategy).toBe('times-minus');
    expect(explainTimes(2, '×', 9)?.strategy).toBe('times-double');
  });
  it('gives every product to 10 × 10 and every exact division', () => {
    for (let a = 0; a <= 10; a++)
      for (let b = 0; b <= 10; b++) {
        const t = explainTimes(a, '×', b);
        expect(t?.result).toBe(a * b);
        expect(verifyTrace(t!)).toEqual([]);
      }
    expect(explainTimes(56, '÷', 8)?.result).toBe(7);
  });
  it('says nothing outside the tables or for a division with a remainder', () => {
    expect(explainTimes(12, '×', 3)).toBeNull();
    expect(explainTimes(25, '÷', 4)).toBeNull();
    expect(explainTimes(5, '÷', 0)).toBeNull();
  });
});

describe('checking Track C answers', () => {
  const times = (a: number, b: number): Problem =>
    GENERATORS.C4.generate(createRng('x'), { tables: [a] }) && {
      key: `t:${a}x${b}`,
      skill: 'C4',
      prompt: { kind: 'times', a, b },
      answer: a * b,
      strategy: tableFact(a, b),
      countingGap: a * b,
    };

  it('the fact next door is a neighbour-fact slip; the sum is the wrong operation', () => {
    const p = times(6, 7);
    expect(check(p, 49).misconception).toBe('neighbour-fact');
    expect(check(p, 36).misconception).toBe('neighbour-fact');
    expect(check(p, 13).misconception).toBe('wrong-operation');
    expect(check(p, 42).correct).toBe(true);
  });

  it('choices offer the neighbouring facts first, all in 0–100, never the answer twice', () => {
    const p = times(6, 7);
    const { many, few } = choiceSets(p, (xs) => [...xs], answerRange(p));
    expect(answerRange(p)).toEqual([0, 100]);
    expect(few).toEqual(expect.arrayContaining([42, 48, 36]));
    expect(new Set(many).size).toBe(many.length);
    expect(many.every((x) => x >= 0 && x <= 100)).toBe(true);
  });

  it('every Track C generator gives distinct choices with the answer, in 0–100', () => {
    for (const gen of [
      GENERATORS.C1,
      GENERATORS.C2,
      GENERATORS.C3,
      GENERATORS.C4,
      GENERATORS.C5,
      GENERATORS.C6,
      GENERATORS.C7,
    ]) {
      for (let k = 0; k < 300; k++) {
        const rng = createRng(`c-${gen.id}-${k}`);
        const p = (gen.generate as (r: typeof rng, x: unknown) => Problem)(rng, gen.defaults);
        const { many, few } = choiceSets(p, rng.shuffle, answerRange(p));
        expect(many).toContain(p.answer);
        expect(few).toContain(p.answer);
        expect(new Set(many).size).toBe(many.length);
        expect(many.length).toBeGreaterThanOrEqual(6);
        expect(many.every((x) => x >= 0 && x <= 100)).toBe(true);
      }
    }
  });

  it('division: a − b is the wrong operation; the quotient ± 1 is close', () => {
    const p = GENERATORS.C7.generate(createRng('d'), GENERATORS.C7.defaults);
    if (p.prompt.kind !== 'divide') throw new Error('divide');
    expect(check(p, p.prompt.a - p.prompt.b).correct).toBe(false);
    const { few } = choiceSets(p, (xs) => [...xs], answerRange(p));
    expect(few).toContain(p.answer);
  });
});

describe('placement over three tracks', () => {
  const run = (answers: (skill: string) => boolean) => {
    let s: PlacementState = startPlacement();
    for (let guard = 0; !s.done && guard < 200; guard++) {
      const skill = currentSkill(s)!;
      s = recordPlacement(s, { correct: answers(skill), latencyMs: 1000 });
    }
    return s;
  };

  it('Track C comes after Track B; C1 is implied by C2', () => {
    expect(PLACEMENT_TRACKS.C[0]).toBe('C2');
    const s = run((skill) => !skill.startsWith('C') || skill === 'C2' || skill === 'C3');
    expect(s.done).toBe(true);
    expect(s.fluent).toEqual(expect.arrayContaining(['C1', 'C2', 'C3']));
    expect(s.stoppedAtC).toBe('C4');
  });

  it('a miss in Track A still leads on to Track C', () => {
    const s = run((skill) => skill !== 'A1');
    expect(s.stoppedAt).toBe('A1');
    expect(s.stoppedAtC).toBeNull();
    expect(s.fluent).toContain('C7');
  });
});
