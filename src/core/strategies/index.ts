import type { Place, StrategyStep, StrategyTrace, SubtractionMethod } from '../types';

/**
 * Trace builders (ARCHITECTURE §4.2): the strategy each generator teaches,
 * as data. The UI turns them into replays and spoken sentences.
 */

/** 7 → "5 and 2" (5-structured quantities). */
export function fiveAnd(n: number): StrategyTrace {
  if (n <= 5)
    return { strategy: 'subitize', steps: [{ t: 'group', parts: [n], result: n }], result: n };
  return {
    strategy: 'five-and',
    steps: [{ t: 'group', parts: [5, n - 5], result: n }],
    result: n,
  };
}

/** total = known + ?  → "total splits into known and answer". */
export function bond(total: number, known: number): StrategyTrace {
  const answer = total - known;
  return {
    strategy: 'bond',
    steps: [{ t: 'split', whole: total, parts: [known, answer] }],
    result: answer,
  };
}

export function double(n: number): StrategyTrace {
  return { strategy: 'double', steps: [{ t: 'double', n, result: 2 * n }], result: 2 * n };
}

export function half(n: number): StrategyTrace {
  return { strategy: 'half', steps: [{ t: 'half', n, result: n / 2 }], result: n / 2 };
}

/** 10 + 6 = 16, or 16 = 10 + 6. */
export function tenAnd(ones: number): StrategyTrace {
  return {
    strategy: 'ten-and',
    steps: [{ t: 'group', parts: [10, ones], result: 10 + ones }],
    result: 10 + ones,
  };
}

/** The next ten above n (8 → 10, 38 → 40). */
const nextTen = (n: number) => Math.floor(n / 10) * 10 + 10;
/** The ten at or below n (13 → 10, 42 → 40). */
const tenBelow = (n: number) => Math.floor(n / 10) * 10;

/**
 * Bridge through ten, addition (LEARNING §2), for the next ten above the
 * bigger number: 8 + 5 → 8 needs 2 → 5 is 2 and 3 → 10 + 3 = 13; and the
 * same idea one decade up (B5): 38 + 7 → 38 needs 2 → 40 + 5 = 45.
 * With the smaller number first (5 + 8) the trace swaps first.
 */
export function makeTen(a: number, b: number): StrategyTrace {
  const steps: StrategyStep[] = [];
  let big = a;
  let small = b;
  if (b > a) {
    steps.push({ t: 'swap', a, b });
    big = b;
    small = a;
  }
  const ten = nextTen(big);
  const gap = ten - big;
  const rest = small - gap;
  steps.push(
    { t: 'gap', from: big, to: ten, gap },
    { t: 'split', whole: small, parts: [gap, rest] },
    { t: 'add', a: big, b: gap, result: ten },
    { t: 'add', a: ten, b: rest, result: ten + rest },
  );
  return { strategy: 'make-ten', steps, result: a + b };
}

/**
 * Bridge through ten, subtraction: 13 − 5 → 13 is 3 above 10 → 5 is 3 and 2
 * → 13 − 3 = 10 → 10 − 2 = 8. Also one decade up: 42 − 7 → 42 − 2 − 5.
 */
export function backThroughTen(a: number, b: number): StrategyTrace {
  const ten = tenBelow(a);
  const gap = a - ten;
  const rest = b - gap;
  return {
    strategy: 'back-through-ten',
    steps: [
      { t: 'gap', from: a, to: ten, gap },
      { t: 'split', whole: b, parts: [gap, rest] },
      { t: 'sub', a, b: gap, result: ten },
      { t: 'sub', a: ten, b: rest, result: ten - rest },
    ],
    result: a - b,
  };
}

/**
 * Subtraction as distance (A11): 13 − 8 → from 8 to 10 is 2 → from 10 to 13
 * is 3 → 2 + 3 = 5. The frog in Saltos de Rana jumps exactly these.
 */
export function countUp(a: number, b: number): StrategyTrace {
  const ten = nextTen(b) <= a ? nextTen(b) : a;
  const first = ten - b;
  const second = a - ten;
  return {
    strategy: 'count-up',
    steps: [
      { t: 'gap', from: b, to: ten, gap: first },
      { t: 'gap', from: ten, to: a, gap: second },
      { t: 'add', a: first, b: second, result: a - b },
    ],
    result: a - b,
  };
}

/** 46 + 27 → 40 + 20 = 60 → 6 + 7 = 13 → 60 + 13 = 73 (B6). */
export function splitTens(a: number, b: number): StrategyTrace {
  const ta = tenBelow(a);
  const tb = tenBelow(b);
  const oa = a - ta;
  const ob = b - tb;
  return {
    strategy: 'split-tens',
    steps: [
      { t: 'split', whole: a, parts: [ta, oa] },
      { t: 'split', whole: b, parts: [tb, ob] },
      { t: 'add', a: ta, b: tb, result: ta + tb },
      { t: 'add', a: oa, b: ob, result: oa + ob },
      { t: 'add', a: ta + tb, b: oa + ob, result: a + b },
    ],
    result: a + b,
  };
}

/** 52 − 27 → take the tens: 52 − 20 = 32 → then the ones, through the ten if needed. */
export function jumpTens(a: number, b: number): StrategyTrace {
  const tb = tenBelow(b);
  const ob = b - tb;
  const mid = a - tb;
  const steps: StrategyStep[] = [
    { t: 'split', whole: b, parts: [tb, ob] },
    { t: 'sub', a, b: tb, result: mid },
  ];
  if (ob > 0 && mid % 10 < ob && mid >= 10) steps.push(...backThroughTen(mid, ob).steps);
  else if (ob > 0) steps.push({ t: 'sub', a: mid, b: ob, result: mid - ob });
  return { strategy: 'jump-tens', steps, result: a - b };
}

export function simple(a: number, op: '+' | '-', b: number): StrategyTrace {
  const result = op === '+' ? a + b : a - b;
  return {
    strategy: 'simple',
    steps: [op === '+' ? { t: 'add', a, b, result } : { t: 'sub', a, b, result }],
    result,
  };
}

/**
 * "¿Cómo se hace?" (DESIGN §3.3): the strategy for any a ± b the kid types,
 * up to 99 ± 99. Null when it can't explain it (negative results, too big).
 */
export function explain(a: number, op: '+' | '-', b: number): StrategyTrace | null {
  const ok = (n: number) => Number.isInteger(n) && n >= 0 && n <= 99;
  if (!ok(a) || !ok(b)) return null;
  if (op === '+') {
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    if (a + b <= 99 && b % 10 === 0 && b >= 10 && b <= 50 && a % 10 !== 0)
      return tensJumps(a, '+', b);
    if (small >= 10) return splitTens(a, b);
    if (small > 0 && big % 10 !== 0 && (big % 10) + small > 10) return makeTen(a, b);
    return simple(a, '+', b);
  }
  if (b > a) return null;
  if (b % 10 === 0 && b >= 10 && b <= 50 && a % 10 !== 0) return tensJumps(a, '-', b);
  if (b >= 10) return jumpTens(a, b);
  if (a >= 10 && b > a % 10 && a % 10 !== 0) return backThroughTen(a, b);
  return simple(a, '-', b);
}

// ---------- Track B: place value, tens, columns ----------

/** The digits of n, highest place first, padded to `places` (347, 4 → [0, 3, 4, 7]). */
export function digitsOf(n: number, places = String(n).length): number[] {
  return String(n).padStart(places, '0').split('').map(Number);
}

/** The digit of n at a place (347, 1 → 4). */
export const digitAt = (n: number, place: number) => Math.floor(n / 10 ** place) % 10;

/** 347 → "3 hundreds, 4 tens and 7 units" (B1, B8). */
export function placeValue(n: number, places?: number): StrategyTrace {
  return {
    strategy: 'place-value',
    steps: [{ t: 'place', n, digits: digitsOf(n, places) }],
    result: n,
  };
}

/** "In 347, which digit is in the tens?" → 347 is 3 h, 4 t, 7 u → 4. */
export function digitOf(n: number, place: Place, places?: number): StrategyTrace {
  const digit = digitAt(n, place);
  return {
    strategy: 'place-value',
    steps: [
      { t: 'place', n, digits: digitsOf(n, places) },
      { t: 'digit', n, place, digit },
    ],
    result: digit,
  };
}

/**
 * "3 tens and 17 units": 17 is 10 and 7 → 10 units make 1 ten → 4 tens and
 * 7 units, 47. Counts highest place first; only the units may be 10 or more.
 */
export function buildNumber(counts: { place: Place; count: number }[]): StrategyTrace {
  const n = counts.reduce((s, c) => s + c.count * 10 ** c.place, 0);
  const places = Math.max(...counts.map((c) => c.place)) + 1;
  const units = counts.find((c) => c.place === 0)?.count ?? 0;
  const steps: StrategyStep[] = [];
  if (units >= 10) {
    steps.push({ t: 'split', whole: units, parts: [10, units - 10] }, { t: 'trade', place: 0 });
  }
  steps.push({ t: 'place', n, digits: digitsOf(n, places) });
  return { strategy: 'place-value', steps, result: n };
}

/**
 * Jumps of ten (B2, B4): 47 + 30 → 57 → 67 → 77, one +10 each. Only the
 * tens change; the units stay.
 */
export function tensJumps(a: number, op: '+' | '-', b: number): StrategyTrace {
  const steps: StrategyStep[] = [];
  let at = a;
  for (let k = 0; k < b / 10; k++) {
    const next = op === '+' ? at + 10 : at - 10;
    steps.push(
      op === '+'
        ? { t: 'add', a: at, b: 10, result: next }
        : { t: 'sub', a: at, b: 10, result: next },
    );
    at = next;
  }
  return { strategy: 'tens-jumps', steps, result: at };
}

/** "23, 33, 43, ?": the step between terms is 10, so one more jump. */
export function nextInSequence(terms: number[]): StrategyTrace {
  const [x, y] = terms as [number, number];
  const last = terms.at(-1)!;
  const up = y > x;
  return {
    strategy: 'tens-jumps',
    steps: [
      { t: 'gap', from: x, to: y, gap: Math.abs(y - x) },
      up
        ? { t: 'add', a: last, b: y - x, result: last + (y - x) }
        : { t: 'sub', a: last, b: x - y, result: last - (x - y) },
    ],
    result: last + (y - x),
  };
}

/**
 * Where does 68 go on 0–100? Between 50 and 100 (right half), then between
 * 60 and 70 (B3). A round ten needs only the first step.
 */
export function locate(n: number, min: number, max: number): StrategyTrace {
  const mid = (min + max) / 2;
  const steps: StrategyStep[] = [
    n < mid ? { t: 'between', n, lo: min, hi: mid } : { t: 'between', n, lo: mid, hi: max },
  ];
  const ten = Math.floor(n / 10) * 10;
  if (n % 10 !== 0) steps.push({ t: 'between', n, lo: ten, hi: ten + 10 });
  return { strategy: 'locate', steps, result: n };
}

/**
 * Compensation (B7). Addition: 49 + 26 → 49 needs 1 to make 50 → 50 + 26 =
 * 76 → we added 1 too many: 76 − 1 = 75. Subtraction: 52 − 19 → 19 needs 1
 * to make 20 → 52 − 20 = 32 → we took 1 too many: 32 + 1 = 33. The number
 * rounded is the one closest above a ten (for − always the one taken away).
 */
export function compensation(a: number, op: '+' | '-', b: number): StrategyTrace {
  const up = (n: number) => Math.ceil(n / 10) * 10;
  if (op === '+') {
    const roundA = up(a) - a <= up(b) - b;
    const t = roundA ? a : b;
    const other = roundA ? b : a;
    const r = up(t);
    const d = r - t;
    return {
      strategy: 'compensation',
      steps: [
        { t: 'gap', from: t, to: r, gap: d },
        { t: 'add', a: r, b: other, result: r + other },
        { t: 'adjust', op: '-', a: r + other, b: d, result: a + b },
      ],
      result: a + b,
    };
  }
  const r = up(b);
  const d = r - b;
  return {
    strategy: 'compensation',
    steps: [
      { t: 'gap', from: b, to: r, gap: d },
      { t: 'sub', a, b: r, result: a - r },
      { t: 'adjust', op: '+', a: a - r, b: d, result: a - b },
    ],
    result: a - b,
  };
}

const placesOf = (...ns: number[]) => Math.max(...ns.map((n) => String(n).length));

/** The final step of a column trace: the result read as a number. */
const resultStep = (n: number): StrategyStep => ({ t: 'place', n, digits: digitsOf(n) });

/** 365 + 278 in columns, units first, carrying (*llevadas*) (B9). */
export function columnAdd(a: number, b: number): StrategyTrace {
  const steps: StrategyStep[] = [];
  let carry = 0;
  const places = placesOf(a, b);
  for (let p = 0; p < places || carry > 0; p++) {
    const top = digitAt(a, p);
    const bottom = digitAt(b, p);
    const value = top + bottom + carry;
    const digit = value % 10;
    const out = (value - digit) / 10;
    steps.push({
      t: 'col',
      op: '+',
      place: p as Place,
      top,
      bottom,
      extra: carry,
      value,
      digit,
      carry: out,
    });
    carry = out;
  }
  steps.push(resultStep(a + b));
  return { strategy: 'column-add', steps, result: a + b };
}

/**
 * Column subtraction, either way (LEARNING §7). Borrowing: when the top
 * digit is too small, change 1 from the next place into 10 (through zeros
 * if needed: 403 − 128). Equal additions (*me llevo una*): put 10 more on
 * top, then 1 more on the next bottom digit.
 */
export function columnSub(a: number, b: number, method: SubtractionMethod): StrategyTrace {
  const steps: StrategyStep[] = [];
  const places = placesOf(a, b);
  if (method === 'borrow') {
    const tops = Array.from({ length: places + 1 }, (_, p) => digitAt(a, p));
    const borrowAt = (p: number) => {
      if (tops[p + 1] === 0) borrowAt(p + 1);
      steps.push({ t: 'borrow', place: p as Place, top: tops[p]!, nextTop: tops[p + 1]! });
      tops[p] = tops[p]! + 10;
      tops[p + 1] = tops[p + 1]! - 1;
    };
    for (let p = 0; p < places; p++) {
      const bottom = digitAt(b, p);
      if (tops[p]! < bottom) borrowAt(p);
      const top = tops[p]!;
      steps.push({
        t: 'col',
        op: '-',
        place: p as Place,
        top,
        bottom,
        extra: 0,
        value: top - bottom,
        digit: top - bottom,
        carry: 0,
      });
    }
  } else {
    let carry = 0;
    for (let p = 0; p < places; p++) {
      const top = digitAt(a, p);
      const bottom = digitAt(b, p);
      const out = top < bottom + carry ? 1 : 0;
      const value = top + 10 * out - bottom - carry;
      steps.push({
        t: 'col',
        op: '-',
        place: p as Place,
        top,
        bottom,
        extra: carry,
        value,
        digit: value,
        carry: out,
      });
      carry = out;
    }
  }
  steps.push(resultStep(a - b));
  return {
    strategy: method === 'borrow' ? 'column-sub-borrow' : 'column-sub-equal',
    steps,
    result: a - b,
  };
}

/**
 * "¿Cómo se hace?" in columns: any a ± b up to 9.999 (null for a negative
 * result or numbers out of range).
 */
export function explainColumns(
  a: number,
  op: '+' | '-',
  b: number,
  method: SubtractionMethod,
): StrategyTrace | null {
  const ok = (n: number) => Number.isInteger(n) && n >= 0 && n <= 9999;
  if (!ok(a) || !ok(b)) return null;
  if (op === '+') return ok(a + b) ? columnAdd(a, b) : null;
  return b > a ? null : columnSub(a, b, method);
}

/** The value a step produces (what the next step builds on). */
export function stepOutput(step: StrategyStep): number | null {
  switch (step.t) {
    case 'group':
    case 'add':
    case 'sub':
    case 'double':
    case 'half':
    case 'adjust':
      return step.result;
    case 'place':
    case 'between':
      return step.n;
    case 'digit':
      return step.digit;
    case 'col':
      return step.digit;
    case 'trade':
    case 'borrow':
      return null;
    case 'split':
      return step.parts[1];
    case 'gap':
      return step.gap;
    case 'swap':
      return null;
  }
}

/**
 * Checks that every step is true arithmetic and that the trace ends on its
 * result. Returns a list of problems (empty = consistent).
 */
export function verifyTrace(trace: StrategyTrace): string[] {
  const errors: string[] = [];
  trace.steps.forEach((s, i) => {
    const bad = (msg: string) => errors.push(`step ${i} (${s.t}): ${msg}`);
    const nonNeg = (...xs: number[]) => xs.every((x) => Number.isInteger(x) && x >= 0);
    switch (s.t) {
      case 'group':
        if (s.parts.reduce((x, y) => x + y, 0) !== s.result || !nonNeg(...s.parts)) bad('parts');
        break;
      case 'split':
        if (s.parts[0] + s.parts[1] !== s.whole || !nonNeg(...s.parts)) bad('parts');
        break;
      case 'gap':
        if (Math.abs(s.to - s.from) !== s.gap) bad('gap');
        break;
      case 'swap':
        break;
      case 'add':
        if (s.a + s.b !== s.result) bad('sum');
        break;
      case 'sub':
        if (s.a - s.b !== s.result || s.result < 0) bad('difference');
        break;
      case 'double':
        if (2 * s.n !== s.result) bad('double');
        break;
      case 'half':
        if (s.n / 2 !== s.result || !Number.isInteger(s.result)) bad('half');
        break;
      case 'place': {
        const ok = s.digits.every((d) => Number.isInteger(d) && d >= 0 && d <= 9);
        const value = s.digits.reduce((acc, d) => acc * 10 + d, 0);
        if (!ok || value !== s.n) bad('digits');
        break;
      }
      case 'digit':
        if (digitAt(s.n, s.place) !== s.digit) bad('digit');
        break;
      case 'trade':
        break;
      case 'between':
        if (!(s.lo <= s.n && s.n <= s.hi)) bad('not between');
        break;
      case 'adjust':
        if ((s.op === '+' ? s.a + s.b : s.a - s.b) !== s.result || s.result < 0) bad('adjust');
        break;
      case 'col': {
        const digits = [s.top, s.bottom, s.digit].every((d) => Number.isInteger(d) && d >= 0);
        if (!digits || s.top > 19 || s.bottom > 9 || s.extra < 0 || s.extra > 1) bad('digits');
        if (s.op === '+') {
          if (s.value !== s.top + s.bottom + s.extra) bad('sum');
          if (s.digit !== s.value % 10 || s.carry !== (s.value - s.digit) / 10) bad('carry');
        } else {
          if (s.value !== s.top + 10 * s.carry - s.bottom - s.extra) bad('difference');
          if (s.value < 0 || s.value > 9 || s.digit !== s.value) bad('digit');
          if (s.carry !== 0 && s.carry !== 1) bad('carry');
        }
        break;
      }
      case 'borrow':
        if (s.nextTop < 1 || s.nextTop > 10 || s.top < 0 || s.top > 9) bad('borrow');
        break;
    }
  });
  const last = trace.steps.at(-1);
  if (!last || stepOutput(last) !== trace.result) errors.push('last step does not give the result');

  // Chained strategies: each step uses what the previous ones produced.
  if (trace.strategy === 'make-ten' || trace.strategy === 'back-through-ten') {
    const core = trace.steps.filter((s) => s.t !== 'swap');
    const [gap, split, first, second] = core;
    if (
      gap?.t !== 'gap' ||
      split?.t !== 'split' ||
      (first?.t !== 'add' && first?.t !== 'sub') ||
      (second?.t !== 'add' && second?.t !== 'sub')
    ) {
      errors.push('unexpected step order');
    } else {
      if (split.parts[0] !== gap.gap) errors.push('split does not use the gap');
      if (first.b !== gap.gap || first.result !== gap.to)
        errors.push('first step does not reach the ten');
      if (second.a !== gap.to || second.b !== split.parts[1])
        errors.push('second step does not use the rest');
    }
  }
  if (trace.strategy === 'compensation') {
    const [gap, mid, fix] = trace.steps;
    if (gap?.t !== 'gap' || (mid?.t !== 'add' && mid?.t !== 'sub') || fix?.t !== 'adjust')
      errors.push('unexpected step order');
    else if (
      (mid.t === 'add' ? mid.a : mid.b) !== gap.to ||
      fix.a !== mid.result ||
      fix.b !== gap.gap ||
      fix.op !== (mid.t === 'add' ? '-' : '+')
    )
      errors.push('the fix does not undo the rounding');
  }
  if (trace.strategy === 'tens-jumps') {
    const jumps = trace.steps.filter((s) => s.t === 'add' || s.t === 'sub');
    jumps.forEach((j, i) => {
      if (j.b % 10 !== 0) errors.push('a jump that is not tens');
      const prev = jumps[i - 1];
      if (prev && prev.result !== j.a) errors.push('jumps do not chain');
    });
  }
  if (trace.strategy.startsWith('column-')) {
    const cols = trace.steps.filter((s) => s.t === 'col');
    const last = trace.steps.at(-1);
    cols.forEach((c, i) => {
      if (c.place !== i) errors.push('columns out of order');
      const prev = cols[i - 1];
      if (trace.strategy !== 'column-sub-borrow' && c.extra !== (prev?.carry ?? 0))
        errors.push('the carry is lost');
      if (trace.strategy === 'column-sub-borrow' && (c.extra !== 0 || c.carry !== 0))
        errors.push('borrowing carries nothing');
    });
    const fromCols = cols.reduce((n, c) => n + c.digit * 10 ** c.place, 0);
    if (last?.t !== 'place' || fromCols !== trace.result)
      errors.push('columns do not give the result');
  }
  if (trace.strategy === 'count-up') {
    const [g1, g2, sum] = trace.steps;
    if (g1?.t !== 'gap' || g2?.t !== 'gap' || sum?.t !== 'add')
      errors.push('unexpected step order');
    else if (g1.to !== g2.from || sum.a !== g1.gap || sum.b !== g2.gap)
      errors.push('jumps do not chain');
  }
  return errors;
}
