import { describe, expect, it } from 'vitest';
import { insertAfter, progressDots } from './progressDots';

describe('progress dots', () => {
  it('shows done, current and to-do positions', () => {
    expect(progressDots(4, 2).map((d) => d.state)).toEqual(['ok', 'now', 'todo', 'todo']);
  });

  it('marks a first-try miss amber and keeps the progress', () => {
    const dots = progressDots(5, 4, ['ok', 'miss', 'ok']);
    expect(dots.map((d) => d.state)).toEqual(['ok', 'miss', 'ok', 'now', 'todo']);
  });

  it('marks the problems a mistake added as extras', () => {
    const dots = progressDots(4, 3, ['miss', 'ok'], [false, true, false, false]);
    expect(dots.map((d) => d.extra)).toEqual([false, true, false, false]);
    expect(dots[1]!.state).toBe('ok');
  });

  it('counts a finished problem with no outcome as done', () => {
    expect(progressDots(3, 3, [undefined, 'miss'])[0]!.state).toBe('ok');
  });

  it('puts the similar problem right after the missed one', () => {
    expect(insertAfter(['a', 'b', 'c'], 0, 'x')).toEqual(['a', 'x', 'b', 'c']);
    expect(insertAfter(['a', 'b'], 1, 'x')).toEqual(['a', 'b', 'x']);
  });
});
