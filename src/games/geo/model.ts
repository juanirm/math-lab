import type { TFunction } from 'i18next';
import {
  cornerAngles,
  geoName,
  isCountQuestion,
  parallelSides,
  rightCorners,
  sideTicks,
  type Figure,
  type Pt,
} from '../../core/geometry';
import { geoTrace } from '../../core/generators';
import type { Expression, Problem } from '../../core/types';
import type { GeoOverlay, PaperCorner } from '../../visuals/Shape';

export type { GeoOverlay, PaperCorner };

/**
 * What the Track F help draws on the figure at each step (pure, so it can be
 * tested). Steps add up: by the last one, everything the kid looked at is
 * still on the figure.
 */
export type ShapePrompt = Extract<Expression, { kind: 'shape' }>;

export const isShapePrompt = (p: Expression): p is ShapePrompt => p.kind === 'shape';

const unit = (p: Pt): Pt => {
  const l = Math.hypot(p[0], p[1]) || 1;
  return [p[0] / l, p[1] / l];
};
const sub = (p: Pt, q: Pt): Pt => [p[0] - q[0], p[1] - q[1]];
const dot = (p: Pt, q: Pt) => p[0] * q[0] + p[1] * q[1];

/** A paper corner along `towardA`, turned to the side `towardB` is on. */
function corner(at: Pt, towardA: Pt, towardB: Pt): PaperCorner {
  const u = unit(sub(towardA, at));
  const perp: Pt = [-u[1], u[0]];
  const side = dot(perp, sub(towardB, at));
  return { at, u, v: side >= 0 ? perp : [-perp[0], -perp[1]] };
}

/** Where two lines (each through two points) cross. */
export function crossing([a, b]: readonly [Pt, Pt], [c, d]: readonly [Pt, Pt]): Pt | null {
  const r = sub(b, a);
  const s = sub(d, c);
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
  return [a[0] + t * r[0], a[1] + t * r[1]];
}

/** Where the paper corner goes for a figure: its angle, where lines cross, its biggest corner. */
export function paperFor(fig: Figure): PaperCorner | undefined {
  if (fig.f === 'angle') return corner(fig.at, fig.a, fig.b);
  if (fig.f === 'lines') {
    const x = crossing(fig.lines[0], fig.lines[1]);
    if (!x) return undefined;
    const [, b] = fig.lines[0];
    const [c, d] = fig.lines[1];
    // Towards the end of the second line that is farther from the crossing.
    const far = Math.hypot(...sub(d, x)) > Math.hypot(...sub(c, x)) ? d : c;
    return corner(x, b, far);
  }
  const angles = cornerAngles(fig.pts);
  const i = angles.indexOf(Math.max(...angles));
  const n = fig.pts.length;
  return corner(fig.pts[i]!, fig.pts[(i + 1) % n]!, fig.pts[(i + n - 1) % n]!);
}

/** The help drawn on the figure after `beat` steps (0 = nothing yet). */
export function geoOverlay(
  problem: Pick<Problem, 'prompt' | 'strategy'>,
  beat: number,
): GeoOverlay {
  const p = problem.prompt;
  if (p.kind !== 'shape') return {};
  const fig = p.figure;
  const out: GeoOverlay = {};
  for (const step of problem.strategy.steps.slice(0, beat)) {
    switch (step.t) {
      case 'ends':
        out.ends = true;
        break;
      case 'stroke':
        out.pieces = true;
        break;
      case 'meet':
        out.extend = true;
        break;
      case 'paper': {
        const paper = paperFor(fig);
        if (paper) out.paper = paper;
        break;
      }
      case 'closed':
        out.gaps = true;
        break;
      case 'count':
        if (fig.f !== 'path') break;
        if (step.what === 'sides') out.sideNumbers = true;
        if (step.what === 'vertices') out.vertexNumbers = true;
        if (step.what === 'right') out.rights = rightCorners(fig.pts);
        if (step.what === 'parallel') out.parallel = parallelSides(fig.pts);
        break;
      case 'equal':
        if (fig.f === 'path') out.ticks = sideTicks(fig.pts);
        break;
      default:
        break;
    }
  }
  return out;
}

/**
 * "Find the rhombus": the help draws the same things on every choice (its
 * parallel sides, its right angles…), but never the name.
 */
export function findOverlay(p: ShapePrompt, option: number): GeoOverlay {
  const fig = p.find?.[p.options.indexOf(option)];
  if (!fig) return {};
  const strategy = geoTrace(fig, p.ask, option);
  return geoOverlay({ prompt: { ...p, figure: fig }, strategy }, geoHelpBeat({ strategy }));
}

export const geoBeats = (problem: Pick<Problem, 'strategy'>) => problem.strategy.steps.length;

/**
 * The step the help stops at when it is just a picture (problem cards, the
 * choices to find): everything but the last step, the name or the count,
 * which would be the answer.
 */
export const geoHelpBeat = (problem: Pick<Problem, 'strategy'>) =>
  Math.max(0, problem.strategy.steps.length - 1);

type T = TFunction<'games'>;

/** The question, as asked: "¿Qué ángulo es?", or "Toca el rombo". */
export function geoQuestion(p: ShapePrompt, answer: number, t: T): string {
  if (p.find) {
    const name = geoName(answer);
    return name ? t(`geo.find.${name}`) : '';
  }
  return t(`geo.q.${p.ask}`);
}

/** How a choice is written: a name, or a plain number for counts. */
export function choiceLabel(
  p: ShapePrompt,
  names: TFunction<'strategies'>,
  fmt: (n: number) => string,
) {
  return (n: number) => {
    if (isCountQuestion(p.ask)) return fmt(n);
    const name = geoName(n);
    return name ? names(`geo.${name}`) : fmt(n);
  };
}
