import type { Rng } from './rng';

/**
 * Core domain types (ARCHITECTURE §4). core/ is pure TypeScript: no React, no
 * DOM, no Node. tsconfig.core.json and ESLint enforce this.
 */

/** CPA support levels (LEARNING §3), from most to least support. */
export type SupportLevel = 'objects' | 'picture' | 'numbers';
export const SUPPORT_LEVELS: readonly SupportLevel[] = ['objects', 'picture', 'numbers'];

/** Seeds are short strings, e.g. "k7p2x9" (ARCHITECTURE §4.1). */
export type Seed = string;

/** Skill ids follow the ladder in LEARNING §4. */
export type SkillId = 'A1' | 'A2' | 'A3' | 'A4' | 'A5' | 'A6' | 'A7' | 'A8' | 'A9' | 'A10' | 'A11';

export type StrategyId =
  | 'subitize'
  | 'five-and'
  | 'bond'
  | 'double'
  | 'half'
  | 'ten-and'
  | 'make-ten'
  | 'back-through-ten'
  /** a − b as the distance from b up to a, through the ten (A11) */
  | 'count-up'
  /** 46 + 27 = 40 + 20 + 6 + 7 */
  | 'split-tens'
  /** 52 − 27 = 52 − 20 − 7 */
  | 'jump-tens'
  /** one step, nothing to bridge (4 + 3) */
  | 'simple';

/** How a quantity is shown when the problem is "how many?". */
export type Arrangement = 'dots' | 'fingers' | 'dice' | 'tenFrame' | 'beads';

/**
 * A problem's prompt, as data. The UI renders it per locale and per support
 * level; it is never stored as text.
 */
export type Expression =
  /** "How many?" */
  | { kind: 'count'; n: number; arrangement: Arrangement }
  /** total = known + ?  (bonds, partners of 10, "16 = 10 + ?") */
  | { kind: 'missing'; total: number; known: number }
  /** a + b or a − b */
  | { kind: 'binary'; op: '+' | '-'; a: number; b: number }
  /** half of n */
  | { kind: 'half'; n: number };

/**
 * One step of a strategy. Every step is checkable arithmetic, so tests can
 * prove that the replay a kid watches really adds up (ARCHITECTURE §11).
 */
export type StrategyStep =
  /** "5 and 2 make 7" (structured quantities, teen numbers) */
  | { t: 'group'; parts: number[]; result: number }
  /** "5 splits into 2 and 3" */
  | { t: 'split'; whole: number; parts: [number, number] }
  /** "8 needs 2 to reach 10" / "13 is 3 away from 10" */
  | { t: 'gap'; from: number; to: number; gap: number }
  /** "start with the bigger number: 5 + 8 is 8 + 5" */
  | { t: 'swap'; a: number; b: number }
  | { t: 'add'; a: number; b: number; result: number }
  | { t: 'sub'; a: number; b: number; result: number }
  | { t: 'double'; n: number; result: number }
  | { t: 'half'; n: number; result: number };

export interface StrategyTrace {
  strategy: StrategyId;
  steps: StrategyStep[];
  /** The value the steps arrive at; always equals the problem's answer. */
  result: number;
}

export interface Problem {
  /** Stable key for dedupe and for the attempt log, e.g. "8+5", "10=7+?". */
  key: string;
  skill: SkillId;
  prompt: Expression;
  answer: number;
  strategy: StrategyTrace;
  /**
   * How many "counts" a kid who counts by ones would need. Counting detection
   * (LEARNING §5) looks for latency that grows with this.
   */
  countingGap: number;
}

export interface Generator<P> {
  id: SkillId;
  strategies: StrategyId[];
  defaults: P;
  /** Preset difficulty ladder, easiest first (games, placement, explore). */
  levels: P[];
  /** Must satisfy `constraints` for every seed. */
  generate(rng: Rng, params: P): Problem;
  /**
   * The generator's guarantees, as a checker (empty list = all hold). Property
   * tests run it over 1,000 seeds per level (ARCHITECTURE §11).
   */
  constraints(problem: Problem, params: P): string[];
}
