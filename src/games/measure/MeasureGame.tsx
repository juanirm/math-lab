import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { answerRange, check, choiceSets } from '../../core/check';
import { getGenerator } from '../../core/generators';
import type { Problem } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { afterBoth, PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { Button } from '../../ui/Button';
import { traceReplay } from '../../features/practice/ProblemCard';
import { AnswerInput } from '../shared/AnswerInput';
import { Feedback } from '../shared/Feedback';
import { GameShell } from '../shared/GameShell';
import { Replay } from '../shared/Replay';
import { stepSentence, traceSentences } from '../shared/narration';
import { useAnswerEntry } from '../shared/useAnswerEntry';
import { useFormat, useMeasure } from '../shared/useFormat';
import { useHelp } from '../shared/useHelp';
import { useRound, type Round } from '../shared/useRound';
import type { GameProps } from '../types';
import { MeasurePicture } from './MeasurePicture';
import { MeasureStage } from './MeasureStage';
import { choiceFormat, isMeasurePrompt, measureBeats, measureQuestion, stepUnit } from './model';

export type MeasureGameId = 'taller' | 'cocina';

/**
 * El Taller and La Cocina (Track G) share one flow, like the clock games:
 * the problem first; the help moves one step per "Siguiente paso"; amounts
 * are chosen, with their unit. A miss shows the replay of the strategy.
 */
export function MeasureGame(props: GameProps & { game: MeasureGameId }) {
  const gen = getGenerator(props.level.skill)!;
  const round = useRound(gen, props.level.params, props.rng, props.rounds);
  const { onRoundEnd } = props;
  useEffect(() => {
    if (round.done) onRoundEnd({ total: round.total, correctFirstTry: round.correctFirstTry() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.done]);
  if (round.done) return null;
  return <MeasureProblem key={round.position} {...props} problem={round.problem} round={round} />;
}

type Phase = 'ask' | 'right' | 'replay';

/** Milliseconds since `t0` (read in event handlers only). */
const since = (t0: number) => Math.round(performance.now() - t0);

function MeasureProblem({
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
}: GameProps & { game: MeasureGameId; problem: Problem; round: Round }) {
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const m = useMeasure();
  const help = useHelp(support, helpDelayMs);
  const [phase, setPhase] = useState<Phase>('ask');
  const [beat, setBeat] = useState(0);
  const [flagged, setFlagged] = useState(false);
  const [praise, setPraise] = useState<number | null>(null);
  const shownAt = useRef(0);
  const p = problem.prompt;
  const beats = measureBeats(problem);

  const sets = useMemo(
    () => choiceSets(problem, rng.shuffle, answerRange(problem), { many: 6, few: 4 }),
    [problem, rng],
  );
  // Fixed for the whole problem: choices that change size move under the kid's finger.
  const choices = support === 'objects' ? sets.few : sets.many;
  // Amounts with a unit are chosen, not typed (DECISIONS 2026-12-07-038).
  const entry = useAnswerEntry({ onSubmit: () => undefined, enabled: false });

  useEffect(() => {
    shownAt.current = performance.now();
    if (isMeasurePrompt(p)) void speak(measureQuestion(p, t, ts, m), locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The tap that opened the help must not also take its first step.
  const helpAt = useRef(0);
  useEffect(() => {
    if (help.visible) helpAt.current = performance.now();
  }, [help.visible]);

  if (!isMeasurePrompt(p)) return null;
  const question = measureQuestion(p, t, ts, m);
  const say = { m, unit: stepUnit(p) };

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
        latencyMs: since(shownAt.current),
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
        speak(traceSentences(problem.strategy, ts, fmt, undefined, say).at(-1) ?? '', locale),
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
        steps={traceReplay(problem, ts, fmt, undefined, undefined, m)}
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
  const caption = step ? stepSentence(step, ts, fmt, undefined, say) : t(`measure.hint.${p.kind}`);
  const helpOn = help.visible || right;
  const helpBlock = helpOn ? (
    <div className="measuregame__help">
      <MeasurePicture problem={problem} beat={beat} label={caption} m={m} />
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
    <div className={`measuregame measuregame--${game} measuregame--${p.kind}`}>
      <h2 className="game__prompt">{question}</h2>
      <MeasureStage problem={problem} helpOn={helpOn} label={question} m={m} />
      <div className="measuregame__row">
        {helpBlock}
        <div className="measuregame__side">
          <Feedback praise={praise} />
          <AnswerInput
            mode="choices"
            choices={choices}
            buffer={entry.buffer}
            press={entry.press}
            onPick={pick}
            disabled={right}
            format={choiceFormat(p, m)}
          />
        </div>
      </div>
    </div>,
  );
}
