import type { Problem } from '../../core/types';

/**
 * The frog's trip for the 2-digit levels (B2, B4, B7), from the problem's
 * own strategy trace, so the hops a kid sees are the steps the engine proved.
 */
export interface FrogTrip {
  /** Where the frog sits when the problem starts. */
  start: number;
  /** Hops already on the line before the kid answers (B2: the sequence so far). */
  before: { from: number; to: number }[];
  /** Points of the trip, in order, from `start`. */
  points: number[];
  /** Hops (by index in the trip) that are only imagined: drawn dashed. */
  dashed: number[];
  /** Hops the kid may tap (one spot at a time, toward the end). */
  tappable: boolean;
}

export function tripFor(problem: Problem): FrogTrip {
  const p = problem.prompt;
  const steps = problem.strategy.steps;
  if (p.kind === 'sequence') {
    const before = p.terms.slice(1).map((to, i) => ({ from: p.terms[i]!, to }));
    const last = p.terms.at(-1)!;
    return { start: last, before, points: [last, problem.answer], dashed: [], tappable: true };
  }
  if (problem.strategy.strategy === 'compensation' && p.kind === 'binary') {
    const [gap, mid, fix] = steps;
    if (gap?.t !== 'gap' || (mid?.t !== 'add' && mid?.t !== 'sub') || fix?.t !== 'adjust')
      throw new Error('compensation trace');
    if (p.op === '+')
      return {
        start: gap.from,
        before: [],
        points: [gap.from, gap.to, mid.result, fix.result],
        dashed: [0],
        tappable: false,
      };
    return {
      start: p.a,
      before: [],
      points: [p.a, mid.result, fix.result],
      dashed: [],
      tappable: false,
    };
  }
  if (p.kind === 'binary') {
    const points = [
      p.a,
      ...steps.flatMap((s) => (s.t === 'add' || s.t === 'sub' ? [s.result] : [])),
    ];
    return { start: p.a, before: [], points, dashed: [], tappable: true };
  }
  throw new Error(`no frog trip for ${problem.key}`);
}
