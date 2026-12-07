import { useTranslation } from 'react-i18next';
import { PAIR, thingOf } from '../../core/measure';
import type { Problem } from '../../core/types';
import type { MeasureFormat } from '../shared/useFormat';
import { MeasurePicture } from './MeasurePicture';
import { convertAmount, isMeasurePrompt } from './model';

interface Props {
  problem: Pick<Problem, 'prompt' | 'strategy'>;
  /** The help has its own copy of the ruler, jug or balance, drawn on step by step. */
  helpOn: boolean;
  label: string;
  m: MeasureFormat;
}

/** The problem itself: the ruler, the jug, the balance, the thing, or the amounts. */
export function MeasureStage({ problem, helpOn, label, m }: Props) {
  const { t } = useTranslation('games');
  const p = problem.prompt;
  if (!isMeasurePrompt(p)) return null;
  switch (p.kind) {
    case 'ruler':
    case 'jug':
    case 'weights':
      return helpOn ? null : <MeasurePicture problem={problem} beat={0} label={label} m={m} />;
    case 'unit':
      return (
        <p className="measure__thing" aria-hidden="true">
          {thingOf(p.thing)?.emoji}
        </p>
      );
    case 'convert': {
      const to = p.to === 'big' ? PAIR[p.quantity].big : PAIR[p.quantity].small;
      return (
        <p className="equation measure__equation" aria-hidden="true">
          <span>{convertAmount(p, t, m)}</span> = <span className="equation__slot">?</span>{' '}
          {m.unit(to)}
        </p>
      );
    }
    case 'fill': {
      const { big, factor, small } = PAIR[p.quantity];
      return (
        <p className="measure__fill" aria-hidden="true">
          <span className="measure__have">{m.amount(p.have, small)}</span>
          <span className="timegame__arrow">→</span>
          <span className="measure__target">{m.amount(p.target / factor, big)}</span>
        </p>
      );
    }
  }
}
