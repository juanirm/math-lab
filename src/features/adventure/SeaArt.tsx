import type { CSSProperties } from 'react';

/**
 * Map art (backlog item 2): island-shaped islands and a few calm details in
 * the sea. Decoration only: nothing here moves fast or asks for attention.
 */

type Pt = [number, number];

/** A smooth closed shape through points around an ellipse, each pushed in or out. */
function blob(cx: number, cy: number, rx: number, ry: number, bumps: readonly number[]): string {
  const n = bumps.length;
  const pts: Pt[] = bumps.map((b, k) => {
    const a = (2 * Math.PI * k) / n;
    return [cx + Math.cos(a) * rx * b, cy + Math.sin(a) * ry * b];
  });
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(pts[0]![0])} ${f(pts[0]![1])}`;
  for (let k = 0; k < n; k++) {
    const p0 = pts[(k - 1 + n) % n]!;
    const p1 = pts[k]!;
    const p2 = pts[(k + 1) % n]!;
    const p3 = pts[(k + 2) % n]!;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d} Z`;
}

/** Coastlines: one per island, so no two look alike. */
const COASTS: readonly (readonly number[])[] = [
  [1, 0.92, 1.04, 0.86, 1, 1.06, 0.9, 1.02, 0.95, 1.05],
  [0.96, 1.06, 0.9, 1, 1.08, 0.88, 1.02, 0.94, 1.04, 0.9],
  [1.05, 0.9, 1, 1.07, 0.92, 0.98, 1.04, 0.88, 1, 0.96],
  [0.92, 1.04, 1.06, 0.9, 0.98, 1.05, 0.9, 1.06, 0.94, 1],
  [1.02, 0.96, 0.88, 1.04, 1.06, 0.92, 1, 0.9, 1.05, 0.98],
];
const HILLS: readonly (readonly number[])[] = [
  [1, 0.8, 1.1, 0.9, 1.05, 0.85, 1],
  [0.9, 1.1, 0.85, 1, 1.1, 0.9, 1],
  [1.1, 0.9, 1, 0.8, 1.05, 1, 0.9],
];

/** The land under an island's button: shallows, beach, a green hill and a few pebbles. */
export function IslandLand({ variant }: { variant: number }) {
  const coast = COASTS[variant % COASTS.length]!;
  const hill = HILLS[variant % HILLS.length]!;
  return (
    <svg
      className="island__land"
      viewBox="0 0 200 180"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="island__shallows" d={blob(100, 92, 98, 86, coast)} />
      <path className="island__sand" d={blob(100, 94, 84, 74, coast)} />
      <path className="island__wet" d={blob(100, 94, 84, 74, coast)} />
      <path className="island__hill" d={blob(100, 66, 54, 40, hill)} />
      <g className="island__pebbles">
        <circle cx={variant % 2 ? 40 : 158} cy="128" r="4" />
        <circle cx={variant % 2 ? 50 : 150} cy="136" r="2.5" />
      </g>
    </svg>
  );
}

type At = (x: number, y: number) => CSSProperties;

/** Small things in the open water, placed away from the islands and the companion. */
export function SeaDecor({ at }: { at: At }) {
  return (
    <>
      <svg
        className="sea__decor sea__rock"
        style={at(6, 30)}
        viewBox="0 0 60 36"
        aria-hidden="true"
      >
        <path className="sea__foam" d="M2 28 q14 -6 28 0 t28 0" />
        <path className="sea__stone" d="M10 28 q4 -18 16 -20 q10 -2 14 8 q8 -2 10 12 z" />
      </svg>
      <svg
        className="sea__decor sea__rock"
        style={at(95, 94)}
        viewBox="0 0 60 36"
        aria-hidden="true"
      >
        <path className="sea__foam" d="M2 28 q14 -6 28 0 t28 0" />
        <path className="sea__stone" d="M14 28 q2 -12 12 -14 q12 0 18 14 z" />
      </svg>
      <svg
        className="sea__decor sea__boat"
        style={at(44, 16)}
        viewBox="0 0 60 56"
        aria-hidden="true"
      >
        <path className="sea__sail" d="M30 4 L30 38 L50 38 Z" />
        <path className="sea__sail sea__sail--small" d="M27 12 L27 38 L12 38 Z" />
        <path className="sea__hull" d="M8 40 L52 40 L44 50 L16 50 Z" />
        <path className="sea__foam" d="M4 52 q8 -4 16 0 t16 0 t16 0" />
      </svg>
      <svg
        className="sea__decor sea__gulls"
        style={at(22, 12)}
        viewBox="0 0 60 30"
        aria-hidden="true"
      >
        <path d="M4 14 q6 -8 12 0 q6 -8 12 0" />
        <path d="M34 22 q5 -6 10 0 q5 -6 10 0" />
      </svg>
      <svg
        className="sea__decor sea__fish"
        style={at(36, 88)}
        viewBox="0 0 60 30"
        aria-hidden="true"
      >
        <circle cx="12" cy="20" r="3" />
        <circle cx="20" cy="12" r="2" />
        <circle cx="26" cy="22" r="2.5" />
      </svg>
    </>
  );
}
