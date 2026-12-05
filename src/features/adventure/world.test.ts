import { describe, expect, it } from 'vitest';
import { ISLANDS, islandStars, recommendedStage, unlockedIslands } from './world';

describe('world map', () => {
  it('opens islands with stars, in order', () => {
    expect([...unlockedIslands({})]).toEqual(['bay']);
    expect([...unlockedIslands({ A3: 1 })]).toEqual(['bay']);
    expect([...unlockedIslands({ A3: 1, A4: 2 })]).toEqual(['bay', 'cove']);
    expect([...unlockedIslands({ A3: 1, A4: 1, A5: 1 })]).toEqual(['bay', 'cove', 'bridge']);
    // stars on a later island don't skip an earlier locked one
    expect([...unlockedIslands({ A5: 3 })]).toEqual(['bay']);
  });
  it('the parent can open an island early', () => {
    expect(unlockedIslands({}, ['bridge']).has('bridge')).toBe(true);
  });
  it('stars and recommended stage', () => {
    const bay = ISLANDS[0]!;
    expect(islandStars(bay, { A3: 3, A4: 1 })).toEqual({ got: 4, max: 6 });
    expect(recommendedStage(bay, { A3: 1 })).toBe(1);
    expect(recommendedStage(bay, { A3: 1, A4: 1 })).toBe(1);
  });
});
