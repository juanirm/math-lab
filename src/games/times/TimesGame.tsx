import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { answerRange, check, choiceSets } from '../../core/check';
import { getGenerator } from '../../core/generators';
import type { Problem } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { afterBoth, PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { Button } from '../../ui/Button';
import { Casita } from '../../visuals';
import { traceReplay } from '../../features/practice/ProblemCard';
import { AnswerInput } from '../shared/AnswerInput';
import { Feedback } from '../shared/Feedback';
import { GameShell } from '../shared/GameShell';
import { Replay } from '../shared/Replay';
import { stepSentence, traceSentences } from '../shared/narration';
import { useAnswerEntry } from '../shared/useAnswerEntry';
import { useFormat } from '../shared/useFormat';
import { useHelp } from '../shared/useHelp';
import { useRound, type Round } from '../shared/useRound';
import type { GameProps } from '../types';
import { beatCount, isTimes, timesScene } from './model';
import { TimesPicture } from './TimesPicture';

export type TimesGameId = 'huerto' | 'tablas' | 'reparto';

/** Picture level: ms between beats (counting beats are quick, trick steps are read). */
const BEAT_MS = { tally: 700, step: 1800 } as const;

/**
 * The three Track C games share one flow (DECISIONS 2026-12-07-015): the
 * problem in numbers; the picture (time-delay help) moves one beat at a time,
 * a tap per beat at the objects level and by itself at the picture level;
 * the kid answers whenever ready. A miss shows the replay of the trick.
 */
export function TimesGame(props: GameProps & { game: TimesGameId }) {
  const gen = getGenerator(props.level.skill)!;
  const round = useRound(gen, props.level.params, props.rng, props.rounds);
  const { onRoundEnd } = props;
  useEffect(() => {
    if (round.done) onRoundEnd({ total: round.total, correctFirstTry: round.correctFirstTry() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.done]);
  if (round.done) return null;
  return <TimesProblem key={round.position} {...props} problem={round.problem} round={round} />;
}

type Phase = 'ask' | 'right' | 'replay';

function TimesProblem({
  game,
  problem,
  round,
  rng,
  support,
  helpDelayMs,
  answerMode,
  locale,
  onAttempt,
  onReplayWatched,
  onFlagHard,
  onExit,
}: GameProps & { game: TimesGameId; problem: Problem; round: Round }) {
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const help = useHelp(support, helpDelayMs);
  const [phase, setPhase] = useState<Phase>('ask');
  const [beat, setBeat] = useState(0);
  const [flagged, setFlagged] = useState(false);
  const [praise, setPraise] = useState<number | null>(null);
  const shownAt = useRef(0);
  const pickRef = useRef<(v: number) => void>(() => undefined);
  const p = problem.prompt;
  const beats = beatCount(problem);
  const tally =
    p.kind === 'groups' || p.kind === 'divide' || problem.strategy.strategy === 'skip-count';

  const sets = useMemo(
    () => choiceSets(problem, rng.shuffle, answerRange(problem)),
    [problem, rng],
  );
  // Fixed for the whole problem: choices that change size move under the kid's finger.
  const choices = support === 'objects' ? sets.few : sets.many;
  const entry = useAnswerEntry({
    onSubmit: (v) => pickRef.current(v),
    enabled: phase === 'ask',
    maxDigits: 3,
    ...(answerMode === 'choices' ? { choices } : {}),
  });

  useEffect(() => {
    shownAt.current = performance.now();
    void speak(spoken(), locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Picture level (or a peek at the numbers level): the beats play by themselves.
  const autoPlay = help.visible && support !== 'objects' && phase === 'ask';
  useEffect(() => {
    if (!autoPlay || beat >= beats) return;
    const id = window.setTimeout(
      () => {
        setBeat((b) => b + 1);
        play('pop');
      },
      beat === 0 ? 600 : tally ? BEAT_MS.tally : BEAT_MS.step,
    );
    return () => window.clearTimeout(id);
  }, [autoPlay, beat, beats, tally]);

  // The tap that opened the picture must not also count a row under it.
  const pictureAt = useRef(0);
  useEffect(() => {
    if (help.visible) pictureAt.current = performance.now();
  }, [help.visible]);

  if (!isTimes(p)) return null;

  function spoken(): string {
    if (p.kind === 'groups')
      return t(`${game}.groupsQ` as 'huerto.groupsQ', { groups: p.groups, size: p.size });
    if (p.kind === 'divide' && p.form === 'share')
      return t('reparto.shareQ', { a: fmt(p.a), b: fmt(p.b) });
    if (p.kind === 'divide') return t('reparto.divQ', { a: fmt(p.a), b: fmt(p.b) });
    if (p.kind === 'times' && game === 'huerto')
      return t('huerto.rowsQ', { a: fmt(p.a), b: fmt(p.b) });
    if (p.kind === 'times') return t('tablas.timesQ', { a: fmt(p.a), b: fmt(p.b) });
    return '';
  }

  const tapBeat = () => {
    if (phase !== 'ask' || beat >= beats || performance.now() - pictureAt.current < 400) return;
    setBeat((b) => b + 1);
    play('pop');
  };

  const pick = (value: number) => {
    if (phase !== 'ask') return;
    const result = check(problem, value);
    onAttempt({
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
    });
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
  pickRef.current = pick;

  const shell = (children: ReactNode) => (
    <GameShell
      title={t(`${game}.title`)}
      current={round.position}
      total={round.total}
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

  const right = phase === 'right';
  const slot = right ? fmt(problem.answer) : entry.buffer || '?';
  const scene = timesScene(problem, beat);
  const caption = (() => {
    if (beat === 0) return null;
    if (tally && scene?.kind === 'array')
      return Array.from({ length: Math.min(beat, scene.rows) }, (_, i) =>
        fmt(scene.cols * (i + 1)),
      ).join(', ');
    if (scene?.kind === 'plates') return t('reparto.each', { n: fmt(scene.each) });
    const step = problem.strategy.steps[beat - 1];
    return step ? stepSentence(step, ts, fmt) : null;
  })();

  return shell(
    <div className={`times times--${game}`}>
      <h2 className="game__prompt">{spoken()}</h2>
      {p.kind === 'divide' && p.form === 'casita' ? (
        <Casita
          dividend={p.a}
          divisor={p.b}
          quotient={right ? problem.answer : null}
          remainder={right ? 0 : null}
          typing={entry.buffer}
          label={spoken()}
          format={fmt}
        />
      ) : (
        <p className="equation" aria-live="polite">
          <span>
            {p.kind === 'groups'
              ? `${fmt(p.groups)} × ${fmt(p.size)}`
              : p.kind === 'times'
                ? `${fmt(p.a)} × ${fmt(p.b)}`
                : `${fmt(p.a)} ÷ ${fmt(p.b)}`}
          </span>{' '}
          = <span className={`equation__slot ${right ? 'is-filled' : ''}`}>{slot}</span>
        </p>
      )}
      {help.visible || right ? (
        <div className="times__picture">
          <TimesPicture
            problem={problem}
            beat={beat}
            label={spoken()}
            format={fmt}
            {...(support === 'objects' && !right && beat < beats
              ? { onTap: tapBeat, tapLabel: t('nextStep') }
              : {})}
          />
          <p className="times__caption" aria-live="polite">
            {caption ?? (support === 'objects' ? t(`${game}.tapHint` as 'huerto.tapHint') : ' ')}
          </p>
          {support === 'objects' && !right && beat < beats && !tally && (
            <Button variant="ghost" icon="➡️" onClick={tapBeat}>
              {t('nextStep')}
            </Button>
          )}
        </div>
      ) : (
        <Button variant="ghost" icon="👀" onClick={help.reveal}>
          {t('peek')}
        </Button>
      )}
      <Feedback praise={praise} />
      <AnswerInput
        mode={answerMode}
        choices={choices}
        buffer={entry.buffer}
        press={entry.press}
        onPick={pick}
        disabled={right}
      />
    </div>,
  );
}
