import {
  angleAt,
  classify,
  cornerAngles,
  equalSides,
  GEO,
  geoName,
  isCountQuestion,
  isTurned,
  parallelPairs,
  placeFigure,
  polygonBySides,
  rightAngles,
  sides,
  type End,
  type Figure,
  type GeoQuestion,
  type Pt,
} from '../geometry';
import type { Rng } from '../rng';
import type { Generator, Problem, SkillId, StrategyStep, StrategyTrace } from '../types';

/**
 * Track F generators (LEARNING §4): geometry, as the kid's school names it.
 * Each problem is a figure built for its name, turned and scaled into the
 * box; the classifiers in core/geometry.ts check that it is what it says.
 */

export interface ShapeParams {
  ask: GeoQuestion;
  /** The names in play (GEO codes); for a count, the figures to draw from. */
  names: number[];
  /** Turned any way, or upright (the way books draw them first). */
  turned: boolean;
  /** Triangles and quadrilaterals: equal sides marked, lengths written, or nothing. */
  marks?: 'ticks' | 'lengths' | 'none';
  /** Pick the figure that is the name, instead of naming the figure. */
  find?: boolean;
  /** Polygons with uneven sides and corners. */
  irregular?: boolean;
}

const deg = (d: number) => (d * Math.PI) / 180;
const polar = (r: number, d: number): Pt => [r * Math.cos(deg(d)), r * Math.sin(deg(d))];
const between = (rng: Rng, lo: number, hi: number) => lo + rng.next() * (hi - lo);
const add = (p: Pt, q: Pt): Pt => [p[0] + q[0], p[1] + q[1]];
const scale = (p: Pt, k: number): Pt => [p[0] * k, p[1] * k];

// ---------- building figures (y up; placeFigure turns and fits them) ----------

function strokeFigure(rng: Rng, code: number): Figure {
  if (code === GEO.straight)
    return {
      f: 'path',
      pts: [
        [0, 0],
        [1, between(rng, -0.25, 0.25)],
      ],
      closed: false,
    };
  const n = rng.int(4, 5);
  const pts: Pt[] = Array.from({ length: n }, (_, i) => [
    i / (n - 1),
    (i % 2 ? 0.35 : 0) + between(rng, -0.06, 0.06),
  ]);
  const pieces = n - 1;
  let bends: boolean[];
  if (code === GEO.curve) bends = Array<boolean>(pieces).fill(true);
  else if (code === GEO.polyline) bends = Array<boolean>(pieces).fill(false);
  else {
    // Mixed: some pieces curved, some straight, never all of one kind.
    bends = Array.from({ length: pieces }, (_, i) => i % 2 === 0);
    if (rng.chance(0.5)) bends = bends.map((b) => !b);
  }
  return { f: 'path', pts, closed: false, bends };
}

function endsFigure(rng: Rng, code: number): Figure {
  const ends: [End, End] =
    code === GEO.line
      ? ['arrow', 'arrow']
      : code === GEO.segment
        ? ['dot', 'dot']
        : ['dot', 'arrow'];
  if (code === GEO.ray && rng.chance(0.5)) ends.reverse();
  return {
    f: 'path',
    pts: [
      [0, 0],
      [1, between(rng, -0.3, 0.3)],
    ],
    closed: false,
    ends,
  };
}

function linesFigure(rng: Rng, code: number): Figure {
  const u: Pt = [1, 0];
  const l1: [Pt, Pt] = [
    [-1, 0],
    [1, 0],
  ];
  if (code === GEO.parallel) {
    const gap = between(rng, 0.4, 0.65) * (rng.chance(0.5) ? 1 : -1);
    const shift = between(rng, -0.3, 0.3);
    const len = between(rng, 0.7, 1);
    return {
      f: 'lines',
      lines: [l1, [add([shift, gap], scale(u, -len)), add([shift, gap], scale(u, len))]],
    };
  }
  const turn =
    code === GEO.perpendicular ? 90 : rng.pick([between(rng, 30, 62), between(rng, 118, 150)]);
  const v = polar(1, turn);
  const c: Pt = [between(rng, -0.45, 0.45), 0];
  return {
    f: 'lines',
    lines: [
      l1,
      [add(c, scale(v, -between(rng, 0.35, 0.7))), add(c, scale(v, between(rng, 0.5, 0.8)))],
    ],
  };
}

function angleFigure(rng: Rng, code: number, turned: boolean): Figure {
  const d =
    code === GEO.right
      ? 90
      : code === GEO.flat
        ? 180
        : code === GEO.acute
          ? Math.round(between(rng, 25, 70))
          : Math.round(between(rng, 110, 160));
  const la = turned ? between(rng, 0.6, 1) : 1;
  const lb = turned ? between(rng, 0.6, 1) : 1;
  return { f: 'angle', at: [0, 0], a: polar(la, 0), b: polar(lb, d) };
}

/** A polygon of n sides around a centre; irregular ones have uneven corners. */
function ngon(rng: Rng, n: number, irregular: boolean): Pt[] {
  for (;;) {
    const start = 90 + (n % 2 === 0 ? 180 / n : 0);
    const pts = Array.from({ length: n }, (_, i) =>
      polar(
        irregular ? between(rng, 0.75, 1.1) : 1,
        start + (360 * i) / n + (irregular ? between(rng, -0.28, 0.28) * (360 / n) : 0),
      ),
    );
    // Every corner must look like a corner: no side that almost continues the last.
    const corners = cornerAngles(pts);
    if (corners.every((a) => a >= 25 && a <= 160)) return pts;
  }
}

function polygonOrNot(rng: Rng, code: number): Figure {
  const n = rng.int(3, 6);
  const pts = ngon(rng, n, true);
  if (code === GEO.polygon) return { f: 'path', pts, closed: true };
  const kind = rng.int(0, 2);
  // Open: one side missing. One curved side. Or round all over.
  if (kind === 0) return { f: 'path', pts, closed: false };
  const bends = pts.map((_, i) => (kind === 2 ? true : i === 0));
  return { f: 'path', pts, closed: true, bends };
}

/** A triangle from its three sides (cm), in a random order. */
function triangleFromSides(rng: Rng, lens: readonly number[]): Figure {
  const [a, b, c] = rng.shuffle(lens) as [number, number, number];
  const x = (b * b + c * c - a * a) / (2 * c);
  const pts: Pt[] = [
    [0, 0],
    [c, 0],
    [x, Math.sqrt(b * b - x * x)],
  ];
  return { f: 'path', pts, closed: true, lengths: [c, a, b] };
}

function triangleBySides(rng: Rng, code: number): Figure {
  for (;;) {
    let lens: number[];
    if (code === GEO.equilateral) {
      const s = rng.int(3, 8);
      lens = [s, s, s];
    } else if (code === GEO.isosceles) {
      const s = rng.int(3, 8);
      const b = rng.int(2, 2 * s - 2);
      if (Math.abs(b - s) < 2) continue;
      lens = [s, s, b];
    } else {
      lens = [rng.int(3, 9), rng.int(3, 9), rng.int(3, 9)].sort((x, y) => x - y);
      if (lens[0] === lens[1] || lens[1] === lens[2] || lens[0]! + lens[1]! <= lens[2]! + 1)
        continue;
    }
    const fig = triangleFromSides(rng, lens);
    // A sliver is hard to see as a triangle.
    if (fig.f === 'path' && Math.min(...cornerAngles(fig.pts)) < 22) continue;
    return fig;
  }
}

function triangleByAngles(rng: Rng, code: number): Figure {
  for (;;) {
    let angles: number[];
    if (code === GEO.rightTri) {
      const a = Math.round(between(rng, 28, 62));
      angles = [90, a, 90 - a];
    } else if (code === GEO.acuteTri) {
      const a = Math.round(between(rng, 50, 78));
      const b = Math.round(between(rng, 50, 78));
      angles = [a, b, 180 - a - b];
      if (angles[2]! < 40 || angles[2]! > 78) continue;
    } else {
      const big = Math.round(between(rng, 108, 145));
      const a = Math.round(between(rng, 14, 180 - big - 14));
      angles = [big, a, 180 - big - a];
    }
    const [A, B, C] = rng.shuffle(angles) as [number, number, number];
    const ac = Math.sin(deg(B)) / Math.sin(deg(C));
    return { f: 'path', pts: [[0, 0], [1, 0], polar(ac, A)], closed: true };
  }
}

function quadFigure(rng: Rng, code: number): Figure {
  let pts: Pt[];
  switch (code) {
    case GEO.square:
      pts = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ];
      break;
    case GEO.rectangle: {
      const h = between(rng, 0.42, 0.68);
      pts = [
        [0, 0],
        [1, 0],
        [1, h],
        [0, h],
      ];
      break;
    }
    case GEO.rhombus: {
      const v = polar(1, between(rng, 52, 70));
      pts = [[0, 0], [1, 0], add([1, 0], v), v];
      break;
    }
    case GEO.rhomboid: {
      const v = polar(between(rng, 0.5, 0.72), between(rng, 55, 72));
      pts = [[0, 0], [1, 0], add([1, 0], v), v];
      break;
    }
    case GEO.trapezium: {
      const h = between(rng, 0.45, 0.7);
      const top = between(rng, 0.38, 0.65);
      // Sometimes a right trapezium, with two right angles.
      const x0 = rng.chance(0.35) ? 0 : between(rng, 0.08, 1 - top - 0.08);
      pts = [
        [0, 0],
        [1, 0],
        [x0 + top, h],
        [x0, h],
      ];
      break;
    }
    default: {
      for (;;) {
        pts = [
          [0, 0],
          [1, 0],
          [between(rng, 0.8, 1.25), between(rng, 0.55, 0.95)],
          [between(rng, -0.25, 0.3), between(rng, 0.4, 0.9)],
        ];
        const corners = cornerAngles(pts);
        const sum = corners.reduce((s, a) => s + a, 0);
        const convex = Math.abs(sum - 360) < 0.5;
        const apart = (x: number, y: number) => {
          const d = Math.abs(x - y) % 180;
          return Math.min(d, 180 - d) > 12;
        };
        // Clearly no parallel sides and no right angles.
        const dirs = pts.map((p, i) => {
          const q = pts[(i + 1) % 4]!;
          return (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
        });
        if (
          convex &&
          apart(dirs[0]!, dirs[2]!) &&
          apart(dirs[1]!, dirs[3]!) &&
          corners.every((a) => a > 35 && a < 150 && Math.abs(a - 90) > 8)
        )
          break;
      }
    }
  }
  return { f: 'path', pts, closed: true };
}

/** Equal sides as tick groups, and right angles marked: for the first quadrilaterals. */
function withMarks(fig: Figure): Figure {
  if (fig.f !== 'path') return fig;
  const s = sides(fig.pts);
  const groups: number[] = [];
  const ticks = s.map((x) => {
    let g = groups.findIndex((y) => Math.abs(x - y) < 1e-3 * Math.max(x, y));
    if (g === -1) g = groups.push(x) - 1;
    return g + 1;
  });
  // Ticks only say "equal": a side alone in its group gets none (unless all differ).
  const counts = ticks.map((g) => ticks.filter((h) => h === g).length);
  const shown = counts.every((c) => c === 1)
    ? ticks
    : ticks.map((g, i) => (counts[i]! > 1 ? g : 0));
  const rights = cornerAngles(fig.pts)
    .map((a, i) => (Math.abs(a - 90) < 0.5 ? i : -1))
    .filter((i) => i >= 0);
  return { ...fig, ticks: shown, rights };
}

const QUADS = [GEO.square, GEO.rectangle, GEO.rhombus, GEO.rhomboid, GEO.trapezium, GEO.trapezoid];
const PARALLELOGRAMS = [GEO.square, GEO.rectangle, GEO.rhombus, GEO.rhomboid];

/**
 * A corner is either a right angle or clearly not one (8° or more away), so
 * the paper corner always gives a plain answer.
 */
const clearCorners = (fig: Figure) =>
  fig.f !== 'path' ||
  !fig.closed ||
  cornerAngles(fig.pts).every((a) => Math.abs(a - 90) < 0.5 || Math.abs(a - 90) >= 8);

/** The figure for a name, before it is turned and placed. */
function buildFigure(rng: Rng, p: ShapeParams, code: number): Figure {
  for (;;) {
    const fig = buildOnce(rng, p, code);
    if (clearCorners(fig)) return fig;
  }
}

function buildOnce(rng: Rng, p: ShapeParams, code: number): Figure {
  switch (p.ask) {
    case 'line':
      return code >= GEO.line ? endsFigure(rng, code) : strokeFigure(rng, code);
    case 'position':
      return linesFigure(rng, code);
    case 'angle':
      return angleFigure(rng, code, p.turned);
    case 'polygon':
      return polygonOrNot(rng, code);
    case 'sides':
    case 'countSides':
    case 'countVertices':
      return { f: 'path', pts: ngon(rng, code - GEO.triangle + 3, !!p.irregular), closed: true };
    case 'triSides': {
      const fig = triangleBySides(rng, code);
      if (fig.f !== 'path') return fig;
      if (p.marks === 'lengths') return fig;
      const { lengths: _l, ...bare } = fig;
      return p.marks === 'ticks' ? withMarks(bare) : bare;
    }
    case 'triAngles':
      return triangleByAngles(rng, code);
    case 'quadFamily':
      return quadFigure(rng, code === GEO.parallelogram ? rng.pick(PARALLELOGRAMS) : code);
    default: {
      const fig = quadFigure(rng, code);
      return p.marks === 'ticks' ? withMarks(fig) : fig;
    }
  }
}

/** The tempting name of a turned figure, named by its look. */
function decoyFor(code: number): number | undefined {
  if (code === GEO.square) return GEO.rhombus;
  if (code === GEO.rectangle) return GEO.rhomboid;
  if (code === GEO.perpendicular) return GEO.secant;
  return undefined;
}

/** A turn: none for upright levels, else clearly off the straight positions. */
function turnFor(rng: Rng, p: ShapeParams): number {
  if (!p.turned) return p.ask === 'sides' || p.ask === 'position' ? 0 : rng.pick([0, 0, 180]);
  return rng.int(0, 3) * 90 + Math.round(between(rng, 20, 70));
}

/** The answer of a count question for a figure. */
const COUNT_OPTIONS: Partial<Record<GeoQuestion, number[]>> = {
  countSides: [3, 4, 5, 6, 7, 8],
  countVertices: [3, 4, 5, 6, 7, 8],
  countRight: [0, 1, 2, 4],
  countParallel: [0, 1, 2],
};

// ---------- what to look at: the trace ----------

/** The steps that lead from the figure to its answer (checked in tests). */
export function geoTrace(fig: Figure, ask: GeoQuestion, answer: number): StrategyTrace {
  const steps: StrategyStep[] = [];
  const name = { t: 'name', code: answer } as const;
  let strategy: StrategyTrace['strategy'] = 'count-sides';
  if (fig.f === 'angle') {
    strategy = 'paper-corner';
    const d = angleAt(fig.at, fig.a, fig.b);
    steps.push({ t: 'paper', deg: Math.round(d), fit: paperFit(d) }, name);
  } else if (fig.f === 'lines') {
    strategy = 'lines-meet';
    const meet = answer !== GEO.parallel;
    steps.push({ t: 'meet', meet });
    if (meet) {
      const [[a, b], [c, d]] = fig.lines;
      const h = angleAt([0, 0], [b[0] - a[0], b[1] - a[1]], [d[0] - c[0], d[1] - c[1]]);
      const small = Math.min(h, 180 - h);
      steps.push({ t: 'paper', deg: Math.round(small), fit: paperFit(small) });
    }
    steps.push(name);
  } else if (ask === 'line') {
    strategy = 'look-line';
    if (fig.ends) {
      const dots = fig.ends.filter((e) => e === 'dot').length as 0 | 1 | 2;
      steps.push({ t: 'ends', ends: dots }, name);
    } else {
      const pieces = fig.pts.length - 1;
      steps.push({ t: 'stroke', pieces, curved: (fig.bends ?? []).filter(Boolean).length }, name);
    }
  } else if (ask === 'polygon') {
    const straight = !(fig.bends ?? []).some(Boolean);
    steps.push({ t: 'closed', closed: fig.closed, straight }, name);
  } else if (ask === 'sides' || ask === 'countSides') {
    steps.push({ t: 'count', what: 'sides', n: fig.pts.length });
    if (ask === 'sides') steps.push(name);
  } else if (ask === 'countVertices') {
    steps.push({ t: 'count', what: 'vertices', n: fig.pts.length });
  } else if (ask === 'triSides') {
    strategy = 'triangle-check';
    steps.push({ t: 'equal', n: equalSides(fig.pts), of: 3 }, name);
  } else if (ask === 'triAngles') {
    strategy = 'triangle-check';
    const big = Math.max(...cornerAngles(fig.pts));
    steps.push({ t: 'paper', deg: Math.round(big), fit: paperFit(big) }, name);
  } else {
    strategy = 'quad-check';
    const pairs = parallelPairs(fig.pts);
    if (ask === 'countRight') steps.push({ t: 'count', what: 'right', n: rightAngles(fig.pts) });
    else {
      steps.push({ t: 'count', what: 'parallel', n: pairs });
      if (ask === 'quad' && pairs === 2) {
        steps.push({ t: 'count', what: 'right', n: rightAngles(fig.pts) });
        steps.push({ t: 'equal', n: equalSides(fig.pts), of: 4 });
      }
      if (ask !== 'countParallel') steps.push(name);
    }
  }
  return { strategy, steps, result: answer };
}

function paperFit(d: number): 'smaller' | 'fits' | 'bigger' | 'straight' {
  if (Math.abs(d - 180) < 0.5) return 'straight';
  if (Math.abs(d - 90) < 0.5) return 'fits';
  return d < 90 ? 'smaller' : 'bigger';
}

// ---------- the generators ----------

function shapeProblem(rng: Rng, skill: SkillId, p: ShapeParams): Problem {
  const count = isCountQuestion(p.ask);
  const code = rng.pick(p.names);
  const turn = turnFor(rng, p);
  const figure = placeFigure(buildFigure(rng, p, code), turn);
  const answer = count ? (classify(figure, p.ask) as number) : code;
  const options = count ? COUNT_OPTIONS[p.ask]! : p.names;
  const decoy = isTurned(turn) ? decoyFor(code) : undefined;
  const prompt: Extract<Problem['prompt'], { kind: 'shape' }> = {
    kind: 'shape',
    ask: p.ask,
    figure,
    options,
    ...(decoy !== undefined && options.includes(decoy) ? { decoy } : {}),
  };
  if (p.find)
    prompt.find = options.map((o) =>
      o === code ? figure : placeFigure(buildFigure(rng, p, o), turnFor(rng, p)),
    );
  return {
    key: `${p.find ? 'find:' : ''}${p.ask}:${count ? answer : geoName(code)}`,
    skill,
    prompt,
    answer,
    strategy: geoTrace(figure, p.ask, answer),
    countingGap: count ? answer : 1,
  };
}

function shapeConstraints(pr: Problem, p: ShapeParams): string[] {
  const q = pr.prompt;
  if (q.kind !== 'shape') return ['a shape prompt'];
  const out: string[] = [];
  const truth = classify(q.figure, q.ask);
  if (truth !== pr.answer) out.push(`figure is its answer (${truth} vs ${pr.answer})`);
  if (!q.options.includes(pr.answer)) out.push('answer among the options');
  if (!isCountQuestion(p.ask) && !p.names.includes(pr.answer)) out.push('a name of the level');
  if (p.find) {
    if (q.find?.length !== q.options.length) out.push('a figure per option');
    q.find?.forEach((f, i) => {
      if (classify(f, q.ask) !== q.options[i]) out.push(`option ${i} is its name`);
    });
  }
  if (pr.strategy.result !== pr.answer) out.push('trace ends at the answer');
  return out;
}

const shapeGenerator = (
  id: SkillId,
  strategy: StrategyTrace['strategy'],
  levels: ShapeParams[],
): Generator<ShapeParams> => ({
  id,
  strategies: [strategy],
  defaults: levels[0]!,
  levels,
  generate: (rng, p) => shapeProblem(rng, id, p),
  constraints: shapeConstraints,
});

const { straight, curve, polyline, mixed, line, ray, segment } = GEO;
const { parallel, secant, perpendicular, acute, right, obtuse, flat } = GEO;
const NAMES_6 = [3, 4, 5, 6].map(polygonBySides);
const NAMES_8 = [3, 4, 5, 6, 7, 8].map(polygonBySides);
const SIDES_TRI = [GEO.equilateral, GEO.isosceles, GEO.scalene];
const ANGLES_TRI = [GEO.rightTri, GEO.acuteTri, GEO.obtuseTri];

export const F1 = shapeGenerator('F1', 'look-line', [
  { ask: 'line', names: [straight, curve, polyline], turned: false },
  { ask: 'line', names: [straight, curve, polyline, mixed], turned: true },
  { ask: 'line', names: [line, ray, segment], turned: false },
  { ask: 'line', names: [line, ray, segment], turned: true, find: true },
]);

export const F2 = shapeGenerator('F2', 'lines-meet', [
  { ask: 'position', names: [parallel, secant], turned: false },
  { ask: 'position', names: [parallel, secant, perpendicular], turned: false },
  { ask: 'position', names: [parallel, secant, perpendicular], turned: true },
  { ask: 'position', names: [parallel, secant, perpendicular], turned: true, find: true },
]);

export const F3 = shapeGenerator('F3', 'paper-corner', [
  { ask: 'angle', names: [acute, right, obtuse], turned: false },
  { ask: 'angle', names: [acute, right, obtuse], turned: true },
  { ask: 'angle', names: [acute, right, obtuse, flat], turned: true },
  { ask: 'angle', names: [acute, right, obtuse, flat], turned: true, find: true },
]);

export const F4 = shapeGenerator('F4', 'count-sides', [
  { ask: 'polygon', names: [GEO.polygon, GEO.notPolygon], turned: false },
  { ask: 'sides', names: NAMES_6, turned: false },
  { ask: 'sides', names: NAMES_8, turned: true, irregular: true },
  { ask: 'sides', names: NAMES_8.slice(0, 4), turned: true, irregular: true, find: true },
  { ask: 'countVertices', names: NAMES_8, turned: true, irregular: true },
]);

export const F5 = shapeGenerator('F5', 'triangle-check', [
  { ask: 'triSides', names: SIDES_TRI, turned: false, marks: 'ticks' },
  { ask: 'triSides', names: SIDES_TRI, turned: true, marks: 'lengths' },
  { ask: 'triAngles', names: ANGLES_TRI, turned: false },
  { ask: 'triAngles', names: ANGLES_TRI, turned: true, find: true },
]);

export const F6 = shapeGenerator('F6', 'quad-check', [
  { ask: 'quadFamily', names: [GEO.parallelogram, GEO.trapezium, GEO.trapezoid], turned: false },
  { ask: 'quad', names: PARALLELOGRAMS, turned: false, marks: 'ticks' },
  { ask: 'quad', names: QUADS, turned: true },
  { ask: 'quad', names: QUADS.slice(0, 4), turned: true, find: true },
  { ask: 'countRight', names: QUADS, turned: true },
  { ask: 'countParallel', names: QUADS, turned: true },
]);
