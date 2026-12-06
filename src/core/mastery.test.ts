import { describe, expect, it } from 'vitest';
import type { Attempt } from './attempts';
import { bestStars, countingSignal, median, nextSupport, skillMastery } from './mastery';
import {
  applyEvent,
  balance,
  levelForXp,
  NEW_COMBO,
  REWARD_RULES,
  type ComboState,
} from './rewards';
import type { SupportLevel } from './types';

let n = 0;
function attempt(over: Partial<Attempt> = {}): Attempt {
  n += 1;
  return {
    v: 1,
    id: `a${n}`,
    profileId: 'p',
    at: new Date(2026, 11, 5, 10, 0, n).toISOString(),
    skill: 'A4',
    problemKey: '10=7+?',
    source: 'adventure',
    response: 3,
    correct: true,
    latencyMs: 2000,
    support: 'numbers',
    peeked: false,
    hints: 0,
    flaggedHard: false,
    countingGap: 3,
    ...over,
  };
}
const many = (k: number, over: Partial<Attempt> = {}) =>
  Array.from({ length: k }, () => attempt(over));

describe('stars', () => {
  it('needs enough attempts before any star', () => {
    expect(skillMastery('A4', many(9)).current).toBe(0);
    expect(skillMastery('A4', many(10)).current).toBe(3);
  });

  it('⭐1 at any support, ⭐2 only with numbers and no peeking, ⭐3 when fast', () => {
    expect(skillMastery('A4', many(20, { support: 'picture' })).current).toBe(1);
    expect(skillMastery('A4', many(20, { peeked: true })).current).toBe(1);
    expect(skillMastery('A4', many(20, { latencyMs: 5000 })).current).toBe(2);
    expect(skillMastery('A4', many(20, { latencyMs: 1500 })).current).toBe(3);
  });

  it('uses the last 20 and the 80 % bar', () => {
    const old = many(20, { correct: false });
    expect(skillMastery('A4', [...old, ...many(20)]).current).toBe(3);
    const mixed = [...many(16), ...many(4, { correct: false })];
    expect(skillMastery('A4', mixed).current).toBe(3); // exactly 80 %
    const worse = [...many(15), ...many(5, { correct: false })];
    expect(skillMastery('A4', worse).current).toBe(0);
  });

  it('the kid multiplier widens the fluency threshold', () => {
    const slowish = many(20, { latencyMs: 4000 });
    expect(skillMastery('A4', slowish).current).toBe(2);
    expect(
      skillMastery('A4', slowish, {
        window: 20,
        minAttempts: 10,
        accuracy: 0.8,
        thresholdMultiplier: 1.5,
      }).current,
    ).toBe(3);
  });

  it('stars never go down', () => {
    expect(bestStars(3, 1)).toBe(3);
    expect(bestStars(1, 2)).toBe(2);
  });

  it('median', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
  });
});

describe('counting detection', () => {
  const ramp = (msPerCount: number, base = 1500) =>
    [1, 2, 3, 4, 5, 6, 7, 1, 2, 3, 4, 5, 6, 7].map((gap) =>
      attempt({ skill: 'A8', countingGap: gap, latencyMs: base + gap * msPerCount }),
    );

  it('flags correct answers that slow down with the counting gap', () => {
    const s = countingSignal(ramp(900));
    expect(s.suspected).toBe(true);
    expect(s.slopeMsPerCount).toBeGreaterThan(800);
  });

  it('does not flag a kid who knows the facts', () => {
    expect(countingSignal(ramp(30)).suspected).toBe(false);
  });

  it('does not flag one slow answer (medians, not single answers)', () => {
    const steady = ramp(20);
    steady[6] = { ...steady[6]!, latencyMs: 20000 };
    expect(countingSignal(steady).suspected).toBe(false);
  });

  it('needs enough data and varied gaps', () => {
    expect(countingSignal(ramp(900).slice(0, 5)).suspected).toBe(false);
    expect(countingSignal(many(20, { countingGap: 3, latencyMs: 9000 })).suspected).toBe(false);
  });
});

describe('support adaptation', () => {
  const at = (support: SupportLevel, correct: boolean, latencyMs = 1000) =>
    attempt({ support, correct, latencyMs });

  it('two misses in a row → more support', () => {
    expect(nextSupport('numbers', [at('numbers', false), at('numbers', false)], 'A4')).toBe(
      'picture',
    );
    expect(nextSupport('picture', [at('picture', false), at('picture', false)], 'A4')).toBe(
      'objects',
    );
    expect(nextSupport('objects', [at('objects', false), at('objects', false)], 'A4')).toBe(
      'objects',
    );
    expect(nextSupport('numbers', [at('numbers', false), at('numbers', true)], 'A4')).toBe(
      'numbers',
    );
  });

  it('adapts on the level offered, not the help used', () => {
    // Offered "picture", but answered before the help appeared: still counts at picture.
    const early = Array.from({ length: 5 }, () =>
      attempt({ support: 'numbers', offered: 'picture', latencyMs: 900 }),
    );
    expect(nextSupport('picture', early, 'A4')).toBe('numbers');
  });

  it('five fast correct in a row → less support', () => {
    const five = Array.from({ length: 5 }, () => at('objects', true));
    expect(nextSupport('objects', five, 'A4')).toBe('picture');
    expect(nextSupport('objects', five.slice(1), 'A4')).toBe('objects');
    const slow = Array.from({ length: 5 }, () => at('picture', true, 9000));
    expect(nextSupport('picture', slow, 'A4')).toBe('picture');
    const fiveNum = Array.from({ length: 5 }, () => at('numbers', true));
    expect(nextSupport('numbers', fiveNum, 'A4')).toBe('numbers');
  });
});

describe('rewards engine', () => {
  const recorded = (
    correct: boolean,
    over: { skillStars?: 0 | 1 | 2 | 3; hardSkill?: boolean } = {},
  ) =>
    ({
      type: 'AttemptRecorded',
      attempt: { skill: 'A8', correct, source: 'adventure' },
      skillStars: over.skillStars ?? 0,
      hardSkill: over.hardSkill ?? false,
    }) as const;

  it('pays effort: right answers more, wrong answers still something', () => {
    const right = applyEvent(recorded(true), NEW_COMBO).rewards;
    const wrong = applyEvent(recorded(false), NEW_COMBO).rewards;
    expect(balance(right, 'gems')).toBe(REWARD_RULES.gems.correct);
    expect(balance(wrong, 'gems')).toBe(REWARD_RULES.gems.tried);
    expect(balance(wrong, 'xp')).toBeGreaterThan(0);
  });

  it('combo fills on correct, pauses (not resets) on mistakes, pays every 5', () => {
    let combo: ComboState = NEW_COMBO;
    const seq = [true, true, false, true, true, true];
    let bonus = 0;
    for (const c of seq) {
      const r = applyEvent(recorded(c), combo);
      combo = r.combo;
      bonus += r.rewards.filter((x) => x.reason === 'combo').length;
      if (!c) expect(combo.meter).toBe(2);
    }
    expect(bonus).toBe(1);
    expect(combo).toEqual({ meter: 0, combos: 1 });
  });

  it('a right answer before any help earns the no-help bonus', () => {
    const base = recorded(true);
    const independent = {
      ...base,
      attempt: { ...base.attempt, support: 'numbers' as const, peeked: false },
    };
    const withHelp = {
      ...base,
      attempt: { ...base.attempt, support: 'picture' as const, peeked: false },
    };
    expect(balance(applyEvent(independent, NEW_COMBO).rewards, 'gems')).toBe(
      REWARD_RULES.gems.correct + REWARD_RULES.gems.noHelp,
    );
    expect(balance(applyEvent(withHelp, NEW_COMBO).rewards, 'gems')).toBe(
      REWARD_RULES.gems.correct,
    );
  });

  it('mastered skills pay less, hard skills pay more, never zero', () => {
    const mastered = balance(
      applyEvent(recorded(true, { skillStars: 3 }), NEW_COMBO).rewards,
      'gems',
    );
    const hard = balance(
      applyEvent(recorded(true, { hardSkill: true }), NEW_COMBO).rewards,
      'gems',
    );
    expect(mastered).toBeLessThan(REWARD_RULES.gems.correct);
    expect(mastered).toBeGreaterThanOrEqual(1);
    expect(hard).toBeGreaterThan(REWARD_RULES.gems.correct);
  });

  it('answering without help pays more than 2; an easy skill pays less than a new one', () => {
    const pay = (o: Parameters<typeof recorded>[1], support = 'numbers' as const) => {
      const e = recorded(true, o);
      return balance(
        applyEvent({ ...e, attempt: { ...e.attempt, support, peeked: false } }, NEW_COMBO).rewards,
        'gems',
      );
    };
    expect(pay({ skillStars: 0 })).toBeGreaterThan(2);
    expect(pay({ skillStars: 2 })).toBeLessThan(pay({ skillStars: 0 }));
    expect(pay({ skillStars: 3 })).toBeLessThan(pay({ skillStars: 2 }));
    expect(pay({ skillStars: 3 })).toBeGreaterThanOrEqual(1);
  });

  it('replays, honesty, stars and rounds pay; nothing is ever negative', () => {
    const events = [
      { type: 'ReplayWatched', skill: 'A8' },
      { type: 'FlaggedHard', skill: 'A8' },
      { type: 'StarEarned', skill: 'A8', stars: 2 },
      { type: 'RoundEnded', correct: 3, total: 10 },
    ] as const;
    for (const e of events) {
      const r = applyEvent(e, NEW_COMBO).rewards;
      expect(balance(r, 'gems')).toBeGreaterThan(0);
      r.forEach((x) => expect(x.amount).toBeGreaterThan(0));
    }
  });

  it('XP levels grow gently', () => {
    expect(levelForXp(0)).toEqual({ level: 1, into: 0, needed: 100 });
    expect(levelForXp(100)).toEqual({ level: 2, into: 0, needed: 150 });
    expect(levelForXp(260)).toEqual({ level: 3, into: 10, needed: 200 });
  });
});
