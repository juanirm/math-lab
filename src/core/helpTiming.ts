import type { Attempt } from './attempts';
import { median } from './mastery';
import { SKILLS } from './skills';
import type { SkillId } from './types';

/**
 * When the help appears by itself, per kid and per skill (DECISIONS
 * 2026-12-07-027). There are no published answer times per age for problems
 * like these (only for single-digit facts), so:
 *
 * 1. A starting estimate from the kid's age: the skill's "fluent" time,
 *    longer for younger kids (about 13 % per year, as in the fact-retrieval
 *    studies), spread like a log-normal to reach the chosen percentile.
 * 2. The kid's own times, once there are some: the help comes when the kid
 *    has taken longer than in P % of their own answers on that skill.
 *    Answers with help, and wrong ones, only say "not solved yet by then"
 *    (right-censored), so help coming earlier can't make it come earlier
 *    still.
 *
 * Pure: the UI passes the attempt log in. Nothing here leaves the device.
 */

/** Birth month and year only (no day): month 1–12. */
export interface BirthMonth {
  year: number;
  month: number;
}

export type HelpPercentile = 50 | 75 | 90;
export const HELP_PERCENTILES: readonly HelpPercentile[] = [50, 75, 90];

/** The age the skill times are set for: the middle of 3º de primaria. */
export const REFERENCE_AGE_MONTHS = 8 * 12 + 6;
/** Fact retrieval gets about 13 % faster per school year (4º → 6º: 1,3 s → 1,0 s). */
const PER_YEAR = 0.13;
/** How spread answer times are (log-normal σ): p75 ≈ 1,4 × median, p90 ≈ 1,9 ×. */
const SIGMA = 0.5;
const Z: Record<HelpPercentile, number> = { 50: 0, 75: 0.674, 90: 1.282 };

/** Own answers needed before the kid's times fully replace the estimate. */
export const FULL_WEIGHT_AT = 15;
/** The help never comes sooner or later than this. */
export const MIN_DELAY_MS = 2000;
export const MAX_DELAY_MS = 30000;
/** Only the most recent answers count: the kid gets faster. */
const WINDOW = 40;

export function ageInMonths(birth: BirthMonth, now: Date): number {
  return (now.getFullYear() - birth.year) * 12 + (now.getMonth() + 1 - birth.month);
}

/** How much longer than at the reference age (1 = the same). */
export function ageFactor(ageMonths: number | null): number {
  if (ageMonths === null) return 1;
  const f = 1 + (PER_YEAR * (REFERENCE_AGE_MONTHS - ageMonths)) / 12;
  return Math.min(1.6, Math.max(0.7, f));
}

/** The typical time of a kid this age who already masters the skill, in ms. */
export function expectedMs(skill: SkillId, ageMonths: number | null): number {
  return Math.round(SKILLS[skill].fluencyMs * ageFactor(ageMonths));
}

/** The starting estimate for the help: the percentile of the expected times. */
export function priorDelayMs(
  skill: SkillId,
  ageMonths: number | null,
  percentile: HelpPercentile,
): number {
  return expectedMs(skill, ageMonths) * Math.exp(SIGMA * Z[percentile]);
}

/** One answer as a time: solved at `t`, or still not solved at `t` (censored). */
export interface Observation {
  t: number;
  solved: boolean;
}

/**
 * The answers of one skill as observations. A right answer without help is
 * solved at its time. With help, the kid had not answered when the help came
 * (or when they asked for it); a wrong answer was not solved by its time.
 * Help without a recorded moment (older attempts) says nothing.
 */
export function observations(attempts: readonly Attempt[]): Observation[] {
  const out: Observation[] = [];
  for (const a of attempts.slice(-WINDOW)) {
    if (a.latencyMs <= 0) continue;
    const helped = a.support !== 'numbers' || a.peeked;
    if (!helped) out.push({ t: a.latencyMs, solved: a.correct });
    else if (a.helpAtMs !== undefined && a.helpAtMs > 0) out.push({ t: a.helpAtMs, solved: false });
  }
  return out;
}

/**
 * The time by which a share `p` of answers is solved (Kaplan–Meier, with
 * the not-yet-solved ones censored). Null when the data never gets there:
 * too many answers needed help.
 */
export function solvedBy(obs: readonly Observation[], p: number): number | null {
  const sorted = [...obs].sort((a, b) => a.t - b.t || Number(b.solved) - Number(a.solved));
  let atRisk = sorted.length;
  let survive = 1;
  for (const o of sorted) {
    if (o.solved) {
      survive *= 1 - 1 / atRisk;
      if (1 - survive >= p - 1e-9) return o.t;
    }
    atRisk--;
  }
  return null;
}

export interface HelpTiming {
  ageMonths: number | null;
  percentile: HelpPercentile;
}

/**
 * When the help appears by itself for this kid on this skill, in ms. The
 * estimate from age and the kid's own percentile are blended (geometric
 * mean, weighted by how many answers there are), then kept between 2 and
 * 30 seconds.
 */
export function helpDelayMs(
  skill: SkillId,
  attempts: readonly Attempt[],
  { ageMonths, percentile }: HelpTiming,
): number {
  const prior = priorDelayMs(skill, ageMonths, percentile);
  const obs = observations(attempts);
  let own = solvedBy(obs, percentile / 100);
  // Most answers needed help: wait longer than the slowest time seen.
  if (own === null && obs.length) own = Math.max(prior, ...obs.map((o) => o.t)) * 1.25;
  const w = own === null ? 0 : Math.min(1, obs.length / FULL_WEIGHT_AT);
  const ms = Math.exp(w * Math.log(own ?? prior) + (1 - w) * Math.log(prior));
  return Math.round(Math.min(MAX_DELAY_MS, Math.max(MIN_DELAY_MS, ms)) / 100) * 100;
}

/** A skill where the kid is slower than expected for their age (the report). */
export interface SlowArea {
  skill: SkillId;
  /** The kid's median time, right answers without help, last 20. */
  medianMs: number;
  expectedMs: number;
  /** medianMs / expectedMs: 1.5 = half as long again. */
  ratio: number;
  /** The problems that take longest, slowest first (median of at least 2 answers). */
  slowest: { key: string; medianMs: number; n: number }[];
}

/**
 * The skills that take the kid longest compared with a kid their age who
 * masters them, slowest first. A skill needs 5 right answers without help.
 */
export function slowAreas(
  attempts: readonly Attempt[],
  ageMonths: number | null,
  { minRatio = 1.2, limit = 5 } = {},
): SlowArea[] {
  const bySkill = new Map<SkillId, Attempt[]>();
  for (const a of [...attempts].sort((x, y) => x.at.localeCompare(y.at)))
    bySkill.set(a.skill, [...(bySkill.get(a.skill) ?? []), a]);
  const out: SlowArea[] = [];
  for (const [skill, list] of bySkill) {
    const clean = list.filter(
      (a) => a.correct && a.support === 'numbers' && !a.peeked && a.latencyMs > 0,
    );
    const recent = clean.slice(-20);
    if (recent.length < 5) continue;
    const med = median(recent.map((a) => a.latencyMs));
    const exp = expectedMs(skill, ageMonths);
    if (med / exp < minRatio) continue;
    const byKey = new Map<string, number[]>();
    for (const a of clean.slice(-WINDOW))
      byKey.set(a.problemKey, [...(byKey.get(a.problemKey) ?? []), a.latencyMs]);
    const slowest = [...byKey]
      .filter(([, ts]) => ts.length >= 2)
      .map(([key, ts]) => ({ key, medianMs: median(ts), n: ts.length }))
      .filter((k) => k.medianMs > med)
      .sort((a, b) => b.medianMs - a.medianMs)
      .slice(0, 3);
    out.push({ skill, medianMs: med, expectedMs: exp, ratio: med / exp, slowest });
  }
  return out.sort((a, b) => b.ratio - a.ratio).slice(0, limit);
}
