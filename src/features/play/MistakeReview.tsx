import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Mistake } from '../../core/review';
import { createRng, seedFrom } from '../../core/rng';
import { geoLabel } from '../../games/shared/narration';
import { useFormat, useMoney } from '../../games/shared/useFormat';
import { Burst } from '../../juice/Hud';
import { Button } from '../../ui/Button';
import { Companion } from '../companion/Companion';
import { answerText } from '../homework/format';
import { PracticeShell } from '../practice/PracticeShell';
import { ProblemCard } from '../practice/ProblemCard';
import { RestScreen } from './time';
import { useRecorder } from './useRecorder';

/**
 * "Repasar fallos" (DECISIONS 2026-12-08-001): the problems that went wrong
 * in a round, one by one, with the help shown at once. Right or wrong, the
 * kid sees how it is done; there is nothing to lose.
 */
export function MistakeReview({
  mistakes,
  onDone,
  timed = true,
}: {
  mistakes: readonly Mistake[];
  /** Back to the summary (the review is over or skipped). */
  onDone(): void;
  /** Homework has no play-time limit (GAMIFICATION §6). */
  timed?: boolean;
}) {
  const { t, i18n } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const money = useMoney();
  const rec = useRecorder({ source: 'review' });
  const rng = useMemo(() => createRng(seedFrom(Math.random)), []);
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(0);
  const [flagged, setFlagged] = useState(false);
  const [end, setEnd] = useState<{ gems: number } | null>(null);
  const name = rec.hud.companion?.name ?? '';

  if (timed && rec.timeUp) return <RestScreen />;
  if (!rec.ready) return <div className="screen" />;

  if (end) {
    return (
      <div className="screen summary">
        <div className="summary__card card review__end">
          <Burst emoji="🔍" count={10} />
          <h1>{t('review.done')}</h1>
          <p>{t('review.doneText', { right, total: mistakes.length })}</p>
          <p className="summary__gems">💎 {t('roundGems', { gems: end.gems })}</p>
          {name && <Companion mood="cheer" name={name} size={120} />}
          <div className="row row--center">
            <Button variant="primary" size="lg" icon="✓" onClick={onDone}>
              {t('review.back')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const mistake = mistakes[index];
  if (!mistake) return null;
  const { problem, given } = mistake;
  const before =
    given === null ? null : answerText(problem, given, fmt, money, (code) => geoLabel(code, ts));

  return (
    <PracticeShell
      title={`🔍 ${t('review.title')}`}
      hud={rec.hud}
      current={index + 1}
      total={mistakes.length}
      flagged={flagged}
      onFlagHard={() => {
        setFlagged(true);
        rec.onFlagHard(problem.skill);
      }}
      onExit={onDone}
    >
      {before !== null && (
        <p className="review__before">
          <span aria-hidden="true">💭</span> {t('review.before', { answer: before })}
        </p>
      )}
      <ProblemCard
        key={index}
        problem={problem}
        rng={rng}
        // The help is the point of a review: the picture comes at once, even
        // when the kid is at the numbers-only level for this skill.
        support={
          rec.supportFor(problem.skill) === 'numbers' ? 'picture' : rec.supportFor(problem.skill)
        }
        helpDelayMs={0}
        answerMode={rec.answerMode}
        locale={i18n.language}
        game="review"
        flagged={flagged}
        onAttempt={rec.onAttempt}
        onReplayWatched={() => rec.onReplayWatched(problem.skill)}
        continueLabel={index + 1 < mistakes.length ? t('review.next') : t('review.finish')}
        onDone={(correct) => {
          const r = right + (correct ? 1 : 0);
          setRight(r);
          setFlagged(false);
          if (index + 1 < mistakes.length) setIndex(index + 1);
          else rec.endRound(mistakes.length, r, (s) => setEnd({ gems: s.gems }));
        }}
      />
      {rec.celebrations}
    </PracticeShell>
  );
}
