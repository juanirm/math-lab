import type { TFunction } from 'i18next';
import { CLOCK_GRAIN, hourOf, minuteMark, minuteOf, timeStops } from '../../core/clock';
import type { Expression, Problem } from '../../core/types';
import type { ClockFormat } from '../shared/useFormat';

/**
 * What the Track E help shows at each step (pure, so it can be tested). The
 * help moves one step per "Siguiente paso" (DECISIONS 2026-12-07-017).
 */
export type TimePrompt = Extract<Expression, { kind: 'clock' | 'setClock' | 'duration' | 'later' }>;

export function isTimePrompt(p: Expression): p is TimePrompt {
  return p.kind === 'clock' || p.kind === 'setClock' || p.kind === 'duration' || p.kind === 'later';
}

export type TimeScene =
  /**
   * The clock, with the hand the step talks about drawn brighter; at the
   * minutes step the five-minute marks are counted up to the long hand.
   */
  | {
      kind: 'clock';
      time: number;
      highlight: 'hour' | 'minute' | null;
      fives: number;
      done: boolean;
      /**
       * Setting the clock: the hands come one per step (none, the short one,
       * both), so the help never starts as a picture to copy.
       */
      hands: 'both' | 'hour' | 'none';
    }
  /**
   * The wait on an open time line, from the start to the end. When the end
   * is the answer (what time later), it shows as "?" until the last step.
   */
  | { kind: 'line'; stops: number[]; shown: number; hideEnd: boolean };

/** The help picture after `beat` steps (0 = before any). */
export function timeScene(
  problem: Pick<Problem, 'prompt' | 'answer'>,
  beat: number,
): TimeScene | null {
  const p = problem.prompt;
  if (p.kind === 'clock' || p.kind === 'setClock') {
    const minute = minuteOf(p.time);
    return {
      kind: 'clock',
      time: p.time,
      highlight: beat === 1 ? 'hour' : beat === 2 ? 'minute' : null,
      fives: beat >= 2 ? minuteMark(minute) : 0,
      done: beat >= 3,
      hands: p.kind === 'clock' || beat >= 2 ? 'both' : beat === 1 ? 'hour' : 'none',
    };
  }
  if (p.kind === 'duration' || p.kind === 'later') {
    const start = p.start;
    const end = p.kind === 'duration' ? p.end : p.start + p.minutes;
    const stops = timeStops(start, end);
    // "What time later" has one step more than jumps: the time they reach.
    const hideEnd = p.kind === 'later' && beat < stops.length;
    return { kind: 'line', stops, shown: Math.min(beat, stops.length - 1), hideEnd };
  }
  return null;
}

/**
 * The help step the problem card shows at once (no "Siguiente paso" there):
 * everything but the step that says the answer.
 */
export const helpBeat = (problem: Pick<Problem, 'prompt' | 'strategy'>) =>
  // Setting the clock: only the short hand, or the help would be the answer.
  problem.prompt.kind === 'setClock' ? 1 : Math.max(0, problem.strategy.steps.length - 1);

/** How many steps the help has. */
export const timeBeats = (problem: Pick<Problem, 'strategy'>) => problem.strategy.steps.length;

/** The minutes the knob turns per tap: half hours, quarters or fives. */
export const knobStep = (problem: Pick<Problem, 'skill'>) => CLOCK_GRAIN[problem.skill] ?? 5;

type T = TFunction<'games'>;

/** The question, as said and shown. */
export function timeQuestion(p: TimePrompt, t: T, clock: ClockFormat): string {
  switch (p.kind) {
    case 'clock':
      return t('torre.readQ');
    case 'setClock':
      return p.from === 'words'
        ? t('torre.setQ', { time: clock.words(p.time) })
        : t('torre.setQDigital', { time: clock.digital(p.time) });
    case 'duration':
      return t('falta.durationQ', { start: clock.digital(p.start), end: clock.digital(p.end) });
    case 'later':
      return t('falta.laterQ', {
        count: hourOf(p.start),
        start: clock.digital(p.start),
        wait: clock.duration(p.minutes),
      });
  }
}

/** How a choice is written: a time in words or digital, or a wait. */
export function choiceFormat(p: TimePrompt, clock: ClockFormat): (n: number) => string {
  if (p.kind === 'duration') return clock.duration;
  if (p.kind === 'clock' && p.say === 'words') return clock.words;
  return clock.digital;
}
