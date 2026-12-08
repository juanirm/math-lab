import { PAIR, THINGS, unitCode, UNITS_OF, WEIGHTS, type Quantity } from '../measure';
import { convertUnits, countWeights, fillUp, readJug, rulerCount, unitSense } from '../strategies';
import type { Generator } from '../types';

/**
 * Track G generators (LEARNING §4, 3º curriculum): measuring length, weight
 * and capacity with everyday units. Amounts are whole numbers in the small
 * unit (cm, g, ml); the UI writes the unit. Same contract as tracks A to F.
 */

const check = (...rules: [boolean, string][]) => rules.filter(([ok]) => !ok).map(([, m]) => m);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

// ---------- G1: measure with a ruler ----------

export interface RulerParams {
  /** The ruler's length in cm. */
  size: number;
  /** `zero`: the thing starts at 0; `any`: anywhere else on the ruler. */
  start: 'zero' | 'any';
  minLen: number;
  maxLen: number;
}

export const G1: Generator<RulerParams> = {
  id: 'G1',
  strategies: ['ruler-count'],
  defaults: { size: 15, start: 'any', minLen: 2, maxLen: 10 },
  levels: [
    { size: 15, start: 'zero', minLen: 2, maxLen: 15 },
    { size: 15, start: 'any', minLen: 2, maxLen: 10 },
    { size: 20, start: 'any', minLen: 3, maxLen: 15 },
  ],
  generate(rng, p) {
    const len = rng.int(p.minLen, p.maxLen);
    const from = p.start === 'zero' ? 0 : rng.int(1, p.size - len);
    const to = from + len;
    return {
      key: `r:${from}-${to}`,
      skill: 'G1',
      prompt: { kind: 'ruler', from, to, size: p.size },
      answer: len,
      strategy: rulerCount(from, to),
      // Counting the centimetres one by one.
      countingGap: len,
    };
  },
  constraints(pr, p) {
    const q = pr.prompt;
    if (q.kind !== 'ruler') return ['a ruler prompt'];
    return check(
      [q.size === p.size && q.to <= q.size, 'on the ruler'],
      [p.start === 'zero' ? q.from === 0 : q.from > 0, 'starts where the level says'],
      [pr.answer === q.to - q.from, 'answer is the length'],
      [pr.answer >= p.minLen && pr.answer <= p.maxLen, 'length in range'],
    );
  },
};

// ---------- G2: which unit? ----------

export interface UnitParams {
  quantities: Quantity[];
}

export const G2: Generator<UnitParams> = {
  id: 'G2',
  strategies: ['unit-sense'],
  defaults: { quantities: ['length', 'mass', 'capacity'] },
  levels: [
    { quantities: ['length'] },
    { quantities: ['mass'] },
    { quantities: ['capacity'] },
    { quantities: ['length', 'mass', 'capacity'] },
  ],
  generate(rng, p) {
    const thing = rng.pick(THINGS.filter((t) => p.quantities.includes(t.quantity)));
    return {
      key: `u:${thing.id}`,
      skill: 'G2',
      prompt: {
        kind: 'unit',
        thing: thing.id,
        quantity: thing.quantity,
        value: thing.value,
        options: UNITS_OF[thing.quantity].map(unitCode),
      },
      answer: unitCode(thing.unit),
      strategy: unitSense(thing.id),
      countingGap: 1,
    };
  },
  constraints(pr, p) {
    const q = pr.prompt;
    if (q.kind !== 'unit') return ['a unit prompt'];
    const thing = THINGS.find((t) => t.id === q.thing);
    return check(
      [!!thing && p.quantities.includes(q.quantity), 'a thing of the level'],
      [thing?.value === q.value && thing.quantity === q.quantity, 'the thing as listed'],
      [q.options.includes(pr.answer) && pr.answer === unitCode(thing!.unit), 'answer is its unit'],
    );
  },
};

// ---------- G3: read a jug or a scale ----------

export type ScaleParams =
  | { form: 'jug'; step: number; label: number; max: number }
  | { form: 'weights'; pieces: number[]; maxItems: number; maxTotal: number };

export const G3: Generator<ScaleParams> = {
  id: 'G3',
  strategies: ['read-scale'],
  defaults: { form: 'jug', step: 100, label: 500, max: 1000 },
  levels: [
    { form: 'jug', step: 100, label: 500, max: 1000 },
    { form: 'jug', step: 50, label: 250, max: 1000 },
    { form: 'jug', step: 100, label: 500, max: 2000 },
    { form: 'weights', pieces: [100, 200, 500], maxItems: 4, maxTotal: 1000 },
    { form: 'weights', pieces: [1000, 500, 200, 100, 50], maxItems: 5, maxTotal: 3000 },
  ],
  generate(rng, p) {
    if (p.form === 'jug') {
      const ml = rng.int(1, p.max / p.step) * p.step;
      const strategy = readJug(ml, p.step, p.label);
      return {
        key: `j:${ml}/${p.step}/${p.max}`,
        skill: 'G3',
        prompt: { kind: 'jug', ml, step: p.step, label: p.label, max: p.max },
        answer: ml,
        strategy,
        // Counting every mark from the bottom instead of from the number.
        countingGap: ml / p.step,
      };
    }
    for (;;) {
      const n = rng.int(2, p.maxItems);
      const items = Array.from({ length: n }, () => rng.pick(p.pieces));
      const total = sum(items);
      const sorted = [...items].sort((x, y) => y - x);
      if (total > p.maxTotal || (n > 2 && items.join() === sorted.join())) continue;
      return {
        key: `w:${sorted.join('+')}`,
        skill: 'G3',
        prompt: { kind: 'weights', items },
        answer: total,
        strategy: countWeights(items),
        countingGap: Math.round(total / 100),
      };
    }
  },
  constraints(pr, p) {
    const q = pr.prompt;
    if (p.form === 'jug') {
      if (q.kind !== 'jug') return ['a jug prompt'];
      return check(
        [q.step === p.step && q.label === p.label && q.max === p.max, 'the level’s jug'],
        [q.ml > 0 && q.ml <= q.max && q.ml % q.step === 0, 'water on a mark'],
        [pr.answer === q.ml, 'answer is the water'],
      );
    }
    if (q.kind !== 'weights') return ['a weights prompt'];
    return check(
      [
        q.items.every((w) => p.pieces.includes(w) && (WEIGHTS as readonly number[]).includes(w)),
        'weights allowed',
      ],
      [q.items.length >= 2 && q.items.length <= p.maxItems, 'weight count'],
      [pr.answer === sum(q.items) && pr.answer <= p.maxTotal, 'total'],
    );
  },
};

// ---------- G4: change units ----------

export interface ConvertParams {
  quantities: Quantity[];
  /**
   * `whole`: 3 m → cm; `part`: ½ kg or ¼ L → g, ml; `mixed`: 2 m 35 cm →
   * cm; `back`: 300 cm → m.
   */
  form: 'whole' | 'part' | 'mixed' | 'back';
}

/** The most big units in a problem: 9 m are fine, 9 kg of flour are a lot. */
const MAX_BIG: Record<Quantity, number> = { length: 9, mass: 5, capacity: 5 };

export const G4: Generator<ConvertParams> = {
  id: 'G4',
  strategies: ['convert-units'],
  defaults: { quantities: ['length', 'mass', 'capacity'], form: 'whole' },
  levels: [
    { quantities: ['length'], form: 'whole' },
    { quantities: ['length', 'mass', 'capacity'], form: 'whole' },
    { quantities: ['length', 'mass', 'capacity'], form: 'part' },
    { quantities: ['length'], form: 'mixed' },
    { quantities: ['length', 'mass', 'capacity'], form: 'mixed' },
    { quantities: ['length', 'mass', 'capacity'], form: 'back' },
  ],
  generate(rng, p) {
    const quantity = rng.pick(p.quantities);
    const { factor } = PAIR[quantity];
    const top = MAX_BIG[quantity];
    let to: 'small' | 'big' = 'small';
    let big = 0;
    let small = 0;
    let part: 2 | 4 | undefined;
    if (p.form === 'whole') big = rng.int(1, top);
    if (p.form === 'part') {
      big = 1;
      part = rng.pick([2, 4] as const);
    }
    if (p.form === 'mixed') {
      big = rng.int(1, top);
      // Some small parts under a tenth of the big unit: 2 m 5 cm is 205 cm, not 25.
      small = quantity === 'length' ? rng.int(1, 99) : rng.int(1, 199) * 5;
    }
    if (p.form === 'back') {
      to = 'big';
      small = rng.int(1, top) * factor;
    }
    const strategy = convertUnits(quantity, to, big, small, part);
    return {
      key: `cv:${quantity}:${to}:${big}:${small}:${part ?? ''}`,
      skill: 'G4',
      prompt: { kind: 'convert', quantity, to, big, small, ...(part ? { part } : {}) },
      answer: strategy.result,
      strategy,
      countingGap: strategy.steps.length,
    };
  },
  constraints(pr, p) {
    const q = pr.prompt;
    if (q.kind !== 'convert') return ['a convert prompt'];
    const { factor } = PAIR[q.quantity];
    const value =
      q.to === 'big' ? q.small / factor : q.part ? factor / q.part : q.big * factor + q.small;
    return check(
      [p.quantities.includes(q.quantity), 'a quantity of the level'],
      [(q.to === 'big') === (p.form === 'back'), 'the direction of the level'],
      [(q.part !== undefined) === (p.form === 'part'), 'a part only in the part level'],
      [p.form !== 'mixed' || (q.small > 0 && q.small < factor), 'a small part below one big unit'],
      [Number.isInteger(value) && pr.answer === value, 'answer is the amount'],
    );
  },
};

// ---------- G5: how much more to fill? ----------

export interface FillParams {
  quantities: Quantity[];
  /** Up to 1 big unit, or up to 2. */
  target: 1 | 2;
  /** What there already is goes up in this step. */
  grain: number;
}

export const G5: Generator<FillParams> = {
  id: 'G5',
  strategies: ['fill-up'],
  defaults: { quantities: ['length', 'mass', 'capacity'], target: 1, grain: 10 },
  levels: [
    { quantities: ['length'], target: 1, grain: 10 },
    { quantities: ['mass', 'capacity'], target: 1, grain: 100 },
    { quantities: ['length', 'mass', 'capacity'], target: 1, grain: 5 },
    { quantities: ['length', 'mass', 'capacity'], target: 2, grain: 10 },
  ],
  generate(rng, p) {
    const quantity = rng.pick(p.quantities);
    const target = PAIR[quantity].factor * p.target;
    // A cm grain of 5 for length; for grams and millilitres, 5 is fiddly: 10 then.
    const grain = quantity === 'length' ? p.grain : Math.max(p.grain, 10);
    const have = rng.int(1, target / grain - 1) * grain;
    const strategy = fillUp(have, target, quantity);
    return {
      key: `f:${quantity}:${have}/${target}`,
      skill: 'G5',
      prompt: { kind: 'fill', quantity, have, target },
      answer: target - have,
      strategy,
      countingGap: Math.round((target - have) / (PAIR[quantity].factor / 10)),
    };
  },
  constraints(pr, p) {
    const q = pr.prompt;
    if (q.kind !== 'fill') return ['a fill prompt'];
    return check(
      [p.quantities.includes(q.quantity), 'a quantity of the level'],
      [q.target === PAIR[q.quantity].factor * p.target, 'the level’s target'],
      [q.have > 0 && q.have < q.target, 'some, but not all'],
      [pr.answer === q.target - q.have, 'answer is what is missing'],
    );
  },
};
