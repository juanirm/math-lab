import type { StrategyStep, StrategyTrace } from '../types';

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
    if (small >= 10) return splitTens(a, b);
    if (small > 0 && big % 10 !== 0 && (big % 10) + small > 10) return makeTen(a, b);
    return simple(a, '+', b);
  }
  if (b > a) return null;
  if (b >= 10) return jumpTens(a, b);
  if (a >= 10 && b > a % 10 && a % 10 !== 0) return backThroughTen(a, b);
  return simple(a, '-', b);
}

/** The value a step produces (what the next step builds on). */
export function stepOutput(step: StrategyStep): number | null {
  switch (step.t) {
    case 'group':
    case 'add':
    case 'sub':
    case 'double':
    case 'half':
      return step.result;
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
  if (trace.strategy === 'count-up') {
    const [g1, g2, sum] = trace.steps;
    if (g1?.t !== 'gap' || g2?.t !== 'gap' || sum?.t !== 'add')
      errors.push('unexpected step order');
    else if (g1.to !== g2.from || sum.a !== g1.gap || sum.b !== g2.gap)
      errors.push('jumps do not chain');
  }
  return errors;
}
