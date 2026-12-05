import { describe, expect, it } from 'vitest';
import {
  ISLANDS,
  islandStars,
  islandsForPlacement,
  openIslands,
  recommendedStage,
  unlockedIslands,
} from './world';

describe('world map', () => {
  it('opens islands with stars, in order', () => {
    expect([...unlockedIslands({})]).toEqual(['fingers']);
    expect([...unlockedIslands({ A1: 1 })]).toEqual(['fingers']);
    expect([...unlockedIslands({ A1: 1, A2: 2 })]).toEqual(['fingers', 'bay']);
    expect([...unlockedIslands({ A1: 1, A2: 1, A3: 1, A4: 1, A5: 1 })]).toEqual([
      'fingers',
      'bay',
      'cove',
      'bridge',
    ]);
  });
  it('an island with a star never closes (kids from before Isla de los Dedos keep the bay)', () => {
    expect(unlockedIslands({ A4: 1 }).has('bay')).toBe(true);
  });
  it('islands where the kid already played stay open', () => {
    expect(openIslands({ bestStars: {} }, ['A8']).has('bridge')).toBe(true);
  });
  it('the parent can open everything', () => {
    expect(openIslands({ bestStars: {}, parentOpenedAll: true }).size).toBe(ISLANDS.length);
  });
  it('placement opens up to the island where it stopped', () => {
    expect(islandsForPlacement(['A1', 'A2', 'A3'], 'A4')).toEqual(['fingers', 'bay']);
    expect(islandsForPlacement(['A1', 'A2', 'A3', 'A4', 'A5'], 'A8')).toEqual([
      'fingers',
      'bay',
      'cove',
      'bridge',
    ]);
    expect(islandsForPlacement([], 'A1')).toEqual(['fingers']);
    expect(
      islandsForPlacement(['A1', 'A2', 'A3', 'A4', 'A5', 'A8', 'A9', 'A11'], null),
    ).toHaveLength(ISLANDS.length);
    const opened = openIslands({
      bestStars: {},
      placement: { fluent: ['A1', 'A2'], stoppedAt: 'A3' },
    });
    expect([...opened]).toEqual(['fingers', 'bay']);
  });
  it('stars and recommended stage', () => {
    const bay = ISLANDS.find((i) => i.id === 'bay')!;
    expect(islandStars(bay, { A3: 3, A4: 1 })).toEqual({ got: 4, max: 6 });
    expect(recommendedStage(bay, { A3: 1 })).toBe(2);
  });
});
