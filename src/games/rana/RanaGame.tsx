import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { answerRange, check, choiceSets } from '../../core/check';
import { GENERATORS } from '../../core/generators';
import type { Generator, Problem } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { PACE, readMs } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { NumberLine } from '../../visuals';
import { AnswerInput } from '../shared/AnswerInput';
import { Feedback } from '../shared/Feedback';
import { GameShell } from '../shared/GameShell';
import { HelpGate } from '../shared/HelpGate';
import { Replay, type ReplayStep } from '../shared/Replay';
import { traceSentences } from '../shared/narration';
import { useAnswerEntry } from '../shared/useAnswerEntry';
import { useFormat } from '../shared/useFormat';
import { useHelp } from '../shared/useHelp';
import { useRound, type Round } from '../shared/useRound';
import type { GameProps } from '../types';
import { FrogLine } from './FrogLine';
import { friendlyHops } from './hops';
import { TensRana } from './TensRana';

/** Time between the frog's hops when it shows the way after an answer. */
const HOP_MS = 600;

/**
 * Saltos de Rana (DESIGN §4.3, A11 and A8): a frog crosses an open number
 * line in few, friendly jumps (to the ten, then on). For 13 − 8 it jumps from
 * 8 to 13 and the answer is how far it went; for 8 + 5 it jumps 5 in total.
 * Original design.
 */
export function RanaGame(props: GameProps) {
  const gen = (GENERATORS as unknown as Record<string, Generator<unknown>>)[props.level.skill]!;
  const round = useRound(gen, props.level.params, props.rng, props.rounds);
  const { onRoundEnd } = props;
  useEffect(() => {
    if (round.done) onRoundEnd({ total: round.total, correctFirstTry: round.correctFirstTry() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.done]);
  if (round.done) return null;
  if (['B2', 'B4', 'B7'].includes(props.level.skill))
    return <TensRana key={round.position} {...props} problem={round.problem} round={round} />;
  return <RanaProblem key={round.position} {...props} problem={round.problem} round={round} />;
}

function RanaProblem({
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
  const help = useHelp(support, helpDelayMs);
  const [phase, setPhase] = useState<'ask' | 'right' | 'replay'>('ask');
  const [jumps, setJumps] = useState<{ from: number; to: number }[]>([]);
  const [flagged, setFlagged] = useState(false);
  const [praise, setPraise] = useState<number | null>(null);
  const [friendly, setFriendly] = useState(false);
  const shownAt = useRef(0);
  const firstTryOk = useRef(true);
  const pickRef = useRef<(v: number) => void>(() => undefined);

  const sets = useMemo(
    () =>
      choiceSets(
        problem,
        rng.shuffle,
        problem.skill.startsWith('B') ? answerRange(problem) : [1, 20],
      ),
    [problem, rng],
  );
  const choices = help.visible ? sets.few : sets.many;
  const entry = useAnswerEntry({
    onSubmit: (v) => pickRef.current(v),
    enabled: phase === 'ask',
    ...(answerMode === 'choices' ? { choices } : {}),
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

  if (problem.prompt.kind !== 'binary') return null;
  const { a, b, op } = problem.prompt;
  const distance = op === '-';
  // Distance: frog from b to a. Addition: frog from a, jumping b in total.
  const start = distance ? b : a;
  const end = distance ? a : a + b;
  const frog = jumps.at(-1)?.to ?? start;
  const lo = start - 1;
  const hi = Math.max(end + 1, 11);

  const land = (n: number) => {
    setJumps((js) => [...js, { from: frog, to: n }]);
    play('pop');
    if (n % 10 === 0) {
      setFriendly(true);
      play('combo');
      void speak(t('rana.friendly'), locale);
      window.setTimeout(() => setFriendly(false), readMs(t('rana.friendly')));
    }
  };

  const pick = (value: number) => {
    if (phase !== 'ask') return;
    const r = check(problem, value);
    onAttempt(
      {
        skill: problem.skill,
        problemKey: problem.key,
        game: 'rana',
        response: value,
        correct: r.correct,
        ...(r.misconception ? { misconception: r.misconception } : {}),
        latencyMs: Math.round(performance.now() - shownAt.current),
        ...help.usage(),
        hints: jumps.length > 0 ? 1 : 0,
        flaggedHard: flagged,
        countingGap: problem.countingGap,
      },
      problem,
    );
    if (r.correct) {
      if (firstTryOk.current) round.markFirstTry();
      setPhase('right');
      setPraise((p) => (p ?? -1) + 1);
      play('correct');
      buzz();
      // The frog finishes the trip the friendly way, one arch per hop.
      const rest = friendlyHops(frog, end);
      rest.forEach((hop, i) =>
        window.setTimeout(
          () => {
            setJumps((js) => [...js, hop]);
            play('pop');
          },
          300 + i * HOP_MS,
        ),
      );
      window.setTimeout(
        () => {
          setPraise(null);
          round.next();
        },
        PACE.nextAfterRight + rest.length * HOP_MS,
      );
    } else {
      firstTryOk.current = false;
      window.setTimeout(() => setPhase('replay'), PACE.toReplay);
    }
  };
  // eslint-disable-next-line react-hooks/refs -- latest pick for keyboard entry, read only in handlers
  pickRef.current = pick;

  const shell = (children: ReactNode) => (
    <GameShell
      title={t('rana.title')}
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
        steps={replaySteps(problem, traceSentences(problem.strategy, ts, fmt), fmt)}
        locale={locale}
        onWatched={() => onReplayWatched(problem.skill)}
        onContinue={() => {
          round.insertSimilar(problem);
          round.next();
        }}
      />,
    );
  }

  const hopped = frog - start;
  return shell(
    <div className="rana">
      <p className="equation" aria-live="polite">
        <span>
          {fmt(a)} {distance ? '−' : '+'} {fmt(b)}
        </span>
        <span> = </span>
        <span className={`equation__slot ${phase === 'right' ? 'is-filled' : ''}`}>
          {phase === 'right' ? fmt(problem.answer) : entry.buffer || '?'}
        </span>
      </p>
      <HelpGate visible={help.visible || phase === 'right'} onReveal={help.reveal}>
        <div className="rana__line">
          <FrogLine
            lo={lo}
            hi={hi}
            frog={frog}
            jumps={jumps}
            {...(distance ? { target: end } : {})}
            {...(phase === 'ask' ? { onLand: land } : {})}
            maxTo={end}
            label={t('rana.title')}
            format={fmt}
          />
          {friendly && <span className="rana__friendly">✨ {t('rana.friendly')}</span>}
        </div>
      </HelpGate>
      <p className="hint">
        {help.visible
          ? distance
            ? t('rana.hintDistance', { from: fmt(start), to: fmt(end), hopped: fmt(hopped) })
            : t('rana.hintAdd', { b: fmt(b), hopped: fmt(hopped) })
          : t('rana.prompt')}
      </p>
      <Feedback praise={praise} />
      <AnswerInput
        mode={answerMode}
        choices={choices}
        buffer={entry.buffer}
        press={entry.press}
        onPick={pick}
        disabled={phase !== 'ask'}
      />
    </div>,
  );
}

function replaySteps(
  problem: Problem,
  sentences: string[],
  fmt: (n: number) => string,
): ReplayStep[] {
  if (problem.prompt.kind !== 'binary') return [];
  const { a, b, op } = problem.prompt;
  const start = op === '-' ? b : a;
  const end = op === '-' ? a : a + b;
  const ten = Math.floor(start / 10) * 10 + 10;
  const marks = [...new Set([start, ten, end])].filter((n) => n >= start && n <= end);
  const all = [
    { from: start, to: ten, label: `+${fmt(ten - start)}` },
    { from: ten, to: end, label: `+${fmt(end - ten)}` },
  ];
  return sentences.map((sentence, i) => ({
    sentence,
    visual: (
      <NumberLine
        min={start - 1}
        max={end + 1}
        marks={marks}
        emphasize={ten}
        jumps={all.slice(0, Math.min(i + 1, 2))}
        label={sentence}
        format={fmt}
        width={560}
      />
    ),
  }));
}
