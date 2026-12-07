import {
  backThroughTen,
  buildNumber,
  columnAdd,
  columnSub,
  compensation,
  digitAt,
  digitOf,
  jumpTens,
  locate,
  makeTen,
  nextInSequence,
  splitTens,
  tensJumps,
} from '../strategies';
import type { Rng } from '../rng';
import type { Generator, Place, SubtractionMethod } from '../types';

/**
 * Track B generators (LEARNING §4): place value, decades, the number line,
 * mental 2-digit sums and column algorithms. Same contract as Track A: each
 * states its guarantees as a checker that the property tests run.
 */

const check = (...rules: [boolean, string][]) => rules.filter(([ok]) => !ok).map(([, m]) => m);
const inRange = (x: number, lo: number, hi: number) => Number.isInteger(x) && x >= lo && x <= hi;
const ones = (n: number) => n % 10;
const pick = <T>(rng: Rng, xs: readonly T[]) => rng.pick(xs as T[]);

// ---------- B1 and B8: place value ----------

export type PlaceForm =
  /** "4 tens and 7 units is?" */
  | 'build'
  /** "In 47, which digit is in the tens?" */
  | 'digit'
  /** "3 tens and 17 units is?": ten units must be traded for a ten */
  | 'trade';

export interface B1Params {
  forms: PlaceForm[];
}

export const B1: Generator<B1Params> = {
  id: 'B1',
  strategies: ['place-value'],
  defaults: { forms: ['build', 'digit', 'trade'] },
  levels: [{ forms: ['build'] }, { forms: ['build', 'digit'] }, { forms: ['build', 'trade'] }],
  generate(rng, { forms }) {
    const form = pick(rng, forms);
    if (form === 'digit') {
      const n = rng.int(11, 99);
      const place = pick(rng, [0, 1] as Place[]);
      return {
        key: `d:${n}@${place}`,
        skill: 'B1',
        prompt: { kind: 'digit', n, place },
        answer: digitAt(n, place),
        strategy: digitOf(n, place, 2),
        countingGap: 0,
      };
    }
    if (form === 'trade') {
      const tens = rng.int(1, 8);
      const units = rng.int(10, Math.min(19, 99 - tens * 10));
      const counts = [
        { place: 1 as Place, count: tens },
        { place: 0 as Place, count: units },
      ];
      return {
        key: `b:${tens}t${units}u`,
        skill: 'B1',
        prompt: { kind: 'build', counts },
        answer: tens * 10 + units,
        strategy: buildNumber(counts),
        countingGap: units,
      };
    }
    const tens = rng.int(1, 9);
    const units = rng.int(0, 9);
    const counts = [
      { place: 1 as Place, count: tens },
      { place: 0 as Place, count: units },
    ];
    return {
      key: `b:${tens}t${units}u`,
      skill: 'B1',
      prompt: { kind: 'build', counts },
      answer: tens * 10 + units,
      strategy: buildNumber(counts),
      countingGap: units,
    };
  },
  constraints: (p, { forms }) => {
    const q = p.prompt;
    if (q.kind === 'digit')
      return check(
        [forms.includes('digit'), 'form allowed'],
        [inRange(q.n, 11, 99), 'two digits'],
        [p.answer === digitAt(q.n, q.place), 'answer'],
      );
    if (q.kind !== 'build') return ['a place-value prompt'];
    const units = q.counts.find((c) => c.place === 0)?.count ?? 0;
    const tens = q.counts.find((c) => c.place === 1)?.count ?? 0;
    return check(
      [q.counts.length === 2, 'tens and units'],
      [inRange(tens, 1, 9), 'tens 1..9'],
      [units < 10 || forms.includes('trade'), 'a trade only when asked'],
      [inRange(units, 0, 19), 'units 0..19'],
      [inRange(p.answer, 10, 99), 'a two-digit number'],
      [p.answer === tens * 10 + units, 'answer'],
    );
  },
};

export interface B8Params {
  /** 3 = up to 999, 4 = up to 9.999 (3º curriculum). */
  places: 3 | 4;
  forms: ('build' | 'digit')[];
  /** Build prompts skip the places that are 0 ("3 UM, 4 C and 5 U"). */
  skipZeros: boolean;
}

/** A number with exactly `places` digits; with `zeros`, often one 0 inside. */
function bigNumber(rng: Rng, places: number, zeros: boolean): number {
  const digits = [rng.int(1, 9), ...Array.from({ length: places - 1 }, () => rng.int(0, 9))];
  if (zeros && rng.chance(0.5)) digits[rng.int(1, places - 1)] = 0;
  return Number(digits.join(''));
}

export const B8: Generator<B8Params> = {
  id: 'B8',
  strategies: ['place-value'],
  defaults: { places: 4, forms: ['build', 'digit'], skipZeros: true },
  levels: [
    { places: 3, forms: ['build'], skipZeros: false },
    { places: 3, forms: ['build', 'digit'], skipZeros: false },
    { places: 4, forms: ['build', 'digit'], skipZeros: false },
    { places: 4, forms: ['build', 'digit'], skipZeros: true },
  ],
  generate(rng, { places, forms, skipZeros }) {
    const n = bigNumber(rng, places, true);
    if (pick(rng, forms) === 'digit') {
      const place = rng.int(0, places - 1) as Place;
      return {
        key: `d:${n}@${place}`,
        skill: 'B8',
        prompt: { kind: 'digit', n, place },
        answer: digitAt(n, place),
        strategy: digitOf(n, place, places),
        countingGap: 0,
      };
    }
    const counts = Array.from({ length: places }, (_, i) => {
      const place = (places - 1 - i) as Place;
      return { place, count: digitAt(n, place) };
    }).filter((c) => !skipZeros || c.count > 0);
    return {
      key: `b:${n}${skipZeros ? 'z' : ''}`,
      skill: 'B8',
      prompt: { kind: 'build', counts },
      answer: n,
      strategy: buildNumber(counts),
      countingGap: 0,
    };
  },
  constraints: (p, { places, forms, skipZeros }) => {
    const q = p.prompt;
    const lo = 10 ** (places - 1);
    const hi = 10 ** places - 1;
    if (q.kind === 'digit')
      return check(
        [forms.includes('digit'), 'form allowed'],
        [inRange(q.n, lo, hi), 'number of digits'],
        [q.place < places, 'a place of the number'],
        [p.answer === digitAt(q.n, q.place), 'answer'],
      );
    if (q.kind !== 'build') return ['a place-value prompt'];
    return check(
      [inRange(p.answer, lo, hi), 'number of digits'],
      [q.counts.every((c) => inRange(c.count, skipZeros ? 1 : 0, 9)), 'counts are digits'],
      [p.answer === q.counts.reduce((s, c) => s + c.count * 10 ** c.place, 0), 'answer'],
    );
  },
};

// ---------- B2: count by tens from any number ----------

export interface B2Params {
  directions: ('up' | 'down')[];
  /** Terms shown before the "?" */
  shown: number;
}

export const B2: Generator<B2Params> = {
  id: 'B2',
  strategies: ['tens-jumps'],
  defaults: { directions: ['up', 'down'], shown: 3 },
  levels: [
    { directions: ['up'], shown: 3 },
    { directions: ['up', 'down'], shown: 3 },
    { directions: ['up', 'down'], shown: 2 },
  ],
  generate(rng, { directions, shown }) {
    const dir = pick(rng, directions);
    // Any start (not a round ten), and every term inside 1..99.
    const span = shown * 10;
    let start = rng.int(1, 99 - span);
    if (start % 10 === 0) start += rng.int(1, 9);
    const terms = Array.from({ length: shown }, (_, k) => start + 10 * k);
    if (dir === 'down') terms.reverse().forEach((_, i, xs) => (xs[i] = xs[i]! + 10));
    return {
      key: `seq:${terms.join(',')}`,
      skill: 'B2',
      prompt: { kind: 'sequence', terms },
      answer: terms.at(-1)! + (dir === 'up' ? 10 : -10),
      strategy: nextInSequence(terms),
      countingGap: 10,
    };
  },
  constraints: (p, { directions, shown }) => {
    const q = p.prompt;
    if (q.kind !== 'sequence') return ['a sequence'];
    const step = q.terms[1]! - q.terms[0]!;
    return check(
      [q.terms.length === shown, 'terms shown'],
      [Math.abs(step) === 10, 'steps of ten'],
      [q.terms.every((x, i) => i === 0 || x - q.terms[i - 1]! === step), 'same step'],
      [directions.includes(step > 0 ? 'up' : 'down'), 'direction'],
      [[...q.terms, p.answer].every((x) => inRange(x, 1, 99)), 'inside 1..99'],
      [ones(p.answer) !== 0, 'not a round ten'],
      [p.answer === q.terms.at(-1)! + step, 'answer'],
    );
  },
};

// ---------- B3: where does it go on 0–100? ----------

export interface B3Params {
  /** Only multiples of 5 (easier landmarks), or any number. */
  fives: boolean;
  /** How close a drop must be to count as right. */
  tolerance: number;
}

export const B3: Generator<B3Params> = {
  id: 'B3',
  strategies: ['locate'],
  defaults: { fives: false, tolerance: 5 },
  levels: [
    { fives: true, tolerance: 5 },
    { fives: false, tolerance: 5 },
    { fives: false, tolerance: 3 },
  ],
  generate(rng, { fives, tolerance }) {
    let n = fives ? 5 * rng.int(1, 19) : rng.int(3, 97);
    if (n === 50) n = fives ? 55 : 50 + rng.int(1, 9);
    return {
      key: `loc:${n}`,
      skill: 'B3',
      prompt: { kind: 'locate', n, min: 0, max: 100 },
      answer: n,
      strategy: locate(n, 0, 100),
      countingGap: 0,
      tolerance,
    };
  },
  constraints: (p, { fives, tolerance }) => {
    const q = p.prompt;
    if (q.kind !== 'locate') return ['a locate prompt'];
    return check(
      [q.min === 0 && q.max === 100, 'an empty 0–100 line'],
      [inRange(q.n, 3, 97), 'away from the ends'],
      [!fives || q.n % 5 === 0, 'fives'],
      [q.n !== 50, 'not the middle'],
      [p.tolerance === tolerance, 'tolerance'],
      [p.answer === q.n, 'answer'],
    );
  },
};

// ---------- B4: ± 10 and ± tens ----------

export interface B4Params {
  ops: ('+' | '-')[];
  /** Most tens to add or take away (1 = just ± 10). */
  maxTens: number;
}

export const B4: Generator<B4Params> = {
  id: 'B4',
  strategies: ['tens-jumps'],
  defaults: { ops: ['+', '-'], maxTens: 5 },
  levels: [
    { ops: ['+'], maxTens: 1 },
    { ops: ['+', '-'], maxTens: 1 },
    { ops: ['+', '-'], maxTens: 3 },
    { ops: ['+', '-'], maxTens: 5 },
  ],
  generate(rng, { ops, maxTens }) {
    const op = pick(rng, ops);
    const k = rng.int(1, maxTens);
    const b = 10 * k;
    // a is not a round ten; the result stays inside 1..99.
    const tensA = op === '+' ? rng.int(1, 9 - k) : rng.int(k, 9);
    const a = tensA * 10 + rng.int(1, 9);
    return {
      key: `${a}${op}${b}`,
      skill: 'B4',
      prompt: { kind: 'binary', op, a, b },
      answer: op === '+' ? a + b : a - b,
      strategy: tensJumps(a, op, b),
      countingGap: k,
    };
  },
  constraints: (p, { ops, maxTens }) => {
    const q = p.prompt;
    if (q.kind !== 'binary') return ['a binary prompt'];
    return check(
      [ops.includes(q.op), 'operation'],
      [q.b % 10 === 0 && inRange(q.b / 10, 1, maxTens), 'tens'],
      [inRange(q.a, 11, 99) && ones(q.a) !== 0, 'two digits, not round'],
      [inRange(p.answer, 1, 99), 'result inside 1..99'],
      [ones(p.answer) === ones(q.a), 'the units stay'],
      [p.answer === (q.op === '+' ? q.a + q.b : q.a - q.b), 'answer'],
    );
  },
};

// ---------- B5: bridge a decade (A8/A9 lifted up) ----------

export interface B5Params {
  ops: ('+' | '-')[];
  /** Easiest: the 2-digit number sits right next to the ten (38 + 5, 41 − 3). */
  near: boolean;
}

export const B5: Generator<B5Params> = {
  id: 'B5',
  strategies: ['make-ten', 'back-through-ten'],
  defaults: { ops: ['+', '-'], near: false },
  levels: [
    { ops: ['+'], near: true },
    { ops: ['+'], near: false },
    { ops: ['-'], near: true },
    { ops: ['-'], near: false },
    { ops: ['+', '-'], near: false },
  ],
  generate(rng, { ops, near }) {
    const op = pick(rng, ops);
    const tens = rng.int(1, 8);
    if (op === '+') {
      // 38 + 5: units u, then b > 10 − u so it crosses, and b ≤ 9.
      const u = near ? rng.int(7, 9) : rng.int(2, 9);
      const a = tens * 10 + u;
      const b = rng.int(11 - u, 9);
      return {
        key: `${a}+${b}`,
        skill: 'B5',
        prompt: { kind: 'binary', op, a, b },
        answer: a + b,
        strategy: makeTen(a, b),
        countingGap: b,
      };
    }
    // 42 − 7: units u ≥ 1, and b > u so it crosses back.
    const u = near ? rng.int(1, 3) : rng.int(1, 8);
    const a = (tens + 1) * 10 + u;
    const b = rng.int(u + 1, 9);
    return {
      key: `${a}-${b}`,
      skill: 'B5',
      prompt: { kind: 'binary', op, a, b },
      answer: a - b,
      strategy: backThroughTen(a, b),
      countingGap: b,
    };
  },
  constraints: (p, { ops }) => {
    const q = p.prompt;
    if (q.kind !== 'binary') return ['a binary prompt'];
    const { a, b, op } = q;
    return check(
      [ops.includes(op), 'operation'],
      [inRange(a, 11, 99) && ones(a) !== 0, 'a two-digit number, not round'],
      [inRange(b, 2, 9), 'a one-digit number'],
      [op === '+' ? ones(a) + b > 10 : b > ones(a), 'crosses a ten (and does not just land on it)'],
      [inRange(p.answer, 10, 99), 'result 10..99'],
      [p.answer === (op === '+' ? a + b : a - b), 'answer'],
    );
  },
};

// ---------- B6: 2-digit ± 2-digit by splitting ----------

export interface B6Params {
  ops: ('+' | '-')[];
  /** Units that cross a ten: never, or sometimes (half the time). */
  regroup: 'never' | 'mixed';
}

export const B6: Generator<B6Params> = {
  id: 'B6',
  strategies: ['split-tens', 'jump-tens'],
  defaults: { ops: ['+', '-'], regroup: 'mixed' },
  levels: [
    { ops: ['+'], regroup: 'never' },
    { ops: ['+'], regroup: 'mixed' },
    { ops: ['-'], regroup: 'never' },
    { ops: ['-'], regroup: 'mixed' },
    { ops: ['+', '-'], regroup: 'mixed' },
  ],
  generate(rng, { ops, regroup }) {
    const op = pick(rng, ops);
    const cross = regroup === 'mixed' && rng.chance(0.5);
    for (;;) {
      const a = rng.int(11, 89);
      const b = rng.int(11, 89);
      if (ones(a) === 0 || ones(b) === 0) continue;
      if (op === '+') {
        if (a + b > 99 || ones(a) + ones(b) >= 10 !== cross) continue;
        return {
          key: `${a}+${b}`,
          skill: 'B6',
          prompt: { kind: 'binary', op, a, b },
          answer: a + b,
          strategy: splitTens(a, b),
          countingGap: ones(a) + ones(b),
        };
      }
      if (a - b < 1 || ones(a) < ones(b) !== cross) continue;
      return {
        key: `${a}-${b}`,
        skill: 'B6',
        prompt: { kind: 'binary', op, a, b },
        answer: a - b,
        strategy: jumpTens(a, b),
        countingGap: ones(b),
      };
    }
  },
  constraints: (p, { ops, regroup }) => {
    const q = p.prompt;
    if (q.kind !== 'binary') return ['a binary prompt'];
    const { a, b, op } = q;
    const crosses = op === '+' ? ones(a) + ones(b) >= 10 : ones(a) < ones(b);
    return check(
      [ops.includes(op), 'operation'],
      [inRange(a, 11, 89) && inRange(b, 11, 89), 'two-digit numbers'],
      [ones(a) !== 0 && ones(b) !== 0, 'not round'],
      [regroup === 'mixed' || !crosses, 'no regrouping when never'],
      [inRange(p.answer, 1, 99), 'result 1..99'],
      [p.answer === (op === '+' ? a + b : a - b), 'answer'],
    );
  },
};

// ---------- B7: compensation ----------

export interface B7Params {
  ops: ('+' | '-')[];
  /** Units of the number to round: 9 (1 to the ten) or 8 (2 to the ten). */
  units: (8 | 9)[];
}

export const B7: Generator<B7Params> = {
  id: 'B7',
  strategies: ['compensation'],
  defaults: { ops: ['+', '-'], units: [8, 9] },
  levels: [
    { ops: ['+'], units: [9] },
    { ops: ['+'], units: [8, 9] },
    { ops: ['-'], units: [9] },
    { ops: ['+', '-'], units: [8, 9] },
  ],
  generate(rng, { ops, units }) {
    const op = pick(rng, ops);
    const u = pick(rng, units);
    for (;;) {
      const round = rng.int(1, 7) * 10 + u;
      const other = rng.int(11, 89);
      if (ones(other) === 0 || ones(other) >= u) continue;
      if (op === '+') {
        if (round + other > 99) continue;
        const [a, b] = rng.chance(0.5) ? [round, other] : [other, round];
        return {
          key: `${a}+${b}`,
          skill: 'B7',
          prompt: { kind: 'binary', op, a, b },
          answer: a + b,
          strategy: compensation(a, '+', b),
          countingGap: ones(other),
        };
      }
      // 52 − 19: take away the near-ten number, and the result is positive.
      if (other < round + 10 - u + 1) continue;
      const a = other;
      return {
        key: `${a}-${round}`,
        skill: 'B7',
        prompt: { kind: 'binary', op, a, b: round },
        answer: a - round,
        strategy: compensation(a, '-', round),
        countingGap: u,
      };
    }
  },
  constraints: (p, { ops, units }) => {
    const q = p.prompt;
    if (q.kind !== 'binary') return ['a binary prompt'];
    const { a, b, op } = q;
    const roundable = op === '+' ? [a, b] : [b];
    return check(
      [ops.includes(op), 'operation'],
      [inRange(a, 11, 99) && inRange(b, 11, 99), 'two-digit numbers'],
      [roundable.some((n) => (units as number[]).includes(ones(n))), 'one is near a ten'],
      [op === '+' || ones(a) < ones(b), 'direct subtraction would cross a ten'],
      [inRange(p.answer, 1, 99), 'result 1..99'],
      [p.answer === (op === '+' ? a + b : a - b), 'answer'],
    );
  },
};

// ---------- B9: column sums and subtractions with carrying ----------

export interface B9Params {
  ops: ('+' | '-')[];
  /** Digits of the bigger number. */
  places: 2 | 3;
  /** How a subtraction is traced (the kid's setting can redo it the other way). */
  method: SubtractionMethod;
}

/** Number of columns that carry (+) or need 10 more on top (−). */
export function regroupings(a: number, op: '+' | '-', b: number): number {
  let n = 0;
  let carry = 0;
  for (let p = 0; p < 4; p++) {
    const top = digitAt(a, p);
    const bottom = digitAt(b, p) + (op === '-' ? carry : 0);
    if (op === '+') {
      carry = top + bottom + carry >= 10 ? 1 : 0;
      n += carry;
    } else {
      carry = top < bottom ? 1 : 0;
      n += carry;
    }
  }
  return n;
}

export const B9: Generator<B9Params> = {
  id: 'B9',
  strategies: ['column-add', 'column-sub-borrow', 'column-sub-equal'],
  defaults: { ops: ['+', '-'], places: 3, method: 'borrow' },
  levels: [
    { ops: ['+'], places: 2, method: 'borrow' },
    { ops: ['+'], places: 3, method: 'borrow' },
    { ops: ['-'], places: 2, method: 'borrow' },
    { ops: ['-'], places: 3, method: 'borrow' },
    { ops: ['+', '-'], places: 3, method: 'borrow' },
  ],
  generate(rng, { ops, places, method }) {
    const op = pick(rng, ops);
    const lo = 10 ** (places - 1);
    const hi = 10 ** places - 1;
    for (;;) {
      const a = bigNumber(rng, places, places === 3);
      const b = rng.int(Math.max(10, Math.floor(lo / 2)), hi);
      if (op === '+') {
        if (a + b > (places === 2 ? 99 : 999) || regroupings(a, '+', b) === 0) continue;
        return {
          key: `${a}+${b}:col`,
          skill: 'B9',
          prompt: { kind: 'column', op, a, b },
          answer: a + b,
          strategy: columnAdd(a, b),
          countingGap: regroupings(a, '+', b),
        };
      }
      if (b >= a || a - b < 2 || regroupings(a, '-', b) === 0) continue;
      return {
        key: `${a}-${b}:col`,
        skill: 'B9',
        prompt: { kind: 'column', op, a, b },
        answer: a - b,
        strategy: columnSub(a, b, method),
        countingGap: regroupings(a, '-', b),
      };
    }
  },
  constraints: (p, { ops, places }) => {
    const q = p.prompt;
    if (q.kind !== 'column') return ['a column prompt'];
    const { a, b, op } = q;
    const hi = 10 ** places - 1;
    return check(
      [ops.includes(op), 'operation'],
      [inRange(a, 10, hi) && inRange(b, 10, hi), 'numbers fit the columns'],
      [String(Math.max(a, b)).length === places, 'number of digits'],
      [regroupings(a, op, b) > 0, 'at least one carry (llevada)'],
      [op === '+' ? a + b <= hi : a > b, 'result fits'],
      [p.answer === (op === '+' ? a + b : a - b), 'answer'],
    );
  },
};
