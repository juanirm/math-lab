import type { SkillId } from './types';

/**
 * The skill graph (LEARNING §4): prerequisites decide map unlocks and the
 * placement order; thresholds feed the fluency star (LEARNING §5).
 */
export interface SkillDef {
  id: SkillId;
  track: 'A';
  prereqs: SkillId[];
  /** Median response time for ⭐3, before the kid's own multiplier. */
  fluencyMs: number;
}

export const SKILLS: Record<SkillId, SkillDef> = {
  A1: { id: 'A1', track: 'A', prereqs: [], fluencyMs: 2000 },
  A2: { id: 'A2', track: 'A', prereqs: ['A1'], fluencyMs: 2500 },
  A3: { id: 'A3', track: 'A', prereqs: ['A1'], fluencyMs: 2500 },
  A4: { id: 'A4', track: 'A', prereqs: ['A2', 'A3'], fluencyMs: 3000 },
  A5: { id: 'A5', track: 'A', prereqs: ['A3'], fluencyMs: 3500 },
  A6: { id: 'A6', track: 'A', prereqs: ['A2'], fluencyMs: 3000 },
  A7: { id: 'A7', track: 'A', prereqs: ['A2'], fluencyMs: 2500 },
  A8: { id: 'A8', track: 'A', prereqs: ['A4', 'A5', 'A7'], fluencyMs: 4000 },
  A9: { id: 'A9', track: 'A', prereqs: ['A8'], fluencyMs: 5000 },
  A10: { id: 'A10', track: 'A', prereqs: ['A6', 'A8'], fluencyMs: 4000 },
  A11: { id: 'A11', track: 'A', prereqs: ['A9'], fluencyMs: 5000 },
};

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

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
