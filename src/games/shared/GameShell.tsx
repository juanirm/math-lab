import { useContext, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { progressDots, type Dot } from '../../core/progressDots';
import { HudBar, HudCompanion } from './hud';
import { HudContext } from './hudContext';

interface Props {
  title: string;
  current: number;
  total: number;
  /** How each problem went (useRound); without it, done dots are plain green. */
  dots?: readonly Dot[] | undefined;
  /** Already pressed for this problem. */
  flagged: boolean;
  /** Undefined hides the button. */
  onFlagHard?: (() => void) | undefined;
  onExit(): void;
  children: ReactNode;
}

/** Top bar (exit, progress, "¡Me cuesta!") around a game. No timers anywhere. */
export function GameShell({
  title,
  current,
  total,
  dots,
  flagged,
  onFlagHard,
  onExit,
  children,
}: Props) {
  const { t } = useTranslation('games');
  const ti = useTranslation('intros').t;
  const onIntro = useContext(HudContext)?.onIntro;
  return (
    <div className="game">
      <header className="game__bar">
        <button type="button" className="game__exit" onClick={onExit} aria-label={t('exit')}>
          ✕
        </button>
        <div className="game__title">
          <span>{title}</span>
          <ol
            className={`game__dots ${total > 10 ? 'game__dots--many' : ''}`}
            aria-label={t('progress', { current, total })}
          >
            {(dots ?? progressDots(total, current)).map((d, i) => (
              <li key={i} className={`is-${d.state}${d.extra ? ' is-extra' : ''}`} />
            ))}
          </ol>
        </div>
        <HudBar />
        {onIntro && (
          <button
            type="button"
            className="game__intro"
            onClick={onIntro}
            aria-label={ti('button')}
            title={ti('button')}
          >
            <span aria-hidden="true">📖</span>
          </button>
        )}
        {onFlagHard && (
          <button
            type="button"
            className="game__hard"
            aria-pressed={flagged}
            onClick={onFlagHard}
            disabled={flagged}
          >
            <span aria-hidden="true">🙋</span> {t('hard')}
          </button>
        )}
      </header>
      <main className="game__main">{children}</main>
      <HudCompanion />
    </div>
  );
}
