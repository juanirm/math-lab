import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { speak, cancelSpeech } from '../../juice/speech';
import { Button } from '../../ui/Button';

export interface ReplayStep {
  sentence: string;
  visual: ReactNode;
}

interface Props {
  steps: ReplayStep[];
  locale: string;
  /** Called once, the first time the replay reaches its end (gems for watching). */
  onWatched(): void;
  onContinue(): void;
}

/**
 * "¡Vamos a verlo!" (GAMIFICATION §3): after a mistake the strategy plays step
 * by step, spoken and shown, then the kid tries a similar problem.
 */
export function Replay({ steps, locale, onWatched, onContinue }: Props) {
  const { t } = useTranslation('games');
  const [i, setI] = useState(0);
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const step = steps[i];
    if (!step) return;
    void Promise.all([
      speak(step.sentence, locale),
      new Promise((r) => window.setTimeout(r, 1800)),
    ]).then(() => {
      if (cancelled) return;
      if (i < steps.length - 1) setI(i + 1);
      else setDone(true);
    });
    return () => {
      cancelled = true;
    };
  }, [i, run, steps, locale]);

  useEffect(() => {
    if (done) onWatched();
    // onWatched only on the first completion
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  useEffect(() => () => cancelSpeech(), []);

  const step = steps[i]!;
  return (
    <div className="replay" role="dialog" aria-label={t('letsSee')}>
      <h2 className="replay__title">
        <span aria-hidden="true">👀</span> {t('letsSee')}
      </h2>
      <div className="replay__visual" key={i}>
        {step.visual}
      </div>
      <ol className="replay__lines">
        {steps.slice(0, i + 1).map((s, k) => (
          <li key={k} className={k === i ? 'is-now' : ''}>
            {s.sentence}
          </li>
        ))}
      </ol>
      <div className="replay__actions">
        {done && (
          <>
            <Button
              icon="↺"
              onClick={() => {
                setDone(false);
                setI(0);
                setRun((r) => r + 1);
              }}
            >
              {t('watchAgain')}
            </Button>
            <Button variant="primary" size="lg" icon="→" onClick={onContinue}>
              {t('similar')}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
