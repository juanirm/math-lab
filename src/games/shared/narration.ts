import type { TFunction } from 'i18next';
import type { Place, StrategyStep, StrategyTrace } from '../../core/types';

/**
 * Strategy explanations are templates over StrategyTrace steps (ARCHITECTURE
 * §7), so the replay a kid hears is always the arithmetic the engine checked.
 */
export function stepSentence(
  step: StrategyStep,
  t: TFunction<'strategies'>,
  fmt: (n: number) => string,
): string {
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
): string[] {
  return trace.steps.map((s) => stepSentence(s, t, fmt));
}
