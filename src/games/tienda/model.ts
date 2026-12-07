import type { Place, StrategyStep } from '../../core/types';

/**
 * The Tienda's bench as data (pure, tested): blocks per place, units first.
 * Trades change 10 of one place into 1 of the next and back.
 */
export type Counts = number[];

export const valueOf = (c: Counts) => c.reduce((s, n, p) => s + n * 10 ** p, 0);

/** 10 units → 1 ten (or 10 tens → 1 hundred…), when there are 10 or more. */
export function tradeUp(c: Counts, place: Place): Counts {
  if ((c[place] ?? 0) < 10) return c;
  const out = [...c];
  out[place] = out[place]! - 10;
  out[place + 1] = (out[place + 1] ?? 0) + 1;
  return out;
}

/** 1 ten → 10 units (borrowing, *pedir prestado*). */
export function breakDown(c: Counts, place: Place): Counts {
  if (place === 0 || (c[place] ?? 0) < 1) return c;
  const out = [...c];
  out[place] = out[place]! - 1;
  out[place - 1] = (out[place - 1] ?? 0) + 10;
  return out;
}

/** The first place with 10 or more blocks (a trade is waiting), or null. */
export const pendingTrade = (c: Counts): Place | null => {
  const i = c.findIndex((n) => n >= 10);
  return i === -1 ? null : (i as Place);
};

/** Column steps grouped with the borrows that prepare them (B9). */
export interface ColumnGroup {
  pre: StrategyStep[];
  col: Extract<StrategyStep, { t: 'col' }>;
}

export function columnGroups(steps: readonly StrategyStep[]): ColumnGroup[] {
  const out: ColumnGroup[] = [];
  let pre: StrategyStep[] = [];
  for (const s of steps) {
    if (s.t === 'col') {
      out.push({ pre, col: s });
      pre = [];
    } else if (s.t === 'borrow') pre.push(s);
  }
  return out;
}

/** A column that only brings down the last carry (65 + 47 → the 1 of 112). */
export const isCarryDown = (g: ColumnGroup) =>
  g.col.op === '+' && g.col.top === 0 && g.col.bottom === 0 && g.col.extra > 0;

/**
 * The two trays of a column sum or subtraction after the steps shown so far:
 * a borrow breaks one block of the next place into 10 (top tray); with
 * *me llevo una* the column gets 10 more on top and the next place one more
 * below. A sum's trays stay as written (the carry lives on the board).
 */
export function benchAfter(
  a: number,
  b: number,
  places: number,
  shown: readonly StrategyStep[],
): { top: Counts; bottom: Counts } {
  const digits = (n: number) =>
    Array.from({ length: places }, (_, p) => Math.floor(n / 10 ** p) % 10);
  let top = digits(a);
  const bottom = digits(b);
  for (const s of shown) {
    if (s.t === 'borrow') top = breakDown(top, (s.place + 1) as Place);
    else if (s.t === 'col' && s.op === '-' && s.carry > 0) {
      top = [...top];
      top[s.place] = top[s.place]! + 10;
      bottom[s.place + 1] = (bottom[s.place + 1] ?? 0) + 1;
    }
  }
  return { top, bottom };
}
