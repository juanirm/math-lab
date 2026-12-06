import { describe, expect, it } from 'vitest';
import { readMs } from './timing';

describe('readMs', () => {
  it('gives short messages the minimum and long ones more time', () => {
    expect(readMs('¡Bien!')).toBe(2500);
    expect(readMs('a'.repeat(50))).toBe(1000 + 50 * 90);
    expect(readMs('a'.repeat(50))).toBeGreaterThan(readMs('a'.repeat(30)));
    expect(readMs('¡Bien!', 4000)).toBe(4000);
  });
});
