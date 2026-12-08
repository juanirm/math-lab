import type { Stars } from '../../core/mastery';
import type { SkillId } from '../../core/types';
import type { GameId } from '../../games/types';
import type { IslandId } from '../../core/collection';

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
  id: IslandId;
  /**
   * One sea per track: A (to 20), B (place value), C (× and ÷), D (money),
   * E (time); geometry has two: F (lines and angles), F2 (polygons); G
   * (measuring).
   */
  sea: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'F2' | 'G';
  emoji: string;
  /** Position on the map, in % of the map box. */
  x: number;
  y: number;
  stages: Stage[];
}

export const ISLANDS: Island[] = [
  {
    id: 'fingers',
    sea: 'A',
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
    sea: 'A',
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
    sea: 'A',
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
    sea: 'A',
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
    sea: 'A',
    emoji: '🐸',
    x: 86,
    y: 66,
    stages: [
      { game: 'rana', level: 'near', skill: 'A11' },
      { game: 'rana', level: 'far', skill: 'A11' },
    ],
  },
  // Track B (Phase 5): place value and decades, in the second sea.
  {
    id: 'blocks',
    sea: 'B',
    emoji: '🧱',
    x: 13,
    y: 66,
    stages: [
      { game: 'tienda', level: 'tens', skill: 'B1' },
      { game: 'tienda', level: 'trade', skill: 'B1' },
      { game: 'rana', level: 'count10', skill: 'B2' },
    ],
  },
  {
    id: 'line',
    sea: 'B',
    emoji: '📍',
    x: 31,
    y: 36,
    stages: [
      { game: 'donde', level: 'fives', skill: 'B3' },
      { game: 'donde', level: 'any', skill: 'B3' },
      { game: 'rana', level: 'tens', skill: 'B4' },
    ],
  },
  {
    id: 'decades',
    sea: 'B',
    emoji: '🪜',
    x: 50,
    y: 68,
    stages: [
      { game: 'puente', level: 'decAdd', skill: 'B5' },
      { game: 'rana', level: 'decAdd', skill: 'B5' },
      { game: 'puente', level: 'decSub', skill: 'B5' },
    ],
  },
  {
    id: 'market',
    sea: 'B',
    emoji: '🧺',
    x: 69,
    y: 36,
    stages: [
      { game: 'tienda', level: 'sum', skill: 'B6' },
      { game: 'tienda', level: 'take', skill: 'B6' },
      { game: 'rana', level: 'round', skill: 'B7' },
    ],
  },
  {
    id: 'thousands',
    sea: 'B',
    emoji: '🏰',
    x: 86,
    y: 64,
    stages: [
      { game: 'tienda', level: 'big', skill: 'B8' },
      { game: 'tienda', level: 'colAdd', skill: 'B9' },
      { game: 'tienda', level: 'colSub', skill: 'B9' },
    ],
  },
  // Track C (Phase 6): multiplication and division, in the third sea.
  {
    id: 'orchard',
    sea: 'C',
    emoji: '🌱',
    x: 13,
    y: 66,
    stages: [
      { game: 'huerto', level: 'groups', skill: 'C1' },
      { game: 'huerto', level: 'rows', skill: 'C2' },
      { game: 'huerto', level: 'rowsBig', skill: 'C2' },
    ],
  },
  {
    id: 'easy',
    sea: 'C',
    emoji: '🔟',
    x: 31,
    y: 36,
    stages: [
      { game: 'tablas', level: 't2', skill: 'C3' },
      { game: 'tablas', level: 't10', skill: 'C3' },
      { game: 'tablas', level: 't5', skill: 'C3' },
    ],
  },
  {
    id: 'doubles',
    sea: 'C',
    emoji: '🪞',
    x: 50,
    y: 68,
    stages: [
      { game: 'tablas', level: 't4', skill: 'C4' },
      { game: 'tablas', level: 't8', skill: 'C4' },
      { game: 'tablas', level: 't3', skill: 'C4' },
      { game: 'tablas', level: 't6', skill: 'C4' },
    ],
  },
  {
    id: 'tricks',
    sea: 'C',
    emoji: '🪄',
    x: 69,
    y: 36,
    stages: [
      { game: 'tablas', level: 't9', skill: 'C5' },
      { game: 'tablas', level: 't7', skill: 'C5' },
      { game: 'huerto', level: 'split', skill: 'C6' },
    ],
  },
  {
    id: 'sharing',
    sea: 'C',
    emoji: '🍰',
    x: 86,
    y: 64,
    stages: [
      { game: 'reparto', level: 'share', skill: 'C7' },
      { game: 'reparto', level: 'factor', skill: 'C7' },
      { game: 'reparto', level: 'casita', skill: 'C7' },
    ],
  },
  // Track D (Phase 7): money, in the fourth sea.
  {
    id: 'purse',
    sea: 'D',
    emoji: '👛',
    x: 15,
    y: 62,
    stages: [
      { game: 'mercadillo', level: 'coins', skill: 'D1' },
      { game: 'mercadillo', level: 'notes', skill: 'D1' },
      { game: 'mercadillo', level: 'notesBig', skill: 'D1' },
    ],
  },
  {
    id: 'stall',
    sea: 'D',
    emoji: '🍎',
    x: 38,
    y: 34,
    stages: [
      { game: 'mercadillo', level: 'pay10', skill: 'D2' },
      { game: 'mercadillo', level: 'pay50', skill: 'D2' },
      { game: 'mercadillo', level: 'pay100', skill: 'D2' },
    ],
  },
  {
    id: 'piggy',
    sea: 'D',
    emoji: '🐷',
    x: 62,
    y: 66,
    stages: [
      { game: 'mercadillo', level: 'cents', skill: 'D3' },
      { game: 'mercadillo', level: 'centsAll', skill: 'D3' },
      { game: 'mercadillo', level: 'eurosCents', skill: 'D3' },
      { game: 'mercadillo', level: 'payCents', skill: 'D3' },
    ],
  },
  {
    id: 'till',
    sea: 'D',
    emoji: '🧾',
    x: 85,
    y: 38,
    stages: [
      { game: 'vuelta', level: 'euros', skill: 'D4' },
      { game: 'vuelta', level: 'cents', skill: 'D4' },
      { game: 'vuelta', level: 'notes', skill: 'D4' },
      { game: 'vuelta', level: 'big', skill: 'D4' },
    ],
  },
  // Track E (Phase 8): time, in the fifth sea.
  {
    id: 'oclock',
    sea: 'E',
    emoji: '🕐',
    x: 15,
    y: 38,
    stages: [
      { game: 'torre', level: 'oclock', skill: 'E1' },
      { game: 'torre', level: 'half', skill: 'E1' },
      { game: 'torre', level: 'setHalf', skill: 'E1' },
    ],
  },
  {
    id: 'quarter',
    sea: 'E',
    emoji: '🍕',
    x: 38,
    y: 66,
    stages: [
      { game: 'torre', level: 'quarters', skill: 'E2' },
      { game: 'torre', level: 'quartersAll', skill: 'E2' },
      { game: 'torre', level: 'setQuarters', skill: 'E2' },
    ],
  },
  {
    id: 'tower',
    sea: 'E',
    emoji: '🕰️',
    x: 62,
    y: 34,
    stages: [
      { game: 'torre', level: 'fives', skill: 'E3' },
      { game: 'torre', level: 'digital', skill: 'E3' },
      { game: 'torre', level: 'setDigital', skill: 'E3' },
      { game: 'torre', level: 'setFives', skill: 'E3' },
    ],
  },
  {
    id: 'hourglass',
    sea: 'E',
    emoji: '⏳',
    x: 85,
    y: 64,
    stages: [
      { game: 'falta', level: 'hours', skill: 'E4' },
      { game: 'falta', level: 'quarters', skill: 'E4' },
      { game: 'falta', level: 'fives', skill: 'E4' },
      { game: 'falta', level: 'later', skill: 'E4' },
    ],
  },
  // Track F (Phase 9): geometry. Lines and angles in the sixth sea…
  {
    id: 'pencil',
    sea: 'F',
    emoji: '✏️',
    x: 15,
    y: 40,
    stages: [
      { game: 'lapiz', level: 'kinds', skill: 'F1' },
      { game: 'lapiz', level: 'kindsAll', skill: 'F1' },
      { game: 'lapiz', level: 'ends', skill: 'F1' },
      { game: 'lapiz', level: 'endsFind', skill: 'F1' },
    ],
  },
  {
    id: 'rails',
    sea: 'F',
    emoji: '🛤️',
    x: 50,
    y: 66,
    stages: [
      { game: 'lapiz', level: 'pair', skill: 'F2' },
      { game: 'lapiz', level: 'perp', skill: 'F2' },
      { game: 'lapiz', level: 'turned', skill: 'F2' },
      { game: 'lapiz', level: 'pairFind', skill: 'F2' },
    ],
  },
  {
    id: 'corner',
    sea: 'F',
    emoji: '📐',
    x: 85,
    y: 38,
    stages: [
      { game: 'lapiz', level: 'angles', skill: 'F3' },
      { game: 'lapiz', level: 'anglesTurned', skill: 'F3' },
      { game: 'lapiz', level: 'flat', skill: 'F3' },
      { game: 'lapiz', level: 'anglesFind', skill: 'F3' },
    ],
  },
  // …then polygons, triangles and quadrilaterals in the seventh.
  {
    id: 'polygons',
    sea: 'F2',
    emoji: '🔷',
    x: 15,
    y: 62,
    stages: [
      { game: 'formas', level: 'isPolygon', skill: 'F4' },
      { game: 'formas', level: 'names', skill: 'F4' },
      { game: 'formas', level: 'namesAll', skill: 'F4' },
      { game: 'formas', level: 'namesFind', skill: 'F4' },
    ],
  },
  {
    id: 'triangles',
    sea: 'F2',
    emoji: '🔺',
    x: 50,
    y: 34,
    stages: [
      { game: 'formas', level: 'triSides', skill: 'F5' },
      { game: 'formas', level: 'triCm', skill: 'F5' },
      { game: 'formas', level: 'triAngles', skill: 'F5' },
      { game: 'formas', level: 'triFind', skill: 'F5' },
    ],
  },
  {
    id: 'quads',
    sea: 'F2',
    emoji: '🟪',
    x: 85,
    y: 62,
    stages: [
      { game: 'formas', level: 'quadFamily', skill: 'F6' },
      { game: 'formas', level: 'parallelograms', skill: 'F6' },
      { game: 'formas', level: 'quads', skill: 'F6' },
      { game: 'formas', level: 'quadsFind', skill: 'F6' },
    ],
  },
  // Track G (Phase 10): measuring, in the eighth sea.
  {
    id: 'ruler',
    sea: 'G',
    emoji: '📏',
    x: 12,
    y: 60,
    stages: [
      { game: 'taller', level: 'ruler0', skill: 'G1' },
      { game: 'taller', level: 'ruler', skill: 'G1' },
      { game: 'taller', level: 'ruler20', skill: 'G1' },
    ],
  },
  {
    id: 'sizes',
    sea: 'G',
    emoji: '🦒',
    x: 32,
    y: 32,
    stages: [
      { game: 'taller', level: 'unitLength', skill: 'G2' },
      { game: 'taller', level: 'unitMass', skill: 'G2' },
      { game: 'taller', level: 'unitCapacity', skill: 'G2' },
      { game: 'taller', level: 'unitAll', skill: 'G2' },
    ],
  },
  {
    id: 'scales',
    sea: 'G',
    emoji: '⚖️',
    x: 50,
    y: 76,
    stages: [
      { game: 'cocina', level: 'jug', skill: 'G3' },
      { game: 'cocina', level: 'jugFine', skill: 'G3' },
      { game: 'cocina', level: 'weights', skill: 'G3' },
      { game: 'cocina', level: 'weightsKg', skill: 'G3' },
      { game: 'cocina', level: 'jugBig', skill: 'G3' },
    ],
  },
  {
    id: 'units',
    sea: 'G',
    emoji: '🧁',
    x: 70,
    y: 32,
    stages: [
      { game: 'cocina', level: 'metres', skill: 'G4' },
      { game: 'cocina', level: 'whole', skill: 'G4' },
      { game: 'cocina', level: 'halves', skill: 'G4' },
      { game: 'cocina', level: 'mixedLength', skill: 'G4' },
      { game: 'cocina', level: 'mixed', skill: 'G4' },
      { game: 'cocina', level: 'back', skill: 'G4' },
    ],
  },
  {
    id: 'fill',
    sea: 'G',
    emoji: '🫗',
    x: 88,
    y: 62,
    stages: [
      { game: 'cocina', level: 'fillMetre', skill: 'G5' },
      { game: 'cocina', level: 'fillKilo', skill: 'G5' },
      { game: 'cocina', level: 'fillAll', skill: 'G5' },
      { game: 'cocina', level: 'fillTwo', skill: 'G5' },
    ],
  },
];

/** The sea whose last island opens a sea's first one: the polygons follow the angles. */
const SEA_AFTER: Partial<Record<Island['sea'], Island['sea']>> = { F2: 'F' };

export const islandsOfSea = (sea: Island['sea']) => ISLANDS.filter((i) => i.sea === sea);

/** The island a game level belongs to, so a finished round goes back there. */
export const islandOfStage = (game: string, level: string): Island | undefined =>
  ISLANDS.find((i) => i.stages.some((s) => s.game === game && s.level === level));

/**
 * The sea the map last showed, per kid, for this browser tab: leaving the map
 * (an island, the shop, a game) and coming back keeps the same sea.
 */
const SEA_KEY = (pid: string) => `math-lab:sea:${pid}`;
export function rememberSea(pid: string, sea: Island['sea']): void {
  try {
    sessionStorage.setItem(SEA_KEY(pid), sea);
  } catch {
    // private mode: the map just opens on the newest sea
  }
}
export function rememberedSea(pid: string): Island['sea'] | null {
  try {
    return sessionStorage.getItem(SEA_KEY(pid)) as Island['sea'] | null;
  } catch {
    return null;
  }
}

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
    // Each sea's first island follows the last island of the first sea
    // (tables and place value both build on numbers to 20); polygons follow
    // angles (SEA_AFTER).
    const firstOfSea = island.sea !== 'A' && ISLANDS[i - 1]?.sea !== island.sea;
    const prev = firstOfSea ? islandsOfSea(SEA_AFTER[island.sea] ?? 'A').at(-1) : ISLANDS[i - 1];
    const prevDone = !prev || islandSkills(prev).every((s) => (best[s] ?? 0) >= 1);
    const hasStar = islandSkills(island).some((s) => (best[s] ?? 0) >= 1);
    if (i === 0 || (prevDone && open.has(prev!.id)) || hasStar || opened.includes(island.id)) {
      open.add(island.id);
    }
  });
  return open;
}

/**
 * Islands up to and including the one where placement stopped, in each sea.
 * `stoppedAtB` / `stoppedAtC` undefined means that track wasn't tested (a
 * test taken before Phase 5 or 6): then its sea stays as it is.
 */
export function islandsForPlacement(
  fluent: readonly string[],
  stoppedAt: string | null,
  stoppedAtB?: string | null,
  stoppedAtC?: string | null,
): Island['id'][] {
  const out: Island['id'][] = [];
  const walk = (sea: Island['sea'], stop: string | null) => {
    for (const island of islandsOfSea(sea)) {
      out.push(island.id);
      const skills: string[] = islandSkills(island);
      if (stop && skills.includes(stop)) break;
      if (!skills.every((s) => fluent.includes(s))) break;
    }
  };
  walk('A', stoppedAt);
  if (stoppedAtB !== undefined) walk('B', stoppedAtB);
  if (stoppedAtC !== undefined) walk('C', stoppedAtC);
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
    placement?: {
      fluent: string[];
      stoppedAt: string | null;
      stoppedAtB?: string | null;
      stoppedAtC?: string | null;
    };
  },
  playedSkills: readonly string[] = [],
): Set<Island['id']> {
  if (progress.parentOpenedAll) return new Set(ISLANDS.map((i) => i.id));
  const opened: string[] = [];
  if (progress.placement)
    opened.push(
      ...islandsForPlacement(
        progress.placement.fluent,
        progress.placement.stoppedAt,
        progress.placement.stoppedAtB,
        progress.placement.stoppedAtC,
      ),
    );
  for (const island of ISLANDS) {
    if (islandSkills(island).some((s) => playedSkills.includes(s))) opened.push(island.id);
  }
  return unlockedIslands(progress.bestStars, opened);
}
