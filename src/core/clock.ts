/**
 * Clock times for Track E (LEARNING §4). A time is a whole number of minutes
 * on a 12-hour clock: hour × 60 + minute, with the hour from 1 to 12, so
 * 3:15 is 195 and 12:30 is 750. Every time is between 60 (1:00) and 779
 * (12:59). Durations are plain minutes.
 */

import type { SkillId } from './types';

export const FIRST_TIME = 60;
export const LAST_TIME = 779;

export const clockTime = (hour: number, minute: number) => hour * 60 + minute;
export const hourOf = (time: number) => Math.floor(time / 60);
export const minuteOf = (time: number) => time % 60;

export const isClockTime = (time: number) =>
  Number.isInteger(time) && time >= FIRST_TIME && time <= LAST_TIME;

/** Wraps any number of minutes back onto the dial: 13:15 is 1:15. */
export function onDial(time: number): number {
  return ((((time - FIRST_TIME) % 720) + 720) % 720) + FIRST_TIME;
}

/** The hour after `hour` on the dial: 12 is followed by 1. */
export const nextHour = (hour: number) => (hour % 12) + 1;

/**
 * The hour a Spanish speaker says: after the half hour the time is said
 * from the next hour (2:45 is *las 3 menos cuarto*).
 */
export const saidHour = (time: number) =>
  minuteOf(time) > 30 ? nextHour(hourOf(time)) : hourOf(time);

/** The number on the dial the long hand points at (0 for the 12). */
export const minuteMark = (minute: number) => minute / 5;

/**
 * The same clock read with the hands swapped: the long hand read as the hour
 * and the short one as the minutes (3:00 read as 12:15). Null when the long
 * hand is not on a number.
 */
export function handsSwapped(time: number): number | null {
  const m = minuteOf(time);
  if (m % 5 !== 0) return null;
  const hour = minuteMark(m) || 12;
  return clockTime(hour, (hourOf(time) % 12) * 5);
}

/**
 * The friendly stops between two times on the same morning or afternoon: the
 * next o'clock, then the o'clock before the end (4:40 → 5:00 → 6:00 → 6:15).
 * Whole hours are one jump.
 */
export function timeStops(start: number, end: number): number[] {
  const stops = [start];
  const top = Math.ceil(start / 60) * 60;
  if (top > start && top < end) stops.push(top);
  const last = Math.floor(end / 60) * 60;
  if (last > stops.at(-1)! && last < end) stops.push(last);
  stops.push(end);
  return stops;
}

/**
 * A duration subtracted as if times were plain numbers: 4:15 − 3:40 read as
 * 415 − 340 = 75 (the hour taken for 100 minutes).
 */
export const hourAsHundred = (start: number, end: number) =>
  hourOf(end) * 100 + minuteOf(end) - (hourOf(start) * 100 + minuteOf(start));

/** The step the minute choices and the clock's knob move by, per skill. */
export const CLOCK_GRAIN: Partial<Record<SkillId, number>> = { E1: 30, E2: 15, E3: 5 };

/** A time as a digital clock shows it: 3:05, 12:30. */
export const digitalTime = (time: number) =>
  `${hourOf(time)}:${String(minuteOf(time)).padStart(2, '0')}`;
