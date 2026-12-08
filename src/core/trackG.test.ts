import { describe, expect, it } from 'vitest';
import { answerRange, check, choiceSets } from './check';
import { G1, G2, G3, G4, G5 } from './generators';
import { fillStops, PAIR, THINGS, unitCode, unitSlips, UNITS_OF } from './measure';
import { PLACEMENT_SKILLS } from './placement';
import { createRng } from './rng';
import { SKILLS, skillsOfTrack, topoOrder } from './skills';
import {
  convertUnits,
  countWeights,
  fillUp,
  readJug,
  rulerCount,
  unitSense,
  verifyTrace,
} from './strategies';
import type { Expression, Problem } from './types';

const problem = (skill: Problem['skill'], prompt: Expression, answer: number): Problem => ({
  key: 'k',
  skill,
  prompt,
  answer,
  strategy: { strategy: 'simple', steps: [], result: answer },
  countingGap: 0,
});

describe('Track G skills', () => {
  it('G1–G5 are Track G, resting on the number line, counting up and place value', () => {
    expect(skillsOfTrack('G')).toEqual(['G1', 'G2', 'G3', 'G4', 'G5']);
    const order = topoOrder();
    expect(order.indexOf('G1')).toBeGreaterThan(order.indexOf('A11'));
    expect(order.indexOf('G3')).toBeGreaterThan(order.indexOf('D1'));
    expect(order.indexOf('G4')).toBeGreaterThan(order.indexOf('B8'));
    expect(SKILLS.G5.prereqs).toContain('G4');
  });
  it('placement does not test measuring: its sea starts at the first island', () => {
    expect(PLACEMENT_SKILLS.some((s) => s.startsWith('G'))).toBe(false);
  });
});

describe('units', () => {
  it('1 m is 100 cm, 1 kg is 1.000 g, 1 L is 1.000 ml', () => {
    expect(PAIR.length).toEqual({ big: 'm', small: 'cm', factor: 100 });
    expect(PAIR.mass.factor).toBe(1000);
    expect(PAIR.capacity.factor).toBe(1000);
  });
  it('every thing is measured in a unit of its own quantity', () => {
    for (const t of THINGS) expect(UNITS_OF[t.quantity]).toContain(t.unit);
    expect(new Set(THINGS.map((t) => t.id)).size).toBe(THINGS.length);
  });
  it('every unit of every quantity is the answer for some thing', () => {
    for (const q of ['length', 'mass', 'capacity'] as const)
      for (const u of UNITS_OF[q])
        expect(
          THINGS.some((t) => t.quantity === q && t.unit === u),
          `${q} ${u}`,
        ).toBe(true);
  });
});

describe('G1: the ruler', () => {
  it('starts at the 2, ends at the 9: 7 cm', () => {
    const tr = rulerCount(2, 9);
    expect(tr.result).toBe(7);
    expect(tr.steps.map((s) => s.t)).toEqual(['mark', 'mark', 'span']);
    expect(verifyTrace(tr)).toEqual([]);
  });
  it('reading the end mark when the thing does not start at 0 is a named slip', () => {
    const p = problem('G1', { kind: 'ruler', from: 2, to: 9, size: 15 }, 7);
    expect(check(p, 9).misconception).toBe('ruler-zero');
    expect(check(p, 8).misconception).toBe('off-by-one');
    // From 0 the end mark is the right answer.
    const z = problem('G1', { kind: 'ruler', from: 0, to: 9, size: 15 }, 9);
    expect(check(z, 9).correct).toBe(true);
  });
  it('the end mark is the most tempting wrong choice', () => {
    const p = G1.generate(createRng('r'), G1.levels[1]!);
    const q = p.prompt;
    if (q.kind !== 'ruler') throw new Error('ruler');
    const { many } = choiceSets(p, (x) => [...x], answerRange(p), { many: 6, few: 4 });
    expect(many[1]).toBe(q.to);
  });
  it('a broken trace is caught', () => {
    const tr = rulerCount(2, 9);
    tr.steps[2] = { t: 'span', from: 0, to: 7, length: 7 };
    expect(verifyTrace(tr)).not.toEqual([]);
  });
});

describe('G2: which unit?', () => {
  it('compares each unit, then picks the thing’s', () => {
    const tr = unitSense('pencil');
    expect(tr.steps.map((s) => s.t)).toEqual(['unitRef', 'unitRef', 'unitRef', 'unitPick']);
    expect(tr.result).toBe(unitCode('cm'));
    expect(verifyTrace(tr)).toEqual([]);
  });
  it('the choices are the units of the quantity, nothing else', () => {
    for (let s = 0; s < 200; s++) {
      const p = G2.generate(createRng(`u${s}`), G2.defaults);
      if (p.prompt.kind !== 'unit') throw new Error('unit');
      const { many } = choiceSets(p, (x) => [...x], answerRange(p), { many: 6, few: 4 });
      expect([...many].sort()).toEqual([...p.prompt.options].sort());
    }
  });
});

describe('G3: the jug and the scale', () => {
  it('700 ml: the 500, then marks of 100: 600, 700', () => {
    const tr = readJug(700, 100, 500);
    expect(tr.steps).toEqual([
      { t: 'mark', at: 500, end: 'label' },
      { t: 'ticks', from: 500, step: 100, terms: [600, 700] },
    ]);
    expect(verifyTrace(tr)).toEqual([]);
  });
  it('below the first number the marks count from 0; on a number there is nothing to count', () => {
    expect(readJug(300, 100, 500).steps).toEqual([
      { t: 'ticks', from: 0, step: 100, terms: [100, 200, 300] },
    ]);
    expect(readJug(1000, 100, 500).steps).toEqual([{ t: 'mark', at: 1000, end: 'label' }]);
  });
  it('weights biggest first, and one left out is a named slip', () => {
    const tr = countWeights([200, 1000, 100, 500]);
    expect(tr.steps.map((s) => (s.t === 'take' ? s.total : 0))).toEqual([1000, 1500, 1700, 1800]);
    expect(verifyTrace(tr)).toEqual([]);
    const p = problem('G3', { kind: 'weights', items: [200, 1000, 100, 500] }, 1800);
    expect(check(p, 1600).misconception).toBe('missed-weight');
  });
});

describe('G4: changing units', () => {
  it('2 m 35 cm: 2 m are 200 cm, and 35 more make 235 cm', () => {
    const tr = convertUnits('length', 'small', 2, 35);
    expect(tr.result).toBe(235);
    expect(tr.steps).toEqual([
      { t: 'per', big: 2, unit: 'm', small: 200, toBig: false },
      { t: 'add', a: 200, b: 35, result: 235 },
    ]);
    expect(verifyTrace(tr)).toEqual([]);
  });
  it('half a kilo is 500 g; a quarter of a litre is half of the half: 250 ml', () => {
    expect(convertUnits('mass', 'small', 1, 0, 2).result).toBe(500);
    const q = convertUnits('capacity', 'small', 1, 0, 4);
    expect(q.result).toBe(250);
    expect(q.steps.map((s) => s.t)).toEqual(['half', 'half']);
    expect(verifyTrace(q)).toEqual([]);
  });
  it('300 cm are 3 m', () => {
    const tr = convertUnits('length', 'big', 0, 300);
    expect(tr.result).toBe(3);
    expect(verifyTrace(tr)).toEqual([]);
  });
  it('the wrong number of small units, or the parts side by side, is a unit slip', () => {
    expect(unitSlips('mass', 2, 0)).toContain(200);
    expect(unitSlips('length', 2, 5)).toContain(25);
    const kg = problem(
      'G4',
      { kind: 'convert', quantity: 'mass', to: 'small', big: 2, small: 0 },
      2000,
    );
    expect(check(kg, 200).misconception).toBe('unit-slip');
    const m = problem(
      'G4',
      { kind: 'convert', quantity: 'length', to: 'small', big: 2, small: 5 },
      205,
    );
    expect(check(m, 25).misconception).toBe('unit-slip');
    const half = problem(
      'G4',
      { kind: 'convert', quantity: 'mass', to: 'small', big: 1, small: 0, part: 2 },
      500,
    );
    expect(check(half, 50).misconception).toBe('unit-slip');
    const back = problem(
      'G4',
      { kind: 'convert', quantity: 'length', to: 'big', big: 0, small: 300 },
      3,
    );
    expect(check(back, 30).misconception).toBe('unit-slip');
  });
  it('the slips come first among the choices', () => {
    const m = problem(
      'G4',
      { kind: 'convert', quantity: 'length', to: 'small', big: 2, small: 5 },
      205,
    );
    const { few } = choiceSets(m, (x) => [...x], answerRange(m), { many: 6, few: 4 });
    expect(few).toContain(25);
  });
});

describe('G5: how much more?', () => {
  it('650 ml → 700 → 1.000: 50 + 300 = 350 ml', () => {
    expect(fillStops(650, 1000, 'capacity')).toEqual([650, 700, 1000]);
    const tr = fillUp(650, 1000, 'capacity');
    expect(tr.result).toBe(350);
    expect(tr.steps.at(-1)).toEqual({ t: 'total', parts: [50, 300], result: 350 });
    expect(verifyTrace(tr)).toEqual([]);
  });
  it('65 cm → 70 → 100; 1.350 g → 1.400 → 1.500 → 2.000', () => {
    expect(fillStops(65, 100, 'length')).toEqual([65, 70, 100]);
    expect(fillStops(1350, 2000, 'mass')).toEqual([1350, 1400, 2000]);
    expect(fillStops(1355, 2000, 'mass')).toEqual([1355, 1360, 1400, 2000]);
  });
  it('what is there already is not the answer', () => {
    const p = problem('G5', { kind: 'fill', quantity: 'capacity', have: 650, target: 1000 }, 350);
    expect(check(p, 650).misconception).toBe('echoed-number');
  });
});

describe('Track G choices', () => {
  it('include the answer, are distinct, positive whole numbers, and enough to choose from', () => {
    for (const gen of [G1, G2, G3, G4, G5]) {
      for (const params of gen.levels as unknown[]) {
        for (let s = 0; s < 300; s++) {
          const rng = createRng(`c${gen.id}${s}`);
          const p = (gen as typeof G1).generate(rng, params as never);
          const { many, few } = choiceSets(p, rng.shuffle, answerRange(p), { many: 6, few: 4 });
          const where = `${gen.id} ${p.key}`;
          expect(many, where).toContain(p.answer);
          expect(few, where).toContain(p.answer);
          expect(new Set(many).size, where).toBe(many.length);
          many.forEach((c) => expect(Number.isInteger(c) && c >= 0, where).toBe(true));
          const min = p.prompt.kind === 'unit' ? p.prompt.options.length : 4;
          expect(many.length, where).toBeGreaterThanOrEqual(min);
        }
      }
    }
  });
});
