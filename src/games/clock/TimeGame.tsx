import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { answerRange, check, choiceSets } from '../../core/check';
import { getGenerator } from '../../core/generators';
import type { Problem } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { afterBoth, PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { Button } from '../../ui/Button';
import { Clock, DigitalClock } from '../../visuals';
import { traceReplay } from '../../features/practice/ProblemCard';
import { AnswerInput } from '../shared/AnswerInput';
import { Feedback } from '../shared/Feedback';
import { GameShell } from '../shared/GameShell';
import { Replay } from '../shared/Replay';
import { stepSentence, traceSentences } from '../shared/narration';
import { useAnswerEntry } from '../shared/useAnswerEntry';
import { useClock, useFormat } from '../shared/useFormat';
import { useHelp } from '../shared/useHelp';
import { useRound, type Round } from '../shared/useRound';
import type { GameProps } from '../types';
import { choiceFormat, isTimePrompt, knobStep, timeBeats, timeQuestion } from './model';
import { SetClock } from './SetClock';
import { TimePicture } from './TimePicture';

export type TimeGameId = 'torre' | 'falta';

/**
 * La Torre del Reloj and ¿Cuánto Falta? (Track E) share one flow, like the
 * money games: the problem first; the help moves one step per "Siguiente
 * paso"; times are chosen (words or digital), or set by turning the clock.
 * A miss shows the replay of the strategy.
 */
export function TimeGame(props: GameProps & { game: TimeGameId }) {
  const gen = getGenerator(props.level.skill)!;
  const round = useRound(gen, props.level.params, props.rng, props.rounds);
  const { onRoundEnd } = props;
  useEffect(() => {
    if (round.done) onRoundEnd({ total: round.total, correctFirstTry: round.correctFirstTry() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.done]);
  if (round.done) return null;
  return <TimeProblem key={round.position} {...props} problem={round.problem} round={round} />;
}

type Phase = 'ask' | 'right' | 'replay';

function TimeProblem({
  game,
  problem,
  round,
  rng,
  support,
  helpDelayMs,
  locale,
  onAttempt,
  onReplayWatched,
  onFlagHard,
  onExit,
}: GameProps & { game: TimeGameId; problem: Problem; round: Round }) {
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const clock = useClock();
  const help = useHelp(support, helpDelayMs);
  const [phase, setPhase] = useState<Phase>('ask');
  const [beat, setBeat] = useState(0);
  const [flagged, setFlagged] = useState(false);
  const [praise, setPraise] = useState<number | null>(null);
  const shownAt = useRef(0);
  const p = problem.prompt;
  const beats = timeBeats(problem);

  const sets = useMemo(
    () => choiceSets(problem, rng.shuffle, answerRange(problem), { many: 6, few: 4 }),
    [problem, rng],
  );
  // Fixed for the whole problem: choices that change size move under the kid's finger.
  const choices = support === 'objects' ? sets.few : sets.many;
  // Times are chosen or set on the clock, not typed (DECISIONS 2026-12-07-024).
  const entry = useAnswerEntry({ onSubmit: () => undefined, enabled: false });

  useEffect(() => {
    shownAt.current = performance.now();
    if (isTimePrompt(p)) void speak(timeQuestion(p, t, clock), locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The tap that opened the help must not also take its first step.
  const helpAt = useRef(0);
  useEffect(() => {
    if (help.visible) helpAt.current = performance.now();
  }, [help.visible]);

  if (!isTimePrompt(p)) return null;
  const question = timeQuestion(p, t, clock);

  const nextStep = () => {
    if (phase !== 'ask' || beat >= beats || performance.now() - helpAt.current < 400) return;
    setBeat((b) => b + 1);
    play('pop');
  };

  const pick = (value: number) => {
    if (phase !== 'ask') return;
    const result = check(problem, value);
    onAttempt(
      {
        skill: problem.skill,
        problemKey: problem.key,
        game,
        response: value,
        correct: result.correct,
        ...(result.misconception ? { misconception: result.misconception } : {}),
        latencyMs: Math.round(performance.now() - shownAt.current),
        ...help.usage(),
        hints: beat,
        flaggedHard: flagged,
        countingGap: problem.countingGap,
      },
      problem,
    );
    if (result.correct) {
      round.markFirstTry();
      setPhase('right');
      setBeat(beats);
      setPraise(0);
      play('correct');
      buzz();
      void afterBoth(
        speak(traceSentences(problem.strategy, ts, fmt, clock).at(-1) ?? '', locale),
        PACE.nextAfterRight,
      ).then(() => round.next());
    } else {
      play('pop');
      window.setTimeout(() => setPhase('replay'), PACE.toReplay);
    }
  };
  const shell = (children: ReactNode) => (
    <GameShell
      title={t(`${game}.title`)}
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
        steps={traceReplay(problem, ts, fmt, undefined, clock)}
        locale={locale}
        onWatched={() => onReplayWatched(problem.skill)}
        onContinue={() => {
          round.insertSimilar(problem);
          round.next();
        }}
      />,
    );
  }

  const right = phase === 'right';
  const step = beat > 0 ? problem.strategy.steps[beat - 1] : undefined;
  const caption = step
    ? stepSentence(step, ts, fmt, clock)
    : t(`${game}.tapHint` as 'falta.tapHint');
  const format = choiceFormat(p, clock);
  const helpOn = help.visible || right;
  const helpBlock = helpOn ? (
    <div className="timegame__help">
      <TimePicture
        problem={problem}
        beat={beat}
        label={caption}
        clock={clock}
        small={p.kind === 'setClock'}
      />
      <p className="times__caption" aria-live="polite">
        {caption}
      </p>
      <div className="times__next">
        {!right && beat < beats && (
          <Button variant="ghost" icon="➡️" onClick={nextStep}>
            {t('nextStep')}
          </Button>
        )}
      </div>
    </div>
  ) : (
    <Button variant="ghost" icon="👀" onClick={help.reveal}>
      {t('peek')}
    </Button>
  );

  return shell(
    <div className={`timegame timegame--${game}`}>
      <h2 className="game__prompt">{question}</h2>
      {p.kind === 'clock' && !helpOn && <Clock time={p.time} label={question} />}
      {p.kind === 'setClock' && p.from === 'digital' && (
        <DigitalClock text={clock.digital(p.time)} />
      )}
      {(p.kind === 'duration' || p.kind === 'later') && (
        <div className="timegame__deal">
          <DigitalClock text={clock.digital(p.start)} />
          <span className="timegame__arrow" aria-hidden="true">
            →
          </span>
          {p.kind === 'duration' ? (
            <DigitalClock text={clock.digital(p.end)} />
          ) : (
            <span className="timegame__wait">+{clock.duration(p.minutes)}</span>
          )}
        </div>
      )}
      {p.kind === 'setClock' ? (
        // Help and the clock to set side by side on a wide screen.
        <div className="timegame__row">
          {helpBlock}
          <SetClock step={knobStep(problem)} disabled={right} label={question} onSubmit={pick} />
        </div>
      ) : (
        helpBlock
      )}
      <Feedback praise={praise} />
      {p.kind !== 'setClock' && (
        <AnswerInput
          mode="choices"
          choices={choices}
          buffer={entry.buffer}
          press={entry.press}
          onPick={pick}
          disabled={right}
          format={format}
        />
      )}
    </div>,
  );
}
