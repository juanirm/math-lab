import type { TFunction } from 'i18next';
import { fillStops, PAIR, thingOf, unitOf, UNITS_OF, type Unit } from '../../core/measure';
import type { Expression, Problem } from '../../core/types';
import type { UnitBlock } from '../../visuals/Measure';
import type { MeasureFormat } from '../shared/useFormat';

/**
 * What the Track G help shows at each step (pure, so it can be tested). Like
 * the clock games, the help moves one step per "Siguiente paso".
 */
export type MeasurePrompt = Extract<
  Expression,
  { kind: 'ruler' | 'unit' | 'jug' | 'weights' | 'convert' | 'fill' }
>;

const KINDS = new Set(['ruler', 'unit', 'jug', 'weights', 'convert', 'fill']);
export const isMeasurePrompt = (p: Expression): p is MeasurePrompt => KINDS.has(p.kind);

/** The unit the steps of the help are in: cm on the ruler, ml in the jug… */
export function stepUnit(p: MeasurePrompt): Unit {
  switch (p.kind) {
    case 'ruler':
      return 'cm';
    case 'jug':
      return 'ml';
    case 'weights':
      return 'g';
    case 'unit':
    case 'convert':
    case 'fill':
      return PAIR[p.quantity].small;
  }
}

/** The unit the answer is in (null when the answer is a unit). */
export function answerUnit(p: MeasurePrompt): Unit | null {
  if (p.kind === 'unit') return null;
  if (p.kind === 'convert' && p.to === 'big') return PAIR[p.quantity].big;
  return stepUnit(p);
}

/** How a choice is written: 7 cm, 1.500 g; for "which unit", 15 cm, 15 m, 15 km. */
export function choiceFormat(p: MeasurePrompt, m: MeasureFormat): (n: number) => string {
  if (p.kind === 'unit') return (code) => m.amount(p.value, unitOf(code) ?? 'cm');
  const unit = answerUnit(p)!;
  return (n) => m.amount(n, unit);
}

/** Something to weigh on the balance, picked from the weights so it stays put. */
const WEIGHED = ['🧀', '🍞', '🥔', '🎃', '🍍'] as const;
export const weighedThing = (items: readonly number[]) =>
  WEIGHED[(items.reduce((a, b) => a + b, 0) / 10) % WEIGHED.length]!;

/** The amount in a convert question: 2 m 35 cm, medio kilo, 300 cm. */
export function convertAmount(
  p: Extract<MeasurePrompt, { kind: 'convert' }>,
  t: TFunction<'games'>,
  m: MeasureFormat,
): string {
  if (p.part) return t(`measure.part.${p.quantity}.${p.part}`);
  if (p.to === 'big') return m.amount(p.small, PAIR[p.quantity].small);
  return m.mixed(p.quantity, p.big, p.small);
}

/** The question, as said and shown. */
export function measureQuestion(
  p: MeasurePrompt,
  t: TFunction<'games'>,
  ts: TFunction<'strategies'>,
  m: MeasureFormat,
): string {
  switch (p.kind) {
    case 'ruler':
      return t('taller.rulerQ');
    case 'unit':
      return t(`taller.unitQ.${p.quantity}`, { thing: ts(`thing.${p.thing as 'pencil'}`) });
    case 'jug':
      return t('cocina.jugQ');
    case 'weights':
      return t('cocina.weightsQ');
    case 'convert': {
      const to = p.to === 'big' ? PAIR[p.quantity].big : PAIR[p.quantity].small;
      return t('cocina.convertQ', {
        units: t(`measure.unitName.${to}`),
        amount: convertAmount(p, t, m),
      });
    }
    case 'fill': {
      const { big, small, factor } = PAIR[p.quantity];
      return t(`cocina.fillQ.${p.quantity}`, {
        have: m.amount(p.have, small),
        target: m.amount(p.target / factor, big),
      });
    }
  }
}

export type MeasureScene =
  | {
      kind: 'ruler';
      from: number;
      to: number;
      size: number;
      lit: { start: boolean; end: boolean };
      span: boolean;
    }
  /** The units of the quantity as cards, the first `shown` compared so far. */
  | { kind: 'unit'; thing: string; units: readonly Unit[]; shown: number; picked: boolean }
  | {
      kind: 'jug';
      ml: number;
      step: number;
      label: number;
      max: number;
      litLabel: number | null;
      counted: number[];
    }
  /** The weights biggest first, the first `lit` counted with their running totals. */
  | { kind: 'weights'; items: number[]; sorted: number[]; lit: number; totals: number[] }
  | { kind: 'convert'; prompt: Extract<MeasurePrompt, { kind: 'convert' }>; beat: number }
  /** What is missing on an open line, like the change: the first `shown` jumps. */
  | { kind: 'line'; stops: number[]; shown: number };

/** The help picture after `beat` steps (0 = before any). */
export function measureScene(
  problem: Pick<Problem, 'prompt' | 'strategy'>,
  beat: number,
): MeasureScene | null {
  const p = problem.prompt;
  const steps = problem.strategy.steps;
  switch (p.kind) {
    case 'ruler':
      return {
        kind: 'ruler',
        from: p.from,
        to: p.to,
        size: p.size,
        lit: { start: beat >= 1, end: beat >= 2 },
        span: beat >= 3,
      };
    case 'unit': {
      const units = UNITS_OF[p.quantity];
      return {
        kind: 'unit',
        thing: p.thing,
        units,
        shown: Math.min(beat, units.length),
        picked: beat > units.length,
      };
    }
    case 'jug': {
      const done = steps.slice(0, beat);
      const mark = done.find((s) => s.t === 'mark');
      const ticks = done.find((s) => s.t === 'ticks');
      return {
        kind: 'jug',
        ml: p.ml,
        step: p.step,
        label: p.label,
        max: p.max,
        litLabel: mark?.t === 'mark' ? mark.at : null,
        counted: ticks?.t === 'ticks' ? ticks.terms : [],
      };
    }
    case 'weights': {
      const sorted = [...p.items].sort((x, y) => y - x);
      const totals = steps.map((s) => (s.t === 'take' ? s.total : 0));
      return {
        kind: 'weights',
        items: p.items,
        sorted,
        lit: Math.min(beat, sorted.length),
        totals,
      };
    }
    case 'convert':
      return { kind: 'convert', prompt: p, beat };
    case 'fill': {
      const stops = fillStops(p.have, p.target, p.quantity);
      return { kind: 'line', stops, shown: Math.min(beat, stops.length - 1) };
    }
    default:
      return null;
  }
}

/** How many steps the help has. */
export const measureBeats = (problem: Pick<Problem, 'strategy'>) => problem.strategy.steps.length;

/**
 * The help step the problem card shows at once (no "Siguiente paso" there):
 * everything but the step that says the answer.
 */
export const measureHelpBeat = (problem: Pick<Problem, 'strategy'>) =>
  Math.max(0, problem.strategy.steps.length - 1);

/** The thing a unit question is about. */
export const unitThing = (id: string) => thingOf(id);

/** Something everyone knows, one per unit (G2). */
export const UNIT_ICON: Record<Unit, string> = {
  cm: '☝️',
  m: '🚶',
  km: '🥾',
  g: '📎',
  kg: '🍚',
  ml: '💧',
  L: '🥛',
};

/** A weight is labelled the way it is sold: 1 kg, 500 g. */
export const weightText = (g: number, m: MeasureFormat) =>
  g >= 1000 && g % 1000 === 0 ? m.amount(g / 1000, 'kg') : m.amount(g, 'g');

/** The blocks of a convert problem after `beat` steps. */
export function convertBlocks(
  p: Extract<MeasurePrompt, { kind: 'convert' }>,
  beat: number,
  m: MeasureFormat,
): UnitBlock[] {
  const { big, small, factor } = PAIR[p.quantity];
  const one = m.amount(1, big);
  if (p.part) {
    // A whole unit cut in halves, then quarters; the part asked is the first.
    const pieces = beat === 0 ? p.part : beat === 1 ? 2 : 4;
    const each = factor / pieces;
    const symbol = `${p.part === 2 ? '½' : '¼'} ${m.unit(big)}`;
    return Array.from({ length: pieces }, (_, i) => ({
      top: i === 0 && beat === 0 ? symbol : i === 0 && pieces === p.part ? symbol : '',
      ...(beat > 0 ? { bottom: m.amount(each, small) } : {}),
      size: 1 / pieces,
      lit: i === 0,
      ghost: i > 0,
    }));
  }
  if (p.to === 'big') {
    const n = p.small / factor;
    if (beat === 0) return [{ top: m.amount(p.small, small), size: n, lit: false }];
    return Array.from({ length: n }, () => ({
      top: one,
      bottom: m.amount(factor, small),
      size: 1,
      lit: true,
    }));
  }
  const blocks: UnitBlock[] = Array.from({ length: p.big }, () => ({
    top: one,
    ...(beat >= 1 ? { bottom: m.amount(factor, small) } : {}),
    size: 1,
    lit: beat >= 1,
  }));
  if (p.small > 0)
    blocks.push({
      top: m.amount(p.small, small),
      size: Math.max(0.4, p.small / factor),
      lit: beat >= 2,
    });
  return blocks;
}
