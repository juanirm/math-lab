import type { ComponentType } from 'react';
import type { AttemptInput } from '../core/attempts';
import type { Rng } from '../core/rng';
import type { SkillId, StrategyId, SupportLevel } from '../core/types';

export type GameId = 'amigos' | 'puente';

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
  onAttempt(a: AttemptInput): void;
  onReplayWatched(skill: SkillId): void;
  onFlagHard(skill: SkillId): void;
  onRoundEnd(r: RoundResult): void;
  onExit(): void;
}

export interface GameModule {
  id: GameId;
  /** i18n key in the `games` namespace */
  title: 'amigos.title' | 'puente.title';
  strategies: StrategyId[];
  levels: GameLevel[];
  Component: ComponentType<GameProps>;
}
