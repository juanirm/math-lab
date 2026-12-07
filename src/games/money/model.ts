import { changeStops } from '../../core/strategies';
import { EURO_PIECES, type Expression, type Problem } from '../../core/types';

/**
 * What the Track D help shows at each step (pure, so it can be tested). The
 * help moves one step per "Siguiente paso" (DECISIONS 2026-12-07-017).
 */
export type MoneyPrompt = Extract<Expression, { kind: 'money' | 'pay' | 'change' }>;

export function isMoneyPrompt(p: Expression): p is MoneyPrompt {
  return p.kind === 'money' || p.kind === 'pay' || p.kind === 'change';
}

export type MoneyScene =
  /** Coins and notes biggest first; the first `lit` are counted, the rest wait. */
  | { kind: 'row'; pieces: number[]; lit: number }
  /** The change on an open line, from the price up to the money paid. */
  | { kind: 'line'; stops: number[]; shown: number };

/** The coins and notes the steps take, in order (count and pay), from the trace. */
export function stepPieces(problem: Pick<Problem, 'strategy'>): number[] {
  return problem.strategy.steps.flatMap((s) => (s.t === 'take' ? [s.value] : []));
}

/** How many steps the help has. */
export function moneyBeats(problem: Pick<Problem, 'prompt' | 'strategy'>): number {
  return problem.strategy.steps.length;
}

/** The help picture after `beat` steps (0 = before any). */
export function moneyScene(
  problem: Pick<Problem, 'prompt' | 'strategy'>,
  beat: number,
): MoneyScene | null {
  const p = problem.prompt;
  if (p.kind === 'money') {
    // The purse sorted biggest first, counted one piece per step.
    return { kind: 'row', pieces: stepPieces(problem), lit: beat };
  }
  if (p.kind === 'pay') {
    // The way to pay, one more piece per step.
    return { kind: 'row', pieces: stepPieces(problem).slice(0, Math.max(beat, 0)), lit: beat };
  }
  if (p.kind === 'change') {
    const stops = changeStops(p.price, p.paid);
    return { kind: 'line', stops, shown: Math.min(beat, stops.length - 1) };
  }
  return null;
}

/**
 * The coins and notes in the kid's purse. Paying: the pieces of the level up
 * to the price, and the next one up, so the kid decides that it is too much.
 * Change: every piece smaller than the money paid, down to the smallest step
 * of the prices.
 */
export function walletFor(
  problem: Pick<Problem, 'prompt' | 'strategy'>,
  pieces?: number[],
): number[] {
  const p = problem.prompt;
  if (p.kind === 'pay') {
    const smallest = Math.min(...stepPieces(problem));
    const from = pieces ?? EURO_PIECES.filter((v) => v >= smallest);
    const above = from.filter((v) => v > p.price).sort((a, b) => a - b)[0];
    return from.filter((v) => v <= p.price || v === above);
  }
  if (p.kind === 'change') {
    const change = p.paid - p.price;
    const unit = change % 10 !== 0 ? 5 : change % 100 !== 0 ? 10 : 100;
    return EURO_PIECES.filter((v) => v >= unit && v < p.paid && v % unit === 0);
  }
  return [];
}
