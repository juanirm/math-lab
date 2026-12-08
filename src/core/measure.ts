/**
 * Track G (Phase 10): measurement with everyday units. Every amount is a
 * whole number in the small unit (cm, g, ml), so answers stay integers; the
 * UI writes the unit next to it. A unit, when it is the answer, is a code:
 * its place in UNITS.
 */

export type Quantity = 'length' | 'mass' | 'capacity';

export const UNITS = ['cm', 'm', 'km', 'g', 'kg', 'ml', 'L'] as const;
export type Unit = (typeof UNITS)[number];

export const unitCode = (u: Unit): number => UNITS.indexOf(u);
export const unitOf = (code: number): Unit | undefined => UNITS[code];

/** The units of each quantity, smallest first (3º: cm, m, km; g, kg; ml, L). */
export const UNITS_OF: Record<Quantity, readonly Unit[]> = {
  length: ['cm', 'm', 'km'],
  mass: ['g', 'kg'],
  capacity: ['ml', 'L'],
};

/** The big and the small unit taught together, and how many small make one big. */
export const PAIR: Record<Quantity, { big: Unit; small: Unit; factor: number }> = {
  length: { big: 'm', small: 'cm', factor: 100 },
  mass: { big: 'kg', small: 'g', factor: 1000 },
  capacity: { big: 'L', small: 'ml', factor: 1000 },
};

export const QUANTITIES: readonly Quantity[] = ['length', 'mass', 'capacity'];

/**
 * Everyday things and how much they measure, roughly (G2). The names live in
 * the `games` namespace under measure.things.<id>. The value is what a kid
 * would see written; the unit is the one a 3º class would use for it.
 */
export interface Thing {
  id: string;
  emoji: string;
  quantity: Quantity;
  value: number;
  unit: Unit;
}

export const THINGS: readonly Thing[] = [
  { id: 'pencil', emoji: '✏️', quantity: 'length', value: 15, unit: 'cm' },
  { id: 'book', emoji: '📕', quantity: 'length', value: 25, unit: 'cm' },
  { id: 'spoon', emoji: '🥄', quantity: 'length', value: 12, unit: 'cm' },
  { id: 'shoe', emoji: '👟', quantity: 'length', value: 20, unit: 'cm' },
  { id: 'door', emoji: '🚪', quantity: 'length', value: 2, unit: 'm' },
  { id: 'bed', emoji: '🛏️', quantity: 'length', value: 2, unit: 'm' },
  { id: 'giraffe', emoji: '🦒', quantity: 'length', value: 5, unit: 'm' },
  { id: 'tree', emoji: '🌳', quantity: 'length', value: 8, unit: 'm' },
  { id: 'pool', emoji: '🏊', quantity: 'length', value: 25, unit: 'm' },
  { id: 'road', emoji: '🛣️', quantity: 'length', value: 12, unit: 'km' },
  { id: 'river', emoji: '🏞️', quantity: 'length', value: 100, unit: 'km' },
  { id: 'apple', emoji: '🍎', quantity: 'mass', value: 150, unit: 'g' },
  { id: 'egg', emoji: '🥚', quantity: 'mass', value: 60, unit: 'g' },
  { id: 'chocolate', emoji: '🍫', quantity: 'mass', value: 100, unit: 'g' },
  { id: 'banana', emoji: '🍌', quantity: 'mass', value: 120, unit: 'g' },
  { id: 'watermelon', emoji: '🍉', quantity: 'mass', value: 5, unit: 'kg' },
  { id: 'dog', emoji: '🐕', quantity: 'mass', value: 12, unit: 'kg' },
  { id: 'potatoes', emoji: '🥔', quantity: 'mass', value: 3, unit: 'kg' },
  { id: 'bike', emoji: '🚲', quantity: 'mass', value: 10, unit: 'kg' },
  { id: 'glass', emoji: '🥛', quantity: 'capacity', value: 250, unit: 'ml' },
  { id: 'juice', emoji: '🧃', quantity: 'capacity', value: 200, unit: 'ml' },
  { id: 'cup', emoji: '☕', quantity: 'capacity', value: 150, unit: 'ml' },
  { id: 'bucket', emoji: '🪣', quantity: 'capacity', value: 10, unit: 'L' },
  { id: 'bath', emoji: '🛁', quantity: 'capacity', value: 150, unit: 'L' },
  { id: 'tank', emoji: '🐠', quantity: 'capacity', value: 40, unit: 'L' },
];

export const thingOf = (id: string) => THINGS.find((t) => t.id === id);

/** Weights for the kitchen scale, in grams, biggest first (G3). */
export const WEIGHTS = [1000, 500, 200, 100, 50, 20, 10] as const;

/**
 * The friendly stops counting up from `have` to `target` (G5), like the
 * change: to the next ten, the next hundred, then the next big unit.
 * 650 ml → 700 → 1000.
 */
export function fillStops(have: number, target: number, quantity: Quantity): number[] {
  const stops = [have];
  const units = quantity === 'length' ? [10, 100] : [10, 100, 1000];
  units.forEach((u) => {
    const last = stops.at(-1)!;
    const next = Math.ceil(last / u) * u;
    if (next > last && next < target) stops.push(next);
  });
  stops.push(target);
  return stops;
}

/**
 * The answer read off the wrong end of a ruler: the number at the end of
 * the object, as if it started at 0 (G1).
 */
export const rulerEndSlip = (from: number, to: number) => (from > 0 ? to : null);

/**
 * A conversion with the wrong number of small units in a big one (2 kg as
 * 200 g), or the two parts written side by side (2 m 5 cm as 25 cm). G4.
 */
export function unitSlips(quantity: Quantity, big: number, small: number): number[] {
  const { factor } = PAIR[quantity];
  const out = [10, 100, 1000].filter((f) => f !== factor).map((f) => big * f + small);
  if (big > 0 && small > 0) out.push(Number(`${big}${small}`));
  return out.filter((x) => x !== big * factor + small);
}
