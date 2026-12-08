import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { check } from '../../core/check';
import { GENERATORS, type B3Params } from '../../core/generators';
import { dropGems } from '../../core/rewards';
import type { Problem } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { Button } from '../../ui/Button';
import { DropLine } from '../../visuals';
import { Feedback } from '../shared/Feedback';
import { GameShell } from '../shared/GameShell';
import { Replay } from '../shared/Replay';
import { useFormat } from '../shared/useFormat';
import { useHelp } from '../shared/useHelp';
import { useRound, type Round } from '../shared/useRound';
import type { GameProps } from '../types';
import { traceReplay } from '../../features/practice/ProblemCard';

/** Ticks every ten, shown as help (no numbers: the kid still has to think). */
const TENS = [10, 20, 30, 40, 60, 70, 80, 90];

/**
 * ¿Dónde Cae? (DESIGN §4.3, B3): drop a number on an empty 0–100 line. The
 * closer the drop, the more gems. No timer; the kid can move the marker
 * before checking. Original design.
 */
export function DondeGame(props: GameProps) {
  const round = useRound(GENERATORS.B3, props.level.params as B3Params, props.rng, props.rounds);
  const { onRoundEnd } = props;
  useEffect(() => {
    if (round.done) onRoundEnd({ total: round.total, correctFirstTry: round.correctFirstTry() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.done]);
  if (round.done) return null;
  return <DondeProblem key={round.position} {...props} problem={round.problem} round={round} />;
}

function DondeProblem({
  problem,
  round,
  support,
  helpDelayMs,
  locale,
  onAttempt,
  onReplayWatched,
  onFlagHard,
  onDrop,
  onExit,
}: GameProps & { problem: Problem; round: Round }) {
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const help = useHelp(support, helpDelayMs);
  const [drop, setDrop] = useState<number | null>(null);
  const [phase, setPhase] = useState<'ask' | 'shown' | 'replay'>('ask');
  const [flagged, setFlagged] = useState(false);
  const shownAt = useRef(0);
  const p = problem.prompt;

  useEffect(() => {
    shownAt.current = performance.now();
    if (p.kind === 'locate') void speak(t('donde.spoken', { n: fmt(p.n) }), locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (p.kind !== 'locate') return null;
  const distance = drop === null ? 0 : Math.abs(drop - p.n);
  const gems = dropGems(distance);
  const verdict =
    distance === 0
      ? 'exact'
      : distance <= 2
        ? 'close'
        : check(problem, drop ?? -1).correct
          ? 'near'
          : 'far';

  const submit = () => {
    if (drop === null || phase !== 'ask') return;
    const r = check(problem, drop);
    onAttempt(
      {
        skill: problem.skill,
        problemKey: problem.key,
        game: 'donde',
        response: drop,
        correct: r.correct,
        latencyMs: Math.round(performance.now() - shownAt.current),
        ...help.usage(),
        hints: 0,
        flaggedHard: flagged,
        countingGap: problem.countingGap,
      },
      problem,
    );
    onDrop?.(problem.skill, Math.abs(drop - p.n));
    setPhase('shown');
    if (r.correct) {
      round.markFirstTry();
      play('correct');
      buzz();
      window.setTimeout(() => round.next(), PACE.nextAfterRight + 800);
    } else {
      play('pop');
      window.setTimeout(() => setPhase('replay'), PACE.toReplay + 1200);
    }
  };

  const shell = (children: ReactNode) => (
    <GameShell
      title={t('donde.title')}
      current={round.position}
      total={round.total}
      dots={round.dots}
      flagged={flagged}
      onFlagHard={() => {
        setFlagged(true);
        onFlagHard(problem.skill);
      }}
      onExit={onExit}
    >
      {children}
    </GameShell>
  );

  if (phase === 'replay') {
    return shell(
      <Replay
        steps={traceReplay(problem, ts, fmt)}
        locale={locale}
        onWatched={() => onReplayWatched(problem.skill)}
        onContinue={() => {
          round.insertSimilar(problem);
          round.next();
        }}
      />,
    );
  }

  const shown = phase === 'shown';
  return shell(
    <div className="donde">
      <h2 className="game__prompt donde__prompt">
        <span aria-hidden="true">📍</span> {t('donde.prompt', { n: fmt(p.n) })}
      </h2>
      <DropLine
        min={p.min}
        max={p.max}
        value={drop}
        target={shown ? p.n : null}
        landmarks={
          shown
            ? [50, Math.floor(p.n / 10) * 10, Math.floor(p.n / 10) * 10 + 10]
            : help.visible
              ? [50]
              : []
        }
        ticks={help.visible || shown ? TENS : []}
        {...(shown ? {} : { onDrop: setDrop })}
        label={t('donde.prompt', { n: fmt(p.n) })}
        format={fmt}
      />
      {help.visible && !shown && <p className="hint">{t('donde.half')}</p>}
      {shown ? (
        <p className={`donde__verdict donde__verdict--${verdict}`} aria-live="polite">
          {t(`donde.${verdict}`)}
          {gems > 0 && <span className="donde__gems"> 💎 {t('donde.gems', { gems })}</span>}
        </p>
      ) : (
        <>
          <p className="hint">{t('donde.hint')}</p>
          <div className="row row--center">
            {!help.visible && (
              <Button variant="ghost" icon="👀" onClick={help.reveal}>
                {t('peek')}
              </Button>
            )}
            <Button variant="primary" size="lg" icon="📍" disabled={drop === null} onClick={submit}>
              {t('ok')}
            </Button>
          </div>
        </>
      )}
      <Feedback praise={shown && verdict !== 'far' ? 0 : null} />
    </div>,
  );
}
