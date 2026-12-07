import { describe, expect, it } from 'vitest';
import { columnAdd, columnSub } from '../../core/strategies';
import { breakDown, columnGroups, isCarryDown, pendingTrade, tradeUp, valueOf } from './model';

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
