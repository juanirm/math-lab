import type { Misconception } from './check';
import type { SkillId, SupportLevel } from './types';

/** One answer, the source of truth for everything else (ARCHITECTURE §4.4). */
export interface Attempt {
  v: 1;
  id: string;
  profileId: string;
  /** ISO timestamp */
  at: string;
  skill: SkillId;
  /** e.g. "8+5" (Problem.key) */
  problemKey: string;
  source: 'adventure' | 'explore' | 'homework' | 'placement' | 'review';
  game?: string;
  response: number;
  correct: boolean;
  misconception?: Misconception;
  /** First input → submit, measured silently; never shown to the kid. */
  latencyMs: number;
  /**
   * Support actually used: 'numbers' when the kid answered before any help
   * appeared, even if the level offered help after a delay.
   */
  support: SupportLevel;
  /** Support level offered for this problem (adaptation works on this). */
  offered?: SupportLevel;
  /**
   * When help came (by itself or asked for), ms from the problem's start: the
   * kid had not answered by then (core/helpTiming.ts). Missing on older
   * attempts and when no help was used.
   */
  helpAtMs?: number;
  /** Tapped to reveal the picture while in "numbers" mode. */
  peeked: boolean;
  hints: number;
  /** "¡Me cuesta!" pressed */
  flaggedHard: boolean;
  /** Copied from Problem.countingGap, for counting detection. */
  countingGap: number;
}

/** What a game reports; the session adds ids, time and profile. */
export type AttemptInput = Omit<Attempt, 'v' | 'id' | 'profileId' | 'at' | 'source'>;
