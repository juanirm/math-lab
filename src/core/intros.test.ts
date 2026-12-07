import { describe, expect, it } from 'vitest';
import { GENERATORS } from './generators';
import { classify } from './geometry';
import { introExample, introGallery, shouldShowIntro } from './intros';
import type { SkillId } from './types';

describe('topic intros', () => {
  it('show by themselves only for a new topic', () => {
    expect(shouldShowIntro('F3', [], [])).toBe(true);
    expect(shouldShowIntro('F3', ['F3'], [])).toBe(false);
    // Already played before intros existed: no welcome.
    expect(shouldShowIntro('F3', [], ['F3'])).toBe(false);
  });

  it('the worked example is the same every time and valid for every level', () => {
    for (const [skill, gen] of Object.entries(GENERATORS)) {
      for (const params of gen.levels) {
        const a = introExample(skill as SkillId, params);
        const b = introExample(skill as SkillId, params);
        expect(a?.key).toBe(b?.key);
        expect(gen.constraints(a!, params as never)).toEqual([]);
      }
    }
  });

  it('geometry shows one figure per name, each truly that shape', () => {
    const counts: Partial<Record<SkillId, number>> = { F1: 7, F2: 3, F3: 4, F4: 8, F5: 6, F6: 6 };
    for (const [skill, n] of Object.entries(counts)) {
      const shown = introGallery(skill as SkillId);
      expect(shown).toHaveLength(n);
      for (const p of shown) {
        if (p.prompt.kind !== 'shape') throw new Error('shape');
        expect(classify(p.prompt.figure, p.prompt.ask)).toBe(p.answer);
      }
      expect(new Set(shown.map((p) => p.answer)).size).toBe(n);
    }
    expect(introGallery('A3')).toEqual([]);
  });
});
