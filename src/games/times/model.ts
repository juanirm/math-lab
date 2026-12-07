import { tableFact } from '../../core/strategies';
import type { Expression, Problem, StrategyTrace } from '../../core/types';

/**
 * What a Track C picture shows at one moment (pure, so it can be tested).
 * Every problem is shown as an array or as plates; the "beats" are the
 * moments the picture moves through, one per tap (objects level) or by
 * themselves (picture level).
 */
export type TimesScene =
  | {
      kind: 'array';
      rows: number;
      cols: number;
      bands?: number[];
      faded?: number;
      groups?: boolean;
      split?: number | null;
      lit?: number;
      tally?: boolean;
    }
  | { kind: 'plates'; plates: number; each: number; pile: number };

export type TimesPrompt = Extract<Expression, { kind: 'groups' | 'times' | 'divide' }>;

export function isTimes(p: Expression): p is TimesPrompt {
  return p.kind === 'groups' || p.kind === 'times' || p.kind === 'divide';
}

/** Which factor is the table the trace explains (¿Cómo se hace? may pick b). */
export function tableOf(a: number, b: number, trace: StrategyTrace): { table: number; n: number } {
  const same = (x: StrategyTrace) => JSON.stringify(x.steps) === JSON.stringify(trace.steps);
  if (a <= 10 && b <= 10 && !same(tableFact(a, b)) && same(tableFact(b, a)))
    return { table: b, n: a };
  return { table: a, n: b };
}

/** Columns of a table's array after k steps of its trick (k = 0: the plain array). */
export function tableStage(
  table: number,
  k: number,
): { cols: number; bands?: number[]; faded?: number } {
  const plain = { cols: table };
  const stages: Record<number, { cols: number; bands?: number[]; faded?: number }[]> = {
    2: [{ cols: 2, bands: [1, 1] }],
    4: [
      { cols: 2, bands: [1, 1] },
      { cols: 4, bands: [2, 2] },
    ],
    8: [
      { cols: 2, bands: [1, 1] },
      { cols: 4, bands: [2, 2] },
      { cols: 8, bands: [4, 4] },
    ],
    3: [
      { cols: 2, bands: [1, 1] },
      { cols: 3, bands: [2, 1] },
    ],
    6: [
      { cols: 2, bands: [1, 1] },
      { cols: 3, bands: [2, 1] },
      { cols: 6, bands: [3, 3] },
    ],
    5: [{ cols: 10 }, { cols: 5, faded: 5 }],
    9: [{ cols: 10 }, { cols: 9, faded: 1 }],
    7: [{ cols: 5 }, { cols: 7, bands: [5, 2] }, { cols: 7, bands: [5, 2] }],
  };
  if (k === 0) return plain;
  const list = stages[table];
  return list ? list[Math.min(k, list.length) - 1]! : plain;
}

/** How many beats the picture has for this problem. */
export function beatCount(problem: Pick<Problem, 'prompt' | 'strategy'>): number {
  const p = problem.prompt;
  const s = problem.strategy;
  if (p.kind === 'groups') return p.groups;
  if (p.kind === 'divide') return p.b === 0 ? 0 : p.a / p.b;
  if (p.kind !== 'times') return 0;
  if (s.strategy === 'skip-count') return p.a;
  return s.steps.length;
}

/** The picture after `beat` beats (0 = before any). */
export function timesScene(
  problem: Pick<Problem, 'prompt' | 'strategy'>,
  beat: number,
): TimesScene | null {
  const p = problem.prompt;
  const s = problem.strategy;
  if (p.kind === 'groups')
    return { kind: 'array', rows: p.groups, cols: p.size, groups: true, lit: beat, tally: true };
  if (p.kind === 'divide') {
    const q = p.b === 0 ? 0 : p.a / p.b;
    const k = Math.min(beat, q);
    if (p.form === 'share') return { kind: 'plates', plates: p.b, each: k, pile: p.a - k * p.b };
    // Missing factor: rows of the divisor until the dividend is reached.
    return { kind: 'array', rows: Math.max(k, 1), cols: p.b, lit: k, tally: true };
  }
  if (p.kind !== 'times') return null;
  if (s.strategy === 'skip-count')
    return { kind: 'array', rows: p.a, cols: p.b, lit: beat, tally: true };
  if (s.strategy === 'split-array') {
    const split = s.steps[0]?.t === 'split' ? s.steps[0].parts[0] : null;
    // Beat 2 lights the first part, beat 3 (and after) the whole array.
    const lit = beat >= 3 ? p.a : beat === 2 ? (split ?? 0) : 0;
    return { kind: 'array', rows: p.a, cols: p.b, split: beat >= 1 ? split : null, lit };
  }
  const { table, n } = tableOf(p.a, p.b, s);
  return { kind: 'array', rows: n, ...tableStage(table, beat) };
}

/** The beat a strategy step belongs to (for the replay's picture of each step). */
export function beatOfStep(problem: Pick<Problem, 'prompt' | 'strategy'>, step: number): number {
  const p = problem.prompt;
  const s = problem.strategy;
  if (p.kind === 'groups' || (p.kind === 'times' && s.strategy === 'skip-count'))
    return beatCount(problem);
  if (p.kind === 'divide') return beatCount(problem);
  return step + 1;
}
