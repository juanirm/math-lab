import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { answerRange, check, choiceSets } from '../../core/check';
import { getGenerator } from '../../core/generators';
import type { Problem } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { afterBoth, PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { Button } from '../../ui/Button';
import { ShapeFigure } from '../../visuals';
import { AnswerInput } from '../shared/AnswerInput';
import { Feedback } from '../shared/Feedback';
import { GameShell } from '../shared/GameShell';
import { Replay } from '../shared/Replay';
import { stepSentence, traceSentences } from '../shared/narration';
import { geoReplay } from './replay';
import { useAnswerEntry } from '../shared/useAnswerEntry';
import { useFormat } from '../shared/useFormat';
import { useHelp } from '../shared/useHelp';
import { useRound, type Round } from '../shared/useRound';
import type { GameProps } from '../types';
import {
  choiceLabel,
  findOverlay,
  geoBeats,
  geoOverlay,
  geoQuestion,
  isShapePrompt,
} from './model';

export type ShapeGameId = 'lapiz' | 'formas';

/**
 * El Lápiz Mágico and La Ciudad de las Formas (Track F) share one flow, like
 * the time games: the figure first; the help draws on it one step per
 * "Siguiente paso" (the paper corner, the sides counted, the parallel sides
 * coloured); names are chosen, or the kid finds the figure with a name. A
 * miss shows the replay.
 */
export function ShapeGame(props: GameProps & { game: ShapeGameId }) {
  const gen = getGenerator(props.level.skill)!;
  const round = useRound(gen, props.level.params, props.rng, props.rounds);
  const { onRoundEnd } = props;
  useEffect(() => {
    if (round.done) onRoundEnd({ total: round.total, correctFirstTry: round.correctFirstTry() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.done]);
  if (round.done) return null;
  return <ShapeProblem key={round.position} {...props} problem={round.problem} round={round} />;
}

type Phase = 'ask' | 'right' | 'replay';

function ShapeProblem({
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
}: GameProps & { game: ShapeGameId; problem: Problem; round: Round }) {
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const help = useHelp(support, helpDelayMs);
  const [phase, setPhase] = useState<Phase>('ask');
  const [beat, setBeat] = useState(0);
  const [flagged, setFlagged] = useState(false);
  const [praise, setPraise] = useState<number | null>(null);
  const shownAt = useRef(0);
  const p = problem.prompt;
  const beats = geoBeats(problem);

  const sets = useMemo(
    () => choiceSets(problem, rng.shuffle, answerRange(problem), { many: 6, few: 3 }),
    [problem, rng],
  );
  const choices = support === 'objects' ? sets.few : sets.many;
  // Names and figures are chosen, not typed.
  const entry = useAnswerEntry({ onSubmit: () => undefined, enabled: false });

  useEffect(() => {
    shownAt.current = performance.now();
    if (isShapePrompt(p)) void speak(geoQuestion(p, problem.answer, t), locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The tap that opened the help must not also take its first step.
  const helpAt = useRef(0);
  useEffect(() => {
    if (help.visible) helpAt.current = performance.now();
  }, [help.visible]);

  if (!isShapePrompt(p)) return null;
  const question = geoQuestion(p, problem.answer, t);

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
        speak(traceSentences(problem.strategy, ts, fmt).at(-1) ?? '', locale),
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
        steps={geoReplay(problem, ts, fmt)}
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
  const helpOn = help.visible || right;
  const step = beat > 0 ? problem.strategy.steps[beat - 1] : undefined;
  const label = choiceLabel(p, ts, fmt);
  const find = p.find;
  const caption = find
    ? t(`${game}.findHint`)
    : step
      ? stepSentence(step, ts, fmt)
      : t(`${game}.tapHint`);

  return shell(
    <div className={`geogame geogame--${game} ${find ? 'geogame--find' : ''}`}>
      <h2 className="game__prompt">{question}</h2>
      <div className="geogame__row">
        {!find && (
          <ShapeFigure
            figure={p.figure}
            overlay={helpOn ? geoOverlay(problem, beat) : {}}
            label={helpOn ? caption : question}
          />
        )}
        <div className="geogame__side">
          {helpOn ? (
            <div className="geogame__help">
              <p className="times__caption" aria-live="polite">
                {caption}
              </p>
              <div className="times__next">
                {!find && !right && beat < beats && (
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
          )}
          <Feedback praise={praise} />
          <AnswerInput
            mode="choices"
            choices={choices}
            buffer={entry.buffer}
            press={entry.press}
            onPick={pick}
            disabled={right}
            format={label}
            {...(find
              ? {
                  render: (v: number) => (
                    <ShapeFigure
                      figure={find[p.options.indexOf(v)]!}
                      // The help looks at every figure the same way, so it never points at one.
                      overlay={helpOn ? findOverlay(p, v) : {}}
                      label={label(v)}
                      small
                    />
                  ),
                }
              : {})}
          />
        </div>
      </div>
    </div>,
  );
}
