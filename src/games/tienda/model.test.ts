import { describe, expect, it } from 'vitest';
import { columnAdd, columnSub } from '../../core/strategies';
import {
  benchAfter,
  breakDown,
  columnGroups,
  isCarryDown,
  pendingTrade,
  tradeUp,
  valueOf,
} from './model';

describe('Tienda bench', () => {
  it('trades keep the value', () => {
    const c = [17, 3];
    expect(pendingTrade(c)).toBe(0);
    expect(tradeUp(c, 0)).toEqual([7, 4]);
    expect(valueOf(tradeUp(c, 0))).toBe(valueOf(c));
    expect(breakDown([2, 5], 1)).toEqual([12, 4]);
    expect(valueOf(breakDown([2, 5], 1))).toBe(52);
    expect(tradeUp([9, 3], 0)).toEqual([9, 3]);
  });
  it('columns are grouped with their borrows, and the last carry comes down', () => {
    const g = columnGroups(columnSub(403, 128, 'borrow').steps);
    expect(g.map((x) => x.pre.length)).toEqual([2, 0, 0]);
    const add = columnGroups(columnAdd(65, 47).steps);
    expect(add.map(isCarryDown)).toEqual([false, false, true]);
  });
});

describe('Tienda trays during a column subtraction', () => {
  it('borrowing through a zero breaks a hundred, then a ten', () => {
    const steps = columnSub(903, 585, 'borrow').steps.filter((s) => s.t === 'borrow');
    const { top, bottom } = benchAfter(903, 585, 3, steps);
    expect(top).toEqual([13, 9, 8]);
    expect(bottom).toEqual([5, 8, 5]);
    expect(valueOf(top)).toBe(903);
  });

  it('me llevo una: 10 more on top, one more below in the next place', () => {
    const first = columnSub(52, 27, 'equal').steps[0]!;
    const { top, bottom } = benchAfter(52, 27, 2, [first]);
    expect(top).toEqual([12, 5]);
    expect(bottom).toEqual([7, 3]);
    expect(valueOf(top) - valueOf(bottom)).toBe(52 - 27);
  });

  it('a sum keeps its trays as written', () => {
    const { top, bottom } = benchAfter(65, 47, 2, columnAdd(65, 47).steps);
    expect(top).toEqual([5, 6]);
    expect(bottom).toEqual([7, 4]);
  });
});
