import { describe, expect, it } from 'vitest';
import type { Attempt } from './attempts';
import {
  ageFactor,
  ageInMonths,
  expectedMs,
  FULL_WEIGHT_AT,
  helpDelayMs,
  MAX_DELAY_MS,
  MIN_DELAY_MS,
  observations,
  priorDelayMs,
  REFERENCE_AGE_MONTHS,
  slowAreas,
  solvedBy,
} from './helpTiming';
import { SKILLS } from './skills';

let n = 0;
function attempt(over: Partial<Attempt> = {}): Attempt {
  n += 1;
  return {
    v: 1,
    id: `a${n}`,
    profileId: 'p',
    at: new Date(2026, 11, 5, 10, 0, n).toISOString(),
    skill: 'E2',
    problemKey: 'clk:3:15',
    source: 'adventure',
    response: 195,
    correct: true,
    latencyMs: 6000,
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
const timing = { ageMonths: REFERENCE_AGE_MONTHS, percentile: 75 as const };
const E2 = SKILLS.E2.fluencyMs;

describe('age from the birth month', () => {
  it('counts whole months, without a day', () => {
    expect(ageInMonths({ year: 2018, month: 3 }, new Date(2026, 11, 7))).toBe(8 * 12 + 9);
    expect(ageInMonths({ year: 2018, month: 12 }, new Date(2026, 11, 1))).toBe(96);
  });

  it('gives younger kids more time and older kids less, within limits', () => {
    expect(ageFactor(REFERENCE_AGE_MONTHS)).toBe(1);
    expect(ageFactor(null)).toBe(1);
    expect(ageFactor(REFERENCE_AGE_MONTHS - 24)).toBeCloseTo(1.26);
    expect(ageFactor(REFERENCE_AGE_MONTHS + 24)).toBeCloseTo(0.74);
    expect(ageFactor(3 * 12)).toBe(1.6);
    expect(ageFactor(16 * 12)).toBe(0.7);
  });

  it('expects the skill time at the reference age', () => {
    expect(expectedMs('E2', REFERENCE_AGE_MONTHS)).toBe(E2);
    expect(expectedMs('E2', REFERENCE_AGE_MONTHS - 12)).toBeGreaterThan(E2);
  });

  it('waits longer for a higher percentile', () => {
    const p50 = priorDelayMs('E2', null, 50);
    const p75 = priorDelayMs('E2', null, 75);
    const p90 = priorDelayMs('E2', null, 90);
    expect(p50).toBe(E2);
    expect(p75 / p50).toBeCloseTo(1.4, 1);
    expect(p90 / p50).toBeCloseTo(1.9, 1);
  });
});

describe('the kid’s own times', () => {
  it('turns answers into solved and not-yet-solved times', () => {
    const obs = observations([
      attempt({ latencyMs: 4000 }),
      attempt({ latencyMs: 9000, correct: false }),
      attempt({ latencyMs: 12000, support: 'picture', helpAtMs: 7000 }),
      attempt({ latencyMs: 12000, peeked: true, helpAtMs: 3000 }),
      // Help without its moment (older records) says nothing.
      attempt({ latencyMs: 12000, support: 'picture' }),
      // Help shown at once says nothing either.
      attempt({ latencyMs: 12000, support: 'objects', helpAtMs: 0 }),
    ]);
    expect(obs).toEqual([
      { t: 4000, solved: true },
      { t: 9000, solved: false },
      { t: 7000, solved: false },
      { t: 3000, solved: false },
    ]);
  });

  it('reads the percentile when every answer was solved', () => {
    const obs = [1, 2, 3, 4].map((s) => ({ t: s * 1000, solved: true }));
    expect(solvedBy(obs, 0.5)).toBe(2000);
    expect(solvedBy(obs, 0.75)).toBe(3000);
    expect(solvedBy(obs, 0.9)).toBe(4000);
  });

  it('counts help as "not solved by then", not as fast', () => {
    // Half the answers needed help at 3 s: they are slower than 3 s, so the
    // median can't be under 3 s.
    const obs = [
      { t: 3000, solved: false },
      { t: 3000, solved: false },
      { t: 4000, solved: true },
      { t: 5000, solved: true },
    ];
    expect(solvedBy(obs, 0.5)).toBe(4000);
    expect(solvedBy(obs, 0.9)).toBe(5000);
  });

  it('says null when too many answers needed help to know', () => {
    const obs = [
      { t: 2000, solved: true },
      { t: 3000, solved: false },
      { t: 3000, solved: false },
      { t: 3000, solved: false },
    ];
    expect(solvedBy(obs, 0.75)).toBeNull();
  });
});

describe('when the help appears', () => {
  it('starts from the estimate for the age', () => {
    expect(helpDelayMs('E2', [], timing)).toBe(
      Math.round(priorDelayMs('E2', REFERENCE_AGE_MONTHS, 75) / 100) * 100,
    );
  });

  it('follows the kid’s own times once there are enough', () => {
    const fast = many(FULL_WEIGHT_AT, { latencyMs: 3000 });
    expect(helpDelayMs('E2', fast, timing)).toBe(3000);
    const slow = many(FULL_WEIGHT_AT, { latencyMs: 15000 });
    expect(helpDelayMs('E2', slow, timing)).toBe(15000);
  });

  it('blends the two while there are few answers', () => {
    const prior = helpDelayMs('E2', [], timing);
    const few = helpDelayMs('E2', many(5, { latencyMs: 3000 }), timing);
    expect(few).toBeLessThan(prior);
    expect(few).toBeGreaterThan(3000);
  });

  it('does not come earlier and earlier when the kid keeps needing it', () => {
    const before = helpDelayMs('E2', [], timing);
    const helped = many(30, { latencyMs: 20000, support: 'picture', helpAtMs: before });
    expect(helpDelayMs('E2', helped, timing)).toBeGreaterThan(before);
  });

  it('only counts the most recent answers', () => {
    const old = many(40, { latencyMs: 20000 });
    const recent = many(40, { latencyMs: 3000 });
    expect(helpDelayMs('E2', [...old, ...recent], timing)).toBe(3000);
  });

  it('stays between 2 and 30 seconds', () => {
    expect(helpDelayMs('A1', many(20, { skill: 'A1', latencyMs: 500 }), timing)).toBe(MIN_DELAY_MS);
    expect(helpDelayMs('E4', many(20, { skill: 'E4', latencyMs: 90000 }), timing)).toBe(
      MAX_DELAY_MS,
    );
  });
});

describe('what takes the kid longest', () => {
  it('lists skills slower than expected for the age, slowest first', () => {
    const list = [
      ...many(10, { skill: 'E2', latencyMs: E2 * 2 }),
      ...many(10, { skill: 'E1', latencyMs: SKILLS.E1.fluencyMs * 1.5 }),
      ...many(10, { skill: 'E3', latencyMs: SKILLS.E3.fluencyMs * 0.8 }),
    ];
    const areas = slowAreas(list, REFERENCE_AGE_MONTHS);
    expect(areas.map((a) => a.skill)).toEqual(['E2', 'E1']);
    expect(areas[0]!.ratio).toBeCloseTo(2);
    expect(areas[0]!.expectedMs).toBe(E2);
  });

  it('judges by the age: the same times are fine for a younger kid', () => {
    const list = many(10, { latencyMs: E2 * 1.3 });
    expect(slowAreas(list, REFERENCE_AGE_MONTHS)).toHaveLength(1);
    expect(slowAreas(list, REFERENCE_AGE_MONTHS - 24)).toHaveLength(0);
  });

  it('only uses right answers without help, and needs five', () => {
    const helped = many(10, { latencyMs: E2 * 3, support: 'picture' });
    const wrong = many(10, { latencyMs: E2 * 3, correct: false });
    expect(slowAreas([...helped, ...wrong], null)).toEqual([]);
    expect(slowAreas(many(4, { latencyMs: E2 * 3 }), null)).toEqual([]);
  });

  it('names the problems that take longest', () => {
    const list = [
      ...many(6, { problemKey: 'clk:3:15', latencyMs: E2 * 1.5 }),
      ...many(3, { problemKey: 'clk:7:45', latencyMs: E2 * 4 }),
      ...many(2, { problemKey: 'clk:9:45', latencyMs: E2 * 3 }),
      // Seen once: not enough to say.
      attempt({ problemKey: 'clk:1:15', latencyMs: E2 * 9 }),
    ];
    const [area] = slowAreas(list, null);
    expect(area!.slowest.map((k) => k.key)).toEqual(['clk:7:45', 'clk:9:45']);
    expect(area!.slowest[0]).toMatchObject({ medianMs: E2 * 4, n: 3 });
  });
});
