import type { Stars } from './mastery';
import type { SkillReport } from './report';
import { SKILLS, topoOrder, type Course, type Track } from './skills';
import type { SkillId } from './types';

/**
 * The parent's table of skills for homework (DECISIONS 2026-12-08-003): every
 * skill with its track, school year, the kid's stars and a status, so a
 * parent who did not make the exercises can find what to send. Pure.
 */

export type SkillStatus =
  /** Needs work: low accuracy, counting, marked hard, or a repeated slip. */
  | 'struggling'
  /** Played, on its way. */
  | 'learning'
  /** All three stars. */
  | 'mastered'
  /** Not played yet, and what it builds on is in place (⭐ on every prerequisite). */
  | 'ready'
  /** Not played yet, and something it builds on is missing. */
  | 'early';

export const STATUSES: readonly SkillStatus[] = [
  'struggling',
  'ready',
  'learning',
  'mastered',
  'early',
];

/** Why a skill shows as hard. */
export type Concern = 'accuracy' | 'counting' | 'flagged' | 'slip' | 'slow';

export interface SkillRow {
  skill: SkillId;
  track: Track;
  course: Course;
  best: Stars;
  attempts: number;
  /** Over the last 20; null when never played. */
  accuracy: number | null;
  status: SkillStatus;
  concerns: Concern[];
  /** ISO time of the last answer. */
  lastAt: string | null;
  /** Prerequisites without a star yet. */
  missing: SkillId[];
}

/** Fewer answers than this say too little to call a skill hard. */
export const MIN_EVIDENCE = 5;
/** Below this accuracy (last 20) a skill counts as hard. */
export const LOW_ACCURACY = 0.7;

export function concernsOf(r: SkillReport, slow: ReadonlySet<SkillId>): Concern[] {
  if (r.attempts < MIN_EVIDENCE) return [];
  const out: Concern[] = [];
  if (r.accuracy < LOW_ACCURACY) out.push('accuracy');
  if (r.counting) out.push('counting');
  if (r.flaggedHard > 0) out.push('flagged');
  if (r.slip) out.push('slip');
  if (slow.has(r.skill)) out.push('slow');
  return out;
}

/**
 * One row per skill, in ladder order. `slow` are the skills slower than
 * expected for the kid's age (core/helpTiming.ts slowAreas).
 */
export function skillRows(
  reports: readonly SkillReport[],
  best: Partial<Record<string, Stars>>,
  slow: readonly SkillId[] = [],
): SkillRow[] {
  const bySkill = new Map(reports.map((r) => [r.skill, r]));
  const slowSet = new Set(slow);
  const stars = (s: SkillId) => (best[s] ?? 0) as Stars;
  return topoOrder().map((skill) => {
    const def = SKILLS[skill];
    const r = bySkill.get(skill);
    const missing = def.prereqs.filter((p) => stars(p) < 1);
    const b = stars(skill);
    // Three stars include speed and no help: nothing left to flag.
    const concerns = r && b < 3 ? concernsOf(r, slowSet) : [];
    const status: SkillStatus = !r?.attempts
      ? missing.length
        ? 'early'
        : 'ready'
      : b >= 3
        ? 'mastered'
        : concerns.length
          ? 'struggling'
          : 'learning';
    return {
      skill,
      track: def.track,
      course: def.course,
      best: b,
      attempts: r?.attempts ?? 0,
      accuracy: r?.attempts ? r.accuracy : null,
      status,
      concerns,
      lastAt: r?.lastAt ?? null,
      missing,
    };
  });
}

export interface SkillFilter {
  /** Empty or missing = all. */
  tracks?: readonly Track[];
  courses?: readonly Course[];
  statuses?: readonly SkillStatus[];
  /** Matches the skill's name (the UI passes it) or id, ignoring case and accents. */
  text?: string;
}

export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function filterRows(
  rows: readonly SkillRow[],
  f: SkillFilter,
  nameOf: (s: SkillId) => string = (s) => s,
): SkillRow[] {
  const text = fold(f.text ?? '');
  return rows.filter(
    (r) =>
      (!f.tracks?.length || f.tracks.includes(r.track)) &&
      (!f.courses?.length || f.courses.includes(r.course)) &&
      (!f.statuses?.length || f.statuses.includes(r.status)) &&
      (!text || fold(nameOf(r.skill)).includes(text) || fold(r.skill).includes(text)),
  );
}

export type SortKey = 'ladder' | 'status' | 'course' | 'accuracy' | 'last';

/** Stable sorts; 'ladder' keeps the order rows came in (prerequisites first). */
export function sortRows(rows: readonly SkillRow[], by: SortKey): SkillRow[] {
  const i = new Map(rows.map((r, k) => [r.skill, k]));
  const tie = (a: SkillRow, b: SkillRow) => i.get(a.skill)! - i.get(b.skill)!;
  const cmp: Record<SortKey, (a: SkillRow, b: SkillRow) => number> = {
    ladder: () => 0,
    status: (a, b) =>
      STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) ||
      b.concerns.length - a.concerns.length,
    course: (a, b) => a.course - b.course,
    // Lowest first, never-played last.
    accuracy: (a, b) => (a.accuracy ?? 2) - (b.accuracy ?? 2),
    // Most recent first, never-played last.
    last: (a, b) => (b.lastAt ?? '').localeCompare(a.lastAt ?? ''),
  };
  return [...rows].sort((a, b) => cmp[by](a, b) || tie(a, b));
}

/** Counts per status, for the filter chips. */
export function statusCounts(rows: readonly SkillRow[]): Record<SkillStatus, number> {
  const out = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<SkillStatus, number>;
  for (const r of rows) out[r.status] += 1;
  return out;
}
