import { BOX, type Figure, type Pt } from '../core/geometry';

/** The corner of a sheet of paper laid on an angle: at a point, along u, towards v. */
export interface PaperCorner {
  at: Pt;
  u: Pt;
  v: Pt;
}

export interface GeoOverlay {
  /** The ends of a straight line, made bigger. */
  ends?: boolean;
  /** Curved pieces in one colour, straight ones in another. */
  pieces?: boolean;
  /** Two lines drawn on, dashed, to show whether they meet. */
  extend?: boolean;
  paper?: PaperCorner;
  /** The missing side or the curved sides of a figure that isn't a polygon. */
  gaps?: boolean;
  /** Each side numbered (counting sides). */
  sideNumbers?: boolean;
  /** Each vertex numbered (counting vertices). */
  vertexNumbers?: boolean;
  /** Right-angle marks at these corners. */
  rights?: number[];
  /** Equal sides as tick groups. */
  ticks?: number[];
  /** Parallel sides coloured by pair (1, 2; 0 = none). */
  parallel?: number[];
}

interface ShapeProps {
  figure: Figure;
  /** What the help has drawn on it so far. */
  overlay?: GeoOverlay;
  label: string;
  /** A small picture inside a choice button. */
  small?: boolean;
}

const add = (p: Pt, q: Pt): Pt => [p[0] + q[0], p[1] + q[1]];
const sub = (p: Pt, q: Pt): Pt => [p[0] - q[0], p[1] - q[1]];
const mul = (p: Pt, k: number): Pt => [p[0] * k, p[1] * k];
const len = (p: Pt) => Math.hypot(p[0], p[1]);
const unit = (p: Pt): Pt => mul(p, 1 / (len(p) || 1));
const perp = (p: Pt): Pt => [-p[1], p[0]];
const xy = (p: Pt) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;
const mid = (p: Pt, q: Pt): Pt => mul(add(p, q), 0.5);

/** The middle of a set of points, to tell outside from inside. */
const centre = (pts: readonly Pt[]): Pt =>
  mul(
    pts.reduce((s, p) => add(s, p), [0, 0] as Pt),
    1 / pts.length,
  );

/**
 * A point beside the middle of side p → q, `d` away, on the outside. `wide`
 * adds room sideways for a word (a label beside a steep side needs more).
 */
function outside(p: Pt, q: Pt, c: Pt, d: number, wide = 0): Pt {
  const m = mid(p, q);
  let n = unit(perp(sub(q, p)));
  if ((m[0] - c[0]) * n[0] + (m[1] - c[1]) * n[1] < 0) n = mul(n, -1);
  return add(m, mul(n, d + Math.abs(n[0]) * wide));
}

/** One piece of a path: straight, or a gentle curve bulging by `bulge`. */
function piece(p: Pt, q: Pt, bulge: number): string {
  if (!bulge) return `L ${xy(q)}`;
  const c = add(mid(p, q), mul(unit(perp(sub(q, p))), bulge * len(sub(q, p))));
  return `Q ${xy(c)} ${xy(q)}`;
}

function Arrow({ at, dir, className }: { at: Pt; dir: Pt; className?: string }) {
  const u = unit(dir);
  const tip = add(at, mul(u, 3.2));
  const n = mul(perp(u), 2.1);
  return (
    <polygon
      className={`shape__arrow ${className ?? ''}`}
      points={[tip, add(at, n), sub(at, n)].map(xy).join(' ')}
    />
  );
}

/**
 * A geometry figure (Track F) in a 100 × 70 box: lines, angles and
 * polygons, with the marks books use (equal sides as ticks, right angles as a
 * small square, lengths in cm) and the help's drawings on top: the paper
 * corner, numbered sides, coloured parallel sides, lines drawn on.
 */
export function ShapeFigure({ figure: fig, overlay = {}, label, small = false }: ShapeProps) {
  const pad = small ? 2 : 0;
  return (
    <svg
      className={`model shape ${small ? 'shape--small' : ''}`}
      viewBox={`${-pad} ${-pad} ${BOX.w + 2 * pad} ${BOX.h + 2 * pad}`}
      role="img"
      aria-label={label}
    >
      {fig.f === 'path' && <PathFigure fig={fig} o={overlay} />}
      {fig.f === 'lines' && <LinesFigure fig={fig} o={overlay} />}
      {fig.f === 'angle' && <AngleFigure fig={fig} />}
      {overlay.paper && <Paper {...overlay.paper} />}
    </svg>
  );
}

function PathFigure({ fig, o }: { fig: Extract<Figure, { f: 'path' }>; o: GeoOverlay }) {
  const pts = fig.pts;
  const n = pts.length;
  const c = centre(pts);
  const count = fig.closed ? n : n - 1;
  const bends = fig.bends ?? [];
  // Closed figures bulge outwards; open lines wave one way, then the other.
  const bulgeOf = (i: number) => {
    if (!bends[i]) return 0;
    if (!fig.closed) return i % 2 ? 0.28 : -0.28;
    const p = pts[i]!;
    const q = pts[(i + 1) % n]!;
    const m = mid(p, q);
    const nrm = unit(perp(sub(q, p)));
    return (m[0] - c[0]) * nrm[0] + (m[1] - c[1]) * nrm[1] >= 0 ? 0.3 : -0.3;
  };
  const d =
    `M ${xy(pts[0]!)} ` +
    Array.from({ length: count }, (_, i) => piece(pts[i]!, pts[(i + 1) % n]!, bulgeOf(i))).join(
      ' ',
    ) +
    (fig.closed ? ' Z' : '');
  const side = (i: number, className: string) => (
    <path
      key={`${className}-${i}`}
      className={className}
      d={`M ${xy(pts[i]!)} ${piece(pts[i]!, pts[(i + 1) % n]!, bulgeOf(i))}`}
    />
  );
  const ticks = o.ticks ?? fig.ticks;
  const rights = o.rights ?? fig.rights ?? [];
  return (
    <g>
      <path className={`shape__line ${fig.closed ? 'is-closed' : ''}`} d={d} />
      {o.pieces &&
        Array.from({ length: count }, (_, i) =>
          side(i, bends[i] ? 'shape__hi shape__hi--curve' : 'shape__hi shape__hi--straight'),
        )}
      {o.gaps &&
        Array.from({ length: count }, (_, i) =>
          bends[i] ? side(i, 'shape__hi shape__hi--curve') : null,
        )}
      {o.gaps && !fig.closed && (
        <line
          className="shape__missing"
          x1={pts[n - 1]![0]}
          y1={pts[n - 1]![1]}
          x2={pts[0]![0]}
          y2={pts[0]![1]}
        />
      )}
      {o.parallel?.map((g, i) => (g ? side(i, `shape__hi shape__hi--pair${g}`) : null))}
      {ticks?.map((k, i) => (k ? <Ticks key={i} p={pts[i]!} q={pts[(i + 1) % n]!} k={k} /> : null))}
      {rights.map((i) => (
        <RightMark key={i} at={pts[i]!} a={pts[(i + 1) % n]!} b={pts[(i + n - 1) % n]!} />
      ))}
      {fig.lengths?.map((l, i) => {
        const at = outside(pts[i]!, pts[(i + 1) % n]!, c, 4, 6);
        return (
          <text key={i} className="shape__length" x={at[0]} y={at[1]} dy="0.35em">
            {l} cm
          </text>
        );
      })}
      {fig.ends?.map((e, i) => {
        const at = i === 0 ? pts[0]! : pts[n - 1]!;
        const away = i === 0 ? sub(pts[0]!, pts[1]!) : sub(pts[n - 1]!, pts[n - 2]!);
        const hi = o.ends ? 'is-hi' : '';
        return e === 'arrow' ? (
          <Arrow key={i} at={at} dir={away} className={hi} />
        ) : (
          <circle
            key={i}
            className={`shape__dot ${hi}`}
            cx={at[0]}
            cy={at[1]}
            r={o.ends ? 2.4 : 1.7}
          />
        );
      })}
      {o.sideNumbers &&
        Array.from({ length: count }, (_, i) => (
          <Badge key={i} at={outside(pts[i]!, pts[(i + 1) % n]!, c, 5)} n={i + 1} />
        ))}
      {o.vertexNumbers &&
        pts.map((p, i) => <Badge key={i} at={add(p, mul(unit(sub(p, c)), 5))} n={i + 1} />)}
    </g>
  );
}

function LinesFigure({ fig, o }: { fig: Extract<Figure, { f: 'lines' }>; o: GeoOverlay }) {
  return (
    <g>
      {fig.lines.map(([p, q], i) => {
        const u = unit(sub(q, p));
        return (
          <g key={i} className={`shape__pair shape__pair--${i}`}>
            {o.extend && (
              <line
                className="shape__extend"
                x1={p[0] - u[0] * 200}
                y1={p[1] - u[1] * 200}
                x2={q[0] + u[0] * 200}
                y2={q[1] + u[1] * 200}
              />
            )}
            <line className="shape__line" x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} />
            <Arrow at={q} dir={u} />
            <Arrow at={p} dir={mul(u, -1)} />
          </g>
        );
      })}
    </g>
  );
}

function AngleFigure({ fig }: { fig: Extract<Figure, { f: 'angle' }> }) {
  const ua = unit(sub(fig.a, fig.at));
  const ub = unit(sub(fig.b, fig.at));
  const r = 9;
  const s = add(fig.at, mul(ua, r));
  const e = add(fig.at, mul(ub, r));
  const cross = ua[0] * ub[1] - ua[1] * ub[0];
  return (
    <g>
      {/* A wedge from the vertex, so the shaded angle reaches the corner. */}
      <path
        className="shape__arc"
        d={`M ${xy(fig.at)} L ${xy(s)} A ${r} ${r} 0 0 ${cross >= 0 ? 1 : 0} ${xy(e)} Z`}
      />
      {[fig.a, fig.b].map((p, i) => (
        <line key={i} className="shape__line" x1={fig.at[0]} y1={fig.at[1]} x2={p[0]} y2={p[1]} />
      ))}
      <circle className="shape__dot" cx={fig.at[0]} cy={fig.at[1]} r={1.7} />
    </g>
  );
}

function Ticks({ p, q, k }: { p: Pt; q: Pt; k: number }) {
  const u = unit(sub(q, p));
  const n = mul(perp(u), 1.8);
  const m = mid(p, q);
  return (
    <g className="shape__ticks">
      {Array.from({ length: k }, (_, j) => {
        const at = add(m, mul(u, (j - (k - 1) / 2) * 1.5));
        const a = add(at, n);
        const b = sub(at, n);
        return <line key={j} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
      })}
    </g>
  );
}

function RightMark({ at, a, b }: { at: Pt; a: Pt; b: Pt }) {
  const s = 3.6;
  const u = mul(unit(sub(a, at)), s);
  const v = mul(unit(sub(b, at)), s);
  return (
    <g className="shape__right">
      {/* The little square is shaded right into the corner. */}
      <path
        className="shape__right-fill"
        d={`M ${xy(at)} L ${xy(add(at, u))} L ${xy(add(add(at, u), v))} L ${xy(add(at, v))} Z`}
      />
      <path d={`M ${xy(add(at, u))} L ${xy(add(add(at, u), v))} L ${xy(add(at, v))}`} />
    </g>
  );
}

function Badge({ at, n }: { at: Pt; n: number }) {
  return (
    <g className="shape__badge">
      <circle cx={at[0]} cy={at[1]} r={3.1} />
      <text x={at[0]} y={at[1]} dy="0.36em">
        {n}
      </text>
    </g>
  );
}

/** The corner of a sheet of paper laid on the angle. */
function Paper({ at, u, v }: { at: Pt; u: Pt; v: Pt }) {
  const s = 15;
  const pts = [at, add(at, mul(u, s)), add(add(at, mul(u, s)), mul(v, s)), add(at, mul(v, s))];
  return (
    <g className="shape__paper">
      <polygon points={pts.map(xy).join(' ')} />
      <path
        d={`M ${xy(add(at, mul(u, 3.6)))} L ${xy(add(add(at, mul(u, 3.6)), mul(v, 3.6)))} L ${xy(add(at, mul(v, 3.6)))}`}
      />
    </g>
  );
}
