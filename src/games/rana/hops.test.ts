import { describe, expect, it } from 'vitest';
import { friendlyHops } from './hops';

describe('friendlyHops', () => {
  it('goes to the ten, then on', () => {
    expect(friendlyHops(8, 13)).toEqual([
      { from: 8, to: 10 },
      { from: 10, to: 13 },
    ]);
  });
  it('is one hop when no ten is crossed, or when it lands on the ten', () => {
    expect(friendlyHops(11, 15)).toEqual([{ from: 11, to: 15 }]);
    expect(friendlyHops(7, 10)).toEqual([{ from: 7, to: 10 }]);
    expect(friendlyHops(10, 14)).toEqual([{ from: 10, to: 14 }]);
  });
  it('is empty when the frog is already there', () => {
    expect(friendlyHops(13, 13)).toEqual([]);
  });
});
