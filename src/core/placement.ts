import type { SkillId } from './types';
import { SKILLS, type Track } from './skills';

/**
 * "Mapa del tesoro" (LEARNING §4): a short adaptive check that climbs each
 * track's ladder and stops at the first skill that isn't fluent yet. Track A
 * first, then Track B and Track C, each from its bottom. Pure state.
 */
export const PLACEMENT_TRACKS: Record<Track, SkillId[]> = {
  A: ['A1', 'A2', 'A3', 'A4', 'A5', 'A8', 'A9', 'A11'],
  // B2 (counting by tens) is implied by B4 (± tens), so it is not asked.
  B: ['B1', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9'],
  // C1 (groups) is implied by C2 (arrays).
  C: ['C2', 'C3', 'C4', 'C5', 'C6', 'C7'],
  // Money is new at this age: its sea starts at its first island (DECISIONS 2026-12-07-020).
  D: [],
  // Time too: the Mar del Reloj starts at its first island (DECISIONS 2026-12-07-025).
  E: [],
  // Geometry asks for names, not fluency: the Mar de las Líneas starts at its first island (DECISIONS 2026-12-07-031).
  F: [],
  // Measuring is new too: the Mar de las Medidas starts at its first island (DECISIONS 2026-12-07-037).
  G: [],
};

/** Skills not asked, counted as fluent when the skill named here is. */
export const PLACEMENT_IMPLIED: Partial<Record<SkillId, SkillId[]>> = { B4: ['B2'], C2: ['C1'] };

const ORDER: { track: Track; skill: SkillId }[] = (['A', 'B', 'C'] as const).flatMap((track) =>
  PLACEMENT_TRACKS[track].map((skill) => ({ track, skill })),
);

/** Every skill the test can ask, in order (both tracks). */
export const PLACEMENT_SKILLS: SkillId[] = ORDER.map((o) => o.skill);

export interface PlacementAnswer {
  correct: boolean;
  latencyMs: number;
}

export interface PlacementState {
  /** Position in PLACEMENT_SKILLS. */
  index: number;
  answers: PlacementAnswer[];
  fluent: SkillId[];
  /** Track A's first skill that wasn't fluent (null while running, or if all were). */
  stoppedAt: SkillId | null;
  /** Track B's. */
  stoppedAtB: SkillId | null;
  /** Track C's. */
  stoppedAtC: SkillId | null;
  done: boolean;
}

export const startPlacement = (): PlacementState => ({
  index: 0,
  answers: [],
  fluent: [],
  stoppedAt: null,
  stoppedAtB: null,
  stoppedAtC: null,
  done: false,
});

export const currentSkill = (s: PlacementState): SkillId | null =>
  s.done ? null : (PLACEMENT_SKILLS[s.index] ?? null);

export const currentTrack = (s: PlacementState): Track | null =>
  s.done ? null : (ORDER[s.index]?.track ?? null);

/** Generous: placement asks "do they know it?", not "are they fast enough for ⭐3?". */
const PLACEMENT_SLACK = 2;

/** The first index of the next track after `index`'s, or the end. */
const nextTrackStart = (index: number) => {
  const track = ORDER[index]?.track;
  const i = ORDER.findIndex((o, k) => k > index && o.track !== track);
  return i === -1 ? ORDER.length : i;
};

/**
 * Up to 4 problems per skill. Fluent = 3 right, each under twice the skill's
 * fluency time (one slip allowed: 3 of 4). Two misses stop that track there,
 * and the test goes on with the next track.
 */
export function recordPlacement(s: PlacementState, a: PlacementAnswer): PlacementState {
  const skill = currentSkill(s);
  const track = currentTrack(s);
  if (!skill || !track) return s;
  const answers = [...s.answers, a];
  const limit = SKILLS[skill].fluencyMs * PLACEMENT_SLACK;
  const good = answers.filter((x) => x.correct && x.latencyMs <= limit).length;
  const misses = answers.length - good;
  if (good >= 3) {
    const index = s.index + 1;
    const fluent = [...s.fluent, ...(PLACEMENT_IMPLIED[skill] ?? []), skill];
    return { ...s, index, answers: [], fluent, done: index >= ORDER.length };
  }
  if (misses >= 2) {
    const index = nextTrackStart(s.index);
    return {
      ...s,
      index,
      answers: [],
      ...(track === 'A'
        ? { stoppedAt: skill }
        : track === 'B'
          ? { stoppedAtB: skill }
          : { stoppedAtC: skill }),
      done: index >= ORDER.length,
    };
  }
  return { ...s, answers };
}
