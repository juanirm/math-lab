import { describe, expect, it } from 'vitest';
import { GENERATORS } from '../../core/generators';
import { createRng } from '../../core/rng';
import {
  explainTimes,
  missingFactor,
  skipCount,
  splitArray,
  tableFact,
} from '../../core/strategies';
import type { Problem } from '../../core/types';
import { beatCount, beatOfStep, tableOf, tableStage, timesScene } from './model';

const times = (a: number, b: number, strategy = tableFact(a, b)) => ({
  prompt: { kind: 'times' as const, a, b },
  strategy,
});

describe('Track C pictures', () => {
  it('equal groups light one basket per beat, with running totals', () => {
    const p = {
      prompt: { kind: 'groups' as const, groups: 4, size: 3 },
      strategy: skipCount(4, 3),
    };
    expect(beatCount(p)).toBe(4);
    expect(timesScene(p, 2)).toMatchObject({
      kind: 'array',
      rows: 4,
      cols: 3,
      groups: true,
      lit: 2,
    });
  });

  it('every table trick ends on the whole table, and each beat is a step of the trace', () => {
    for (let table = 1; table <= 10; table++) {
      const p = times(table, 6);
      expect(beatCount(p)).toBe(p.strategy.steps.length);
      const last = timesScene(p, beatCount(p));
      expect(last).toMatchObject({ kind: 'array', rows: 6, cols: table });
      if (last?.kind === 'array' && last.bands)
        expect(last.bands.reduce((x, y) => x + y, 0)).toBe(table);
    }
  });

  it('×9 is ten columns with one faded; ×5 is ten with five faded; ×7 is 5 + 2', () => {
    expect(tableStage(9, 1)).toEqual({ cols: 10 });
    expect(tableStage(9, 2)).toEqual({ cols: 9, faded: 1 });
    expect(tableStage(5, 2)).toEqual({ cols: 5, faded: 5 });
    expect(tableStage(7, 2)).toEqual({ cols: 7, bands: [5, 2] });
  });

  it('finds the table ¿Cómo se hace? chose, even when it is the second factor', () => {
    const t = explainTimes(7, '×', 10)!;
    expect(tableOf(7, 10, t)).toEqual({ table: 10, n: 7 });
    expect(tableOf(9, 7, tableFact(9, 7))).toEqual({ table: 9, n: 7 });
    expect(timesScene(times(7, 10, t), 1)).toMatchObject({ rows: 7, cols: 10 });
  });

  it('a split array cuts after the first part, then lights it, then all of it', () => {
    const p = times(7, 8, splitArray(7, 8));
    expect(timesScene(p, 0)).toMatchObject({ split: null, lit: 0 });
    expect(timesScene(p, 1)).toMatchObject({ split: 5, lit: 0 });
    expect(timesScene(p, 2)).toMatchObject({ split: 5, lit: 5 });
    expect(timesScene(p, 4)).toMatchObject({ split: 5, lit: 7 });
  });

  it('sharing deals one round per beat until the pile is empty', () => {
    const p = {
      prompt: { kind: 'divide' as const, a: 12, b: 3, form: 'share' as const },
      strategy: missingFactor(12, 3),
    };
    expect(beatCount(p)).toBe(4);
    expect(timesScene(p, 0)).toEqual({ kind: 'plates', plates: 3, each: 0, pile: 12 });
    expect(timesScene(p, 4)).toEqual({ kind: 'plates', plates: 3, each: 4, pile: 0 });
    expect(timesScene(p, 9)).toEqual({ kind: 'plates', plates: 3, each: 4, pile: 0 });
  });

  it('the missing factor grows rows of the divisor up to the dividend', () => {
    const p = {
      prompt: { kind: 'divide' as const, a: 24, b: 6, form: 'factor' as const },
      strategy: missingFactor(24, 6),
    };
    const end = timesScene(p, beatCount(p));
    expect(end).toMatchObject({ kind: 'array', cols: 6, rows: 4, lit: 4, tally: true });
    expect(beatOfStep(p, 0)).toBe(4);
  });

  it('every generated Track C problem has a picture at every beat', () => {
    for (const gen of [
      GENERATORS.C1,
      GENERATORS.C2,
      GENERATORS.C3,
      GENERATORS.C4,
      GENERATORS.C5,
      GENERATORS.C6,
      GENERATORS.C7,
    ])
      for (const params of gen.levels)
        for (let k = 0; k < 100; k++) {
          const p = (gen.generate as (r: ReturnType<typeof createRng>, x: unknown) => Problem)(
            createRng(`pic-${gen.id}-${k}`),
            params,
          );
          for (let b = 0; b <= beatCount(p); b++) expect(timesScene(p, b)).not.toBeNull();
        }
  });
});
