import type { Attempt } from './attempts';
import { SKILLS } from './skills';
import { SUPPORT_LEVELS, type SkillId, type SupportLevel } from './types';

/**
 * Mastery, counting detection and support adaptation (LEARNING §5,
 * ARCHITECTURE §4.5). All derived from attempts, so the rules can change
 * without migrating stored progress.
 */

export type Stars = 0 | 1 | 2 | 3;

export interface MasteryRules {
  /** Sliding window of recent attempts. */
  window: number;
  /** Fewest attempts in the window before any star can be earned. */
  minAttempts: number;
  /** Accuracy needed for ⭐1 and ⭐2. */
  accuracy: number;
  /** The kid's own multiplier on fluency thresholds (parent setting). */
  thresholdMultiplier: number;
}

export const DEFAULT_RULES: MasteryRules = {
  window: 20,
  minAttempts: 10,
  accuracy: 0.8,
  thresholdMultiplier: 1,
};

export function median(xs: readonly number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

const accuracy = (xs: readonly Attempt[]) => xs.filter((a) => a.correct).length / xs.length;

export interface SkillMastery {
  skill: SkillId;
  /** What the recent window shows right now. */
  current: Stars;
  attempts: number;
  accuracy: number;
  independentAccuracy: number | null;
  medianMs: number | null;
}

/**
 * Stars from the attempts of ONE skill, oldest first.
 * ⭐1 accuracy ≥ 80 % over the last 20 at any support;
 * ⭐2 the same with numbers only and no peeking;
 * ⭐3 ⭐2 plus median latency (correct, independent) under the threshold.
 */
export function skillMastery(
  skill: SkillId,
  attempts: readonly Attempt[],
  rules: MasteryRules = DEFAULT_RULES,
): SkillMastery {
  const recent = attempts.slice(-rules.window);
  const independent = attempts
    .filter((a) => a.support === 'numbers' && !a.peeked)
    .slice(-rules.window);
  const fastEnough = independent.filter((a) => a.correct).map((a) => a.latencyMs);
  const med = fastEnough.length ? median(fastEnough) : null;

  let current: Stars = 0;
  if (recent.length >= rules.minAttempts && accuracy(recent) >= rules.accuracy) {
    current = 1;
    if (independent.length >= rules.minAttempts && accuracy(independent) >= rules.accuracy) {
      current = 2;
      if (med !== null && med < SKILLS[skill].fluencyMs * rules.thresholdMultiplier) current = 3;
    }
  }
  return {
    skill,
    current,
    attempts: attempts.length,
    accuracy: recent.length ? accuracy(recent) : 0,
    independentAccuracy: independent.length ? accuracy(independent) : null,
    medianMs: med,
  };
}

/** Stars are never visibly taken away: keep the best ever (LEARNING §5). */
export function bestStars(previousBest: Stars, current: Stars): Stars {
  return Math.max(previousBest, current) as Stars;
}

// ---------- counting detection ----------

export interface CountingSignal {
  suspected: boolean;
  /** Extra milliseconds per extra "count" (least-squares slope). */
  slopeMsPerCount: number;
  medianMs: number;
  /** The kid's own fast baseline (median of correct answers with small gaps). */
  baselineMs: number;
  n: number;
}

export interface CountingRules {
  minAttempts: number;
  minDistinctGaps: number;
  /** A slope above this suggests counting by ones (ms per count). */
  slopeMs: number;
  /** ... together with a median this much slower than the baseline. */
  slowerThanBaseline: number;
  /** Gaps up to this are "easy facts" for the baseline. */
  easyGap: number;
}

export const DEFAULT_COUNTING: CountingRules = {
  minAttempts: 8,
  minDistinctGaps: 3,
  slopeMs: 300,
  slowerThanBaseline: 1.5,
  easyGap: 2,
};

/**
 * Correct but slow, and slower as the counting gap grows (8 + 5 slower than
 * 8 + 2), suggests counting by ones. Medians and a slope, no ML; a hint for
 * the parent, never shown to the kid (ARCHITECTURE §12).
 */
export function countingSignal(
  attempts: readonly Attempt[],
  rules: CountingRules = DEFAULT_COUNTING,
): CountingSignal {
  const ok = attempts.filter((a) => a.correct && !a.peeked && a.latencyMs > 0);
  const empty = {
    suspected: false,
    slopeMsPerCount: 0,
    medianMs: NaN,
    baselineMs: NaN,
    n: ok.length,
  };
  if (ok.length < rules.minAttempts) return empty;
  if (new Set(ok.map((a) => a.countingGap)).size < rules.minDistinctGaps) return empty;

  const xs = ok.map((a) => a.countingGap);
  const ys = ok.map((a) => a.latencyMs);
  const mx = xs.reduce((s, x) => s + x, 0) / xs.length;
  const my = ys.reduce((s, y) => s + y, 0) / ys.length;
  let num = 0;
  let den = 0;
  xs.forEach((x, i) => {
    num += (x - mx) * (ys[i]! - my);
    den += (x - mx) ** 2;
  });
  const slope = den === 0 ? 0 : num / den;
  const easy = ok.filter((a) => a.countingGap <= rules.easyGap).map((a) => a.latencyMs);
  const baselineMs = easy.length ? median(easy) : Math.min(...ys);
  const medianMs = median(ys);
  return {
    suspected: slope > rules.slopeMs && medianMs > baselineMs * rules.slowerThanBaseline,
    slopeMsPerCount: Math.round(slope),
    medianMs,
    baselineMs,
    n: ok.length,
  };
}

// ---------- support adaptation ----------

export interface SupportRules {
  /** Misses in a row before one level more support. */
  missesDown: number;
  /** Fast correct answers in a row before one level less support. */
  fastUp: number;
}

export const DEFAULT_SUPPORT: SupportRules = { missesDown: 2, fastUp: 5 };

/**
 * Two misses in a row → one level more support; five fast correct answers in a
 * row at the current level → one level less (ARCHITECTURE §4.5). `recent` is
 * this skill's attempts, oldest first.
 */
export function nextSupport(
  current: SupportLevel,
  recent: readonly Attempt[],
  skill: SkillId,
  rules: SupportRules = DEFAULT_SUPPORT,
  thresholdMultiplier = 1,
): SupportLevel {
  const i = SUPPORT_LEVELS.indexOf(current);
  const atLevel = recent.filter((a) => (a.offered ?? a.support) === current);
  const lastMisses = atLevel.slice(-rules.missesDown);
  if (lastMisses.length === rules.missesDown && lastMisses.every((a) => !a.correct) && i > 0) {
    return SUPPORT_LEVELS[i - 1]!;
  }
  const limit = SKILLS[skill].fluencyMs * thresholdMultiplier * 1.5;
  const lastRun = atLevel.slice(-rules.fastUp);
  if (
    lastRun.length === rules.fastUp &&
    lastRun.every((a) => a.correct && !a.peeked && a.latencyMs < limit) &&
    i < SUPPORT_LEVELS.length - 1
  ) {
    return SUPPORT_LEVELS[i + 1]!;
  }
  return current;
}
