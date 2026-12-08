import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { answerRange, check, choiceSets } from '../../core/check';
import { GENERATORS, type A8Params, type A9Params, type B5Params } from '../../core/generators';
import type { Generator, Problem } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { afterBoth, PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { BaseTenBlocks, BondDiagram, modeFor, NumberLine, TenFrame } from '../../visuals';
import { Button } from '../../ui/Button';
import { AnswerInput } from '../shared/AnswerInput';
import { HelpGate } from '../shared/HelpGate';
import { useAnswerEntry } from '../shared/useAnswerEntry';
import { useHelp } from '../shared/useHelp';
import { Feedback } from '../shared/Feedback';
import { GameShell } from '../shared/GameShell';
import { Replay, type ReplayStep } from '../shared/Replay';
import { traceSentences } from '../shared/narration';
import { useFormat } from '../shared/useFormat';
import { useRound, type Round } from '../shared/useRound';
import type { GameProps } from '../types';
import { framesAt, setupFor, type BridgeSetup } from './model';

/**
 * try: numbers only, answer from memory · build: help is on screen, reach 10
 * (move/remove or say the gap) · answer · right · replay
 */
type Phase = 'try' | 'build' | 'answer' | 'right' | 'replay';

/**
 * Puente del Diez (DESIGN §4.3, A8–A9): two ten-frames. Fill the first ten
 * (or come back down to ten), the bridge forms, 8 + 5 becomes 10 + 3.
 * Original design.
 */
export function PuenteGame(props: GameProps) {
  const gen = (
    props.level.skill === 'A9'
      ? GENERATORS.A9
      : props.level.skill === 'B5'
        ? GENERATORS.B5
        : GENERATORS.A8
  ) as Generator<A8Params | A9Params | B5Params>;
  const round = useRound(
    gen,
    props.level.params as A8Params | A9Params | B5Params,
    props.rng,
    props.rounds,
  );
  const { onRoundEnd } = props;
  useEffect(() => {
    if (round.done) onRoundEnd({ total: round.total, correctFirstTry: round.correctFirstTry() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.done]);
  if (round.done) return null;
  return <PuenteProblem key={round.position} {...props} problem={round.problem} round={round} />;
}

/** One problem; remounted for each new problem, so its state starts fresh. */
function PuenteProblem({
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
}: GameProps & { problem: Problem; round: Round }) {
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const [phaseState, setPhase] = useState<Phase>('try');
  const [progress, setProgress] = useState(0);
  const [flagged, setFlagged] = useState(false);
  const [praise, setPraise] = useState<number | null>(null);
  const shownAt = useRef(0);
  const firstTryOk = useRef(true);
  const help = useHelp(support, helpDelayMs);
  const pickRef = useRef<(v: number) => void>(() => undefined);
  // Once the help stays on screen, the guided bridge starts.
  const phase: Phase = phaseState === 'try' && help.stays ? 'build' : phaseState;

  const setup = useMemo(() => setupFor(problem), [problem]);
  const mode = modeFor(support);

  const sets = useMemo(
    () => choiceSets(problem, rng.shuffle, problem.skill === 'B5' ? answerRange(problem) : [1, 20]),
    [problem, rng],
  );
  // From memory: twice the options (harder to guess). With the help: fewer.
  const answerChoices = help.visible ? sets.few : sets.many;
  const entry = useAnswerEntry({
    onSubmit: (v) => pickRef.current(v),
    enabled: phase === 'try' || phase === 'build' || phase === 'answer',
    ...(answerMode === 'choices' ? { choices: answerChoices } : {}),
  });

  useEffect(() => {
    shownAt.current = performance.now();
    if (problem.prompt.kind !== 'binary') return;
    const { a, b, op } = problem.prompt;
    const word =
      op === '+' ? (locale === 'en' ? 'plus' : 'más') : locale === 'en' ? 'minus' : 'menos';
    void speak(`${fmt(a)} ${word} ${fmt(b)}`, locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Picture and numbers levels: "Siguiente paso" moves the counters one step at
  // a time (up to the ten, then the rest), so the kid sees the bridge form and
  // decides when to go on (DECISIONS 2026-12-07-017). At the objects level the
  // kid moves each counter by tapping.
  const [target, setTarget] = useState(0);
  const stepped = phase === 'build' && mode !== 'objects';
  const limit = setup.op === '+' ? setup.gap : setup.b;
  useEffect(() => {
    if (!stepped) return;
    if (progress >= limit) {
      const id = window.setTimeout(() => setPhase('answer'), 700);
      return () => window.clearTimeout(id);
    }
    if (progress >= target) return;
    const id = window.setTimeout(() => {
      const next = progress + 1;
      setProgress(next);
      play('pop');
      if (next === setup.gap) {
        play('combo');
        void speak(t('puente.bridge'), locale);
      }
    }, 450);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepped, progress, target]);
  const nextStep = () => setTarget(target < setup.gap ? setup.gap : limit);
  const canStep = stepped && progress === target && target < limit;

  if (problem.prompt.kind !== 'binary') return null;
  const s = setup;
  const { a, b, op } = problem.prompt;
  const sign = op === '+' ? '+' : '−';

  const bridged = () => {
    setProgress(s.gap);
    play('combo');
    buzz(20);
    void speak(t('puente.bridge'), locale);
    window.setTimeout(() => setPhase('answer'), 900);
  };

  /** Objects level: each tap moves (or removes) one counter, in structured order. */
  const tapCounter = () => {
    if (phase !== 'build' || mode !== 'objects') return;
    const limit = s.op === '+' ? s.gap : s.b;
    if (progress >= limit) return;
    const next = progress + 1;
    setProgress(next);
    play('pop');
    if (s.op === '+' && next === s.gap) bridged();
    if (s.op === '-' && next === s.gap) {
      play('combo');
      void speak(t('puente.bridge'), locale);
    }
    if (s.op === '-' && next === s.b) window.setTimeout(() => setPhase('answer'), 700);
  };

  const pickAnswer = (value: number) => {
    if (phase === 'right' || phase === 'replay') return;
    const result = check(problem, value);
    onAttempt(
      {
        skill: problem.skill,
        problemKey: problem.key,
        game: 'puente',
        response: value,
        correct: result.correct,
        ...(result.misconception ? { misconception: result.misconception } : {}),
        latencyMs: Math.round(performance.now() - shownAt.current),
        ...help.usage(),
        // moving counters is using the model as a hint
        hints: progress > 0 ? 1 : 0,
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
      const last = problem.strategy.steps.at(-1);
      const spoken = last
        ? speak(traceSentences({ ...problem.strategy, steps: [last] }, ts, fmt)[0]!, locale)
        : Promise.resolve();
      void afterBoth(spoken, PACE.nextAfterRight).then(() => {
        setPraise(null);
        round.next();
      });
    } else {
      firstTryOk.current = false;
      window.setTimeout(() => setPhase('replay'), PACE.toReplay);
    }
  };

  // eslint-disable-next-line react-hooks/refs -- latest pick for keyboard entry, read only in handlers
  pickRef.current = pickAnswer;

  const shell = (children: ReactNode) => (
    <GameShell
      title={t('puente.title')}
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
        steps={replaySteps(problem, s, traceSentences(problem.strategy, ts, fmt), fmt)}
        locale={locale}
        onWatched={() => onReplayWatched(problem.skill)}
        onContinue={() => {
          round.insertSimilar(problem);
          round.next();
        }}
      />,
    );
  }

  // The bridge was built with the frames (vs. answered from memory).
  const guided = help.stays;
  const frames = framesAt(
    s,
    phase === 'try' ? 0 : phase === 'build' ? progress : guided ? (s.op === '+' ? s.gap : s.b) : 0,
  );
  const isBridged =
    phase === 'try' || !guided
      ? false
      : s.op === '+'
        ? phase === 'build'
          ? progress >= s.gap
          : true
        : phase !== 'build' || progress >= s.gap;
  const objects = mode === 'objects' && phase === 'build';
  const tens =
    s.op === '+' ? `${fmt(s.base + 10)} + ${fmt(s.rest)}` : `${fmt(s.base + 10)} − ${fmt(s.rest)}`;

  return shell(
    <div className="puente">
      <p className="equation" aria-live="polite">
        <span>
          {fmt(a)} {sign} {fmt(b)}
        </span>
        {isBridged && <span className="equation__step"> = {tens}</span>}
        <span> = </span>
        <span className={`equation__slot ${phase === 'right' ? 'is-filled' : ''}`}>
          {phase === 'right' ? fmt(s.answer) : entry.buffer || '?'}
        </span>
      </p>

      <HelpGate visible={phase !== 'try' || help.visible} onReveal={help.reveal}>
        <div className="puente__help">
          {s.base > 0 && (
            // 49 + 7 is 40 + 9 + 7: the tens wait as rods, the frames do 9 + 7.
            <div className="puente__base">
              <BaseTenBlocks counts={[0, s.base / 10]} from={1} label={fmt(s.base)} small />
              <span className={`puente__plus ${isBridged ? 'is-joined' : ''}`}>
                {/* Once the first frame is a full ten, it joins the rods: 30 + 10 = 40. */}
                {isBridged
                  ? `${fmt(s.base)} + ${fmt(10)} = ${fmt(s.base + 10)}`
                  : `${fmt(s.base)} +`}
              </span>
            </div>
          )}
          <div className={`puente__frames ${isBridged ? 'is-bridged' : ''}`}>
            <TenFrame
              cells={frames.f1}
              ghost={frames.ghost1}
              highlight={isBridged && s.op === '+' ? frames.ghost1 : []}
              popped={s.op === '+' ? frames.ghost1 : []}
              mode={objects && s.op === '-' && progress >= s.gap ? 'objects' : 'picture'}
              onCellTap={tapCounter}
              label={`${frames.f1.filter(Boolean).length}`}
            />
            <svg className="puente__bridge" viewBox="0 0 80 60" aria-hidden="true">
              <path d="M 4 50 Q 40 0 76 50" />
            </svg>
            <TenFrame
              cells={frames.f2}
              ghost={frames.ghost2}
              mode={objects && (s.op === '+' || progress < s.gap) ? 'objects' : 'picture'}
              onCellTap={(i) => frames.f2[i] && tapCounter()}
              label={`${frames.f2.filter(Boolean).length}`}
            />
          </div>
        </div>
      </HelpGate>

      {mode !== 'objects' && phase !== 'try' && (
        // The slot keeps its height after the last step, so the answers don't jump.
        <div className="puente__next">
          {canStep && (
            <Button variant="ghost" icon="➡️" onClick={nextStep}>
              {t('nextStep')}
            </Button>
          )}
        </div>
      )}
      {phase === 'build' && objects && (
        <p className="hint">
          {s.op === '+' ? t('puente.moveHint') : t('puente.removeHint', { b: fmt(s.b) })}
        </p>
      )}
      {
        <>
          <h2 className="game__prompt">
            {t('puente.answer', { expr: `${fmt(a)} ${sign} ${fmt(b)}` })}
          </h2>
          <Feedback praise={praise} />
          <AnswerInput
            mode={answerMode}
            choices={answerChoices}
            buffer={entry.buffer}
            press={entry.press}
            onPick={pickAnswer}
            disabled={phase === 'right'}
          />
        </>
      }
    </div>,
  );
}

function replaySteps(
  problem: Problem,
  s: BridgeSetup,
  sentences: string[],
  fmt: (n: number) => string,
): ReplayStep[] {
  const steps = problem.strategy.steps;
  const frames = (progress: number, hl1: number[] = [], hl2: number[] = []) => {
    const f = framesAt(s, progress);
    return (
      <div className="puente__frames is-small">
        <TenFrame cells={f.f1} ghost={f.ghost1} highlight={hl1} popped={hl1} label="1" cell={48} />
        <TenFrame cells={f.f2} ghost={f.ghost2} highlight={hl2} label="2" cell={48} />
      </div>
    );
  };
  const line = () => {
    const start = s.base + s.a;
    const ten = s.base + 10;
    const lo = s.op === '+' ? start : s.answer;
    const hi = s.op === '+' ? s.answer : start;
    const jumps =
      s.op === '+'
        ? [
            { from: start, to: ten, label: `+${fmt(s.gap)}` },
            { from: ten, to: s.answer, label: `+${fmt(s.rest)}` },
          ]
        : [
            { from: start, to: ten, label: `−${fmt(s.gap)}` },
            { from: ten, to: s.answer, label: `−${fmt(s.rest)}` },
          ];
    return (
      <NumberLine
        min={lo - 1}
        max={hi + 1}
        marks={[...new Set([start, ten, s.answer])]}
        emphasize={ten}
        jumps={jumps}
        label={sentences.at(-1) ?? ''}
        format={fmt}
        width={480}
      />
    );
  };
  const gapCells1 = Array.from({ length: s.gap }, (_, k) => s.a + k);
  const gapCells2 = Array.from({ length: s.gap }, (_, k) => k);
  return steps.map((step, i) => {
    const sentence = sentences[i]!;
    let visual;
    if (step.t === 'swap') visual = frames(0);
    else if (step.t === 'gap')
      visual = s.op === '+' ? frames(0, gapCells1) : frames(0, [], gapCells2);
    else if (step.t === 'split')
      visual = (
        <div className="replay__row">
          {frames(0, [], s.op === '+' ? Array.from({ length: s.gap }, (_, k) => k) : gapCells2)}
          <BondDiagram
            whole={s.b}
            parts={[s.gap, s.rest]}
            highlight={0}
            label={sentence}
            format={fmt}
          />
        </div>
      );
    else if (i === steps.length - 1)
      visual = (
        <div className="replay__col">
          {frames(s.op === '+' ? s.gap : s.b)}
          {line()}
        </div>
      );
    else visual = frames(s.gap, s.op === '+' ? gapCells1 : []);
    return { sentence, visual };
  });
}
