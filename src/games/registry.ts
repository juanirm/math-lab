import { lazy } from 'react';
import type { GameId, GameModule } from './types';

/**
 * Game registry (ARCHITECTURE §9.1). Metadata loads eagerly (small); each
 * game's component is lazy-loaded so the first load stays small.
 */
export const GAME_LOADERS: Record<GameId, () => Promise<GameModule>> = {
  amigos: () => import('./amigos').then((m) => m.amigos),
  puente: () => import('./puente').then((m) => m.puente),
};

export const LazyGame = {
  amigos: lazy(() => import('./amigos').then((m) => ({ default: m.amigos.Component }))),
  puente: lazy(() => import('./puente').then((m) => ({ default: m.puente.Component }))),
} as const;
