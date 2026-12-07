/**
 * Reward rules as data (ARCHITECTURE §4.6): tune numbers here, no code changes.
 * Gems pay for effort, never for speed, and never go down (GAMIFICATION §1).
 */
export const REWARD_RULES = {
  gems: {
    correct: 2,
    /** Bonus for a right answer given before any help appeared (time-delay help). */
    noHelp: 2,
    /** A wrong answer still earns something: trying is effort. */
    tried: 1,
    /** Watching the "let's see it" replay after a mistake. */
    replayWatched: 1,
    /** Pressing "¡Me cuesta!": honesty is rewarded (GAMIFICATION §4). */
    flaggedHard: 2,
    /** The combo meter pays a bonus every N correct answers; mistakes pause it. */
    comboEvery: 5,
    comboBonus: 5,
    /** Indexed by the new star count. */
    starEarned: [0, 10, 15, 25] as const,
    roundComplete: 5,
    /** Exploring (e.g. each new way found in Separa y Junta). */
    explored: 1,
    /** Finishing a homework; the parent can add more per assignment. */
    homework: 10,
    /** Claiming one finished daily quest. */
    quest: 5,
    /**
     * ¿Dónde Cae? (B3): extra gems for how close a drop lands, on top of the
     * answer's own gems. [farthest distance on a 0–100 line, gems], closest
     * first; farther than the last pays no extra (trying still pays).
     */
    drop: [
      [0, 4],
      [2, 3],
      [5, 2],
      [10, 1],
    ] as const,
  },
  xp: {
    attempt: 5,
    correct: 5,
    replayWatched: 3,
    roundComplete: 20,
    starEarned: 30,
    explored: 2,
    homework: 50,
    quest: 10,
  },
  /** Gems inside a chest, [min, max], seeded per kid and chest (ARCHITECTURE §4.6). */
  chests: {
    day: [10, 20],
    week: [25, 40],
    boss: [15, 25],
    /** Paid instead of a sticker when the album has none left to give. */
    noSticker: 10,
  },
  /** Days played at which the companion grows (GAMIFICATION §3). */
  growth: [7, 21, 50],
  /** Combined family XP per piece of the shared build. */
  family: { xpPerPiece: 300 },
  multipliers: {
    /**
     * Answer gems by how easy the skill already is for the kid, indexed by
     * its best stars (0–3): full pay while it's new, less as it gets easy,
     * half once mastered. Reviews always pay in full. No farming easy skills.
     */
    easy: [1, 1, 0.75, 0.5] as const,
    /** Boost for skills the kid flagged as hard or that are weak. */
    hard: 1.5,
  },
  levels: {
    /** XP from level n to n + 1 is base + step × (n − 1). */
    base: 100,
    step: 50,
  },
} as const;

export type RewardRules = typeof REWARD_RULES;
