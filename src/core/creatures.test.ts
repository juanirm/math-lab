import { describe, expect, it } from 'vitest';
import { CREATURE_IDS, EGGS, EGG_IDS, hatchFrom, isCreature } from './creatures';

describe('creatures', () => {
  it('three eggs, ten different creatures', () => {
    expect(EGG_IDS).toHaveLength(3);
    expect(new Set(CREATURE_IDS).size).toBe(10);
  });
  it('an egg always hatches the same creature for a kid, from its own set', () => {
    for (const egg of EGG_IDS) {
      const c = hatchFrom(egg, 'kid-1');
      expect(EGGS[egg]).toContain(c);
      expect(hatchFrom(egg, 'kid-1')).toBe(c);
    }
    const kids = Array.from({ length: 40 }, (_, i) => hatchFrom('sea', `kid-${i}`));
    expect(new Set(kids).size).toBeGreaterThan(1);
  });
  it('knows its creatures', () => {
    expect(isCreature('fox')).toBe(true);
    expect(isCreature('unicorn')).toBe(false);
  });
});
