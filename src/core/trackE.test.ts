import { describe, expect, it } from 'vitest';
import { answerRange, check, choiceSets } from './check';
import {
  clockTime,
  handsSwapped,
  hourAsHundred,
  minuteOf,
  onDial,
  saidHour,
  timeStops,
} from './clock';
import { E1, E2, E3, E4, GENERATORS } from './generators';
import { PLACEMENT_SKILLS } from './placement';
import { skillReport } from './report';
import { createRng } from './rng';
import { SKILLS, skillsOfTrack, topoOrder } from './skills';
import { readClock, timeLater, timeUp, verifyTrace } from './strategies';
import type { Problem } from './types';

const T = clockTime;
const problem = (over: Partial<Problem> & Pick<Problem, 'prompt' | 'answer'>): Problem => ({
  key: 'k',
  skill: 'E2',
  strategy: { strategy: 'simple', steps: [], result: over.answer },
  countingGap: 0,
  ...over,
});

describe('Track E skills', () => {
  it('E1–E4 are Track E; fives rest on groups (C1), how long on counting up (A11)', () => {
    expect(skillsOfTrack('E')).toEqual(['E1', 'E2', 'E3', 'E4']);
    const order = topoOrder();
    expect(order.indexOf('E3')).toBeGreaterThan(order.indexOf('C1'));
    expect(order.indexOf('E4')).toBeGreaterThan(order.indexOf('A11'));
    expect(SKILLS.E2.prereqs).toEqual(['E1']);
  });
  it('placement does not test time: its sea starts at the first island', () => {
    expect(PLACEMENT_SKILLS.some((s) => s.startsWith('E'))).toBe(false);
  });
});

describe('clock times', () => {
  it('a time is minutes on a 12-hour dial: 3:15 is 195, 12:30 is 750', () => {
    expect(T(3, 15)).toBe(195);
    expect(T(12, 30)).toBe(750);
    expect(onDial(T(12, 45) + 30)).toBe(T(1, 15));
    expect(onDial(T(1, 0) - 60)).toBe(T(12, 0));
  });
  it('after the half hour the next hour is said: 2:45 is las 3 menos cuarto', () => {
    expect(saidHour(T(2, 45))).toBe(3);
    expect(saidHour(T(2, 30))).toBe(2);
    expect(saidHour(T(12, 40))).toBe(1);
  });
  it('hands swapped: 3:00 read as 12:15, 4:30 as 6:20', () => {
    expect(handsSwapped(T(3, 0))).toBe(T(12, 15));
    expect(handsSwapped(T(4, 30))).toBe(T(6, 20));
    expect(handsSwapped(T(4, 32))).toBeNull();
  });
  it('the stops up: to the o’clock, the hours, the minutes', () => {
    expect(timeStops(T(4, 40), T(6, 15))).toEqual([T(4, 40), T(5, 0), T(6, 0), T(6, 15)]);
    expect(timeStops(T(4, 40), T(5, 0))).toEqual([T(4, 40), T(5, 0)]);
    expect(timeStops(T(3, 0), T(5, 0))).toEqual([T(3, 0), T(5, 0)]);
    expect(timeStops(T(4, 10), T(4, 40))).toEqual([T(4, 10), T(4, 40)]);
    expect(timeStops(T(4, 40), T(5, 25))).toEqual([T(4, 40), T(5, 0), T(5, 25)]);
  });
  it('the hour as 100: 3:40 to 4:15 subtracted as numbers is 75', () => {
    expect(hourAsHundred(T(3, 40), T(4, 15))).toBe(75);
  });
});

describe('reading the clock (E1–E3)', () => {
  it('3:20: the short hand has passed the 3, the long one is at the 4', () => {
    const t = readClock(T(3, 20));
    expect(t.steps).toEqual([
      { t: 'hour', hour: 3, exact: false },
      { t: 'minutes', at: 4, minute: 20 },
      { t: 'clock', hour: 3, minute: 20, result: 200 },
    ]);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('o’clock: the short hand is right on the number, the long one on the 12', () => {
    const t = readClock(T(12, 0));
    expect(t.steps[0]).toEqual({ t: 'hour', hour: 12, exact: true });
    expect(t.steps[1]).toEqual({ t: 'minutes', at: 0, minute: 0 });
    expect(verifyTrace(t)).toEqual([]);
  });
  it('every time on the dial in fives reads back to itself', () => {
    for (let h = 1; h <= 12; h++)
      for (let m = 0; m < 60; m += 5) {
        const t = readClock(T(h, m));
        expect(verifyTrace(t), `${h}:${m}`).toEqual([]);
        expect(t.result).toBe(T(h, m));
      }
  });
  it('a time that does not use the hands is caught', () => {
    const t = readClock(T(3, 20));
    const bad = {
      ...t,
      steps: [t.steps[0]!, t.steps[1]!, { t: 'clock' as const, hour: 4, minute: 20, result: 260 }],
    };
    expect(verifyTrace(bad)).toContain('the time does not use the hands');
    const wrongHand = {
      ...t,
      steps: [t.steps[0]!, { t: 'minutes' as const, at: 4, minute: 4 }, t.steps[2]!],
    };
    expect(verifyTrace(wrongHand).join()).toMatch(/minutes/);
  });
});

describe('how long, counting up (E4)', () => {
  it('4:40 to 6:15: 20 min + 1 h + 15 min = 95 min', () => {
    const t = timeUp(T(4, 40), T(6, 15));
    expect(t.steps.at(-1)).toEqual({ t: 'total', parts: [20, 60, 15], result: 95 });
    expect(verifyTrace(t)).toEqual([]);
  });
  it('inside one hour it is one jump', () => {
    const t = timeUp(T(4, 10), T(4, 40));
    expect(t.steps).toEqual([{ t: 'gap', from: 250, to: 280, gap: 30 }]);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('the time later: 4:40 and 35 minutes → 5:00 → 5:15', () => {
    const t = timeLater(T(4, 40), 35);
    expect(t.result).toBe(T(5, 15));
    expect(t.steps.at(-1)).toEqual({ t: 'add', a: T(4, 40), b: 35, result: T(5, 15) });
    expect(verifyTrace(t)).toEqual([]);
  });
  it('every wait in fives from every start chains and adds up', () => {
    for (let s = T(1, 0); s <= T(11, 55); s += 5)
      for (let m = 5; s + m <= T(12, 59) && m <= 240; m += 5) {
        expect(verifyTrace(timeUp(s, s + m))).toEqual([]);
        expect(verifyTrace(timeLater(s, m))).toEqual([]);
      }
  });
  it('a time later that does not use the jumps is caught', () => {
    const t = timeLater(T(4, 40), 35);
    const bad = {
      ...t,
      steps: [...t.steps.slice(0, -1), { t: 'add' as const, a: T(4, 40), b: 25, result: T(5, 5) }],
      result: T(5, 5),
    };
    expect(verifyTrace(bad)).toContain('the time later does not use the jumps');
  });
});

describe('Track E generators', () => {
  const gens = [E1, E2, E3, E4] as const;
  it('every level keeps its constraints and a true trace over 500 seeds', () => {
    for (const gen of gens)
      gen.levels.forEach((params, li) => {
        const rng = createRng(`e-${gen.id}-${li}`);
        for (let i = 0; i < 500; i++) {
          const p = (gen.generate as (r: typeof rng, x: typeof params) => Problem)(rng, params);
          expect(
            (gen.constraints as (x: Problem, y: typeof params) => string[])(p, params),
            `${gen.id}[${li}] ${p.key}`,
          ).toEqual([]);
          expect(verifyTrace(p.strategy), p.key).toEqual([]);
          expect(p.strategy.result, p.key).toBe(p.answer);
        }
      });
  });
  it('E1 starts with o’clock only; E2 is the quarters; E3 adds the other fives', () => {
    const rng = createRng('levels');
    const minutes = (gen: typeof E1, li: number) =>
      new Set(
        Array.from({ length: 200 }, () => minuteOf(gen.generate(rng, gen.levels[li]!).answer)),
      );
    expect([...minutes(E1, 0)]).toEqual([0]);
    expect([...minutes(E2, 0)].sort()).toEqual([15, 45]);
    expect([...minutes(E3, 0)].every((m) => m % 15 !== 0)).toBe(true);
  });
  it('setting the clock is a setClock prompt', () => {
    const p = E1.generate(createRng('set'), E1.levels[2]!);
    expect(p.prompt.kind).toBe('setClock');
    expect(p.key.startsWith('set:')).toBe(true);
  });
  it('waits never go round past 12', () => {
    const rng = createRng('wrap');
    for (let i = 0; i < 500; i++) {
      const p = E4.generate(rng, E4.levels[4]!);
      const q = p.prompt as { start: number; end: number };
      expect(q.end).toBeLessThanOrEqual(T(12, 59));
      expect(q.end).toBeGreaterThan(q.start);
    }
  });
  it('registered with the other generators', () => {
    expect(GENERATORS.E4).toBe(E4);
  });
});

describe('time slips and choices', () => {
  const read = (time: number, skill: Problem['skill'] = 'E3') =>
    problem({ prompt: { kind: 'clock', time, say: 'words' }, answer: time, skill });
  it('2:45 read as 3:45 is an hour off', () => {
    expect(check(read(T(2, 45), 'E2'), T(3, 45))).toEqual({
      correct: false,
      misconception: 'hour-off',
    });
    expect(check(read(T(12, 30), 'E1'), T(1, 30)).misconception).toBe('hour-off');
  });
  it('3:00 read as 12:15 has the hands swapped', () => {
    expect(check(read(T(3, 0), 'E1'), T(12, 15)).misconception).toBe('hands-swapped');
  });
  it('3:20 read as 3:04 takes the number for the minutes', () => {
    expect(check(read(T(3, 20)), T(3, 4)).misconception).toBe('minute-number');
  });
  it('setting the clock has the same slips', () => {
    const set = problem({
      prompt: { kind: 'setClock', time: T(7, 40), from: 'digital' },
      answer: T(7, 40),
      skill: 'E3',
    });
    expect(check(set, T(8, 40)).misconception).toBe('hour-off');
    expect(check(set, T(8, 35)).misconception).toBe('hands-swapped');
  });
  it('how long: 3:40 to 4:15 as 75 takes the hour for 100', () => {
    const d = problem({
      prompt: { kind: 'duration', start: T(3, 40), end: T(4, 15) },
      answer: 35,
      skill: 'E4',
    });
    expect(check(d, 75).misconception).toBe('hour-as-100');
    expect(check(d, 95).misconception).toBe('hour-off');
    expect(check(d, 35).correct).toBe(true);
  });
  it('clock choices stay on the minutes of the skill, with an hour off first', () => {
    const order = <T>(xs: readonly T[]) => [...xs];
    const p = read(T(2, 45), 'E2');
    const { many, few } = choiceSets(p, order, answerRange(p), { many: 6, few: 4 });
    expect(many).toHaveLength(6);
    expect(many.every((c) => minuteOf(c) % 15 === 0)).toBe(true);
    expect(few).toContain(T(3, 45));
    expect(many.every((c) => c >= T(1, 0) && c <= T(12, 59))).toBe(true);
    expect(new Set(many).size).toBe(many.length);
  });
  it('every clock problem has enough choices on its grain', () => {
    const order = <T>(xs: readonly T[]) => [...xs];
    for (const gen of [E1, E2, E3])
      gen.levels.forEach((params, li) => {
        const rng = createRng(`c-${gen.id}-${li}`);
        for (let i = 0; i < 200; i++) {
          const p = gen.generate(rng, params);
          const { many } = choiceSets(p, order, answerRange(p), { many: 6, few: 4 });
          expect(many, p.key).toHaveLength(6);
        }
      });
  });
  it('duration choices include the hour taken as 100', () => {
    const order = <T>(xs: readonly T[]) => [...xs];
    const d = problem({
      prompt: { kind: 'duration', start: T(3, 40), end: T(4, 15) },
      answer: 35,
      skill: 'E4',
    });
    expect(choiceSets(d, order, answerRange(d), { many: 6, few: 4 }).few).toContain(75);
  });
  it('the report shows the time slips', () => {
    const at = '2026-12-07T10:00:00.000Z';
    const attempts = [1, 2].map(() => ({
      id: 'x',
      profileId: 'p',
      at,
      skill: 'E4' as const,
      problemKey: 'd:220-255',
      game: 'falta',
      response: 75,
      correct: false,
      misconception: 'hour-as-100' as const,
      latencyMs: 9000,
      support: 'numbers' as const,
      offered: 'numbers' as const,
      peeked: false,
      hints: 0,
      flaggedHard: false,
      countingGap: 7,
    }));
    const r = skillReport('E4', attempts as never, 0, new Date(at));
    expect(r.slip).toEqual({ kind: 'hour-as-100', count: 2 });
  });
});
