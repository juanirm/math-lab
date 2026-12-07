import { describe, expect, it } from 'vitest';
import type { Attempt } from './attempts';
import { weakSkills } from './explore';
import { PLACEMENT_SKILLS, currentSkill, recordPlacement, startPlacement } from './placement';
import { explain, verifyTrace } from './strategies';
import { dayKey, grantExtra, isPlayDay, playGate, remainingMs } from './time';

describe('explain (¿Cómo se hace?)', () => {
  it('every a ± b up to 99 ± 99 gives checked arithmetic and the right result', () => {
    for (let a = 0; a <= 99; a++) {
      for (let b = 0; b <= 99; b++) {
        const add = explain(a, '+', b)!;
        expect(verifyTrace(add), `${a}+${b}`).toEqual([]);
        expect(add.result).toBe(a + b);
        const sub = explain(a, '-', b);
        if (b > a) expect(sub).toBeNull();
        else {
          expect(verifyTrace(sub!), `${a}-${b}`).toEqual([]);
          expect(sub!.result).toBe(a - b);
        }
      }
    }
  });
  it('picks the strategy a teacher would', () => {
    expect(explain(8, '+', 5)!.strategy).toBe('make-ten');
    expect(explain(38, '+', 7)!.steps[0]).toEqual({ t: 'gap', from: 38, to: 40, gap: 2 });
    expect(explain(42, '-', 7)!.strategy).toBe('back-through-ten');
    expect(explain(46, '+', 27)!.strategy).toBe('split-tens');
    expect(explain(52, '-', 27)!.strategy).toBe('jump-tens');
    expect(explain(4, '+', 3)!.strategy).toBe('simple');
    expect(explain(100, '+', 1)).toBeNull();
  });
});

describe('placement', () => {
  const fast = { correct: true, latencyMs: 1000 };
  const miss = { correct: false, latencyMs: 3000 };
  it('climbs while fluent and stops at the first skill that is not', () => {
    let s = startPlacement();
    for (let i = 0; i < 3; i++) s = recordPlacement(s, fast); // A1
    for (let i = 0; i < 3; i++) s = recordPlacement(s, fast); // A2
    expect(currentSkill(s)).toBe('A3');
    s = recordPlacement(s, miss);
    s = recordPlacement(s, fast);
    s = recordPlacement(s, miss);
    // Track A stops there; the test goes on with Track B from its bottom.
    expect(s).toMatchObject({ done: false, stoppedAt: 'A3', fluent: ['A1', 'A2'] });
    expect(currentSkill(s)).toBe('B1');
  });
  it('one slip is forgiven (3 of 4)', () => {
    let s = startPlacement();
    for (const a of [fast, miss, fast, fast]) s = recordPlacement(s, a);
    expect(s.fluent).toEqual(['A1']);
  });
  it('slow but right counts as not fluent', () => {
    let s = startPlacement();
    for (let i = 0; i < 2; i++) s = recordPlacement(s, { correct: true, latencyMs: 9000 });
    expect(s.stoppedAt).toBe('A1');
  });
  it('a kid who knows everything finishes the ladder', () => {
    let s = startPlacement();
    for (let i = 0; i < PLACEMENT_SKILLS.length * 3; i++) s = recordPlacement(s, fast);
    expect(s).toMatchObject({ done: true, stoppedAt: null, stoppedAtB: null, stoppedAtC: null });
    expect([...s.fluent].sort()).toEqual([...PLACEMENT_SKILLS, 'B2', 'C1'].sort());
  });
});

describe('lo que me cuesta', () => {
  let n = 0;
  const at = (over: Partial<Attempt>): Attempt => ({
    v: 1,
    id: `x${++n}`,
    profileId: 'p',
    at: '2026-12-05T10:00:00Z',
    skill: 'A4',
    problemKey: 'k',
    source: 'adventure',
    response: 0,
    correct: true,
    latencyMs: 1500,
    support: 'numbers',
    peeked: false,
    hints: 0,
    flaggedHard: false,
    countingGap: 2,
    ...over,
  });
  it('ranks flagged and inaccurate skills first, ignores easy ones', () => {
    const now = new Date('2026-12-06T10:00:00Z');
    const weak = weakSkills(
      {
        A4: Array.from({ length: 10 }, () => at({ skill: 'A4' })),
        A8: Array.from({ length: 10 }, (_, i) => at({ skill: 'A8', correct: i % 2 === 0 })),
        A5: [
          at({ skill: 'A5', flaggedHard: true }),
          ...Array.from({ length: 6 }, () => at({ skill: 'A5', correct: false })),
        ],
      },
      {},
      now,
    );
    expect(weak.map((w) => w.skill)).toEqual(['A5', 'A8']);
    expect(weak[0]!.reasons).toEqual(['flagged', 'accuracy']);
  });
  it('mastered skills not seen for a week are dusty', () => {
    const weak = weakSkills(
      { A4: [at({ at: '2026-11-20T10:00:00Z' })] },
      { A4: 3 },
      new Date('2026-12-05T10:00:00Z'),
    );
    expect(weak[0]).toMatchObject({ skill: 'A4', reasons: ['dusty'] });
  });
});

describe('daily time', () => {
  const sat = new Date(2026, 11, 5, 10); // Saturday 5 Dec 2026
  const mon = new Date(2026, 11, 7, 10);
  it('weekdays rest on weekends unless the parent adds time', () => {
    expect(isPlayDay(sat, 'weekdays')).toBe(false);
    expect(isPlayDay(mon, 'weekdays')).toBe(true);
    expect(playGate(sat, 'weekdays', 0, 30)).toEqual({ canPlay: false, reason: 'rest-day' });
    expect(playGate(sat, 'weekdays', 0, 30, 15 * 60_000).canPlay).toBe(true);
    expect(playGate(sat, 'everyday', 0, 30).canPlay).toBe(true);
  });
  it('stops at the limit; extra time extends it', () => {
    expect(remainingMs(29 * 60_000, 30)).toBe(60_000);
    expect(playGate(mon, 'weekdays', 30 * 60_000, 30).reason).toBe('time-up');
    expect(playGate(mon, 'weekdays', 30 * 60_000, 30, 15 * 60_000).canPlay).toBe(true);
    expect(dayKey(mon)).toBe('2026-12-07');
  });

  it('extra time counts from now, and a day can be unlocked', () => {
    const min = 60_000;
    // 20 minutes past the limit (left on the goodbye screen): one grant gives 15 more.
    const extra = grantExtra(50 * min, 30, 0, 15 * min);
    expect(remainingMs(50 * min, 30, extra)).toBe(15 * min);
    // Before the limit, a grant just adds.
    expect(grantExtra(10 * min, 30, 0, 15 * min)).toBe(15 * min);
    expect(grantExtra(10 * min, 30, 15 * min, 15 * min)).toBe(30 * min);
    // Unlocked: open even past the limit and on a rest day.
    expect(playGate(sat, 'weekdays', 99 * min, 30, 0, true)).toEqual({
      canPlay: true,
      reason: 'ok',
    });
  });
});
