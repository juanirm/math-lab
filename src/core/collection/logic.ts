import type { Attempt } from '../attempts';
import { REWARD_RULES, type RewardRules } from '../rewards/rules';
import { createRng, deriveSeed } from '../rng';
import { dayKey, isPlayDay, type PlayDays } from '../time';
import { FAMILY_BUILDS, STICKERS, type IslandId, type ShopItem, type Sticker } from './data';

/**
 * Phase 4 rules (GAMIFICATION §3). Everything here is derived from the
 * attempt log and the gem ledger, or seeded, so nothing can be re-rolled by
 * reloading and nothing is lost.
 */

const localDay = (iso: string) => dayKey(new Date(iso));
const counts = (a: Pick<Attempt, 'source'>) => a.source !== 'placement';

// ---------- daily quests ----------

export type QuestKind = 'correct' | 'rounds' | 'noHelp' | 'hard' | 'game';

export interface Quest {
  kind: QuestKind;
  target: number;
  /** For `game`: the game to play. */
  game?: string;
}

/** What today's play adds up to, for quest progress. */
export interface DayActivity {
  attempts: readonly Pick<Attempt, 'correct' | 'support' | 'peeked' | 'source' | 'game'>[];
  /** Rounds finished today (ledger entries with reason `round`). */
  rounds: number;
}

/**
 * Three small, different quests for the day, the same all day for this kid
 * (seeded by kid and day). `games` are the games on the kid's open islands.
 */
export function dailyQuests(profileId: string, day: string, games: readonly string[]): Quest[] {
  const rng = createRng(deriveSeed(profileId, 'quests', day));
  const kinds: QuestKind[] = ['correct', 'rounds', 'noHelp', 'hard', 'game'].filter(
    (k) => k !== 'game' || games.length > 0,
  ) as QuestKind[];
  return rng
    .shuffle(kinds)
    .slice(0, 3)
    .map((kind): Quest => {
      switch (kind) {
        case 'correct':
          return { kind, target: rng.pick([10, 15]) };
        case 'rounds':
          return { kind, target: rng.pick([1, 2]) };
        case 'noHelp':
          return { kind, target: 5 };
        case 'hard':
          return { kind, target: 5 };
        case 'game':
          return { kind, target: 5, game: rng.pick(games) };
      }
    });
}

export function questProgress(q: Quest, today: DayActivity): number {
  const n = (() => {
    switch (q.kind) {
      case 'correct':
        return today.attempts.filter((a) => a.correct).length;
      case 'rounds':
        return today.rounds;
      case 'noHelp':
        return today.attempts.filter((a) => a.correct && a.support === 'numbers' && !a.peeked)
          .length;
      case 'hard':
        return today.attempts.filter((a) => a.source === 'explore').length;
      case 'game':
        return today.attempts.filter((a) => a.game === q.game).length;
    }
  })();
  return Math.min(q.target, n);
}

/** Today's attempts and rounds, from the log and the ledger. */
export function dayActivity(
  attempts: readonly Attempt[],
  ledger: readonly { reason: string; at: string }[],
  day: string,
): DayActivity {
  return {
    attempts: attempts.filter((a) => counts(a) && localDay(a.at) === day),
    rounds: ledger.filter((e) => e.reason === 'round' && localDay(e.at) === day).length,
  };
}

/** Stable ledger ids make claiming idempotent. */
export const questEntryId = (profileId: string, day: string, index: number) =>
  `quest:${profileId}:${day}:${index}`;

// ---------- chests ----------

export type ChestKind = 'day' | 'week' | 'boss';

export const chestId = (kind: ChestKind, key: string) => `${kind}:${key}`;
export const chestKind = (id: string) => id.split(':')[0] as ChestKind;

export interface ChestContents {
  gems: number;
  sticker: string | null;
}

/**
 * What a chest holds: gems plus one sticker the kid doesn't have yet, from
 * the open islands' common stickers. Seeded by kid and chest
 * (`hash(profileId + chestId)`, ARCHITECTURE §4.6): reloading can't re-roll it.
 */
export function chestContents(
  profileId: string,
  id: string,
  owned: ReadonlySet<string>,
  openIslands: readonly IslandId[],
  rules: RewardRules = REWARD_RULES,
): ChestContents {
  const rng = createRng(deriveSeed(profileId, 'chest', id));
  const [min, max] = rules.chests[chestKind(id)];
  const gems = rng.int(min, max);
  const pool = STICKERS.filter(
    (s) => !s.rare && !owned.has(s.id) && (openIslands as readonly string[]).includes(s.set),
  );
  if (!pool.length) return { gems: gems + rules.chests.noSticker, sticker: null };
  return { gems, sticker: rng.pick(pool).id };
}

/** A homework sticker the kid doesn't have yet, seeded by the assignment. */
export function homeworkSticker(
  assignmentId: string,
  owned: ReadonlySet<string>,
): Sticker['id'] | null {
  const pool = STICKERS.filter((s) => s.set === 'homework' && !owned.has(s.id));
  if (!pool.length) return null;
  return createRng(deriveSeed(assignmentId, 'sticker')).pick(pool).id;
}

// ---------- weekly target ----------

export interface WeekDay {
  day: string;
  playDay: boolean;
  played: boolean;
}

export interface WeekTarget {
  /** Monday of the week, YYYY-MM-DD. */
  week: string;
  /** 5 for weekdays, 7 for every day (GAMIFICATION §3). */
  slots: number;
  filled: number;
  days: WeekDay[];
  complete: boolean;
}

/**
 * The weekly target replaces streaks: one slot per play day, filled by any
 * day with play this week. A missed day leaves a slot empty and breaks nothing.
 */
export function weekTarget(
  playedDays: ReadonlySet<string>,
  playDays: PlayDays,
  date: Date,
): WeekTarget {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const days: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const day = dayKey(d);
    return { day, playDay: isPlayDay(d, playDays), played: playedDays.has(day) };
  });
  const slots = playDays === 'everyday' ? 7 : 5;
  const filled = Math.min(slots, days.filter((d) => d.played).length);
  return { week: dayKey(monday), slots, filled, days, complete: filled >= slots };
}

/** Days (local) with at least one answer. */
export function playedDays(attempts: readonly Pick<Attempt, 'at' | 'source'>[]): Set<string> {
  return new Set(attempts.filter(counts).map((a) => localDay(a.at)));
}

// ---------- companion growth ----------

export interface Growth {
  /** 0 = just hatched … 3 = fully grown. */
  stage: number;
  days: number;
  /** Days played needed for the next stage, or null at the last one. */
  next: number | null;
}

export function companionGrowth(days: number, rules: RewardRules = REWARD_RULES): Growth {
  const stage = rules.growth.filter((d) => days >= d).length;
  return { stage, days, next: rules.growth[stage] ?? null };
}

// ---------- family goal ----------

export interface FamilyProgress {
  /** Index into FAMILY_BUILDS of the build under way (the last one once all are done). */
  build: number;
  pieces: number;
  of: number;
  /** Builds finished. */
  done: number;
  allDone: boolean;
}

/**
 * The kids' XP adds up toward shared builds (GAMIFICATION §3): only the total
 * is ever shown, never who earned what.
 */
export function familyProgress(totalXp: number, rules: RewardRules = REWARD_RULES): FamilyProgress {
  let pieces = Math.floor(Math.max(0, totalXp) / rules.family.xpPerPiece);
  for (let i = 0; i < FAMILY_BUILDS.length; i++) {
    const of = FAMILY_BUILDS[i]!.pieces;
    if (pieces < of) return { build: i, pieces, of, done: i, allDone: false };
    pieces -= of;
  }
  const last = FAMILY_BUILDS.length - 1;
  return {
    build: last,
    pieces: FAMILY_BUILDS[last]!.pieces,
    of: FAMILY_BUILDS[last]!.pieces,
    done: FAMILY_BUILDS.length,
    allDone: true,
  };
}

// ---------- the home scene ----------

/**
 * How big a house or garden thing is drawn, as a multiple of the scene's
 * base size: its own size, and in the garden a little smaller the further
 * back (higher up) it stands, so the island has some depth
 * (DECISIONS 2026-12-08-006).
 */
export function homeItemScale(item: ShopItem, at: { y: number }): number {
  const size = item.size ?? 1;
  if (item.slot !== 'garden') return size;
  const y = Math.min(100, Math.max(0, at.y));
  return Math.round(size * (0.75 + (0.4 * y) / 100) * 100) / 100;
}
