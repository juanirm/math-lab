import { describe, expect, it } from 'vitest';
import { check, choiceSets, distractors } from './check';
import { F1, F2, F3, F4, F5, F6, geoTrace } from './generators';
import {
  angleAt,
  BOX,
  classify,
  classifyAngle,
  classifyLines,
  classifyQuad,
  classifyQuadFamily,
  classifyTriangleByAngles,
  classifyTriangleBySides,
  cornerAngles,
  equalSides,
  GEO,
  isTurned,
  parallelPairs,
  placeFigure,
  polygonBySides,
  rightAngles,
  type Figure,
  type Pt,
} from './geometry';
import { createRng } from './rng';
import { verifyTrace } from './strategies';
import type { Generator, Problem } from './types';

const square: Pt[] = [
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
];
const rect: Pt[] = [
  [0, 0],
  [3, 0],
  [3, 1],
  [0, 1],
];
const rhombus: Pt[] = [
  [0, 0],
  [2, 0],
  [3, Math.sqrt(3)],
  [1, Math.sqrt(3)],
];
const rhomboid: Pt[] = [
  [0, 0],
  [3, 0],
  [4, 1],
  [1, 1],
];
const trapezium: Pt[] = [
  [0, 0],
  [4, 0],
  [3, 1],
  [1, 1],
];
const trapezoid: Pt[] = [
  [0, 0],
  [4, 0],
  [3.5, 2],
  [0.5, 1],
];

function all(gen: Generator<unknown>, seeds = 300): { level: number; pr: Problem }[] {
  return gen.levels.flatMap((params, level) => {
    const rng = createRng(`geo-${gen.id}-${level}`);
    return Array.from({ length: seeds }, () => ({ level, pr: gen.generate(rng, params) }));
  });
}
const shape = (pr: Problem) => {
  if (pr.prompt.kind !== 'shape') throw new Error('not a shape');
  return pr.prompt;
};

describe('measuring and naming figures', () => {
  it('names angles against a right angle', () => {
    expect(classifyAngle(40)).toBe(GEO.acute);
    expect(classifyAngle(90)).toBe(GEO.right);
    expect(classifyAngle(120)).toBe(GEO.obtuse);
    expect(classifyAngle(180)).toBe(GEO.flat);
    expect(angleAt([0, 0], [1, 0], [0, 5])).toBeCloseTo(90);
  });

  it('names two lines by whether they meet, and how', () => {
    const h: [Pt, Pt] = [
      [0, 0],
      [1, 0],
    ];
    expect(
      classifyLines([
        h,
        [
          [0, 1],
          [2, 1],
        ],
      ]),
    ).toBe(GEO.parallel);
    expect(
      classifyLines([
        h,
        [
          [0, -1],
          [0, 1],
        ],
      ]),
    ).toBe(GEO.perpendicular);
    expect(
      classifyLines([
        h,
        [
          [0, 0],
          [1, 1],
        ],
      ]),
    ).toBe(GEO.secant);
  });

  it('names triangles by their sides and by their angles', () => {
    const eq: Pt[] = [
      [0, 0],
      [2, 0],
      [1, Math.sqrt(3)],
    ];
    const iso: Pt[] = [
      [0, 0],
      [2, 0],
      [1, 3],
    ];
    const right: Pt[] = [
      [0, 0],
      [3, 0],
      [0, 4],
    ];
    const obtuse: Pt[] = [
      [0, 0],
      [4, 0],
      [2, 0.5],
    ];
    expect(classifyTriangleBySides(eq)).toBe(GEO.equilateral);
    expect(classifyTriangleBySides(iso)).toBe(GEO.isosceles);
    expect(classifyTriangleBySides(right)).toBe(GEO.scalene);
    expect(classifyTriangleByAngles(right)).toBe(GEO.rightTri);
    expect(classifyTriangleByAngles(eq)).toBe(GEO.acuteTri);
    expect(classifyTriangleByAngles(obtuse)).toBe(GEO.obtuseTri);
  });

  it('names quadrilaterals by parallel sides, right angles and equal sides', () => {
    expect(classifyQuad(square)).toBe(GEO.square);
    expect(classifyQuad(rect)).toBe(GEO.rectangle);
    expect(classifyQuad(rhombus)).toBe(GEO.rhombus);
    expect(classifyQuad(rhomboid)).toBe(GEO.rhomboid);
    expect(classifyQuad(trapezium)).toBe(GEO.trapezium);
    expect(classifyQuad(trapezoid)).toBe(GEO.trapezoid);
    expect([square, rect, rhombus, rhomboid].map(classifyQuadFamily)).toEqual(
      Array(4).fill(GEO.parallelogram),
    );
    expect(parallelPairs(trapezium)).toBe(1);
    expect(rightAngles(rect)).toBe(4);
    expect(equalSides(rhombus)).toBe(4);
  });

  it('names a polygon by its number of sides', () => {
    expect(polygonBySides(3)).toBe(GEO.triangle);
    expect(polygonBySides(6)).toBe(GEO.hexagon);
    expect(polygonBySides(8)).toBe(GEO.octagon);
  });

  it('turning and fitting a figure into the box keeps its name', () => {
    for (const deg of [0, 33, 90, 145, 260]) {
      const fig = placeFigure({ f: 'path', pts: rhombus, closed: true }, deg) as Extract<
        Figure,
        { f: 'path' }
      >;
      expect(classifyQuad(fig.pts)).toBe(GEO.rhombus);
      for (const [x, y] of fig.pts) {
        expect(x).toBeGreaterThanOrEqual(BOX.pad - 1e-6);
        expect(x).toBeLessThanOrEqual(BOX.w - BOX.pad + 1e-6);
        expect(y).toBeGreaterThanOrEqual(BOX.pad - 1e-6);
        expect(y).toBeLessThanOrEqual(BOX.h - BOX.pad + 1e-6);
      }
    }
    expect(isTurned(0)).toBe(false);
    expect(isTurned(180)).toBe(false);
    expect(isTurned(45)).toBe(true);
  });
});

describe('every geometry problem', () => {
  const gens = [F1, F2, F3, F4, F5, F6] as Generator<unknown>[];

  it('is the figure its answer says, and the trace reads it right', () => {
    for (const gen of gens)
      for (const { pr } of all(gen)) {
        const q = shape(pr);
        expect(classify(q.figure, q.ask)).toBe(pr.answer);
        expect(verifyTrace(pr.strategy)).toEqual([]);
        expect(pr.strategy).toEqual(geoTrace(q.figure, q.ask, pr.answer));
      }
  });

  it('gives each choice its own figure when the kid has to find it', () => {
    for (const gen of gens)
      for (const { pr } of all(gen, 100)) {
        const q = shape(pr);
        if (!q.find) continue;
        expect(q.find.map((f) => classify(f, q.ask))).toEqual(q.options);
      }
  });

  it('keeps corners clearly away from a right angle unless they are one', () => {
    for (const { pr } of [...all(F3), ...all(F5), ...all(F6)]) {
      const f = shape(pr).figure;
      const angles =
        f.f === 'angle' ? [angleAt(f.at, f.a, f.b)] : f.f === 'path' ? cornerAngles(f.pts) : [];
      for (const a of angles) expect(Math.abs(a - 90) < 0.5 || Math.abs(a - 90) >= 8).toBe(true);
    }
  });

  it('draws upright levels upright and turned levels turned', () => {
    for (const { level, pr } of all(F6)) {
      const f = shape(pr).figure;
      if (level !== 1 || f.f !== 'path') continue;
      // Upright parallelograms keep a side lying flat.
      expect(f.pts.some((p, i) => Math.abs(p[1] - f.pts[(i + 1) % 4]![1]) < 1e-6)).toBe(true);
    }
  });

  it('marks equal sides and right angles only where the level says', () => {
    for (const { level, pr } of all(F6)) {
      const f = shape(pr).figure;
      if (f.f !== 'path') continue;
      expect(f.ticks !== undefined).toBe(level === 1);
    }
    for (const { level, pr } of all(F5)) {
      const f = shape(pr).figure;
      if (f.f !== 'path') continue;
      expect(f.ticks !== undefined).toBe(level === 0);
      expect(f.lengths !== undefined).toBe(level === 1);
    }
  });

  it('writes side lengths that match the drawing', () => {
    for (const { pr } of all(F5)) {
      const f = shape(pr).figure;
      if (f.f !== 'path' || !f.lengths) continue;
      const drawn = f.pts.map((p, i) =>
        Math.hypot(
          ...(([0, 1] as const).map((k) => f.pts[(i + 1) % 3]![k] - p[k]) as [number, number]),
        ),
      );
      const ratio = drawn[0]! / f.lengths[0]!;
      drawn.forEach((d, i) => expect(d / f.lengths![i]!).toBeCloseTo(ratio, 6));
    }
  });

  it('reaches every name of every level', () => {
    for (const gen of gens)
      gen.levels.forEach((params, level) => {
        const seen = new Set(
          all(gen)
            .filter((x) => x.level === level)
            .map((x) => x.pr.answer),
        );
        const p = params as { names: number[]; ask: string };
        if (!p.ask.startsWith('count')) expect([...seen].sort()).toEqual([...p.names].sort());
      });
  });
});

describe('geometry slips and choices', () => {
  it('a turned square named a rhombus is a turned-shape slip', () => {
    const turned = all(F6).find(
      ({ level, pr }) => level === 2 && pr.answer === GEO.square && shape(pr).decoy !== undefined,
    )!.pr;
    expect(shape(turned).decoy).toBe(GEO.rhombus);
    expect(check(turned, GEO.rhombus)).toEqual({ correct: false, misconception: 'turned-shape' });
    expect(distractors(turned)[0]).toBe(GEO.rhombus);
  });

  it('upright figures have no decoy', () => {
    for (const { level, pr } of all(F6)) if (level <= 1) expect(shape(pr).decoy).toBeUndefined();
  });

  it('a polygon one side off is a miscounted-sides slip', () => {
    const hex = all(F4).find(({ level, pr }) => level === 2 && pr.answer === GEO.hexagon)!.pr;
    expect(check(hex, GEO.pentagon).misconception).toBe('miscounted-sides');
    expect(check(hex, GEO.triangle).misconception).toBeUndefined();
    const vertices = all(F4).find(({ level }) => level === 4)!.pr;
    expect(check(vertices, vertices.answer + 1).misconception).toBe('miscounted-sides');
  });

  it('chooses only among the names of the level', () => {
    for (const { pr } of all(F5, 50)) {
      const q = shape(pr);
      const sets = choiceSets(pr, (xs) => [...xs], [0, 100], { many: 6, few: 4 });
      expect(sets.many.every((c) => q.options.includes(c))).toBe(true);
      expect(sets.many).toContain(pr.answer);
    }
  });
});
