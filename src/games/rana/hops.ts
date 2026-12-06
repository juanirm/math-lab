export interface Hop {
  from: number;
  to: number;
}

/**
 * The friendly way from `from` to `to`: to the next ten, then on
 * (LEARNING: make ten). One hop when no ten is crossed.
 */
export function friendlyHops(from: number, to: number): Hop[] {
  if (from >= to) return [];
  const ten = Math.floor(from / 10) * 10 + 10;
  return ten < to
    ? [
        { from, to: ten },
        { from: ten, to },
      ]
    : [{ from, to }];
}
