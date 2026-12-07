import type { BirthMonth, HelpPercentile } from '../core/helpTiming';
import type { SubtractionMethod } from '../core/types';

/**
 * Stored record shapes (ARCHITECTURE §6).
 *
 * Two kinds of versioning:
 * - DB_VERSION changes the IndexedDB structure (stores, indexes). See db.ts.
 * - Each record carries `v`, its own schema version. Record migrations in
 *   migrations.ts upgrade old records at startup and on import, so stored
 *   progress is never lost when a shape changes.
 */

export const DB_NAME = 'math-lab';
export const DB_VERSION = 3;

export type Locale = 'es-ES' | 'en';
export const LOCALES: readonly Locale[] = ['es-ES', 'en'];

export type DailyMinutes = 15 | 30 | 45 | 60;
export const DAILY_MINUTES: readonly DailyMinutes[] = [15, 30, 45, 60];

export type PlayDays = 'weekdays' | 'everyday';
export const PLAY_DAYS: readonly PlayDays[] = ['weekdays', 'everyday'];

export interface SecretHash {
  /** hex SHA-256 of salt + secret */
  hash: string;
  salt: string;
}

/** Store `profiles`: what the kid sees and picks. */
export interface Profile {
  v: 1;
  id: string;
  createdAt: string;
  updatedAt: string;
  nickname: string;
  avatar: string;
  locale: Locale;
  /** Optional picture password: 3 of the 9 pictures, order does not matter. */
  picturePassword?: SecretHash;
  /** The companion creature (GAMIFICATION §2); named by the kid on first visit. */
  companion?: {
    name: string;
    hatchedAt: string;
    /** Which creature hatched (core/creatures); missing means the first one, Lumi. */
    kind?: string;
  };
}

/** Store `settings`, key `parent`. */
export interface ParentSettings {
  v: 1;
  key: 'parent';
  updatedAt: string;
  pin?: SecretHash;
}

/** Store `settings`, key `device`: how this tablet looks and behaves. */
export interface DeviceSettings {
  v: 1;
  key: 'device';
  updatedAt: string;
  locale: Locale;
  theme: 'system' | 'light' | 'dark';
  reduceMotion: 'system' | 'on';
  sound: boolean;
  speech: boolean;
}

/** Store `settings`, key `kid:<profileId>`: limits the parent sets per kid. */
export interface KidSettings {
  v: 1;
  key: `kid:${string}`;
  profileId: string;
  updatedAt: string;
  dailyMinutes: DailyMinutes;
  playDays: PlayDays;
  /**
   * When the visual help appears at the picture/objects levels: 0 = at once,
   * N = after N seconds (the kid tries from memory first), 'ask' = only when
   * the kid taps "Ver ayuda", 'auto' = by the kid's own pace (core/helpTiming.ts,
   * DECISIONS 2026-12-07-027). Added after v1; missing values read as the default.
   */
  helpDelay: HelpDelay;
  /** With 'auto': the help comes when the kid takes longer than in P % of their answers. */
  helpPercentile: HelpPercentile;
  /**
   * Birth month and year, never the day: only to estimate times for the
   * kid's age. Stays on this device (not in homework or result links).
   */
  birth?: BirthMonth;
  /** Tap one of several answers, or type the number (keypad / keyboard). */
  answerMode: AnswerMode;
  /**
   * How the kid's school does column subtraction (LEARNING §7); the kid can
   * switch on each problem. Added in Phase 5; missing reads as the default.
   */
  subtractionMethod: SubtractionMethod;
}

export type HelpDelay = 'auto' | 0 | 3 | 5 | 8 | 'ask';
export const HELP_DELAYS: readonly HelpDelay[] = ['auto', 0, 3, 5, 8, 'ask'];
export type AnswerMode = 'choices' | 'keypad';
export const ANSWER_MODES: readonly AnswerMode[] = ['choices', 'keypad'];

export type SettingsRecord = ParentSettings | DeviceSettings | KidSettings;

/**
 * Every store the app will use (ARCHITECTURE §6). Phase 0 only reads and
 * writes `profiles` and `settings`; the rest are created now so later phases
 * don't need a structural upgrade to start storing data.
 */
export const STORES = {
  profiles: { keyPath: 'id', byProfile: false },
  settings: { keyPath: 'key', byProfile: false },
  assignments: { keyPath: 'id', byProfile: true },
  attempts: { keyPath: 'id', byProfile: true },
  rewards: { keyPath: 'id', byProfile: true },
  quests: { keyPath: 'id', byProfile: true },
  parentRewards: { keyPath: 'id', byProfile: false },
  results: { keyPath: 'id', byProfile: false },
  cache: { keyPath: 'key', byProfile: false },
  /** Real-world reward requests (Phase 3, DB v3). */
  redemptions: { keyPath: 'id', byProfile: true },
} as const;

export type StoreName = keyof typeof STORES;
export const STORE_NAMES = Object.keys(STORES) as StoreName[];

/** The current record version per store. Bump it together with a migration. */
export const RECORD_VERSION: Record<StoreName, number> = {
  profiles: 1,
  settings: 1,
  assignments: 1,
  attempts: 1,
  rewards: 1,
  quests: 1,
  parentRewards: 1,
  results: 1,
  cache: 1,
  redemptions: 1,
};

export const DEFAULT_KID_SETTINGS = {
  dailyMinutes: 30,
  playDays: 'weekdays',
  helpDelay: 'auto',
  helpPercentile: 75,
  answerMode: 'choices',
  subtractionMethod: 'borrow',
} as const satisfies Pick<
  KidSettings,
  'dailyMinutes' | 'playDays' | 'helpDelay' | 'helpPercentile' | 'answerMode' | 'subtractionMethod'
>;

/**
 * Store `cache`, key `<profileId>:progress`: what is not derivable from the
 * attempt log alone. Best stars (stars never go down) and the current support
 * level per skill.
 */
export interface ProgressRecord {
  v: 1;
  key: `${string}:progress`;
  profileId: string;
  updatedAt: string;
  bestStars: Partial<Record<string, 0 | 1 | 2 | 3>>;
  support: Partial<Record<string, 'objects' | 'picture' | 'numbers'>>;
  /** Legacy (Phase 1): islands the parent opened; read as `parentOpenedAll`. */
  unlockedIslands?: string[];
  /** Parent switch "open all islands". */
  parentOpenedAll?: boolean;
  /** Result of "Mapa del tesoro", if taken. */
  placement?: {
    at: string;
    fluent: string[];
    stoppedAt: string | null;
    /** Track B's stop (Phase 5). Missing: Track B wasn't tested. */
    stoppedAtB?: string | null;
    /** Track C's stop (Phase 6); missing in tests taken before it. */
    stoppedAtC?: string | null;
  };
  /** The kid chose "not now" for the placement; ask again later from the map. */
  placementSkipped?: boolean;
}
