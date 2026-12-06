import { createRng, deriveSeed } from './rng';

/**
 * Day one (backlog item 1): the kid picks one of three eggs; each holds a few
 * of the ten creatures. Which one hatches is seeded by kid and egg, so
 * picking the same egg again gives the same creature.
 */
export const EGGS = {
  sea: ['lumi', 'axo', 'whale', 'octo'],
  forest: ['fox', 'bear', 'hedgehog'],
  sky: ['chick', 'owlet', 'dragon'],
} as const;

export type EggId = keyof typeof EGGS;
export const EGG_IDS = Object.keys(EGGS) as EggId[];
export type CreatureId = (typeof EGGS)[EggId][number];
export const CREATURE_IDS = Object.values(EGGS).flat() as CreatureId[];

/** Kids who hatched before there was a choice have the first creature. */
export const DEFAULT_CREATURE: CreatureId = 'lumi';

export function hatchFrom(egg: EggId, profileId: string): CreatureId {
  return createRng(deriveSeed(profileId, 'egg', egg)).pick(EGGS[egg]);
}

export function isCreature(x: unknown): x is CreatureId {
  return typeof x === 'string' && (CREATURE_IDS as string[]).includes(x);
}
