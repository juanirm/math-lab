import {
  backThroughTen,
  bond,
  countUp,
  double,
  fiveAnd,
  half,
  makeTen,
  tenAnd,
} from '../strategies';
import type { Rng } from '../rng';
import type { Arrangement, Generator, Problem } from '../types';

/**
 * Track A generators (LEARNING §4). Each one states its constraints as a
 * checker, so property tests can prove them for every seed.
 */

const check = (...rules: [boolean, string][]) => rules.filter(([ok]) => !ok).map(([, m]) => m);
const inRange = (x: number, lo: number, hi: number) => Number.isInteger(x) && x >= lo && x <= hi;

// ---------- A1: subitize 1–5 ----------
export interface A1Params {
  max: 3 | 4 | 5;
  arrangements: Arrangement[];
}
export const A1: Generator<A1Params> = {
  id: 'A1',
  strategies: ['subitize'],
  defaults: { max: 5, arrangements: ['dots', 'fingers', 'dice'] },
  levels: [
    { max: 3, arrangements: ['dots', 'dice'] },
    { max: 5, arrangements: ['dots', 'dice'] },
    { max: 5, arrangements: ['dots', 'fingers', 'dice'] },
  ],
  generate(rng, { max, arrangements }) {
    const n = rng.int(1, max);
    const arrangement = rng.pick(arrangements);
    return {
      key: `count:${n}:${arrangement}`,
      skill: 'A1',
      prompt: { kind: 'count', n, arrangement },
      answer: n,
      strategy: fiveAnd(n),
      countingGap: n,
    };
  },
  constraints: (p, { max, arrangements }) =>
    check(
      [p.prompt.kind === 'count' && inRange(p.prompt.n, 1, max), 'n in 1..max'],
      [p.prompt.kind === 'count' && arrangements.includes(p.prompt.arrangement), 'arrangement'],
      [p.prompt.kind === 'count' && p.answer === p.prompt.n, 'answer = n'],
    ),
};

// ---------- A2: subitize 6–10 with 5-structure ----------
export interface A2Params {
  min: number;
  max: number;
  arrangements: ('tenFrame' | 'beads' | 'fingers')[];
}
export const A2: Generator<A2Params> = {
  id: 'A2',
  strategies: ['five-and'],
  defaults: { min: 6, max: 10, arrangements: ['tenFrame', 'beads', 'fingers'] },
  levels: [
    { min: 6, max: 8, arrangements: ['tenFrame'] },
    { min: 6, max: 10, arrangements: ['tenFrame', 'beads'] },
    { min: 6, max: 10, arrangements: ['tenFrame', 'beads', 'fingers'] },
  ],
  generate(rng, { min, max, arrangements }) {
    const n = rng.int(min, max);
    const arrangement = rng.pick(arrangements);
    return {
      key: `count:${n}:${arrangement}`,
      skill: 'A2',
      prompt: { kind: 'count', n, arrangement },
      answer: n,
      strategy: fiveAnd(n),
      countingGap: n - 5,
    };
  },
  constraints: (p, { min, max }) =>
    check(
      [p.prompt.kind === 'count' && inRange(p.prompt.n, Math.max(6, min), Math.min(10, max)), 'n'],
      [p.strategy.strategy === 'five-and', 'five-and'],
    ),
};

// ---------- A3, A4, A5: bonds ----------
export interface BondParams {
  /** Which wholes to use (A3: [5], A4: [10], A5: 2..10). */
  wholes: number[];
  /** Allow "10 = 10 + ?" and "10 = 0 + ?" (off by default: they teach little). */
  includeZero: boolean;
}

function bondProblem(skill: 'A3' | 'A4' | 'A5') {
  return (rng: Rng, { wholes, includeZero }: BondParams): Problem => {
    const total = rng.pick(wholes);
    const lo = includeZero ? 0 : 1;
    const known = rng.int(lo, total - lo);
    return {
      key: `${total}=${known}+?`,
      skill,
      prompt: { kind: 'missing', total, known },
      answer: total - known,
      strategy: bond(total, known),
      countingGap: total - known,
    };
  };
}

const bondConstraints = (p: Problem, { wholes, includeZero }: BondParams) =>
  check(
    [p.prompt.kind === 'missing', 'missing-part prompt'],
    [p.prompt.kind === 'missing' && wholes.includes(p.prompt.total), 'whole from the list'],
    [
      p.prompt.kind === 'missing' &&
        (includeZero || (p.prompt.known > 0 && p.prompt.known < p.prompt.total)),
      'no zero parts unless asked',
    ],
    [p.prompt.kind === 'missing' && p.answer === p.prompt.total - p.prompt.known, 'answer'],
    [p.answer >= 0, 'answer ≥ 0'],
  );

export const A3: Generator<BondParams> = {
  id: 'A3',
  strategies: ['bond'],
  defaults: { wholes: [5], includeZero: false },
  levels: [
    { wholes: [5], includeZero: false },
    { wholes: [4, 5], includeZero: false },
    { wholes: [5], includeZero: true },
  ],
  generate: bondProblem('A3'),
  constraints: bondConstraints,
};

export const A4: Generator<BondParams> = {
  id: 'A4',
  strategies: ['bond'],
  defaults: { wholes: [10], includeZero: false },
  levels: [
    { wholes: [10], includeZero: false },
    { wholes: [10], includeZero: true },
  ],
  generate: bondProblem('A4'),
  constraints: bondConstraints,
};

export const A5: Generator<BondParams> = {
  id: 'A5',
  strategies: ['bond'],
  defaults: { wholes: [6, 7, 8, 9], includeZero: false },
  levels: [
    { wholes: [6, 7], includeZero: false },
    { wholes: [6, 7, 8, 9], includeZero: false },
    { wholes: [2, 3, 4, 5, 6, 7, 8, 9, 10], includeZero: false },
  ],
  generate: bondProblem('A5'),
  constraints: bondConstraints,
};

// ---------- A6: doubles and halves ----------
export interface A6Params {
  maxN: number;
  halves: boolean;
}
export const A6: Generator<A6Params> = {
  id: 'A6',
  strategies: ['double', 'half'],
  defaults: { maxN: 10, halves: true },
  levels: [
    { maxN: 5, halves: false },
    { maxN: 10, halves: false },
    { maxN: 10, halves: true },
  ],
  generate(rng, { maxN, halves }) {
    const n = rng.int(1, maxN);
    if (halves && rng.chance(0.5)) {
      return {
        key: `half:${2 * n}`,
        skill: 'A6',
        prompt: { kind: 'half', n: 2 * n },
        answer: n,
        strategy: half(2 * n),
        countingGap: n,
      };
    }
    return {
      key: `${n}+${n}`,
      skill: 'A6',
      prompt: { kind: 'binary', op: '+', a: n, b: n },
      answer: 2 * n,
      strategy: double(n),
      countingGap: n,
    };
  },
  constraints: (p, { maxN, halves }) =>
    check([
      (p.prompt.kind === 'binary' && p.prompt.a === p.prompt.b && inRange(p.prompt.a, 1, maxN)) ||
        (halves &&
          p.prompt.kind === 'half' &&
          p.prompt.n % 2 === 0 &&
          inRange(p.prompt.n / 2, 1, maxN)),
      'a double up to maxN (or its half)',
    ]),
};

// ---------- A7: 10 + n and teen numbers ----------
export interface A7Params {
  forms: ('10+n' | 'teen=10+?')[];
}
export const A7: Generator<A7Params> = {
  id: 'A7',
  strategies: ['ten-and', 'bond'],
  defaults: { forms: ['10+n', 'teen=10+?'] },
  levels: [{ forms: ['10+n'] }, { forms: ['10+n', 'teen=10+?'] }],
  generate(rng, { forms }) {
    const ones = rng.int(1, 9);
    const form = rng.pick(forms);
    const base = { skill: 'A7' as const, strategy: tenAnd(ones), countingGap: ones };
    if (form === '10+n') {
      return {
        ...base,
        key: `10+${ones}`,
        prompt: { kind: 'binary', op: '+', a: 10, b: ones },
        answer: 10 + ones,
      };
    }
    return {
      ...base,
      key: `${10 + ones}=10+?`,
      prompt: { kind: 'missing', total: 10 + ones, known: 10 },
      answer: ones,
      strategy: bond(10 + ones, 10),
    };
  },
  constraints: (p) =>
    check([
      (p.prompt.kind === 'binary' && p.prompt.a === 10 && inRange(p.prompt.b, 1, 9)) ||
        (p.prompt.kind === 'missing' && p.prompt.known === 10 && inRange(p.prompt.total, 11, 19)),
      'ten and some ones',
    ]),
};

// ---------- A8: bridge through 10, addition ----------
export interface A8Params {
  /** Smallest "bigger addend" (8–9 is easiest: only 1–2 to make ten); at least 6. */
  bigMin: number;
  /** Allow the smaller number first (5 + 8). */
  smallFirst: boolean;
}
export const A8: Generator<A8Params> = {
  id: 'A8',
  strategies: ['make-ten'],
  defaults: { bigMin: 6, smallFirst: true },
  levels: [
    { bigMin: 8, smallFirst: false },
    { bigMin: 6, smallFirst: false },
    { bigMin: 6, smallFirst: true },
  ],
  generate(rng, { bigMin, smallFirst }) {
    // big ∈ [bigMin, 9]; small must cross ten: small > 10 − big, small ≤ big,
    // which needs big ≥ 6.
    const big = rng.int(Math.min(9, Math.max(6, bigMin)), 9);
    const small = rng.int(11 - big, big);
    const [a, b] = smallFirst && small !== big && rng.chance(0.5) ? [small, big] : [big, small];
    return {
      key: `${a}+${b}`,
      skill: 'A8',
      prompt: { kind: 'binary', op: '+', a, b },
      answer: a + b,
      strategy: makeTen(a, b),
      countingGap: Math.min(a, b),
    };
  },
  constraints: (p, { bigMin, smallFirst }) => {
    if (p.prompt.kind !== 'binary' || p.prompt.op !== '+') return ['an addition'];
    const { a, b } = p.prompt;
    return check(
      [inRange(a, 1, 9) && inRange(b, 1, 9), 'one-digit addends'],
      [a + b > 10, 'crosses ten (sum > 10)'],
      [Math.max(a, b) >= bigMin, 'bigger addend ≥ bigMin'],
      [smallFirst || a >= b, 'bigger number first'],
      [p.answer === a + b, 'answer'],
    );
  },
};

// ---------- A9: bridge through 10, subtraction ----------
export interface A9Params {
  /** Largest minuend (11–18). */
  maxA: number;
  /** Largest subtrahend. */
  maxB: number;
}
export const A9: Generator<A9Params> = {
  id: 'A9',
  strategies: ['back-through-ten'],
  defaults: { maxA: 18, maxB: 9 },
  levels: [
    { maxA: 13, maxB: 6 },
    { maxA: 15, maxB: 9 },
    { maxA: 18, maxB: 9 },
  ],
  generate(rng, { maxA, maxB }) {
    // a ∈ 11..maxA; crossing ten needs b > a − 10, and b ≤ min(9, maxB), a − b ≥ 1.
    const a = rng.int(11, Math.max(11, Math.min(maxA, 10 + Math.min(9, maxB) - 1)));
    const b = rng.int(a - 10 + 1, Math.min(9, maxB));
    return {
      key: `${a}-${b}`,
      skill: 'A9',
      prompt: { kind: 'binary', op: '-', a, b },
      answer: a - b,
      strategy: backThroughTen(a, b),
      countingGap: b,
    };
  },
  constraints: (p, { maxA, maxB }) => {
    if (p.prompt.kind !== 'binary' || p.prompt.op !== '-') return ['a subtraction'];
    const { a, b } = p.prompt;
    return check(
      [inRange(a, 11, Math.min(18, maxA)), 'minuend 11..maxA'],
      [inRange(b, 2, Math.min(9, maxB)), 'one-digit subtrahend ≤ maxB'],
      [a - b < 10 && a - b >= 1, 'crosses ten (result below 10)'],
      [p.answer === a - b, 'answer'],
    );
  },
};

// ---------- A11: subtraction as "how far" (count up through ten) ----------
export interface A11Params {
  maxA: number;
  /** Largest difference: counting up is the smart way when the numbers are close. */
  maxDiff: number;
}
export const A11: Generator<A11Params> = {
  id: 'A11',
  strategies: ['count-up'],
  defaults: { maxA: 18, maxDiff: 7 },
  levels: [
    { maxA: 13, maxDiff: 5 },
    { maxA: 16, maxDiff: 6 },
    { maxA: 18, maxDiff: 7 },
  ],
  generate(rng, { maxA, maxDiff }) {
    // b < 10 < a, so the jumps go through ten; a − b in 2..maxDiff.
    const a = rng.int(11, Math.max(11, Math.min(18, maxA, 9 + maxDiff)));
    const b = rng.int(Math.max(a - maxDiff, 2, a - 9), Math.min(9, a - 2));
    return {
      key: `${a}-${b}:up`,
      skill: 'A11',
      prompt: { kind: 'binary', op: '-', a, b },
      answer: a - b,
      strategy: countUp(a, b),
      countingGap: a - b,
    };
  },
  constraints: (p, { maxA, maxDiff }) => {
    if (p.prompt.kind !== 'binary' || p.prompt.op !== '-') return ['a subtraction'];
    const { a, b } = p.prompt;
    return check(
      [inRange(a, 11, Math.min(18, maxA)), 'minuend 11..maxA'],
      [inRange(b, 2, 9), 'one-digit subtrahend'],
      [inRange(a - b, 2, maxDiff), 'close numbers (difference ≤ maxDiff)'],
      [p.answer === a - b, 'answer'],
    );
  },
};
