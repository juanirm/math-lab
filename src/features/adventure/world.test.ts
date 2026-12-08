import { describe, expect, it } from 'vitest';
import { GAME_LOADERS } from '../../games/registry';
import {
  ISLANDS,
  islandOfStage,
  islandsOfSea,
  islandStars,
  islandsForPlacement,
  openIslands,
  recommendedStage,
  unlockedIslands,
} from './world';

describe('world map', () => {
  it('finds the island of each game level, and each level has one island', () => {
    expect(islandOfStage('amigos', 'ten')?.id).toBe('bay');
    expect(islandOfStage('flash', 'nope')).toBeUndefined();
    const stages = ISLANDS.flatMap((i) => i.stages.map((s) => `${s.game}/${s.level}`));
    expect(new Set(stages).size).toBe(stages.length);
  });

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
    ).toHaveLength(islandsOfSea('A').length);
    const opened = openIslands({
      bestStars: {},
      placement: { fluent: ['A1', 'A2'], stoppedAt: 'A3' },
    });
    expect([...opened]).toEqual(['fingers', 'bay']);
  });
  it('Track B placement opens the second sea up to its stop; old results leave it closed', () => {
    const fluentA = ['A1', 'A2', 'A3', 'A4', 'A5', 'A8', 'A9', 'A11'];
    expect(islandsForPlacement(fluentA, null, 'B5')).toEqual([
      ...islandsOfSea('A').map((i) => i.id),
      'blocks',
    ]);
    expect(islandsForPlacement(['A1'], 'A2', 'B5')).toEqual(['fingers', 'blocks']);
    expect(islandsForPlacement(['A1', 'B1', 'B2', 'B3', 'B4'], 'A2', 'B5')).toEqual([
      'fingers',
      'blocks',
      'line',
      'decades',
    ]);
    expect(islandsForPlacement(fluentA, null)).not.toContain('blocks');
  });
  it('the first Track B island opens after the Frog Pond', () => {
    const allA = { A1: 1, A2: 1, A3: 1, A4: 1, A5: 1, A8: 1, A9: 1, A11: 1 } as const;
    expect(unlockedIslands(allA).has('blocks')).toBe(true);
    expect(unlockedIslands({ ...allA, A11: 0 }).has('blocks')).toBe(false);
    expect(unlockedIslands({ ...allA, B1: 1, B2: 1 }).has('line')).toBe(true);
  });
  it('every Track B skill has a stage, and every island a sea', () => {
    const staged = new Set(ISLANDS.flatMap((i) => i.stages.map((s) => s.skill)));
    for (const s of ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9'])
      expect(staged).toContain(s);
    expect(islandsOfSea('B').map((i) => i.id)).toEqual([
      'blocks',
      'line',
      'decades',
      'market',
      'thousands',
    ]);
  });
  it('the third sea (Track C) opens after the Frog Pond too, and placement walks it', () => {
    const allA = { A1: 1, A2: 1, A3: 1, A4: 1, A5: 1, A8: 1, A9: 1, A11: 1 } as const;
    expect(unlockedIslands(allA).has('orchard')).toBe(true);
    expect(unlockedIslands({ ...allA, A11: 0 }).has('orchard')).toBe(false);
    expect(unlockedIslands({ ...allA, C1: 1, C2: 1 }).has('easy')).toBe(true);
    expect(unlockedIslands({ ...allA, C1: 1, C2: 1 }).has('doubles')).toBe(false);
    expect(islandsForPlacement(['A1'], 'A2', 'B1', 'C4')).toEqual(['fingers', 'blocks', 'orchard']);
    expect(islandsForPlacement(['A1', 'C1', 'C2', 'C3'], 'A2', 'B1', 'C4')).toEqual([
      'fingers',
      'blocks',
      'orchard',
      'easy',
      'doubles',
    ]);
    expect(islandsForPlacement(['A1'], 'A2', 'B1')).not.toContain('orchard');
  });
  it('every Track C skill has a stage', () => {
    const staged = new Set(ISLANDS.flatMap((i) => i.stages.map((s) => s.skill)));
    for (const s of ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7']) expect(staged).toContain(s);
    expect(islandsOfSea('C').map((i) => i.id)).toEqual([
      'orchard',
      'easy',
      'doubles',
      'tricks',
      'sharing',
    ]);
  });
  it('the money sea opens after the Frog Pond and climbs island by island', () => {
    const allA = { A1: 1, A2: 1, A3: 1, A4: 1, A5: 1, A8: 1, A9: 1, A11: 1 } as const;
    expect(islandsOfSea('D').map((i) => i.id)).toEqual(['purse', 'stall', 'piggy', 'till']);
    expect(unlockedIslands(allA).has('purse')).toBe(true);
    expect(unlockedIslands({ ...allA, A11: 0 }).has('purse')).toBe(false);
    expect(unlockedIslands({ ...allA, D1: 1 }).has('stall')).toBe(true);
    expect(unlockedIslands({ ...allA, D1: 1 }).has('piggy')).toBe(false);
    const staged = new Set(ISLANDS.flatMap((i) => i.stages.map((s) => s.skill)));
    for (const s of ['D1', 'D2', 'D3', 'D4']) expect(staged).toContain(s);
  });
  it('the time sea opens after the Frog Pond and climbs island by island', () => {
    const allA = { A1: 1, A2: 1, A3: 1, A4: 1, A5: 1, A8: 1, A9: 1, A11: 1 } as const;
    expect(islandsOfSea('E').map((i) => i.id)).toEqual(['oclock', 'quarter', 'tower', 'hourglass']);
    expect(unlockedIslands(allA).has('oclock')).toBe(true);
    expect(unlockedIslands({ ...allA, A11: 0 }).has('oclock')).toBe(false);
    expect(unlockedIslands({ ...allA, E1: 1 }).has('quarter')).toBe(true);
    expect(unlockedIslands({ ...allA, E1: 1 }).has('tower')).toBe(false);
    const staged = new Set(ISLANDS.flatMap((i) => i.stages.map((s) => s.skill)));
    for (const s of ['E1', 'E2', 'E3', 'E4']) expect(staged).toContain(s);
  });
  it('geometry has two seas: lines and angles, then polygons after the angles', () => {
    const allA = { A1: 1, A2: 1, A3: 1, A4: 1, A5: 1, A8: 1, A9: 1, A11: 1 } as const;
    expect(islandsOfSea('F').map((i) => i.id)).toEqual(['pencil', 'rails', 'corner']);
    expect(islandsOfSea('F2').map((i) => i.id)).toEqual(['polygons', 'triangles', 'quads']);
    expect(unlockedIslands(allA).has('pencil')).toBe(true);
    expect(unlockedIslands({ ...allA, F1: 1 }).has('rails')).toBe(true);
    expect(unlockedIslands({ ...allA, F1: 1, F2: 1 }).has('polygons')).toBe(false);
    const lines = { ...allA, F1: 1, F2: 1, F3: 1 } as const;
    expect(unlockedIslands(lines).has('polygons')).toBe(true);
    expect(unlockedIslands(lines).has('triangles')).toBe(false);
    const staged = new Set(ISLANDS.flatMap((i) => i.stages.map((s) => s.skill)));
    for (const s of ['F1', 'F2', 'F3', 'F4', 'F5', 'F6']) expect(staged).toContain(s);
  });
  it('measuring has its own sea after the first one, ruler first', () => {
    const allA = { A1: 1, A2: 1, A3: 1, A4: 1, A5: 1, A8: 1, A9: 1, A11: 1 } as const;
    expect(islandsOfSea('G').map((i) => i.id)).toEqual([
      'ruler',
      'sizes',
      'scales',
      'units',
      'fill',
    ]);
    expect(unlockedIslands(allA).has('ruler')).toBe(true);
    expect(unlockedIslands(allA).has('sizes')).toBe(false);
    expect(unlockedIslands({ ...allA, G1: 1 }).has('sizes')).toBe(true);
    const staged = new Set(ISLANDS.flatMap((i) => i.stages.map((s) => s.skill)));
    for (const s of ['G1', 'G2', 'G3', 'G4', 'G5']) expect(staged).toContain(s);
  });
  it('every stage names a level its game has, for the stage skill', async () => {
    for (const stage of ISLANDS.flatMap((i) => i.stages)) {
      const mod = await GAME_LOADERS[stage.game]();
      const level = mod.levels.find((l) => l.id === stage.level);
      expect(level, `${stage.game}/${stage.level}`).toBeTruthy();
      expect(level!.skill, `${stage.game}/${stage.level}`).toBe(stage.skill);
    }
  });
  it('stars and recommended stage', () => {
    const bay = ISLANDS.find((i) => i.id === 'bay')!;
    expect(islandStars(bay, { A3: 3, A4: 1 })).toEqual({ got: 4, max: 6 });
    expect(recommendedStage(bay, { A3: 1 })).toBe(2);
  });
});
