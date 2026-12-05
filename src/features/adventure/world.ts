import type { Stars } from '../../core/mastery';
import type { SkillId } from '../../core/types';
import type { GameId } from '../../games/types';

/**
 * The first islands of the Archipiélago (GAMIFICATION §2). Each stage is a
 * game at a level; islands unlock with stars, not gems.
 */
export interface Stage {
  game: GameId;
  level: string;
  skill: SkillId;
}

export interface Island {
  id: 'bay' | 'cove' | 'bridge';
  emoji: string;
  /** Position on the map, in % of the map box. */
  x: number;
  y: number;
  stages: Stage[];
}

export const ISLANDS: Island[] = [
  {
    id: 'bay',
    emoji: '🏝️',
    x: 20,
    y: 60,
    stages: [
      { game: 'amigos', level: 'five', skill: 'A3' },
      { game: 'amigos', level: 'ten', skill: 'A4' },
    ],
  },
  {
    id: 'cove',
    emoji: '🐚',
    x: 52,
    y: 42,
    stages: [{ game: 'amigos', level: 'all', skill: 'A5' }],
  },
  {
    id: 'bridge',
    emoji: '🌉',
    x: 74,
    y: 58,
    stages: [
      { game: 'puente', level: 'add89', skill: 'A8' },
      { game: 'puente', level: 'add', skill: 'A8' },
      { game: 'puente', level: 'sub', skill: 'A9' },
    ],
  },
];

export const islandSkills = (island: Island): SkillId[] => [
  ...new Set(island.stages.map((s) => s.skill)),
];

/**
 * The first island is always open. Each next one opens when every skill of
 * the island before has at least one star, or the parent opened it.
 */
export function unlockedIslands(
  best: Partial<Record<string, Stars>>,
  parentOpened: readonly string[] = [],
): Set<Island['id']> {
  const open = new Set<Island['id']>();
  ISLANDS.forEach((island, i) => {
    const prev = ISLANDS[i - 1];
    const prevDone = !prev || islandSkills(prev).every((s) => (best[s] ?? 0) >= 1);
    if (i === 0 || (prevDone && open.has(prev!.id)) || parentOpened.includes(island.id))
      open.add(island.id);
  });
  return open;
}

/** Stars shown on an island: the sum of its skills' best stars, out of 3 per skill. */
export function islandStars(
  island: Island,
  best: Partial<Record<string, Stars>>,
): { got: number; max: number } {
  const skills = islandSkills(island);
  return { got: skills.reduce((s, k) => s + (best[k] ?? 0), 0), max: skills.length * 3 };
}

/** The stage to suggest: the first whose skill has no star yet, else the last. */
export function recommendedStage(island: Island, best: Partial<Record<string, Stars>>): number {
  const i = island.stages.findIndex((s) => (best[s.skill] ?? 0) < 1);
  return i === -1 ? island.stages.length - 1 : i;
}
