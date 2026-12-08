import type { ComponentType } from 'react';
import type { AttemptInput } from '../core/attempts';
import type { Rng } from '../core/rng';
import type { Problem, SkillId, StrategyId, SubtractionMethod, SupportLevel } from '../core/types';

export const GAME_IDS = [
  'amigos',
  'puente',
  'flash',
  'separa',
  'rana',
  'tienda',
  'donde',
  'huerto',
  'tablas',
  'reparto',
  'mercadillo',
  'vuelta',
  'torre',
  'falta',
  'lapiz',
  'formas',
  'taller',
  'cocina',
] as const;
export type GameId = (typeof GAME_IDS)[number];

export interface GameLevel {
  id: string;
  skill: SkillId;
  /** Generator params for this level. */
  params: unknown;
}

export interface RoundResult {
  total: number;
  correctFirstTry: number;
}

/** ARCHITECTURE §9.1, plus the two effort events the rewards engine pays for. */
export interface GameProps {
  level: GameLevel;
  rng: Rng;
  rounds: number;
  hints: boolean;
  /** Current support level for this skill; the session updates it after each attempt. */
  support: SupportLevel;
  /** Time-delay help: ms before the model appears (0 = at once, null = only on request). */
  helpDelayMs: number | null;
  /** Tap one of several answers, or type the number. */
  answerMode: 'choices' | 'keypad';
  locale: string;
  /** With the problem, so the session can offer a review of the mistakes. */
  onAttempt(a: AttemptInput, problem?: Problem): void;
  onReplayWatched(skill: SkillId): void;
  onFlagHard(skill: SkillId): void;
  /** Exploration that isn't an answer (e.g. a new split found): small effort reward. */
  onExplore?(skill: SkillId): void;
  onRoundEnd(r: RoundResult): void;
  onExit(): void;
  /** ¿Dónde Cae?: a drop `distance` away from the spot (closer earns more gems). */
  onDrop?(skill: SkillId, distance: number): void;
  /** The kid's column-subtraction method (the parent's default; switchable per problem). */
  subtractionMethod?: SubtractionMethod;
}

export interface GameModule {
  id: GameId;
  /** i18n key in the `games` namespace */
  title: `${GameId}.title`;
  strategies: StrategyId[];
  levels: GameLevel[];
  Component: ComponentType<GameProps>;
}
