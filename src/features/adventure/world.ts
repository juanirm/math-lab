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
  id: 'fingers' | 'bay' | 'cove' | 'bridge' | 'pond';
  emoji: string;
  /** Position on the map, in % of the map box. */
  x: number;
  y: number;
  stages: Stage[];
}

export const ISLANDS: Island[] = [
  {
    id: 'fingers',
    emoji: '🖐️',
    x: 13,
    y: 70,
    stages: [
      { game: 'flash', level: 'small', skill: 'A1' },
      { game: 'flash', level: 'five', skill: 'A2' },
      { game: 'flash', level: 'mixed', skill: 'A2' },
    ],
  },
  {
    id: 'bay',
    emoji: '🏝️',
    x: 32,
    y: 40,
    stages: [
      { game: 'separa', level: 'five', skill: 'A3' },
      { game: 'amigos', level: 'five', skill: 'A3' },
      { game: 'amigos', level: 'ten', skill: 'A4' },
    ],
  },
  {
    id: 'cove',
    emoji: '🐚',
    x: 52,
    y: 68,
    stages: [
      { game: 'separa', level: 'ten', skill: 'A5' },
      { game: 'amigos', level: 'all', skill: 'A5' },
    ],
  },
  {
    id: 'bridge',
    emoji: '🌉',
    x: 70,
    y: 36,
    stages: [
      { game: 'puente', level: 'add89', skill: 'A8' },
      { game: 'puente', level: 'add', skill: 'A8' },
      { game: 'rana', level: 'add', skill: 'A8' },
      { game: 'puente', level: 'sub', skill: 'A9' },
    ],
  },
  {
    id: 'pond',
    emoji: '🐸',
    x: 86,
    y: 66,
    stages: [
      { game: 'rana', level: 'near', skill: 'A11' },
      { game: 'rana', level: 'far', skill: 'A11' },
    ],
  },
];

export const islandSkills = (island: Island): SkillId[] => [
  ...new Set(island.stages.map((s) => s.skill)),
];

/**
 * The first island is always open. Each next one opens when every skill of
 * the island before has at least one star. An island also stays open once
 * reached (placement, earlier play, any star on it) or when the parent
 * opened it: islands never close again.
 */
export function unlockedIslands(
  best: Partial<Record<string, Stars>>,
  opened: readonly string[] = [],
): Set<Island['id']> {
  const open = new Set<Island['id']>();
  ISLANDS.forEach((island, i) => {
    const prev = ISLANDS[i - 1];
    const prevDone = !prev || islandSkills(prev).every((s) => (best[s] ?? 0) >= 1);
    const hasStar = islandSkills(island).some((s) => (best[s] ?? 0) >= 1);
    if (i === 0 || (prevDone && open.has(prev!.id)) || hasStar || opened.includes(island.id)) {
      open.add(island.id);
    }
  });
  return open;
}

/** Islands up to and including the one where placement stopped. */
export function islandsForPlacement(
  fluent: readonly string[],
  stoppedAt: string | null,
): Island['id'][] {
  const out: Island['id'][] = [];
  for (const island of ISLANDS) {
    out.push(island.id);
    const skills: string[] = islandSkills(island);
    if (stoppedAt && skills.includes(stoppedAt)) break;
    if (!skills.every((s) => fluent.includes(s))) break;
  }
  return out;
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

/** Every island the kid can enter, from progress, stars and the skills already played. */
export function openIslands(
  progress: {
    bestStars: Partial<Record<string, Stars>>;
    parentOpenedAll?: boolean;
    placement?: { fluent: string[]; stoppedAt: string | null };
  },
  playedSkills: readonly string[] = [],
): Set<Island['id']> {
  if (progress.parentOpenedAll) return new Set(ISLANDS.map((i) => i.id));
  const opened: string[] = [];
  if (progress.placement)
    opened.push(...islandsForPlacement(progress.placement.fluent, progress.placement.stoppedAt));
  for (const island of ISLANDS) {
    if (islandSkills(island).some((s) => playedSkills.includes(s))) opened.push(island.id);
  }
  return unlockedIslands(progress.bestStars, opened);
}
