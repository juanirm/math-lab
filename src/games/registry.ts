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
  tienda: () => import('./tienda').then((m) => m.tienda),
  donde: () => import('./donde').then((m) => m.donde),
  huerto: () => import('./huerto').then((m) => m.huerto),
  tablas: () => import('./tablas').then((m) => m.tablas),
  reparto: () => import('./reparto').then((m) => m.reparto),
  mercadillo: () => import('./mercadillo').then((m) => m.mercadillo),
  vuelta: () => import('./vuelta').then((m) => m.vuelta),
  torre: () => import('./torre').then((m) => m.torre),
  falta: () => import('./falta').then((m) => m.falta),
  lapiz: () => import('./lapiz').then((m) => m.lapiz),
  formas: () => import('./formas').then((m) => m.formas),
  taller: () => import('./taller').then((m) => m.taller),
  cocina: () => import('./cocina').then((m) => m.cocina),
};

export const LazyGame = {
  amigos: lazy(() => import('./amigos').then((m) => ({ default: m.amigos.Component }))),
  puente: lazy(() => import('./puente').then((m) => ({ default: m.puente.Component }))),
  flash: lazy(() => import('./flash').then((m) => ({ default: m.flash.Component }))),
  separa: lazy(() => import('./separa').then((m) => ({ default: m.separa.Component }))),
  rana: lazy(() => import('./rana').then((m) => ({ default: m.rana.Component }))),
  tienda: lazy(() => import('./tienda').then((m) => ({ default: m.tienda.Component }))),
  donde: lazy(() => import('./donde').then((m) => ({ default: m.donde.Component }))),
  huerto: lazy(() => import('./huerto').then((m) => ({ default: m.huerto.Component }))),
  tablas: lazy(() => import('./tablas').then((m) => ({ default: m.tablas.Component }))),
  reparto: lazy(() => import('./reparto').then((m) => ({ default: m.reparto.Component }))),
  mercadillo: lazy(() => import('./mercadillo').then((m) => ({ default: m.mercadillo.Component }))),
  vuelta: lazy(() => import('./vuelta').then((m) => ({ default: m.vuelta.Component }))),
  torre: lazy(() => import('./torre').then((m) => ({ default: m.torre.Component }))),
  falta: lazy(() => import('./falta').then((m) => ({ default: m.falta.Component }))),
  lapiz: lazy(() => import('./lapiz').then((m) => ({ default: m.lapiz.Component }))),
  formas: lazy(() => import('./formas').then((m) => ({ default: m.formas.Component }))),
  taller: lazy(() => import('./taller').then((m) => ({ default: m.taller.Component }))),
  cocina: lazy(() => import('./cocina').then((m) => ({ default: m.cocina.Component }))),
} as const;
