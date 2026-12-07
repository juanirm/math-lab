import { getGenerator } from './generators';
import type { ShapeParams } from './generators/trackF';
import { GEO, polygonBySides } from './geometry';
import { createRng, deriveSeed } from './rng';
import type { Problem, SkillId } from './types';

/**
 * "¿Cómo va esto?": a short explanation the first time a kid meets a topic
 * (a skill), which they can open again from the game at any time
 * (DECISIONS 2026-12-07-036). The text is in i18n; this file decides when it
 * shows and which examples it uses.
 */

/**
 * Show it by itself only the first time: not seen yet, and no answers on the
 * skill (a kid who already plays it doesn't need the welcome again).
 */
export function shouldShowIntro(
  skill: SkillId,
  seen: readonly string[],
  played: readonly string[],
): boolean {
  return !seen.includes(skill) && !played.includes(skill);
}

/**
 * The worked example: always the same problem for a level, so "see it again"
 * shows what the kid saw the first time.
 */
export function introExample(skill: SkillId, params: unknown): Problem | undefined {
  const gen = getGenerator(skill);
  if (!gen) return undefined;
  return gen.generate(createRng(deriveSeed('intro', skill)), params);
}

type Gallery = Pick<ShapeParams, 'ask' | 'names' | 'marks'>[];

const { straight, curve, polyline, mixed, line, ray, segment } = GEO;
const GALLERY: Partial<Record<SkillId, Gallery>> = {
  F1: [
    { ask: 'line', names: [straight, curve, polyline, mixed] },
    { ask: 'line', names: [line, ray, segment] },
  ],
  F2: [{ ask: 'position', names: [GEO.parallel, GEO.secant, GEO.perpendicular] }],
  F3: [{ ask: 'angle', names: [GEO.acute, GEO.right, GEO.obtuse, GEO.flat] }],
  F4: [
    { ask: 'polygon', names: [GEO.polygon, GEO.notPolygon] },
    { ask: 'sides', names: [3, 4, 5, 6, 7, 8].map(polygonBySides) },
  ],
  F5: [
    { ask: 'triSides', names: [GEO.equilateral, GEO.isosceles, GEO.scalene], marks: 'ticks' },
    { ask: 'triAngles', names: [GEO.rightTri, GEO.acuteTri, GEO.obtuseTri] },
  ],
  F6: [
    {
      ask: 'quad',
      names: [GEO.square, GEO.rectangle, GEO.rhombus, GEO.rhomboid, GEO.trapezium, GEO.trapezoid],
      marks: 'ticks',
    },
  ],
};

/**
 * Geometry is a set of names, so its explanation is a gallery: one upright
 * figure per name, drawn and checked by the same generator as the game.
 */
export function introGallery(skill: SkillId): Problem[] {
  const groups = GALLERY[skill];
  const gen = getGenerator(skill);
  if (!groups || !gen) return [];
  const rng = createRng(deriveSeed('intro', skill));
  return groups.flatMap((g) =>
    g.names.map((code) =>
      gen.generate(rng, { ...g, names: [code], turned: false } satisfies ShapeParams),
    ),
  );
}
