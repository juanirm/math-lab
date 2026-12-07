import { describe, expect, it } from 'vitest';
import { answerRange, check, choiceSets, noCarryAnswer } from './check';
import { GENERATORS, regroupings } from './generators';
import {
  currentSkill,
  PLACEMENT_TRACKS,
  recordPlacement,
  startPlacement,
  type PlacementState,
} from './placement';
import { applyEvent, dropGems, NEW_COMBO } from './rewards';
import { createRng, deriveSeed } from './rng';
import { SKILLS, skillsOfTrack, topoOrder } from './skills';
import {
  buildNumber,
  columnAdd,
  columnSub,
  compensation,
  digitOf,
  explain,
  explainColumns,
  locate,
  tensJumps,
  verifyTrace,
} from './strategies';
import type { Problem, StrategyTrace } from './types';

/** Column traces as written digits, units first, for readable expectations. */
const cols = (t: StrategyTrace) =>
  t.steps.flatMap((s) => (s.t === 'col' ? [[s.top, s.bottom, s.extra, s.digit, s.carry]] : []));

describe('Track B skills', () => {
  it('B1–B9 are Track B, after their Track A prerequisites', () => {
    expect(skillsOfTrack('B')).toEqual(['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9']);
    const order = topoOrder();
    expect(order.indexOf('B5')).toBeGreaterThan(order.indexOf('A9'));
    expect(order.indexOf('B9')).toBeGreaterThan(order.indexOf('B8'));
    expect(SKILLS.B9.prereqs).toEqual(['B6', 'B8']);
  });
});

describe('place value (B1, B8)', () => {
  it('3 tens and 17 units: split 17, trade ten units, 47', () => {
    const t = buildNumber([
      { place: 1, count: 3 },
      { place: 0, count: 17 },
    ]);
    expect(t.result).toBe(47);
    expect(t.steps).toEqual([
      { t: 'split', whole: 17, parts: [10, 7] },
      { t: 'trade', place: 0 },
      { t: 'place', n: 47, digits: [4, 7] },
    ]);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('3.405 keeps its zero', () => {
    const t = buildNumber([
      { place: 3, count: 3 },
      { place: 2, count: 4 },
      { place: 0, count: 5 },
    ]);
    expect(t.result).toBe(3405);
    expect(t.steps.at(-1)).toEqual({ t: 'place', n: 3405, digits: [3, 4, 0, 5] });
  });
  it('the digit in a place', () => {
    expect(digitOf(3405, 1).result).toBe(0);
    expect(digitOf(3405, 2).result).toBe(4);
    expect(verifyTrace(digitOf(347, 1))).toEqual([]);
  });
  it('a wrong place value is caught', () => {
    expect(
      verifyTrace({
        strategy: 'place-value',
        steps: [{ t: 'place', n: 47, digits: [7, 4] }],
        result: 47,
      }),
    ).not.toEqual([]);
  });
  it('digits in the wrong places are named', () => {
    const p = GENERATORS.B8.generate(createRng('x'), GENERATORS.B8.levels[0]!);
    const q: Problem = {
      ...p,
      prompt: {
        kind: 'build',
        counts: [
          { place: 3, count: 3 },
          { place: 2, count: 4 },
          { place: 0, count: 5 },
        ],
      },
      answer: 3405,
    };
    expect(check(q, 345).misconception).toBe('place-slip');
    expect(check(q, 5043).misconception).toBe('place-slip');
  });
});

describe('tens (B2, B4)', () => {
  it('47 + 30 jumps 57, 67, 77', () => {
    const t = tensJumps(47, '+', 30);
    expect(t.steps.map((s) => (s.t === 'add' ? s.result : null))).toEqual([57, 67, 77]);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('jumps that are not tens are caught', () => {
    expect(
      verifyTrace({
        strategy: 'tens-jumps',
        steps: [
          { t: 'add', a: 47, b: 10, result: 57 },
          { t: 'add', a: 57, b: 9, result: 66 },
        ],
        result: 66,
      }),
    ).toContain('a jump that is not tens');
  });
  it('B2 counts down too, and never lands on a round ten', () => {
    const keys = new Set<number>();
    for (let s = 0; s < 500; s++) {
      const p = GENERATORS.B2.generate(createRng(`b2-${s}`), GENERATORS.B2.defaults);
      if (p.prompt.kind === 'sequence')
        keys.add(Math.sign(p.prompt.terms[1]! - p.prompt.terms[0]!));
      expect(p.answer % 10).not.toBe(0);
    }
    expect([...keys].sort()).toEqual([-1, 1]);
  });
});

describe('the number line (B3)', () => {
  it('68: right half, then between 60 and 70', () => {
    expect(locate(68, 0, 100).steps).toEqual([
      { t: 'between', n: 68, lo: 50, hi: 100 },
      { t: 'between', n: 68, lo: 60, hi: 70 },
    ]);
  });
  it('a drop close enough is right; farther is not', () => {
    const p = GENERATORS.B3.generate(createRng('loc'), { fives: false, tolerance: 5 });
    expect(check(p, p.answer + 5).correct).toBe(true);
    expect(check(p, p.answer - 5).correct).toBe(true);
    expect(check(p, p.answer + 6).correct).toBe(false);
  });
  it('closer drops pay more gems, far ones pay no extra', () => {
    expect([0, 1, 2, 4, 5, 9, 10, 11, 40].map((d) => dropGems(d))).toEqual([
      4, 3, 3, 2, 2, 1, 1, 0, 0,
    ]);
    const out = applyEvent({ type: 'Dropped', skill: 'B3', distance: 3 }, NEW_COMBO);
    expect(out.rewards).toEqual([{ kind: 'gems', amount: 2, reason: 'close-drop', skill: 'B3' }]);
    expect(applyEvent({ type: 'Dropped', skill: 'B3', distance: 30 }, NEW_COMBO).rewards).toEqual(
      [],
    );
  });
});

describe('bridge a decade (B5)', () => {
  it('38 + 5 and 42 − 7 go through the ten', () => {
    for (let s = 0; s < 300; s++) {
      const p = GENERATORS.B5.generate(createRng(`b5-${s}`), GENERATORS.B5.defaults);
      const gap = p.strategy.steps.find((x) => x.t === 'gap');
      expect(gap && gap.t === 'gap' && gap.to % 10 === 0).toBe(true);
    }
  });
  it('an answer a ten off is a lost ten', () => {
    const p = GENERATORS.B5.generate(createRng('x'), { ops: ['+'], near: true });
    expect(check(p, p.answer - 10).misconception).toBe('off-by-ten');
  });
});

describe('compensation (B7)', () => {
  it('49 + 26 = 50 + 26 − 1', () => {
    const t = compensation(49, '+', 26);
    expect(t.steps).toEqual([
      { t: 'gap', from: 49, to: 50, gap: 1 },
      { t: 'add', a: 50, b: 26, result: 76 },
      { t: 'adjust', op: '-', a: 76, b: 1, result: 75 },
    ]);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('rounds whichever addend is near a ten: 26 + 48', () => {
    expect(compensation(26, '+', 48).steps[0]).toEqual({ t: 'gap', from: 48, to: 50, gap: 2 });
    expect(compensation(26, '+', 48).result).toBe(74);
  });
  it('52 − 19 = 52 − 20 + 1', () => {
    const t = compensation(52, '-', 19);
    expect(t.steps.at(-1)).toEqual({ t: 'adjust', op: '+', a: 32, b: 1, result: 33 });
    expect(verifyTrace(t)).toEqual([]);
  });
  it('a fix that does not undo the rounding is caught', () => {
    const t = compensation(49, '+', 26);
    const bad = {
      ...t,
      steps: [t.steps[0]!, t.steps[1]!, { t: 'adjust', op: '+', a: 76, b: 1, result: 77 } as const],
      result: 77,
    };
    expect(verifyTrace(bad)).toContain('the fix does not undo the rounding');
  });
});

describe('columns (B9)', () => {
  it('365 + 278: 13 → 3 carry 1, 14 → 4 carry 1, 6', () => {
    const t = columnAdd(365, 278);
    expect(cols(t)).toEqual([
      [5, 8, 0, 3, 1],
      [6, 7, 1, 4, 1],
      [3, 2, 1, 6, 0],
    ]);
    expect(t.result).toBe(643);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('a carry out of the last column becomes a new digit: 65 + 47 = 112', () => {
    const t = columnAdd(65, 47);
    expect(cols(t).at(-1)).toEqual([0, 0, 1, 1, 0]);
    expect(t.result).toBe(112);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('borrowing through a zero: 403 − 128', () => {
    const t = columnSub(403, 128, 'borrow');
    expect(t.steps.filter((s) => s.t === 'borrow')).toEqual([
      { t: 'borrow', place: 1, top: 0, nextTop: 4 },
      { t: 'borrow', place: 0, top: 3, nextTop: 10 },
    ]);
    expect(cols(t)).toEqual([
      [13, 8, 0, 5, 0],
      [9, 2, 0, 7, 0],
      [3, 1, 0, 2, 0],
    ]);
    expect(t.result).toBe(275);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('equal additions (me llevo una): 403 − 128', () => {
    const t = columnSub(403, 128, 'equal');
    expect(cols(t)).toEqual([
      [3, 8, 0, 5, 1],
      [0, 2, 1, 7, 1],
      [4, 1, 1, 2, 0],
    ]);
    expect(t.strategy).toBe('column-sub-equal');
    expect(verifyTrace(t)).toEqual([]);
  });
  it('both methods give the same answer for every 3-digit subtraction sampled', () => {
    for (let s = 0; s < 2000; s++) {
      const rng = createRng(deriveSeed('sub', s));
      const a = rng.int(10, 9999);
      const b = rng.int(0, a);
      for (const m of ['borrow', 'equal'] as const) {
        const t = columnSub(a, b, m);
        expect(t.result).toBe(a - b);
        expect(verifyTrace(t), `${a}-${b} ${m}`).toEqual([]);
      }
      const add = explainColumns(a, '+', b, 'borrow');
      if (a + b <= 9999) expect(verifyTrace(add!), `${a}+${b}`).toEqual([]);
      else expect(add).toBeNull();
    }
  });
  it('a lost carry is caught, and named when a kid does it', () => {
    const t = columnAdd(365, 278);
    const bad = {
      ...t,
      steps: t.steps.map((s) => (s.t === 'col' && s.place === 1 ? { ...s, extra: 0 } : s)),
    };
    expect(verifyTrace(bad)).not.toEqual([]);
    expect(noCarryAnswer(365, '+', 278)).toBe(533);
    const p = GENERATORS.B9.generate(createRng('c'), GENERATORS.B9.levels[1]!);
    if (p.prompt.kind !== 'column') throw new Error('column');
    expect(check(p, noCarryAnswer(p.prompt.a, '+', p.prompt.b)).misconception).toBe('lost-carry');
  });
  it('every B9 problem needs at least one carry', () => {
    for (let s = 0; s < 500; s++) {
      const p = GENERATORS.B9.generate(createRng(`b9-${s}`), GENERATORS.B9.defaults);
      if (p.prompt.kind !== 'column') throw new Error('column');
      expect(regroupings(p.prompt.a, p.prompt.op, p.prompt.b)).toBeGreaterThan(0);
    }
  });
});

describe('choices for bigger numbers', () => {
  it('include the answer, are distinct, in range, with the place-value slips first', () => {
    for (let s = 0; s < 300; s++) {
      const rng = createRng(deriveSeed('bchoices', s));
      for (const id of ['B1', 'B2', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9'] as const) {
        const gen = GENERATORS[id];
        const p = gen.generate(rng, gen.defaults as never);
        const range = answerRange(p);
        const sets = choiceSets(p, rng.shuffle, range);
        expect(sets.many, p.key).toContain(p.answer);
        expect(new Set(sets.many).size).toBe(sets.many.length);
        expect(sets.many.length, p.key).toBeGreaterThanOrEqual(6);
        expect(sets.few).toContain(p.answer);
        sets.many.forEach((c) => expect(c >= range[0] && c <= range[1], p.key).toBe(true));
      }
    }
  });
});

describe('¿Cómo se hace? with tens', () => {
  it('47 + 30 is explained as jumps of ten', () => {
    expect(explain(47, '+', 30)!.strategy).toBe('tens-jumps');
    expect(explain(82, '-', 40)!.strategy).toBe('tens-jumps');
  });
});

describe('placement over tracks A and B', () => {
  const fast = { correct: true, latencyMs: 1000 };
  const miss = { correct: false, latencyMs: 3000 };
  const pass = (s: PlacementState) => {
    for (let i = 0; i < 3; i++) s = recordPlacement(s, fast);
    return s;
  };
  it('finds the first non-fluent Track B skill, and B4 implies B2', () => {
    let s = startPlacement();
    PLACEMENT_TRACKS.A.forEach(() => (s = pass(s)));
    expect(currentSkill(s)).toBe('B1');
    s = pass(s); // B1
    s = pass(s); // B3
    s = pass(s); // B4
    expect(currentSkill(s)).toBe('B5');
    s = recordPlacement(recordPlacement(s, miss), miss);
    // Track B stops at B5; the test goes on with Track C.
    expect(s).toMatchObject({ done: false, stoppedAt: null, stoppedAtB: 'B5' });
    expect(currentSkill(s)).toBe('C2');
    expect(s.fluent).toEqual(expect.arrayContaining(['B1', 'B2', 'B3', 'B4']));
    expect(s.fluent).not.toContain('B5');
  });
  it('a stop in Track A still tests Track B', () => {
    let s = recordPlacement(recordPlacement(startPlacement(), miss), miss);
    expect(s.stoppedAt).toBe('A1');
    expect(currentSkill(s)).toBe('B1');
    s = recordPlacement(recordPlacement(s, miss), miss);
    expect(s).toMatchObject({ done: false, stoppedAtB: 'B1' });
    expect(currentSkill(s)).toBe('C2');
  });
});
