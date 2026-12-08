import type { SkillId } from './types';

/**
 * The skill graph (LEARNING §4): prerequisites decide map unlocks and the
 * placement order; thresholds feed the fluency star (LEARNING §5).
 */
export type Track = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export type Course = 1 | 2 | 3 | 4;
export const COURSES: readonly Course[] = [1, 2, 3, 4];

export interface SkillDef {
  id: SkillId;
  track: Track;
  /**
   * The primary-school year (1º–4º, Spain) where the skill is usually taught.
   * A guide for the parent's homework table, not a rule (DECISIONS 2026-12-08-002).
   */
  course: Course;
  prereqs: SkillId[];
  /** Median response time for ⭐3, before the kid's own multiplier. */
  fluencyMs: number;
}

export const SKILLS: Record<SkillId, SkillDef> = {
  A1: { id: 'A1', track: 'A', course: 1, prereqs: [], fluencyMs: 2000 },
  A2: { id: 'A2', track: 'A', course: 1, prereqs: ['A1'], fluencyMs: 2500 },
  A3: { id: 'A3', track: 'A', course: 1, prereqs: ['A1'], fluencyMs: 2500 },
  A4: { id: 'A4', track: 'A', course: 1, prereqs: ['A2', 'A3'], fluencyMs: 3000 },
  A5: { id: 'A5', track: 'A', course: 1, prereqs: ['A3'], fluencyMs: 3500 },
  A6: { id: 'A6', track: 'A', course: 2, prereqs: ['A2'], fluencyMs: 3000 },
  A7: { id: 'A7', track: 'A', course: 1, prereqs: ['A2'], fluencyMs: 2500 },
  A8: { id: 'A8', track: 'A', course: 1, prereqs: ['A4', 'A5', 'A7'], fluencyMs: 4000 },
  A9: { id: 'A9', track: 'A', course: 2, prereqs: ['A8'], fluencyMs: 5000 },
  A10: { id: 'A10', track: 'A', course: 2, prereqs: ['A6', 'A8'], fluencyMs: 4000 },
  A11: { id: 'A11', track: 'A', course: 2, prereqs: ['A9'], fluencyMs: 5000 },
  // Track B: place value and decades. Bigger numbers take longer to read.
  B1: { id: 'B1', track: 'B', course: 1, prereqs: ['A7'], fluencyMs: 4000 },
  B2: { id: 'B2', track: 'B', course: 1, prereqs: ['B1'], fluencyMs: 4000 },
  B3: { id: 'B3', track: 'B', course: 2, prereqs: ['B1'], fluencyMs: 6000 },
  B4: { id: 'B4', track: 'B', course: 2, prereqs: ['B2'], fluencyMs: 5000 },
  B5: { id: 'B5', track: 'B', course: 2, prereqs: ['A8', 'A9', 'B1'], fluencyMs: 5000 },
  B6: { id: 'B6', track: 'B', course: 2, prereqs: ['B4', 'B5'], fluencyMs: 9000 },
  B7: { id: 'B7', track: 'B', course: 3, prereqs: ['B6'], fluencyMs: 9000 },
  B8: { id: 'B8', track: 'B', course: 3, prereqs: ['B1'], fluencyMs: 6000 },
  B9: { id: 'B9', track: 'B', course: 3, prereqs: ['B6', 'B8'], fluencyMs: 20000 },
  // Track C: multiplication and division. Groups build on doubles; every
  // table rests on the easy ones (×2, ×10, ×5); ⭐3 asks for recall speed.
  C1: { id: 'C1', track: 'C', course: 2, prereqs: ['A6'], fluencyMs: 6000 },
  C2: { id: 'C2', track: 'C', course: 2, prereqs: ['C1'], fluencyMs: 6000 },
  C3: { id: 'C3', track: 'C', course: 2, prereqs: ['C2'], fluencyMs: 3000 },
  C4: { id: 'C4', track: 'C', course: 3, prereqs: ['C3'], fluencyMs: 4000 },
  C5: { id: 'C5', track: 'C', course: 3, prereqs: ['C3'], fluencyMs: 4500 },
  C6: { id: 'C6', track: 'C', course: 3, prereqs: ['C2', 'C3'], fluencyMs: 9000 },
  C7: { id: 'C7', track: 'C', course: 3, prereqs: ['C3'], fluencyMs: 5000 },
  // Track D: money in euros. Counting coins rests on tens and units; change
  // is subtraction as distance (counting up), so it rests on A11.
  D1: { id: 'D1', track: 'D', course: 1, prereqs: ['B1'], fluencyMs: 8000 },
  D2: { id: 'D2', track: 'D', course: 2, prereqs: ['D1'], fluencyMs: 12000 },
  D3: { id: 'D3', track: 'D', course: 3, prereqs: ['D1', 'B4'], fluencyMs: 12000 },
  D4: { id: 'D4', track: 'D', course: 3, prereqs: ['D3', 'A11'], fluencyMs: 15000 },
  // Track E: time. Half past rests on halves (A6), every five minutes on
  // counting in groups (C1), and how long on counting up (A11).
  E1: { id: 'E1', track: 'E', course: 1, prereqs: ['A6'], fluencyMs: 6000 },
  E2: { id: 'E2', track: 'E', course: 2, prereqs: ['E1'], fluencyMs: 8000 },
  E3: { id: 'E3', track: 'E', course: 3, prereqs: ['E2', 'C1'], fluencyMs: 10000 },
  E4: { id: 'E4', track: 'E', course: 3, prereqs: ['E3', 'A11'], fluencyMs: 15000 },
  // Track F: geometry. Lines first, then their positions and angles;
  // polygons need lines, triangles and quadrilaterals need angles too.
  // Times are for looking and choosing a name, not for counting.
  F1: { id: 'F1', track: 'F', course: 3, prereqs: [], fluencyMs: 5000 },
  F2: { id: 'F2', track: 'F', course: 3, prereqs: ['F1'], fluencyMs: 6000 },
  F3: { id: 'F3', track: 'F', course: 3, prereqs: ['F2'], fluencyMs: 5000 },
  F4: { id: 'F4', track: 'F', course: 2, prereqs: ['F1'], fluencyMs: 6000 },
  F5: { id: 'F5', track: 'F', course: 3, prereqs: ['F3', 'F4'], fluencyMs: 8000 },
  F6: { id: 'F6', track: 'F', course: 3, prereqs: ['F2', 'F3', 'F4'], fluencyMs: 9000 },
  // Track G: measuring. A ruler is a number line (B3) and the length a
  // distance (A11); the jug is counting in steps (C1), the weights are
  // counted like coins (D1); units change by ×100 and ×1.000 (B8) and
  // halves (A6); what is missing is counting up again (A11).
  G1: { id: 'G1', track: 'G', course: 2, prereqs: ['B3', 'A11'], fluencyMs: 6000 },
  G2: { id: 'G2', track: 'G', course: 2, prereqs: ['G1'], fluencyMs: 6000 },
  G3: { id: 'G3', track: 'G', course: 3, prereqs: ['G1', 'C1', 'D1'], fluencyMs: 10000 },
  G4: { id: 'G4', track: 'G', course: 3, prereqs: ['G2', 'G3', 'B8', 'A6'], fluencyMs: 10000 },
  G5: { id: 'G5', track: 'G', course: 3, prereqs: ['G4', 'A11'], fluencyMs: 15000 },
};

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

export const skillsOfTrack = (track: Track): SkillId[] =>
  SKILL_IDS.filter((s) => SKILLS[s].track === track);

/** Skills in an order where every prerequisite comes first (placement, map). */
export function topoOrder(skills: Record<SkillId, SkillDef> = SKILLS): SkillId[] {
  const out: SkillId[] = [];
  const state = new Map<SkillId, 'visiting' | 'done'>();
  const visit = (id: SkillId) => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'visiting') throw new Error(`cycle at ${id}`);
    state.set(id, 'visiting');
    skills[id].prereqs.forEach(visit);
    state.set(id, 'done');
    out.push(id);
  };
  (Object.keys(skills) as SkillId[]).forEach(visit);
  return out;
}

/** All prerequisites, transitively. */
export function ancestors(id: SkillId, skills: Record<SkillId, SkillDef> = SKILLS): Set<SkillId> {
  const out = new Set<SkillId>();
  const walk = (s: SkillId) =>
    skills[s].prereqs.forEach((p) => {
      if (!out.has(p)) {
        out.add(p);
        walk(p);
      }
    });
  walk(id);
  return out;
}
