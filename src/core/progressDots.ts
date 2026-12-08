/**
 * The progress dots above a game (DECISIONS 2026-12-08-004). A problem missed
 * at the first try keeps its place and turns amber, never red, and the
 * progress is never taken back: the similar problem a mistake adds shows as
 * a dashed "second chance" dot right after it. Pure: the round passes its
 * state in.
 */

export type DotState = 'ok' | 'miss' | 'now' | 'todo';

export interface Dot {
  state: DotState;
  /** Added after a mistake (a similar problem), drawn dashed. */
  extra: boolean;
}

/** How a finished problem went: right at the first try, or not. */
export type Outcome = 'ok' | 'miss';

/**
 * @param total   problems in the round, extras included
 * @param current 1-based position of the problem on screen
 * @param outcomes by position (0-based); a finished problem with no outcome
 *                 (an activity that doesn't report them) counts as 'ok'
 * @param extras  by position: true where a mistake added the problem
 */
export function progressDots(
  total: number,
  current: number,
  outcomes: readonly (Outcome | undefined)[] = [],
  extras: readonly boolean[] = [],
): Dot[] {
  return Array.from({ length: total }, (_, i) => ({
    state: i < current - 1 ? (outcomes[i] ?? 'ok') : i === current - 1 ? 'now' : 'todo',
    extra: extras[i] ?? false,
  }));
}

/** The queue after a mistake: the similar problem goes right after `index`. */
export function insertAfter<T>(items: readonly T[], index: number, item: T): T[] {
  return [...items.slice(0, index + 1), item, ...items.slice(index + 1)];
}
