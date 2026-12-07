import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHelp } from './useHelp';

describe('useHelp records when the help came', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('says nothing when the kid answered before any help', () => {
    const { result } = renderHook(() => useHelp('picture', 5000));
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.usage()).toEqual({
      support: 'numbers',
      peeked: false,
      offered: 'picture',
    });
  });

  it('records the moment the help appeared by itself', () => {
    const { result } = renderHook(() => useHelp('picture', 5000));
    act(() => vi.advanceTimersByTime(5000));
    const u = result.current.usage();
    expect(u.support).toBe('picture');
    expect(u.helpAtMs).toBeGreaterThanOrEqual(4900);
    expect(u.helpAtMs).toBeLessThanOrEqual(5100);
  });

  it('records the moment the kid asked for it', () => {
    const { result } = renderHook(() => useHelp('numbers', null));
    act(() => vi.advanceTimersByTime(2000));
    act(() => result.current.reveal());
    const u = result.current.usage();
    expect(u.peeked).toBe(true);
    expect(u.helpAtMs).toBeGreaterThanOrEqual(1900);
    expect(u.helpAtMs).toBeLessThanOrEqual(2100);
  });
});
