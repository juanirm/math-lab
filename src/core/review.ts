import type { Problem } from './types';

/**
 * "Repasar fallos": after a round, the kid can look again at the problems
 * that went wrong (DECISIONS 2026-12-08-001). Pure: the UI passes the answers.
 */

export interface Mistake {
  problem: Problem;
  /** What the kid answered first (null: no answer, e.g. "no lo sé"). */
  given: number | null;
}

/** A review stays short: a hard day should not turn into a second round. */
export const REVIEW_MAX = 5;

export interface Answer {
  problem: Problem;
  correct: boolean;
  response: number | null;
}

/**
 * The problems missed at the first try, once each, in the order they came.
 * A problem answered right first and wrong later (a retry) is not a mistake.
 */
export function roundMistakes(answers: readonly Answer[], max = REVIEW_MAX): Mistake[] {
  const seen = new Set<string>();
  const out: Mistake[] = [];
  for (const a of answers) {
    const key = `${a.problem.skill}:${a.problem.key}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!a.correct) out.push({ problem: a.problem, given: a.response });
  }
  return out.slice(0, max);
}
