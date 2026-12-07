/**
 * Geometry for Track F (LEARNING §4): lines, angles, polygons, triangles and
 * quadrilaterals, as the 3º–4º curriculum names them. Answers stay numbers:
 * each name is a code (GEO), and a figure is plain data the UI draws in a
 * 100 × 70 box. The classifiers below are the truth the generators are
 * tested against: a figure is always what its answer says.
 */

export type Pt = readonly [number, number];

/** How a straight line ends: a point (it stops there) or an arrow (it goes on). */
export type End = 'dot' | 'arrow';

export type Figure =
  /**
   * A path through points. `bends[i]` makes the piece from point i to i + 1
   * curved. Polygons are closed paths; `ticks[i]` marks equal sides (1, 2…
   * small strokes on side i), `rights` the vertices with a right-angle mark,
   * `lengths[i]` the side's length in cm, written by it.
   */
  | {
      f: 'path';
      pts: Pt[];
      closed: boolean;
      bends?: boolean[];
      ends?: [End, End];
      ticks?: number[];
      rights?: number[];
      lengths?: number[];
    }
  /** Two straight lines that go on both ways (positions of lines). */
  | { f: 'lines'; lines: [[Pt, Pt], [Pt, Pt]] }
  /** An angle: two arms from a vertex. */
  | { f: 'angle'; at: Pt; a: Pt; b: Pt };

/** Every name the kid chooses from, as a code. */
export const GEO = {
  // Kinds of line
  straight: 1,
  curve: 2,
  polyline: 3,
  mixed: 4,
  line: 5,
  ray: 6,
  segment: 7,
  // Two lines
  parallel: 11,
  secant: 12,
  perpendicular: 13,
  // Angles
  acute: 21,
  right: 22,
  obtuse: 23,
  flat: 24,
  // Polygon or not, and by sides
  polygon: 30,
  notPolygon: 31,
  triangle: 33,
  quadrilateral: 34,
  pentagon: 35,
  hexagon: 36,
  heptagon: 37,
  octagon: 38,
  // Triangles
  equilateral: 41,
  isosceles: 42,
  scalene: 43,
  rightTri: 44,
  acuteTri: 45,
  obtuseTri: 46,
  // Quadrilaterals
  square: 51,
  rectangle: 52,
  rhombus: 53,
  rhomboid: 54,
  trapezium: 55,
  trapezoid: 56,
  parallelogram: 57,
} as const;

export type GeoName = keyof typeof GEO;
export type GeoCode = (typeof GEO)[GeoName];
const BY_CODE = new Map<number, GeoName>(
  (Object.entries(GEO) as [GeoName, number][]).map(([k, v]) => [v, k]),
);
/** The name of a code (for i18n keys and problem keys). */
export const geoName = (code: number): GeoName | undefined => BY_CODE.get(code);
export const isGeoCode = (n: number) => BY_CODE.has(n);

/** The polygon name for n sides (3 to 8). */
export const polygonBySides = (n: number) => GEO.triangle - 3 + n;

// ---------- measuring ----------

const TOL = 1e-6;
const dist = (p: Pt, q: Pt) => Math.hypot(q[0] - p[0], q[1] - p[1]);
/** Direction of p → q in degrees, 0–360. */
const heading = (p: Pt, q: Pt) =>
  ((Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI + 360) % 360;

/** The angle at `at` between the arms to `a` and `b`, 0–180 degrees. */
export function angleAt(at: Pt, a: Pt, b: Pt): number {
  const d = Math.abs(heading(at, a) - heading(at, b)) % 360;
  return d > 180 ? 360 - d : d;
}

/** Sides of a closed polygon, side i from point i to point i + 1. */
export const sides = (pts: readonly Pt[]) => pts.map((p, i) => dist(p, pts[(i + 1) % pts.length]!));

/** Inside angles of a convex polygon, at each point. */
export const cornerAngles = (pts: readonly Pt[]) =>
  pts.map((p, i) =>
    angleAt(p, pts[(i + pts.length - 1) % pts.length]!, pts[(i + 1) % pts.length]!),
  );

/** Two directions are parallel when they differ by 0 or 180 degrees. */
const parallelDirs = (h1: number, h2: number, tol = 0.5) => {
  const d = Math.abs(h1 - h2) % 180;
  return d < tol || 180 - d < tol;
};

/** How many pairs of opposite sides of a quadrilateral are parallel (0, 1 or 2). */
export function parallelPairs(pts: readonly Pt[]): number {
  const h = pts.map((p, i) => heading(p, pts[(i + 1) % 4]!));
  return Number(parallelDirs(h[0]!, h[2]!)) + Number(parallelDirs(h[1]!, h[3]!));
}

export const rightAngles = (pts: readonly Pt[]) =>
  cornerAngles(pts).filter((a) => Math.abs(a - 90) < 0.5).length;

/** The size of the biggest group of equal sides (3, 2 or 1 for a triangle). */
export function equalSides(pts: readonly Pt[]): number {
  const s = sides(pts);
  return Math.max(...s.map((x) => s.filter((y) => Math.abs(x - y) < 1e-3 * Math.max(x, y)).length));
}

/**
 * Tick groups for equal sides, as books draw them: 1, 2… small strokes on
 * each side, 0 for a side equal to no other (all different: 1, 2, 3).
 */
export function sideTicks(pts: readonly Pt[]): number[] {
  const s = sides(pts);
  const groups: number[] = [];
  const ticks = s.map((x) => {
    let g = groups.findIndex((y) => Math.abs(x - y) < 1e-3 * Math.max(x, y));
    if (g === -1) g = groups.push(x) - 1;
    return g + 1;
  });
  const counts = ticks.map((g) => ticks.filter((h) => h === g).length);
  return counts.every((c) => c === 1) ? ticks : ticks.map((g, i) => (counts[i]! > 1 ? g : 0));
}

/** The corners that are right angles. */
export const rightCorners = (pts: readonly Pt[]) =>
  cornerAngles(pts)
    .map((a, i) => (Math.abs(a - 90) < 0.5 ? i : -1))
    .filter((i) => i >= 0);

/** For a quadrilateral: 1 or 2 for sides in a parallel pair, 0 for the rest. */
export function parallelSides(pts: readonly Pt[]): number[] {
  const h = pts.map((p, i) => heading(p, pts[(i + 1) % 4]!));
  const a = parallelDirs(h[0]!, h[2]!);
  const b = parallelDirs(h[1]!, h[3]!);
  const first = a ? 1 : 0;
  const second = b ? (a ? 2 : 1) : 0;
  return [first, second, first, second];
}

// ---------- classifying ----------

export function classifyAngle(deg: number): GeoCode {
  if (Math.abs(deg - 180) < 0.5) return GEO.flat;
  if (Math.abs(deg - 90) < 0.5) return GEO.right;
  return deg < 90 ? GEO.acute : GEO.obtuse;
}

export function classifyLines(lines: readonly (readonly [Pt, Pt])[]): GeoCode {
  const [l1, l2] = lines as [[Pt, Pt], [Pt, Pt]];
  const h1 = heading(...l1);
  const h2 = heading(...l2);
  if (parallelDirs(h1, h2)) return GEO.parallel;
  return parallelDirs(h1 + 90, h2) ? GEO.perpendicular : GEO.secant;
}

export function classifyTriangleBySides(pts: readonly Pt[]): GeoCode {
  const e = equalSides(pts);
  return e === 3 ? GEO.equilateral : e === 2 ? GEO.isosceles : GEO.scalene;
}

export function classifyTriangleByAngles(pts: readonly Pt[]): GeoCode {
  const big = Math.max(...cornerAngles(pts));
  return Math.abs(big - 90) < 0.5 ? GEO.rightTri : big < 90 ? GEO.acuteTri : GEO.obtuseTri;
}

/** The most exact name of a quadrilateral (a square is not called a rectangle here). */
export function classifyQuad(pts: readonly Pt[]): GeoCode {
  const pairs = parallelPairs(pts);
  if (pairs === 0) return GEO.trapezoid;
  if (pairs === 1) return GEO.trapezium;
  const square = rightAngles(pts) === 4;
  const equal = equalSides(pts) === 4;
  return square && equal ? GEO.square : square ? GEO.rectangle : equal ? GEO.rhombus : GEO.rhomboid;
}

/** Parallelogram, trapezium or trapezoid: the first sorting of quadrilaterals. */
export const classifyQuadFamily = (pts: readonly Pt[]): GeoCode =>
  [GEO.trapezoid, GEO.trapezium, GEO.parallelogram][parallelPairs(pts)]!;

/** The kind of a path that isn't a polygon question: line kinds and polygon or not. */
export function classifyPath(fig: Extract<Figure, { f: 'path' }>): GeoCode {
  const bends = fig.bends ?? [];
  const pieces = fig.closed ? fig.pts.length : fig.pts.length - 1;
  const curved = bends.slice(0, pieces).filter(Boolean).length;
  if (fig.closed) return curved === 0 ? GEO.polygon : GEO.notPolygon;
  if (fig.ends) {
    const arrows = fig.ends.filter((e) => e === 'arrow').length;
    return arrows === 2 ? GEO.line : arrows === 1 ? GEO.ray : GEO.segment;
  }
  if (curved === pieces) return GEO.curve;
  if (curved > 0) return GEO.mixed;
  return pieces === 1 ? GEO.straight : GEO.polyline;
}

/** The answer a figure gives for a question, so tests can check every problem. */
export function classify(fig: Figure, ask: GeoQuestion): GeoCode | number {
  if (fig.f === 'angle') return classifyAngle(angleAt(fig.at, fig.a, fig.b));
  if (fig.f === 'lines') return classifyLines(fig.lines);
  switch (ask) {
    case 'line':
      return classifyPath(fig);
    case 'polygon':
      return fig.closed && !(fig.bends ?? []).some(Boolean) ? GEO.polygon : GEO.notPolygon;
    case 'sides':
      return polygonBySides(fig.pts.length);
    case 'triSides':
      return classifyTriangleBySides(fig.pts);
    case 'triAngles':
      return classifyTriangleByAngles(fig.pts);
    case 'quad':
      return classifyQuad(fig.pts);
    case 'quadFamily':
      return classifyQuadFamily(fig.pts);
    case 'countSides':
    case 'countVertices':
      return fig.pts.length;
    case 'countRight':
      return rightAngles(fig.pts);
    case 'countParallel':
      return parallelPairs(fig.pts);
    default:
      return -1;
  }
}

/**
 * What the question is about: which names are in play, or what to count.
 * `angle` and `position` read their figure kind.
 */
export type GeoQuestion =
  | 'line'
  | 'position'
  | 'angle'
  | 'polygon'
  | 'sides'
  | 'triSides'
  | 'triAngles'
  | 'quad'
  | 'quadFamily'
  | 'countSides'
  | 'countVertices'
  | 'countRight'
  | 'countParallel';

export const isCountQuestion = (q: GeoQuestion) => q.startsWith('count');

// ---------- drawing into the box ----------

export const BOX = { w: 100, h: 70, pad: 9 } as const;

const figurePoints = (fig: Figure): Pt[] =>
  fig.f === 'path' ? fig.pts : fig.f === 'lines' ? fig.lines.flat() : [fig.at, fig.a, fig.b];

/**
 * Turns the figure by `deg` and scales it to fill the box, centred. Scaling
 * the same in both directions keeps every angle and every equal side.
 */
export function placeFigure(fig: Figure, deg = 0): Figure {
  const r = (deg * Math.PI) / 180;
  const turn = (p: Pt): Pt => [
    p[0] * Math.cos(r) - p[1] * Math.sin(r),
    // y grows downwards on screen: flip so shapes built "up" stand up.
    -(p[0] * Math.sin(r) + p[1] * Math.cos(r)),
  ];
  const turned = mapFigure(fig, turn);
  const pts = figurePoints(turned);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const room = { w: BOX.w - 2 * BOX.pad, h: BOX.h - 2 * BOX.pad };
  const k = Math.min(room.w / Math.max(x1 - x0, TOL), room.h / Math.max(y1 - y0, TOL));
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  return mapFigure(turned, (p) => [BOX.w / 2 + (p[0] - cx) * k, BOX.h / 2 + (p[1] - cy) * k]);
}

function mapFigure(fig: Figure, m: (p: Pt) => Pt): Figure {
  if (fig.f === 'path') return { ...fig, pts: fig.pts.map(m) };
  if (fig.f === 'lines')
    return {
      f: 'lines',
      lines: [
        [m(fig.lines[0][0]), m(fig.lines[0][1])],
        [m(fig.lines[1][0]), m(fig.lines[1][1])],
      ],
    };
  return { f: 'angle', at: m(fig.at), a: m(fig.a), b: m(fig.b) };
}

/** Is the figure turned off the usual upright position (not a multiple of 90°)? */
export const isTurned = (deg: number) => Math.abs(((deg % 90) + 90) % 90) > 1;
