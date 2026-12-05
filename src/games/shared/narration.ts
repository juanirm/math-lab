import type { TFunction } from 'i18next';
import type { StrategyStep, StrategyTrace } from '../../core/types';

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
  }
}

export function traceSentences(
  trace: StrategyTrace,
  t: TFunction<'strategies'>,
  fmt: (n: number) => string,
): string[] {
  return trace.steps.map((s) => stepSentence(s, t, fmt));
}
