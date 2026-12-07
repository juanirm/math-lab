import { changeUp, countMoney, payBiggest } from '../strategies';
import type { Rng } from '../rng';
import { EURO_PIECES, type Generator, type Problem } from '../types';

/**
 * Track D generators (LEARNING §4, 3º curriculum): money in euros. Every
 * amount is in cents, so answers stay whole numbers; the UI writes them as
 * euros with the decimal comma (2,50 €). Same contract as tracks A to C.
 */

const check = (...rules: [boolean, string][]) => rules.filter(([ok]) => !ok).map(([, m]) => m);
const isPiece = (v: number) => (EURO_PIECES as readonly number[]).includes(v);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** Coins and notes worth whole euros (1 € up to 50 €). */
export const EURO_ONLY = [100, 200, 500, 1000, 2000, 5000] as const;

// ---------- D1 / D3 (count): how much money is there? ----------

export interface CountParams {
  /** The coins and notes that can appear, in cents. */
  pieces: number[];
  maxItems: number;
  /** The highest total, in cents. */
  maxTotal: number;
}

/** A purse of 2..maxItems pieces, shown in a jumbled order (sorting is the skill). */
function countProblem(rng: Rng, skill: 'D1' | 'D3', p: CountParams): Problem {
  for (;;) {
    const n = rng.int(2, p.maxItems);
    const items = Array.from({ length: n }, () => rng.pick(p.pieces));
    const total = sum(items);
    // Never already sorted biggest first: finding the big ones is the point.
    const sorted = [...items].sort((x, y) => y - x);
    if (total > p.maxTotal || (n > 2 && items.join() === sorted.join())) continue;
    return {
      key: `m:${sorted.join('+')}`,
      skill,
      prompt: { kind: 'money', items },
      answer: total,
      strategy: countMoney(items),
      // Counting by ones would count every euro (or every 10 cents).
      countingGap: Math.round(total / (total >= 200 ? 100 : 10)),
    };
  }
}

const countConstraints = (pr: Problem, p: CountParams) => {
  const q = pr.prompt;
  if (q.kind !== 'money') return ['a money prompt'];
  return check(
    [q.items.every((v) => p.pieces.includes(v) && isPiece(v)), 'pieces allowed'],
    [q.items.length >= 2 && q.items.length <= p.maxItems, 'item count'],
    [pr.answer === sum(q.items) && pr.answer <= p.maxTotal, 'total'],
  );
};

export const D1: Generator<CountParams> = {
  id: 'D1',
  strategies: ['count-money'],
  defaults: { pieces: [100, 200, 500, 1000], maxItems: 5, maxTotal: 3000 },
  levels: [
    { pieces: [100, 200], maxItems: 5, maxTotal: 1000 },
    { pieces: [100, 200, 500, 1000], maxItems: 5, maxTotal: 3000 },
    { pieces: [...EURO_ONLY], maxItems: 6, maxTotal: 10000 },
  ],
  generate: (rng, p) => countProblem(rng, 'D1', p),
  constraints: countConstraints,
};

// ---------- D2 / D3 (pay): pay exactly ----------

export interface PayParams {
  /** The coins and notes in the purse (always enough of each). */
  pieces: number[];
  /** Price range in cents, and the step prices go up in (100 = whole euros). */
  min: number;
  max: number;
  step: number;
}

function payProblem(rng: Rng, skill: 'D2' | 'D3', p: PayParams): Problem {
  const price = rng.int(p.min / p.step, p.max / p.step) * p.step;
  const strategy = payBiggest(price, p.pieces);
  return {
    key: `p:${price}`,
    skill,
    prompt: { kind: 'pay', price },
    answer: price,
    strategy,
    countingGap: strategy.steps.length,
  };
}

const payConstraints = (pr: Problem, p: PayParams) => {
  const q = pr.prompt;
  if (q.kind !== 'pay') return ['a pay prompt'];
  return check(
    [q.price >= p.min && q.price <= p.max && q.price % p.step === 0, 'price in range'],
    [pr.answer === q.price, 'answer is the price'],
    [pr.strategy.result === q.price, 'the purse can pay it exactly'],
  );
};

export const D2: Generator<PayParams> = {
  id: 'D2',
  strategies: ['pay-biggest'],
  defaults: { pieces: [100, 200, 500, 1000, 2000], min: 300, max: 5000, step: 100 },
  levels: [
    { pieces: [100, 200, 500], min: 300, max: 1000, step: 100 },
    { pieces: [100, 200, 500, 1000, 2000], min: 1100, max: 5000, step: 100 },
    { pieces: [...EURO_ONLY], min: 2000, max: 10000, step: 100 },
  ],
  generate: (rng, p) => payProblem(rng, 'D2', p),
  constraints: payConstraints,
};

// ---------- D3: cents (count or pay) ----------

export type D3Params = ({ form: 'count' } & CountParams) | ({ form: 'pay' } & PayParams);

export const D3: Generator<D3Params> = {
  id: 'D3',
  strategies: ['count-money', 'pay-biggest'],
  defaults: { form: 'count', pieces: [10, 20, 50, 100, 200], maxItems: 6, maxTotal: 1000 },
  levels: [
    // 1 € = 100 céntimos: cents up to one euro, then with euros.
    { form: 'count', pieces: [10, 20, 50], maxItems: 5, maxTotal: 100 },
    { form: 'count', pieces: [1, 2, 5, 10, 20, 50], maxItems: 6, maxTotal: 100 },
    { form: 'count', pieces: [10, 20, 50, 100, 200], maxItems: 6, maxTotal: 1000 },
    { form: 'pay', pieces: [10, 20, 50, 100, 200, 500], min: 110, max: 1000, step: 10 },
  ],
  generate: (rng, p) =>
    p.form === 'count' ? countProblem(rng, 'D3', p) : payProblem(rng, 'D3', p),
  constraints: (pr, p) => (p.form === 'count' ? countConstraints(pr, p) : payConstraints(pr, p)),
};

// ---------- D4: the change ----------

export interface D4Params {
  /** What the kid pays with (one coin or note), in cents. */
  paid: number[];
  /** Prices go up in this step (100: whole euros; 10: tens of cents). */
  step: number;
}

export const D4: Generator<D4Params> = {
  id: 'D4',
  strategies: ['change-up'],
  defaults: { paid: [500, 1000], step: 10 },
  levels: [
    { paid: [500, 1000], step: 100 },
    { paid: [100, 200, 500], step: 10 },
    { paid: [500, 1000, 2000], step: 10 },
    { paid: [1000, 2000, 5000], step: 5 },
  ],
  generate(rng, { paid: notes, step }) {
    const paid = rng.pick(notes);
    // At least a fifth of the money paid, and some change back.
    const lo = Math.max(1, Math.ceil(paid / 5 / step));
    const price = rng.int(lo, paid / step - 1) * step;
    const strategy = changeUp(price, paid);
    return {
      key: `c:${price}/${paid}`,
      skill: 'D4',
      prompt: { kind: 'change', price, paid },
      answer: paid - price,
      strategy,
      countingGap: Math.round((paid - price) / step),
    };
  },
  constraints: (pr, { paid: notes, step }) => {
    const q = pr.prompt;
    if (q.kind !== 'change') return ['a change prompt'];
    return check(
      [notes.includes(q.paid), 'paid with an allowed piece'],
      [q.price > 0 && q.price < q.paid && q.price % step === 0, 'price below the money paid'],
      [pr.answer === q.paid - q.price, 'answer is the change'],
    );
  },
};
