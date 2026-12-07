import { useEffect, useRef, useState, type ReactNode } from 'react';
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
  /** Label for the last button; "Probar una parecida" by default. */
  continueLabel?: string;
  /** Heading; "¡Vamos a verlo!" with 👀 by default. */
  title?: string;
  icon?: string;
}

/**
 * "¡Vamos a verlo!" and "¿Cómo se hace?" (GAMIFICATION §3–4): the strategy,
 * one step at a time, spoken and shown. It only moves on when the kid taps
 * "Siguiente paso", so every kid goes at their own pace.
 */
export function Replay({
  steps,
  locale,
  onWatched,
  onContinue,
  continueLabel,
  title,
  icon = '👀',
}: Props) {
  const { t } = useTranslation('games');
  const [i, setI] = useState(0);
  const [run, setRun] = useState(0);
  const watched = useRef(false);
  const last = i >= steps.length - 1;

  // Each step is read aloud when it appears (and again on "Escuchar otra vez").
  useEffect(() => {
    const step = steps[i];
    if (step) void speak(step.sentence, locale);
  }, [i, run, steps, locale]);

  useEffect(() => {
    if (last && !watched.current) {
      watched.current = true;
      onWatched();
    }
    // onWatched only on the first time the end is reached
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last]);

  useEffect(() => () => cancelSpeech(), []);

  const step = steps[i]!;
  return (
    <div className="replay" role="dialog" aria-label={title ?? t('letsSee')}>
      <h2 className="replay__title">
        <span aria-hidden="true">{icon}</span> {title ?? t('letsSee')}
      </h2>
      <div className="replay__visual" key={i}>
        {step.visual}
      </div>
      <ol className="replay__lines" aria-live="polite">
        {steps.slice(0, i + 1).map((s, k) => (
          <li key={k} className={k === i ? 'is-now' : ''}>
            {s.sentence}
          </li>
        ))}
      </ol>
      <p className="replay__count muted">{t('stepOf', { n: i + 1, total: steps.length })}</p>
      <div className="replay__actions">
        <Button
          variant="ghost"
          icon="🔊"
          aria-label={t('hearAgain')}
          onClick={() => setRun((r) => r + 1)}
        />
        {!last ? (
          <Button variant="primary" size="lg" icon="→" onClick={() => setI(i + 1)}>
            {t('nextStep')}
          </Button>
        ) : (
          <>
            <Button
              icon="↺"
              onClick={() => {
                cancelSpeech();
                setI(0);
                setRun((r) => r + 1);
              }}
            >
              {t('watchAgain')}
            </Button>
            <Button variant="primary" size="lg" icon="→" onClick={onContinue}>
              {continueLabel ?? t('similar')}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
