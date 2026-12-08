import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { check, choiceSets } from '../../core/check';
import { GENERATORS, type A1Params, type A2Params } from '../../core/generators';
import type { Generator, Problem } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { afterBoth, PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { Button } from '../../ui/Button';
import { AnswerInput } from '../shared/AnswerInput';
import { Feedback } from '../shared/Feedback';
import { GameShell } from '../shared/GameShell';
import { Quantity } from '../shared/Quantity';
import { Replay } from '../shared/Replay';
import { traceSentences } from '../shared/narration';
import { useAnswerEntry } from '../shared/useAnswerEntry';
import { useFormat } from '../shared/useFormat';
import { useRound, type Round } from '../shared/useRound';
import type { GameProps } from '../types';

type Phase = 'look' | 'ask' | 'right' | 'replay';

/** How long the quantity shows, by support level: shorter as the kid improves. */
const FLASH_MS = { objects: 3000, picture: 2000, numbers: 1100 } as const;

/**
 * Flash de Puntos (DESIGN §4.3, A1–A2): a quantity flashes for about a second,
 * then the kid says how many. Trains "seeing" structure instead of counting.
 * Original design.
 */
export function FlashGame(props: GameProps) {
  const gen = (props.level.skill === 'A1' ? GENERATORS.A1 : GENERATORS.A2) as Generator<
    A1Params | A2Params
  >;
  const round = useRound(gen, props.level.params as A1Params | A2Params, props.rng, props.rounds);
  const { onRoundEnd } = props;
  useEffect(() => {
    if (round.done) onRoundEnd({ total: round.total, correctFirstTry: round.correctFirstTry() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.done]);
  if (round.done) return null;
  return <FlashProblem key={round.position} {...props} problem={round.problem} round={round} />;
}

function FlashProblem({
  problem,
  round,
  rng,
  support,
  answerMode,
  locale,
  onAttempt,
  onReplayWatched,
  onFlagHard,
  onExit,
}: GameProps & { problem: Problem; round: Round }) {
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const [phase, setPhase] = useState<Phase>('look');
  const [looks, setLooks] = useState(1);
  const [flagged, setFlagged] = useState(false);
  const [praise, setPraise] = useState<number | null>(null);
  const shownAt = useRef(0);
  const firstTryOk = useRef(true);
  const pickRef = useRef<(v: number) => void>(() => undefined);
  const flashMs = FLASH_MS[support];

  const sets = useMemo(() => choiceSets(problem, rng.shuffle, [1, 10]), [problem, rng]);
  const choices = looks > 1 ? sets.few : sets.many;
  const entry = useAnswerEntry({
    onSubmit: (v) => pickRef.current(v),
    enabled: phase === 'look' || phase === 'ask',
    ...(answerMode === 'choices' ? { choices } : {}),
  });

  // Each look: show, then hide (unless the level keeps it on screen).
  useEffect(() => {
    if (phase !== 'look') return;
    const id = window.setTimeout(() => setPhase('ask'), flashMs);
    return () => window.clearTimeout(id);
  }, [looks, phase, flashMs]);

  useEffect(() => {
    shownAt.current = performance.now();
    void speak(t('flash.prompt'), locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (problem.prompt.kind !== 'count') return null;
  const { n, arrangement } = problem.prompt;

  const pick = (value: number) => {
    if (phase !== 'look' && phase !== 'ask') return;
    const result = check(problem, value);
    onAttempt(
      {
        skill: problem.skill,
        problemKey: problem.key,
        game: 'flash',
        response: value,
        correct: result.correct,
        ...(result.misconception ? { misconception: result.misconception } : {}),
        latencyMs: Math.round(performance.now() - shownAt.current),
        // Looking again is using the picture as help.
        support:
          looks > 1 || flashMs === null ? (support === 'numbers' ? 'picture' : support) : 'numbers',
        offered: support,
        peeked: looks > 1,
        hints: looks - 1,
        flaggedHard: flagged,
        countingGap: problem.countingGap,
      },
      problem,
    );
    if (result.correct) {
      if (firstTryOk.current) round.markFirstTry();
      setPhase('right');
      setPraise((p) => (p ?? -1) + 1);
      play('correct');
      buzz();
      void afterBoth(
        speak(traceSentences(problem.strategy, ts, fmt)[0]!, locale),
        PACE.nextAfterRight,
      ).then(() => {
        setPraise(null);
        round.next();
      });
    } else {
      firstTryOk.current = false;
      window.setTimeout(() => setPhase('replay'), PACE.toReplay);
    }
  };
  // eslint-disable-next-line react-hooks/refs -- latest pick for keyboard entry, read only in handlers
  pickRef.current = pick;

  const shell = (children: ReactNode) => (
    <GameShell
      title={t('flash.title')}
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
    const sentence = traceSentences(problem.strategy, ts, fmt)[0]!;
    return shell(
      <Replay
        steps={[
          { sentence, visual: <Quantity n={n} arrangement={arrangement} label={sentence} /> },
        ]}
        locale={locale}
        onWatched={() => onReplayWatched(problem.skill)}
        onContinue={() => {
          round.insertSimilar(problem);
          round.next();
        }}
      />,
    );
  }

  const visible = phase === 'look' || phase === 'right';
  return shell(
    <div className="flash">
      <h2 className="game__prompt">{t('flash.prompt')}</h2>
      <div className={`flash__stage ${visible ? 'is-visible' : ''}`}>
        {visible ? (
          <Quantity n={n} arrangement={arrangement} label={visible ? fmt(n) : '?'} />
        ) : (
          <Button
            icon="👀"
            onClick={() => {
              setLooks((l) => l + 1);
              setPhase('look');
            }}
          >
            {t('flash.again')}
          </Button>
        )}
      </div>
      <p className="equation" aria-live="polite">
        <span className={`equation__slot ${phase === 'right' ? 'is-filled' : ''}`}>
          {phase === 'right' ? fmt(n) : entry.buffer || '?'}
        </span>
      </p>
      <Feedback praise={praise} />
      <AnswerInput
        mode={answerMode}
        choices={choices}
        buffer={entry.buffer}
        press={entry.press}
        onPick={pick}
        disabled={phase === 'right'}
        variant="bubbles"
      />
    </div>,
  );
}
