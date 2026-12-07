import type { TFunction } from 'i18next';
import { saidHour } from '../../core/clock';
import { geoName } from '../../core/geometry';
import { PAIR, thingOf, type Unit } from '../../core/measure';
import type { Place, StrategyStep, StrategyTrace } from '../../core/types';
import { measureFormatter, plainClock, type ClockFormat, type MeasureFormat } from './useFormat';

/** Measuring problems (Track G): the unit their steps are in, and how to write amounts. */
export interface MeasureSay {
  m: MeasureFormat;
  unit: Unit;
}

/**
 * Strategy explanations are templates over StrategyTrace steps (ARCHITECTURE
 * §7), so the replay a kid hears is always the arithmetic the engine checked.
 */
export function stepSentence(
  step: StrategyStep,
  t: TFunction<'strategies'>,
  fmt: (n: number) => string,
  /** Time problems (Track E): their jumps and totals are times and minutes. */
  clock?: ClockFormat,
  /** Measuring problems (Track G): their numbers are amounts with a unit. */
  measure?: MeasureSay,
): string {
  if (clock) {
    const said = timeSentence(step, t, clock);
    if (said !== null) return said;
  }
  if (measure) {
    const said = measureSentence(step, t, measure);
    if (said !== null) return said;
    fmt = (n) => measure.m.amount(n, measure.unit);
  }
  switch (step.t) {
    case 'group':
      return step.parts.length === 2
        ? t('group', { a: fmt(step.parts[0]!), b: fmt(step.parts[1]!), result: fmt(step.result) })
        : t('groupOne', { result: fmt(step.result) });
    case 'split':
      return t('split', { whole: fmt(step.whole), x: fmt(step.parts[0]), y: fmt(step.parts[1]) });
    case 'gap':
      return step.to > step.from
        ? t('gapUp', {
            count: step.gap,
            from: fmt(step.from),
            to: fmt(step.to),
            gap: fmt(step.gap),
          })
        : t('gapDown', { from: fmt(step.from), to: fmt(step.to), gap: fmt(step.gap) });
    case 'swap':
      return t('swap', { a: fmt(step.a), b: fmt(step.b) });
    case 'add':
      return t('add', { a: fmt(step.a), b: fmt(step.b), result: fmt(step.result) });
    case 'sub':
      return t('sub', { a: fmt(step.a), b: fmt(step.b), result: fmt(step.result) });
    case 'double':
      return t('double', { n: fmt(step.n), result: fmt(step.result) });
    case 'half':
      return t('half', { n: fmt(step.n), result: fmt(step.result) });
    case 'place':
      return t('place', { n: fmt(step.n), parts: placeParts(step.digits, t) });
    case 'digit':
      return t('digit', {
        n: fmt(step.n),
        place: t(`placeName.${step.place}`),
        digit: fmt(step.digit),
      });
    case 'trade':
      return t('trade', {
        from: t(`placeName.${step.place}`),
        to: t(`placeOne.${(step.place + 1) as Place}`),
      });
    case 'between':
      return t('between', { n: fmt(step.n), lo: fmt(step.lo), hi: fmt(step.hi) });
    case 'adjust':
      return t(step.op === '-' ? 'adjustMinus' : 'adjustPlus', {
        a: fmt(step.a),
        b: fmt(step.b),
        result: fmt(step.result),
      });
    case 'borrow':
      return t('borrow', {
        fromOne: t(`placeOne.${(step.place + 1) as Place}`),
        to: t(`placeName.${step.place}`),
        nextTop: fmt(step.nextTop),
        nextNew: fmt(step.nextTop - 1),
        top: fmt(step.top),
        newTop: fmt(step.top + 10),
      });
    case 'col':
      return colSentence(step, t, fmt);
    case 'skip':
      return t('skip', { step: fmt(step.step), terms: step.terms.map(fmt).join(', ') });
    case 'mul':
      return t('mul', { a: fmt(step.a), b: fmt(step.b), result: fmt(step.result) });
    case 'div':
      return t('div', { a: fmt(step.a), b: fmt(step.b), result: fmt(step.result) });
    // Money steps are in cents: the caller passes a money formatter as `fmt`.
    case 'take':
      return t('take', { value: fmt(step.value), total: fmt(step.total) });
    case 'total':
      return t('total', { parts: step.parts.map(fmt).join(' + '), result: fmt(step.result) });
    case 'hour':
      return step.exact
        ? t('hourAt', { hour: fmt(step.hour) })
        : t('hourPast', { count: step.hour, hour: fmt(step.hour) });
    case 'minutes':
      if (step.minute === 0) return t('minutesTop');
      if (step.minute % 15 === 0)
        return t(`minutesQuarter.${step.minute as 15 | 30 | 45}`, { at: fmt(step.at) });
      return t('minutesFives', {
        at: fmt(step.at),
        terms: Array.from({ length: step.at }, (_, i) => fmt(5 * (i + 1))).join(', '),
      });
    case 'clock': {
      const c = clock ?? plainClock;
      const time = step.result;
      return t('clockIs', { count: saidHour(time), time: c.words(time), digital: c.digital(time) });
    }
    case 'ends':
      return t(`geoEnds.${step.ends}`);
    case 'stroke':
      return t(
        step.curved === 0
          ? step.pieces === 1
            ? 'geoStroke.straight'
            : 'geoStroke.broken'
          : step.curved === step.pieces
            ? 'geoStroke.curved'
            : 'geoStroke.mixed',
      );
    case 'meet':
      return t(step.meet ? 'geoMeet.yes' : 'geoMeet.no');
    case 'paper':
      return t(`geoPaper.${step.fit}`);
    case 'closed':
      return t(
        !step.closed ? 'geoClosed.open' : step.straight ? 'geoClosed.yes' : 'geoClosed.curved',
      );
    case 'count':
      return t(`geoCount.${step.what}`, { n: fmt(step.n) });
    case 'equal':
      return t(
        step.n === step.of
          ? 'geoEqual.all'
          : step.n === 1
            ? 'geoEqual.none'
            : step.of === 3
              ? 'geoEqual.two'
              : 'geoEqual.notAll',
      );
    case 'name': {
      const name = geoName(step.code);
      return name ? t(`geoIsName.${name}`) : '';
    }
    // Measuring steps said without their problem: amounts in cm.
    case 'mark':
    case 'ticks':
    case 'span':
    case 'unitRef':
    case 'unitPick':
    case 'per':
      return measureSentence(step, t, { m: measureFormatter(fmt), unit: 'cm' }) ?? '';
  }
}

/** The name of a GEO code ("un rombo" is written without the article). */
export function geoLabel(code: number, t: TFunction<'strategies'>): string {
  const name = geoName(code);
  return name ? t(`geo.${name}`) : String(code);
}

/** Jumps, totals and sums of a time problem: times and minutes, not numbers. */
function timeSentence(
  step: StrategyStep,
  t: TFunction<'strategies'>,
  c: ClockFormat,
): string | null {
  switch (step.t) {
    case 'gap':
      return t('timeGap', {
        from: c.digital(step.from),
        to: c.digital(step.to),
        gap: c.duration(step.gap),
      });
    case 'total':
      return t('timeTotal', {
        parts: step.parts.map(c.duration).join(' + '),
        result: c.duration(step.result),
      });
    case 'add':
      return t('timeLater', {
        start: c.digital(step.a),
        gap: c.duration(step.b),
        result: c.digital(step.result),
      });
    default:
      return null;
  }
}

const capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

/** The steps of a measuring problem that need more than a number with its unit. */
function measureSentence(
  step: StrategyStep,
  t: TFunction<'strategies'>,
  { m, unit }: MeasureSay,
): string | null {
  const a = (n: number, u: Unit = unit) => m.amount(n, u);
  switch (step.t) {
    case 'mark':
      return step.end === 'label'
        ? t('measureMark.label', { at: a(step.at) })
        : t(`measureMark.${step.end}`, { at: m.num(step.at) });
    case 'ticks':
      return t('measureTicks', {
        step: a(step.step),
        terms: step.terms.map((x) => a(x)).join(', '),
      });
    case 'span':
      return t('measureSpan', {
        from: m.num(step.from),
        to: m.num(step.to),
        length: a(step.length),
      });
    case 'unitRef':
      return t(`measureRef.${step.unit}`, { one: a(1, step.unit) });
    case 'unitPick': {
      const quantity = thingOf(step.thing)?.quantity ?? 'length';
      return capital(
        t(`measurePick.${quantity}`, {
          thing: t(`thing.${step.thing as 'pencil'}`),
          amount: a(step.value, step.unit),
        }),
      );
    }
    case 'per': {
      const pair = Object.values(PAIR).find((p) => p.big === step.unit)!;
      const v = {
        one: a(1, step.unit),
        factor: a(pair.factor, pair.small),
        n: step.toBig ? a(step.small, pair.small) : a(step.big, step.unit),
        result: step.toBig ? a(step.big, step.unit) : a(step.small, pair.small),
      };
      if (step.big === 1) return t(step.toBig ? 'measurePerOneBack' : 'measurePerOne', v);
      return t(step.toBig ? 'measurePerBack' : 'measurePer', v);
    }
    case 'gap':
      return t('measureGap', { from: a(step.from), to: a(step.to), gap: a(step.gap) });
    default:
      return null;
  }
}

const PLACE_WORDS = ['units', 'tens', 'hundreds', 'thousands'] as const;

/** [3, 4, 0, 5] → "3 unidades de millar, 4 centenas, 0 decenas y 5 unidades". */
export function placeParts(digits: number[], t: TFunction<'strategies'>): string {
  const parts = digits.map((d, i) => t(PLACE_WORDS[digits.length - 1 - i]!, { count: d }));
  if (parts.length < 2) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} ${t('and')} ${parts.at(-1)}`;
}

function colSentence(
  s: Extract<StrategyStep, { t: 'col' }>,
  t: TFunction<'strategies'>,
  fmt: (n: number) => string,
): string {
  const place = t(`placeTitle.${s.place}`);
  const v = {
    place,
    top: fmt(s.top),
    bottom: fmt(s.bottom),
    extra: fmt(s.extra),
    value: fmt(s.value),
    digit: fmt(s.digit),
    carry: fmt(s.carry),
  };
  if (s.op === '+') {
    if (s.top === 0 && s.bottom === 0 && s.extra > 0 && s.carry === 0) return t('colCarryDown', v);
    const first = t(s.extra ? 'colAddExtra' : 'colAdd', v);
    return `${first} ${t(s.carry ? 'colWriteCarry' : 'colWrite', v)}`;
  }
  // Borrowing: the borrow step already changed the top digit.
  if (s.extra === 0 && s.carry === 0) return t('colSub', v);
  const need = s.bottom + s.extra;
  const w = { ...v, need: fmt(need), top10: fmt(s.top + 10) };
  const first = s.extra ? t('colEqualExtra', w) : t('colEqualStart', w);
  return `${first} ${t(s.carry ? 'colEqualTen' : 'colEqual', w)}`;
}

export function traceSentences(
  trace: StrategyTrace,
  t: TFunction<'strategies'>,
  fmt: (n: number) => string,
  clock?: ClockFormat,
  measure?: MeasureSay,
): string[] {
  return trace.steps.map((s) => stepSentence(s, t, fmt, clock, measure));
}
