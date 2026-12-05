import type { SkillId } from './types';
import { SKILLS } from './skills';

/**
 * "Mapa del tesoro" (LEARNING §4): a short adaptive check that climbs the
 * ladder and stops at the first skill that isn't fluent yet. Pure state.
 */
export const PLACEMENT_SKILLS: SkillId[] = ['A1', 'A2', 'A3', 'A4', 'A5', 'A8', 'A9', 'A11'];

export interface PlacementAnswer {
  correct: boolean;
  latencyMs: number;
}

export interface PlacementState {
  index: number;
  answers: PlacementAnswer[];
  fluent: SkillId[];
  /** The first skill that wasn't fluent (null while running, or if all were). */
  stoppedAt: SkillId | null;
  done: boolean;
}

export const startPlacement = (): PlacementState => ({
  index: 0,
  answers: [],
  fluent: [],
  stoppedAt: null,
  done: false,
});

export const currentSkill = (s: PlacementState): SkillId | null =>
  s.done ? null : (PLACEMENT_SKILLS[s.index] ?? null);

/** Generous: placement asks "do they know it?", not "are they fast enough for ⭐3?". */
const PLACEMENT_SLACK = 2;

/**
 * Up to 4 problems per skill. Fluent = 3 right in a row, each under twice the
 * skill's fluency time; or 3 of 4 right. Two misses → stop here.
 */
export function recordPlacement(s: PlacementState, a: PlacementAnswer): PlacementState {
  const skill = currentSkill(s);
  if (!skill) return s;
  const answers = [...s.answers, a];
  const limit = SKILLS[skill].fluencyMs * PLACEMENT_SLACK;
  const good = answers.filter((x) => x.correct && x.latencyMs <= limit).length;
  const misses = answers.length - good;
  if (good >= 3) {
    const index = s.index + 1;
    const done = index >= PLACEMENT_SKILLS.length;
    return { ...s, index, answers: [], fluent: [...s.fluent, skill], done };
  }
  if (misses >= 2) return { ...s, answers, stoppedAt: skill, done: true };
  return { ...s, answers };
}
