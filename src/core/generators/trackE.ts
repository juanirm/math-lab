import { clockTime, hourOf, isClockTime, LAST_TIME, minuteOf } from '../clock';
import type { Rng } from '../rng';
import { readClock, timeLater, timeUp } from '../strategies';
import type { Generator, Problem } from '../types';

/**
 * Track E generators (LEARNING §4, 3º curriculum): time. Times are minutes on
 * a 12-hour clock (core/clock.ts), so answers stay whole numbers; the UI says
 * them the Spanish way (*las 3 y cuarto*) or writes them digital (3:15).
 */

const check = (...rules: [boolean, string][]) => rules.filter(([ok]) => !ok).map(([, m]) => m);

// ---------- E1–E3: read and set the clock ----------

export interface ClockParams {
  /** `read`: choose the time a clock shows; `set`: turn the clock to a time. */
  form: 'read' | 'set';
  /** The minutes the long hand can show (0, 30; 15, 45; every 5). */
  minutes: number[];
  /** How the time is written: in words or digital. */
  say: 'words' | 'digital';
}

const FIVES = Array.from({ length: 12 }, (_, i) => i * 5);
/** Every five minutes that is not a quarter: the new ones in E3. */
const NEW_FIVES = FIVES.filter((m) => m % 15 !== 0);

function clockProblem(rng: Rng, skill: 'E1' | 'E2' | 'E3', p: ClockParams): Problem {
  const time = clockTime(rng.int(1, 12), rng.pick(p.minutes));
  const minute = minuteOf(time);
  const prompt: Problem['prompt'] =
    p.form === 'read'
      ? { kind: 'clock', time, say: p.say }
      : { kind: 'setClock', time, from: p.say };
  return {
    key: `${p.form === 'read' ? 'clk' : 'set'}:${hourOf(time)}:${String(minute).padStart(2, '0')}`,
    skill,
    prompt,
    answer: time,
    strategy: readClock(time),
    // Counting the minutes one by one instead of by fives.
    countingGap: Math.max(1, minute / 5),
  };
}

const clockConstraints = (pr: Problem, p: ClockParams) => {
  const q = pr.prompt;
  const kind = p.form === 'read' ? 'clock' : 'setClock';
  if (q.kind !== kind) return [`a ${kind} prompt`];
  return check(
    [isClockTime(pr.answer) && q.time === pr.answer, 'answer is the time'],
    [p.minutes.includes(minuteOf(pr.answer)), 'minutes of the level'],
    [(q.kind === 'clock' ? q.say : q.from) === p.say, 'said as the level says'],
  );
};

const clockGenerator = (id: 'E1' | 'E2' | 'E3', levels: ClockParams[]): Generator<ClockParams> => ({
  id,
  strategies: ['read-clock'],
  defaults: levels[0]!,
  levels,
  generate: (rng, p) => clockProblem(rng, id, p),
  constraints: clockConstraints,
});

export const E1 = clockGenerator('E1', [
  { form: 'read', minutes: [0], say: 'words' },
  { form: 'read', minutes: [0, 30], say: 'words' },
  { form: 'set', minutes: [0, 30], say: 'words' },
]);

export const E2 = clockGenerator('E2', [
  { form: 'read', minutes: [15, 45], say: 'words' },
  { form: 'read', minutes: [0, 15, 30, 45], say: 'words' },
  { form: 'set', minutes: [15, 45], say: 'words' },
]);

export const E3 = clockGenerator('E3', [
  { form: 'read', minutes: NEW_FIVES, say: 'words' },
  { form: 'read', minutes: FIVES, say: 'digital' },
  { form: 'set', minutes: FIVES, say: 'digital' },
  { form: 'set', minutes: NEW_FIVES, say: 'words' },
]);

// ---------- E4: how long, and what time later ----------

export interface DurationParams {
  /** `duration`: how long from one time to another; `later`: the time after a while. */
  form: 'duration' | 'later';
  /** Times and durations go up in this many minutes. */
  step: number;
  /** The longest wait, in minutes. */
  max: number;
}

export const E4: Generator<DurationParams> = {
  id: 'E4',
  strategies: ['time-up'],
  defaults: { form: 'duration', step: 15, max: 120 },
  levels: [
    { form: 'duration', step: 30, max: 180 },
    { form: 'duration', step: 15, max: 120 },
    { form: 'duration', step: 5, max: 90 },
    { form: 'later', step: 5, max: 90 },
    { form: 'duration', step: 5, max: 240 },
  ],
  generate(rng, { form, step, max }) {
    for (;;) {
      const start = clockTime(rng.int(1, 11), rng.int(0, 60 / step - 1) * step);
      const minutes = rng.int(1, max / step) * step;
      const end = start + minutes;
      // Morning or afternoon, never round past 12 (12:40 + 35 min is 1:15).
      if (end > LAST_TIME) continue;
      const later = form === 'later';
      return {
        key: later ? `l:${start}+${minutes}` : `d:${start}-${end}`,
        skill: 'E4',
        prompt: later ? { kind: 'later', start, minutes } : { kind: 'duration', start, end },
        answer: later ? end : minutes,
        strategy: later ? timeLater(start, minutes) : timeUp(start, end),
        countingGap: minutes / 5,
      };
    }
  },
  constraints: (pr, { form, step, max }) => {
    const q = pr.prompt;
    if (form === 'later') {
      if (q.kind !== 'later') return ['a later prompt'];
      return check(
        [isClockTime(q.start) && isClockTime(pr.answer), 'times on the clock'],
        [q.minutes > 0 && q.minutes <= max && q.minutes % step === 0, 'a wait of the level'],
        [pr.answer === q.start + q.minutes, 'answer is the time later'],
      );
    }
    if (q.kind !== 'duration') return ['a duration prompt'];
    const minutes = q.end - q.start;
    return check(
      [isClockTime(q.start) && isClockTime(q.end), 'times on the clock'],
      [minutes > 0 && minutes <= max && minutes % step === 0, 'a wait of the level'],
      [q.start % step === 0, 'a start on the level step'],
      [pr.answer === minutes, 'answer is the time between'],
    );
  },
};
