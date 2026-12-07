import { describe, expect, it } from 'vitest';
import { F2, F3, F6, geoTrace } from '../../core/generators';
import { angleAt, GEO, placeFigure, type Figure } from '../../core/geometry';
import { createRng } from '../../core/rng';
import type { Problem } from '../../core/types';
import { crossing, findOverlay, geoHelpBeat, geoOverlay, paperFor } from './model';

const problemOf = (figure: Figure, ask: 'angle' | 'quad' | 'countRight', answer: number) =>
  ({
    prompt: { kind: 'shape', ask, figure, options: [answer] },
    strategy: geoTrace(figure, ask, answer),
  }) as Pick<Problem, 'prompt' | 'strategy'>;

describe('the geometry help', () => {
  it('lays the paper corner square on the angle, along an arm', () => {
    const fig = placeFigure(
      { f: 'angle', at: [0, 0], a: [1, 0], b: [Math.cos(1), Math.sin(1)] },
      30,
    );
    const paper = paperFor(fig)!;
    expect(paper.u[0] * paper.v[0] + paper.u[1] * paper.v[1]).toBeCloseTo(0);
    if (fig.f !== 'angle') throw new Error();
    expect(paper.at).toEqual(fig.at);
    // The corner opens towards the other arm.
    const towardB = [fig.b[0] - fig.at[0], fig.b[1] - fig.at[1]];
    expect(paper.v[0] * towardB[0]! + paper.v[1] * towardB[1]!).toBeGreaterThan(0);
  });

  it('puts the paper where two lines cross', () => {
    const x = crossing(
      [
        [0, 0],
        [2, 0],
      ],
      [
        [1, -1],
        [1, 1],
      ],
    );
    expect(x).toEqual([1, 0]);
    expect(
      crossing(
        [
          [0, 0],
          [1, 0],
        ],
        [
          [0, 1],
          [1, 1],
        ],
      ),
    ).toBeNull();
  });

  it('adds one drawing per step and keeps the earlier ones', () => {
    const rng = createRng('quad-help');
    const pr = F6.generate(rng, F6.levels[2]!);
    const steps = pr.strategy.steps.map((s) => s.t);
    expect(steps[0]).toBe('count');
    expect(geoOverlay(pr, 0)).toEqual({});
    expect(geoOverlay(pr, 1).parallel).toBeDefined();
    const all = geoOverlay(pr, steps.length);
    expect(all.parallel).toBeDefined();
    if (steps.includes('equal')) expect(all.ticks).toBeDefined();
  });

  it('as a picture, stops before the step that gives the answer', () => {
    const rng = createRng('picture-help');
    for (let i = 0; i < 50; i++) {
      const pr = F3.generate(rng, F3.levels[1]!);
      expect(geoHelpBeat(pr)).toBe(pr.strategy.steps.length - 1);
      expect(pr.strategy.steps[geoHelpBeat(pr)]?.t).toBe('name');
    }
    const square = placeFigure({
      f: 'path',
      closed: true,
      pts: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    });
    // Counting right angles: the help can't mark them, that's the answer.
    expect(
      geoOverlay(
        problemOf(square, 'countRight', 4),
        geoHelpBeat(problemOf(square, 'countRight', 4)),
      ),
    ).toEqual({});
  });

  it('draws the same help on every figure to find, never just the answer', () => {
    const rng = createRng('find-help');
    for (let i = 0; i < 30; i++) {
      const pr = F2.generate(rng, F2.levels[3]!);
      if (pr.prompt.kind !== 'shape') throw new Error();
      const p = pr.prompt;
      const drawn = p.options.map((o) => findOverlay(p, o));
      // Every pair gets drawn on; meeting lines also get the paper corner.
      drawn.forEach((d) => expect(d.extend).toBe(true));
      p.options.forEach((o, k) => {
        if (o !== GEO.parallel) expect(drawn[k]!.paper).toBeDefined();
      });
    }
  });

  it('the paper corner for a triangle sits at its biggest angle', () => {
    const fig = placeFigure({
      f: 'path',
      closed: true,
      pts: [
        [0, 0],
        [4, 0],
        [1, 1],
      ],
    });
    if (fig.f !== 'path') throw new Error();
    const at = paperFor(fig)!.at;
    const i = fig.pts.findIndex((p) => p === at);
    const angles = fig.pts.map((p, k) => angleAt(p, fig.pts[(k + 2) % 3]!, fig.pts[(k + 1) % 3]!));
    expect(angles[i]).toBe(Math.max(...angles));
  });
});
