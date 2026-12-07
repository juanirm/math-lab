import { describe, expect, it } from 'vitest';
import i18n from '../../i18n';
import { clockTime as T } from '../../core/clock';
import { readClock, timeLater, timeUp } from '../../core/strategies';
import type { Problem } from '../../core/types';
import { clockFormatter, plainClock } from '../shared/useFormat';
import { choiceFormat, helpBeat, knobStep, timeBeats, timeQuestion, timeScene } from './model';

const es = clockFormatter(i18n.getFixedT('es', 'games') as never);
const en = clockFormatter(i18n.getFixedT('en', 'games') as never);

const read = (time: number): Problem => ({
  key: 'k',
  skill: 'E3',
  prompt: { kind: 'clock', time, say: 'words' },
  answer: time,
  strategy: readClock(time),
  countingGap: 1,
});

describe('times in words', () => {
  it('Spanish: en punto, y media, y cuarto, menos cuarto, y 20, menos 10', () => {
    expect(es.words(T(3, 0))).toBe('las 3 en punto');
    expect(es.words(T(1, 0))).toBe('la 1 en punto');
    expect(es.words(T(3, 30))).toBe('las 3 y media');
    expect(es.words(T(3, 15))).toBe('las 3 y cuarto');
    expect(es.words(T(2, 45))).toBe('las 3 menos cuarto');
    expect(es.words(T(12, 45))).toBe('la 1 menos cuarto');
    expect(es.words(T(7, 20))).toBe('las 7 y 20');
    expect(es.words(T(7, 50))).toBe('las 8 menos 10');
  });
  it('English: o’clock, half past, quarter to, 20 past', () => {
    expect(en.words(T(3, 0))).toBe("3 o'clock");
    expect(en.words(T(3, 30))).toBe('half past 3');
    expect(en.words(T(2, 45))).toBe('quarter to 3');
    expect(en.words(T(7, 20))).toBe('20 past 7');
  });
  it('digital and durations', () => {
    expect(es.digital(T(3, 5))).toBe('3:05');
    expect(es.duration(35)).toBe('35 min');
    expect(es.duration(60)).toBe('1 h');
    expect(es.duration(95)).toBe('1 h 35 min');
    expect(plainClock.duration(120)).toBe('2 h');
    expect(plainClock.duration(0)).toBe('0 min');
  });
});

describe('the clock help, one step per tap', () => {
  it('the short hand first, then the long hand counted by fives, then the time', () => {
    const p = read(T(3, 20));
    expect(timeBeats(p)).toBe(3);
    expect(timeScene(p, 0)).toMatchObject({ highlight: null, fives: 0, done: false });
    expect(timeScene(p, 1)).toMatchObject({ highlight: 'hour', fives: 0 });
    expect(timeScene(p, 2)).toMatchObject({ highlight: 'minute', fives: 4 });
    expect(timeScene(p, 3)).toMatchObject({ highlight: null, fives: 4, done: true });
  });
  it('setting the clock: the help adds the hands one by one, never a picture to copy', () => {
    const set: Problem = {
      ...read(T(3, 45)),
      prompt: { kind: 'setClock', time: T(3, 45), from: 'words' },
    };
    expect(timeScene(set, 0)).toMatchObject({ hands: 'none' });
    expect(timeScene(set, 1)).toMatchObject({ hands: 'hour', highlight: 'hour' });
    expect(timeScene(set, 2)).toMatchObject({ hands: 'both', fives: 9 });
    expect(timeScene(read(T(3, 45)), 0)).toMatchObject({ hands: 'both' });
  });
  it('the problem card shows the hands explained, not the time', () => {
    expect(helpBeat(read(T(3, 20)))).toBe(2);
    expect(
      helpBeat({ ...read(T(3, 20)), prompt: { kind: 'setClock', time: T(3, 20), from: 'words' } }),
    ).toBe(1);
  });
  it('the knob turns by half hours, quarters or fives', () => {
    expect(knobStep({ skill: 'E1' })).toBe(30);
    expect(knobStep({ skill: 'E2' })).toBe(15);
    expect(knobStep({ skill: 'E3' })).toBe(5);
  });
});

describe('the time line', () => {
  it('how long: the stops come one jump per tap', () => {
    const p = {
      prompt: { kind: 'duration' as const, start: T(4, 40), end: T(6, 15) },
      answer: 95,
      strategy: timeUp(T(4, 40), T(6, 15)),
    };
    expect(timeScene(p, 0)).toEqual({
      kind: 'line',
      stops: [T(4, 40), T(5, 0), T(6, 0), T(6, 15)],
      shown: 0,
      hideEnd: false,
    });
    expect(timeScene(p, 4)).toMatchObject({ shown: 3 });
  });
  it('what time later: the end is the answer, so it stays "?" until the last step', () => {
    const p = {
      prompt: { kind: 'later' as const, start: T(4, 40), minutes: 35 },
      answer: T(5, 15),
      strategy: timeLater(T(4, 40), 35),
    };
    expect(timeScene(p, 2)).toMatchObject({ shown: 2, hideEnd: true });
    expect(timeScene(p, 3)).toMatchObject({ shown: 2, hideEnd: false });
    expect(helpBeat(p)).toBe(2);
  });
});

describe('questions and choices', () => {
  const t = i18n.getFixedT('es', 'games');
  it('the questions, said the Spanish way', () => {
    expect(timeQuestion({ kind: 'clock', time: T(3, 0), say: 'words' }, t, es)).toBe(
      '¿Qué hora es?',
    );
    expect(timeQuestion({ kind: 'setClock', time: T(3, 15), from: 'words' }, t, es)).toBe(
      'Pon el reloj a las 3 y cuarto',
    );
    expect(timeQuestion({ kind: 'later', start: T(1, 40), minutes: 35 }, t, es)).toBe(
      'Es la 1:40. ¿Qué hora será dentro de 35 min?',
    );
    expect(timeQuestion({ kind: 'duration', start: T(4, 40), end: T(6, 15) }, t, es)).toBe(
      '¿Cuánto tiempo pasa de 4:40 a 6:15?',
    );
  });
  it('choices are written as the prompt asks', () => {
    expect(choiceFormat({ kind: 'clock', time: 0, say: 'words' }, es)(T(3, 15))).toBe(
      'las 3 y cuarto',
    );
    expect(choiceFormat({ kind: 'clock', time: 0, say: 'digital' }, es)(T(3, 15))).toBe('3:15');
    expect(choiceFormat({ kind: 'duration', start: 0, end: 0 }, es)(95)).toBe('1 h 35 min');
  });
});
