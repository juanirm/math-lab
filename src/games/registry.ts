import { lazy } from 'react';
import type { GameId, GameModule } from './types';

/**
 * Game registry (ARCHITECTURE §9.1). Metadata loads eagerly (small); each
 * game's component is lazy-loaded so the first load stays small.
 */
export const GAME_LOADERS: Record<GameId, () => Promise<GameModule>> = {
  amigos: () => import('./amigos').then((m) => m.amigos),
  puente: () => import('./puente').then((m) => m.puente),
  flash: () => import('./flash').then((m) => m.flash),
  separa: () => import('./separa').then((m) => m.separa),
  rana: () => import('./rana').then((m) => m.rana),
};

export const LazyGame = {
  amigos: lazy(() => import('./amigos').then((m) => ({ default: m.amigos.Component }))),
  puente: lazy(() => import('./puente').then((m) => ({ default: m.puente.Component }))),
  flash: lazy(() => import('./flash').then((m) => ({ default: m.flash.Component }))),
  separa: lazy(() => import('./separa').then((m) => ({ default: m.separa.Component }))),
  rana: lazy(() => import('./rana').then((m) => ({ default: m.rana.Component }))),
} as const;
