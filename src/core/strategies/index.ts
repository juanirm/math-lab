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

/**
 * Bridge through ten, addition (LEARNING §2):
 * 8 + 5 → 8 needs 2 → 5 is 2 and 3 → 10 + 3 = 13.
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
  const gap = 10 - big;
  const rest = small - gap;
  steps.push(
    { t: 'gap', from: big, to: 10, gap },
    { t: 'split', whole: small, parts: [gap, rest] },
    { t: 'add', a: big, b: gap, result: 10 },
    { t: 'add', a: 10, b: rest, result: 10 + rest },
  );
  return { strategy: 'make-ten', steps, result: a + b };
}

/**
 * Bridge through ten, subtraction: 13 − 5 → 13 is 3 above 10 → 5 is 3 and 2
 * → 13 − 3 = 10 → 10 − 2 = 8.
 */
export function backThroughTen(a: number, b: number): StrategyTrace {
  const gap = a - 10;
  const rest = b - gap;
  return {
    strategy: 'back-through-ten',
    steps: [
      { t: 'gap', from: a, to: 10, gap },
      { t: 'split', whole: b, parts: [gap, rest] },
      { t: 'sub', a, b: gap, result: 10 },
      { t: 'sub', a: 10, b: rest, result: 10 - rest },
    ],
    result: a - b,
  };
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
      if (first.b !== gap.gap || first.result !== 10) errors.push('first step does not reach 10');
      if (second.a !== 10 || second.b !== split.parts[1])
        errors.push('second step does not use the rest');
    }
  }
  return errors;
}
