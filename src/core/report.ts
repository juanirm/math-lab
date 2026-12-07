import type { Attempt } from './attempts';
import type { Misconception } from './check';
import { countingSignal, median, skillMastery, type Stars } from './mastery';
import { topoOrder } from './skills';
import type { SkillId } from './types';

/**
 * The parent report (LEARNING §6): the ladder with stars, counting flags,
 * the trend of the median answer time, and what the kid marked as hard.
 * Pure: the UI passes the attempt log in.
 */

export interface WeekPoint {
  /** Monday of the week, YYYY-MM-DD. */
  week: string;
  /** Median ms of correct answers without help, or null (no data). */
  medianMs: number | null;
  n: number;
}

export interface SkillReport {
  skill: SkillId;
  best: Stars;
  attempts: number;
  /** Over the last 20. */
  accuracy: number;
  /** Share of the last 20 answered with numbers only (no picture). */
  independence: number;
  medianMs: number | null;
  counting: boolean;
  /** Times the kid pressed "¡Me cuesta!" on this skill. */
  flaggedHard: number;
  /** Oldest first; one point per week, last `weeks` weeks. */
  trend: WeekPoint[];
  lastAt: string | null;
  /**
   * The most frequent named slip in the last 20 answers (e.g. a lost carry,
   * digits in the wrong places), when it happened at least twice.
   */
  slip: { kind: Misconception; count: number } | null;
}

/** Slips worth showing to the parent (the others are ordinary off-by-one noise). */
const SHOWN_SLIPS: readonly Misconception[] = [
  'off-by-ten',
  'place-slip',
  'lost-carry',
  'neighbour-fact',
  'missed-coin',
  'euro-off',
  'hands-swapped',
  'hour-off',
  'minute-number',
  'hour-as-100',
  'turned-shape',
  'miscounted-sides',
  'ruler-zero',
  'unit-slip',
  'missed-weight',
];

/** Monday of `d`'s week as YYYY-MM-DD (local time). */
export function weekStart(d: Date): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return ymd(x);
}
const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function skillReport(
  skill: SkillId,
  attempts: readonly Attempt[],
  best: Stars,
  now: Date,
  weeks = 8,
): SkillReport {
  const m = skillMastery(skill, attempts);
  const recent = attempts.slice(-20);
  const thisWeek = new Date(weekStart(now) + 'T00:00:00');
  const trend: WeekPoint[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    // Calendar days, not 7 × 24 h, so a daylight-saving change can't shift a week.
    const from = new Date(thisWeek.getFullYear(), thisWeek.getMonth(), thisWeek.getDate() - 7 * w);
    const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7);
    const ms = attempts
      .filter((a) => {
        const t = new Date(a.at).getTime();
        return (
          t >= from.getTime() &&
          t < to.getTime() &&
          a.correct &&
          a.support === 'numbers' &&
          !a.peeked
        );
      })
      .map((a) => a.latencyMs);
    trend.push({ week: ymd(from), medianMs: ms.length ? median(ms) : null, n: ms.length });
  }
  return {
    skill,
    best,
    attempts: attempts.length,
    accuracy: m.accuracy,
    independence: recent.length
      ? recent.filter((a) => a.support === 'numbers' && !a.peeked).length / recent.length
      : 0,
    medianMs: m.medianMs,
    counting: countingSignal(attempts).suspected,
    flaggedHard: attempts.filter((a) => a.flaggedHard).length,
    trend,
    lastAt: attempts.at(-1)?.at ?? null,
    slip: topSlip(recent),
  };
}

function topSlip(recent: readonly Attempt[]): SkillReport['slip'] {
  const counts = new Map<Misconception, number>();
  for (const a of recent)
    if (a.misconception && SHOWN_SLIPS.includes(a.misconception))
      counts.set(a.misconception, (counts.get(a.misconception) ?? 0) + 1);
  const [kind, count] = [...counts].sort((x, y) => y[1] - x[1])[0] ?? [];
  return kind && count! >= 2 ? { kind, count: count! } : null;
}

/** Every skill the kid has practised, in ladder order. */
export function kidReport(
  attempts: readonly Attempt[],
  best: Partial<Record<string, Stars>>,
  now: Date,
): SkillReport[] {
  const bySkill = new Map<SkillId, Attempt[]>();
  for (const a of [...attempts].sort((x, y) => x.at.localeCompare(y.at))) {
    const list = bySkill.get(a.skill) ?? [];
    list.push(a);
    bySkill.set(a.skill, list);
  }
  return topoOrder()
    .filter((s) => bySkill.has(s))
    .map((s) => skillReport(s, bySkill.get(s)!, (best[s] ?? 0) as Stars, now));
}

/** The last `days` days, oldest first, as YYYY-MM-DD. */
export function lastDays(now: Date, days: number): string[] {
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    out.push(ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)));
  }
  return out;
}
