import type { Problem } from './types';

export type Misconception =
  /** One off: typical slip when counting by ones. */
  | 'off-by-one'
  /** Ten off on a bridging problem: lost the ten. */
  | 'off-by-ten'
  /** Added instead of subtracting, or the reverse. */
  | 'wrong-operation'
  /** Answered with a number already on screen (e.g. the known part). */
  | 'echoed-number';

export interface CheckResult {
  correct: boolean;
  misconception?: Misconception;
}

/** check(problem, response) (ARCHITECTURE §4.3). */
export function check(problem: Problem, response: number): CheckResult {
  if (response === problem.answer) return { correct: true };
  const misconception = detect(problem, response);
  return misconception ? { correct: false, misconception } : { correct: false };
}

function detect(problem: Problem, r: number): Misconception | undefined {
  const p = problem.prompt;
  if (p.kind === 'binary') {
    if (p.op === '-' && r === p.a + p.b) return 'wrong-operation';
    if (p.op === '+' && r === Math.abs(p.a - p.b)) return 'wrong-operation';
  }
  if ((problem.skill === 'A8' || problem.skill === 'A9') && Math.abs(r - problem.answer) === 10) {
    return 'off-by-ten';
  }
  const onScreen =
    p.kind === 'missing' ? [p.total, p.known] : p.kind === 'binary' ? [p.a, p.b] : [];
  if (onScreen.includes(r)) return 'echoed-number';
  if (Math.abs(r - problem.answer) === 1) return 'off-by-one';
  return undefined;
}

/**
 * Plausible wrong answers, most tempting first (the misconceptions above),
 * within `range`, without the answer.
 */
export function distractors(problem: Problem, range: [number, number] = [0, 20]): number[] {
  const a = problem.answer;
  const p = problem.prompt;
  const candidates = [
    a + 1,
    a - 1,
    p.kind === 'binary' ? (p.op === '+' ? Math.abs(p.a - p.b) : p.a + p.b) : a + 2,
    problem.skill === 'A8' || problem.skill === 'A9' ? a + 10 : a - 2,
    a + 2,
    a - 2,
    a + 3,
    a - 3,
    a + 4,
    a - 4,
    a + 5,
    a - 5,
    a + 6,
    a - 6,
  ];
  const out: number[] = [];
  for (const c of candidates) {
    if (c >= range[0] && c <= range[1] && c !== a && !out.includes(c)) out.push(c);
  }
  return out;
}

/**
 * Answer choices for tap-to-answer games: the answer plus the most plausible
 * distractors, shuffled by the caller's order function.
 */
export function choicesFor(
  problem: Problem,
  count: number,
  order: <T>(xs: readonly T[]) => T[],
  range: [number, number] = [0, 20],
): number[] {
  return order([problem.answer, ...distractors(problem, range).slice(0, count - 1)]);
}

/**
 * Two sets of choices that agree: `many` to answer from memory (harder to
 * guess), and `few`, a subset of `many` with the most tempting distractors,
 * once the help is on screen. Both keep the same on-screen order.
 */
export function choiceSets(
  problem: Problem,
  order: <T>(xs: readonly T[]) => T[],
  range: [number, number] = [0, 20],
  sizes: { many: number; few: number } = { many: 8, few: 4 },
): { many: number[]; few: number[] } {
  const d = distractors(problem, range);
  const many = order([problem.answer, ...d.slice(0, sizes.many - 1)]);
  const keep = new Set([problem.answer, ...d.slice(0, sizes.few - 1)]);
  return { many, few: many.filter((x) => keep.has(x)) };
}
