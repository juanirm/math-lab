import type { Attempt } from '../attempts';
import type { Stars } from '../mastery';
import type { SkillId } from '../types';
import { REWARD_RULES, type RewardRules } from './rules';

export { REWARD_RULES, type RewardRules } from './rules';

/** Domain events the engine reacts to (ARCHITECTURE §4.6). */
export type DomainEvent =
  | {
      type: 'AttemptRecorded';
      attempt: Pick<Attempt, 'skill' | 'correct' | 'source'> &
        Partial<Pick<Attempt, 'support' | 'peeked'>>;
      /** Best stars for that skill before this attempt. */
      skillStars: Stars;
      /** The kid flagged this skill as hard, or it is a weak skill. */
      hardSkill: boolean;
    }
  | { type: 'ReplayWatched'; skill: SkillId }
  | { type: 'FlaggedHard'; skill: SkillId }
  | { type: 'Explored'; skill: SkillId }
  | { type: 'StarEarned'; skill: SkillId; stars: Stars }
  | { type: 'RoundEnded'; correct: number; total: number }
  /** A drop on the number line (¿Dónde Cae?): `distance` from the right spot, on 0–100. */
  | { type: 'Dropped'; skill: SkillId; distance: number }
  /** `bonus`: the extra gems the parent put on this assignment. */
  | { type: 'HomeworkCompleted'; bonus: number };

export type RewardReason =
  | 'correct'
  | 'tried'
  | 'no-help'
  | 'replay'
  | 'flagged-hard'
  | 'explored'
  | 'combo'
  | 'star'
  | 'round'
  | 'homework'
  /** Gems spent on a real-world reward the parent approved (negative amount). */
  | 'redeemed'
  /** A daily quest claimed. */
  | 'quest'
  /** Gems found in a chest. */
  | 'chest'
  /** Gems the kid spent in the shop (negative amount). */
  | 'shop'
  /** A close drop on the number line. */
  | 'close-drop';

export interface RewardEvent {
  kind: 'gems' | 'xp';
  amount: number;
  reason: RewardReason;
  skill?: SkillId;
}

/** The combo meter: fills on correct answers, pauses (never resets) on mistakes. */
export interface ComboState {
  meter: number;
  /** Combos completed this session. */
  combos: number;
}
export const NEW_COMBO: ComboState = { meter: 0, combos: 0 };

export interface RewardOutcome {
  rewards: RewardEvent[];
  combo: ComboState;
  /** The combo meter just completed (for the "juice"). */
  comboCompleted: boolean;
}

/** Pure: (event, combo) → rewards. The UI adds the juice by listening to the result. */
export function applyEvent(
  event: DomainEvent,
  combo: ComboState,
  rules: RewardRules = REWARD_RULES,
): RewardOutcome {
  const out: RewardEvent[] = [];
  const gems = (amount: number, reason: RewardReason, skill?: SkillId) =>
    amount > 0 &&
    out.push(skill ? { kind: 'gems', amount, reason, skill } : { kind: 'gems', amount, reason });
  const xp = (amount: number, reason: RewardReason, skill?: SkillId) =>
    amount > 0 &&
    out.push(skill ? { kind: 'xp', amount, reason, skill } : { kind: 'xp', amount, reason });
  let next = combo;
  let comboCompleted = false;

  switch (event.type) {
    case 'AttemptRecorded': {
      const { skill, correct, source } = event.attempt;
      let factor = 1;
      if (source !== 'review') factor *= rules.multipliers.easy[event.skillStars] ?? 1;
      if (event.hardSkill) factor *= rules.multipliers.hard;
      const scale = (n: number) => Math.max(1, Math.round(n * factor));
      if (correct) {
        gems(scale(rules.gems.correct), 'correct', skill);
        xp(rules.xp.attempt + rules.xp.correct, 'correct', skill);
        if (event.attempt.support === 'numbers' && event.attempt.peeked === false) {
          // Scale the total, then pay the difference, so rounding never hides the easy discount.
          const total = scale(rules.gems.correct + rules.gems.noHelp);
          gems(total - scale(rules.gems.correct), 'no-help', skill);
        }
        const meter = combo.meter + 1;
        if (meter >= rules.gems.comboEvery) {
          gems(rules.gems.comboBonus, 'combo');
          next = { meter: 0, combos: combo.combos + 1 };
          comboCompleted = true;
        } else {
          next = { ...combo, meter };
        }
      } else {
        gems(scale(rules.gems.tried), 'tried', skill);
        xp(rules.xp.attempt, 'tried', skill);
      }
      break;
    }
    case 'ReplayWatched':
      gems(rules.gems.replayWatched, 'replay', event.skill);
      xp(rules.xp.replayWatched, 'replay', event.skill);
      break;
    case 'FlaggedHard':
      gems(rules.gems.flaggedHard, 'flagged-hard', event.skill);
      break;
    case 'Explored':
      gems(rules.gems.explored, 'explored', event.skill);
      xp(rules.xp.explored, 'explored', event.skill);
      break;
    case 'StarEarned':
      gems(rules.gems.starEarned[event.stars], 'star', event.skill);
      xp(rules.xp.starEarned, 'star', event.skill);
      break;
    case 'Dropped':
      gems(dropGems(event.distance, rules), 'close-drop', event.skill);
      break;
    case 'RoundEnded':
      if (event.total > 0) {
        gems(rules.gems.roundComplete, 'round');
        xp(rules.xp.roundComplete, 'round');
      }
      break;
    case 'HomeworkCompleted':
      gems(rules.gems.homework + Math.max(0, event.bonus), 'homework');
      xp(rules.xp.homework, 'homework');
      break;
  }
  return { rewards: out, combo: next, comboCompleted };
}

/** Extra gems for a drop `distance` away from the spot (closer pays more). */
export function dropGems(distance: number, rules: RewardRules = REWARD_RULES): number {
  const tier = rules.gems.drop.find(([max]) => Math.abs(distance) <= max);
  return tier ? tier[1] : 0;
}

// ---------- ledger ----------

/**
 * Spending gems on a real-world reward (GAMIFICATION §3). Rewards never take
 * gems away; only the kid's own choice to buy something does.
 */
export function canAfford(balanceGems: number, price: number): boolean {
  return price > 0 && balanceGems >= price;
}

/** Append-only ledger entry (ARCHITECTURE §4.6). The balance is the sum. */
export interface RewardEntry extends RewardEvent {
  v: 1;
  id: string;
  profileId: string;
  at: string;
}

export function balance(
  entries: readonly Pick<RewardEntry, 'kind' | 'amount'>[],
  kind: 'gems' | 'xp',
): number {
  return entries.reduce((sum, e) => (e.kind === kind ? sum + e.amount : sum), 0);
}

export interface LevelInfo {
  level: number;
  /** XP earned inside the current level. */
  into: number;
  /** XP needed to finish the current level. */
  needed: number;
}

export function levelForXp(xp: number, rules: RewardRules = REWARD_RULES): LevelInfo {
  let level = 1;
  let rest = Math.max(0, xp);
  for (;;) {
    const needed = rules.levels.base + rules.levels.step * (level - 1);
    if (rest < needed) return { level, into: rest, needed };
    rest -= needed;
    level += 1;
  }
}
