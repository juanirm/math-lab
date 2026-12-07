import { missingFactor, skipCount, splitArray, tableFact } from '../strategies';
import type { Rng } from '../rng';
import type { DivideForm, Generator, Problem, SkillId } from '../types';

/**
 * Track C generators (LEARNING §4, 3º curriculum): equal groups, arrays, the
 * tables by their tricks, splitting arrays and division as a missing factor.
 * Tables go to 10 × 10. Same contract as tracks A and B.
 */

const check = (...rules: [boolean, string][]) => rules.filter(([ok]) => !ok).map(([, m]) => m);
const inRange = (x: number, lo: number, hi: number) => Number.isInteger(x) && x >= lo && x <= hi;
const pick = <T>(rng: Rng, xs: readonly T[]) => rng.pick(xs as T[]);

// ---------- C1: equal groups ----------

export interface C1Params {
  /** How many in each group. */
  sizes: number[];
  maxGroups: number;
}

export const C1: Generator<C1Params> = {
  id: 'C1',
  strategies: ['skip-count'],
  defaults: { sizes: [2, 3, 4, 5, 10], maxGroups: 6 },
  levels: [
    { sizes: [2, 5, 10], maxGroups: 5 },
    { sizes: [2, 3, 4, 5, 10], maxGroups: 6 },
    { sizes: [2, 3, 4, 5, 6, 7, 8, 9, 10], maxGroups: 10 },
  ],
  generate(rng, { sizes, maxGroups }) {
    const size = pick(rng, sizes);
    const groups = rng.int(2, maxGroups);
    return {
      key: `g:${groups}x${size}`,
      skill: 'C1',
      prompt: { kind: 'groups', groups, size },
      answer: groups * size,
      strategy: skipCount(groups, size),
      countingGap: groups * size,
    };
  },
  constraints: (p, { sizes, maxGroups }) => {
    const q = p.prompt;
    if (q.kind !== 'groups') return ['a groups prompt'];
    return check(
      [sizes.includes(q.size), 'size allowed'],
      [inRange(q.groups, 2, maxGroups), 'groups 2..max'],
      [p.answer === q.groups * q.size, 'answer'],
    );
  },
};

// ---------- C2: arrays ----------

export interface C2Params {
  maxRows: number;
  maxCols: number;
}

export const C2: Generator<C2Params> = {
  id: 'C2',
  strategies: ['skip-count'],
  defaults: { maxRows: 10, maxCols: 10 },
  levels: [
    { maxRows: 5, maxCols: 5 },
    { maxRows: 10, maxCols: 5 },
    { maxRows: 10, maxCols: 10 },
  ],
  generate(rng, { maxRows, maxCols }) {
    const rows = rng.int(2, maxRows);
    const cols = rng.int(2, maxCols);
    return {
      key: `a:${rows}x${cols}`,
      skill: 'C2',
      prompt: { kind: 'times', a: rows, b: cols },
      answer: rows * cols,
      strategy: skipCount(rows, cols),
      countingGap: rows * cols,
    };
  },
  constraints: (p, { maxRows, maxCols }) => {
    const q = p.prompt;
    if (q.kind !== 'times') return ['a times prompt'];
    return check(
      [inRange(q.a, 2, maxRows), 'rows 2..max'],
      [inRange(q.b, 2, maxCols), 'cols 2..max'],
      [p.answer === q.a * q.b, 'answer'],
    );
  },
};

// ---------- C3, C4, C5: the tables by their tricks ----------

export interface TableParams {
  /** Which tables (*la tabla del 7* is 7 × 1 … 7 × 10). */
  tables: number[];
}

function tableGenerator(id: SkillId, all: number[], levels: TableParams[]): Generator<TableParams> {
  return {
    id,
    strategies: ['times-double', 'times-ten', 'times-five', 'times-plus', 'times-minus'],
    defaults: { tables: all },
    levels,
    generate(rng, { tables }): Problem {
      const table = pick(rng, tables);
      const n = rng.int(1, 10);
      return {
        key: `t:${table}x${n}`,
        skill: id,
        prompt: { kind: 'times', a: table, b: n },
        answer: table * n,
        strategy: tableFact(table, n),
        countingGap: table * n,
      };
    },
    constraints: (p, { tables }) => {
      const q = p.prompt;
      if (q.kind !== 'times') return ['a times prompt'];
      return check(
        [tables.includes(q.a), 'table allowed'],
        [all.includes(q.a), 'table of this skill'],
        [inRange(q.b, 1, 10), 'n 1..10'],
        [p.answer === q.a * q.b, 'answer'],
        [p.strategy.result === p.answer, 'trick gives the answer'],
      );
    },
  };
}

/** ×2 (double), ×10 (tens), ×5 (half of ×10). */
export const C3 = tableGenerator(
  'C3',
  [2, 10, 5],
  [{ tables: [2] }, { tables: [10] }, { tables: [5] }, { tables: [2, 5, 10] }],
);

/** ×4 and ×8 (double again), ×3 (×2 + ×1), ×6 (double ×3). */
export const C4 = tableGenerator(
  'C4',
  [4, 8, 3, 6],
  [{ tables: [4] }, { tables: [8] }, { tables: [3] }, { tables: [6] }, { tables: [3, 4, 6, 8] }],
);

/** ×9 (×10 − ×1), ×7 (×5 + ×2). */
export const C5 = tableGenerator(
  'C5',
  [9, 7],
  [{ tables: [9] }, { tables: [7] }, { tables: [7, 9] }],
);

// ---------- C6: splitting arrays ----------

export interface C6Params {
  rows: [number, number];
  cols: [number, number];
}

export const C6: Generator<C6Params> = {
  id: 'C6',
  strategies: ['split-array'],
  defaults: { rows: [6, 9], cols: [3, 9] },
  levels: [
    { rows: [6, 7], cols: [2, 5] },
    { rows: [6, 9], cols: [3, 9] },
  ],
  generate(rng, { rows: [r0, r1], cols: [c0, c1] }) {
    const rows = rng.int(r0, r1);
    const cols = rng.int(c0, c1);
    return {
      key: `s:${rows}x${cols}`,
      skill: 'C6',
      prompt: { kind: 'times', a: rows, b: cols },
      answer: rows * cols,
      strategy: splitArray(rows, cols),
      countingGap: rows * cols,
    };
  },
  constraints: (p, { rows, cols }) => {
    const q = p.prompt;
    if (q.kind !== 'times') return ['a times prompt'];
    return check(
      [inRange(q.a, rows[0], rows[1]), 'rows in range'],
      [inRange(q.b, cols[0], cols[1]), 'cols in range'],
      [q.a > 5, 'more than 5 rows, so it splits at 5'],
      [p.answer === q.a * q.b, 'answer'],
    );
  },
};

// ---------- C7: division ----------

export interface C7Params {
  divisors: number[];
  forms: DivideForm[];
  /** Largest quotient. */
  maxQuotient: number;
}

export const C7: Generator<C7Params> = {
  id: 'C7',
  strategies: ['missing-factor'],
  defaults: {
    divisors: [2, 3, 4, 5, 6, 7, 8, 9, 10],
    forms: ['factor', 'casita'],
    maxQuotient: 10,
  },
  levels: [
    { divisors: [2, 5, 10], forms: ['share'], maxQuotient: 6 },
    { divisors: [2, 3, 4, 5, 10], forms: ['share', 'factor'], maxQuotient: 10 },
    { divisors: [2, 3, 4, 5, 6, 7, 8, 9, 10], forms: ['factor'], maxQuotient: 10 },
    { divisors: [2, 3, 4, 5, 6, 7, 8, 9, 10], forms: ['casita'], maxQuotient: 10 },
  ],
  generate(rng, { divisors, forms, maxQuotient }) {
    const b = pick(rng, divisors);
    const q = rng.int(1, maxQuotient);
    const form = pick(rng, forms);
    const a = b * q;
    return {
      key: `d:${a}/${b}:${form}`,
      skill: 'C7',
      prompt: { kind: 'divide', a, b, form },
      answer: q,
      strategy: missingFactor(a, b),
      countingGap: a,
    };
  },
  constraints: (p, { divisors, forms, maxQuotient }) => {
    const q = p.prompt;
    if (q.kind !== 'divide') return ['a divide prompt'];
    return check(
      [divisors.includes(q.b), 'divisor allowed'],
      [forms.includes(q.form), 'form allowed'],
      [q.a % q.b === 0, 'exact'],
      [inRange(p.answer, 1, maxQuotient), 'quotient 1..max'],
      [p.answer * q.b === q.a, 'answer'],
    );
  },
};
