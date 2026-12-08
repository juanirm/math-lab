import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { answerRange, check, choiceSets } from '../../core/check';
import type { Problem } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { traceReplay } from '../../features/practice/ProblemCard';
import { AnswerInput } from '../shared/AnswerInput';
import { Feedback } from '../shared/Feedback';
import { GameShell } from '../shared/GameShell';
import { HelpGate } from '../shared/HelpGate';
import { Replay } from '../shared/Replay';
import { useAnswerEntry } from '../shared/useAnswerEntry';
import { useFormat } from '../shared/useFormat';
import { useHelp } from '../shared/useHelp';
import type { Round } from '../shared/useRound';
import type { GameProps } from '../types';
import { FrogLine } from './FrogLine';
import { tripFor } from './path';

const HOP_MS = 650;

/**
 * Saltos de Rana on 2-digit lines (B2 counting in tens, B4 ± tens, B7
 * compensation). The line is to scale and shows only the points of the trip;
 * the kid can tap the hops, or answer straight away. After a right answer the
 * frog makes the whole trip, imagined hops dashed.
 */
export function TensRana({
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
  const trip = useMemo(() => tripFor(problem), [problem]);
  const [phase, setPhase] = useState<'ask' | 'right' | 'replay'>('ask');
  const [jumps, setJumps] = useState<{ from: number; to: number }[]>(trip.before);
  const [flagged, setFlagged] = useState(false);
  const [praise, setPraise] = useState<number | null>(null);
  const shownAt = useRef(0);
  const firstTryOk = useRef(true);
  const pickRef = useRef<(v: number) => void>(() => undefined);
  const sets = useMemo(
    () => choiceSets(problem, rng.shuffle, answerRange(problem)),
    [problem, rng],
  );
  const choices = help.visible ? sets.few : sets.many;
  const entry = useAnswerEntry({
    onSubmit: (v) => pickRef.current(v),
    enabled: phase === 'ask',
    ...(answerMode === 'choices' ? { choices } : {}),
  });
  const p = problem.prompt;

  useEffect(() => {
    shownAt.current = performance.now();
    if (p.kind === 'binary') {
      const word =
        p.op === '+' ? (locale === 'en' ? 'plus' : 'más') : locale === 'en' ? 'minus' : 'menos';
      void speak(`${fmt(p.a)} ${word} ${fmt(p.b)}`, locale);
    } else if (p.kind === 'sequence') {
      void speak(`${p.terms.map(fmt).join(', ')}…`, locale);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const own = jumps.slice(trip.before.length);
  const frog = jumps.at(-1)?.to ?? trip.start;
  const end = problem.answer;
  const all = [...trip.points, ...trip.before.map((j) => j.from)];
  const lo = Math.min(...all) - 4;
  const hi = Math.max(...all) + 4;
  const nextSpot = trip.points[own.length + 1];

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
        hints: own.length > 0 ? 1 : 0,
        flaggedHard: flagged,
        countingGap: problem.countingGap,
      },
      problem,
    );
    if (!r.correct) {
      firstTryOk.current = false;
      window.setTimeout(() => setPhase('replay'), PACE.toReplay);
      return;
    }
    if (firstTryOk.current) round.markFirstTry();
    setPhase('right');
    setPraise((x) => (x ?? -1) + 1);
    play('correct');
    buzz();
    // The frog finishes the trip from where it is (the whole trip when nothing was tapped).
    const from = trip.tappable ? own.length : 0;
    if (!trip.tappable) setJumps(trip.before);
    const rest = trip.points.slice(from + 1).map((to, i) => ({ from: trip.points[from + i]!, to }));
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

  const slot = (
    <span className={`equation__slot ${phase === 'right' ? 'is-filled' : ''}`}>
      {phase === 'right' ? fmt(end) : entry.buffer || '?'}
    </span>
  );
  const rounding = problem.strategy.steps[0];
  const r = rounding?.t === 'gap' && problem.skill === 'B7' ? rounding.to : null;
  // Before a right answer only the start (and the sequence so far) is labelled.
  const spots =
    phase === 'right' || help.visible
      ? [...new Set([...all])]
      : [...new Set([trip.start, ...trip.before.map((j) => j.from)])];
  const dashed = trip.dashed.map((i) => i + trip.before.length);
  return shell(
    <div className="rana">
      <p className="equation" aria-live="polite">
        {p.kind === 'sequence' ? (
          <>
            <span>{p.terms.map(fmt).join(', ')}</span>, {slot}
          </>
        ) : p.kind === 'binary' ? (
          <>
            <span>
              {fmt(p.a)} {p.op === '+' ? '+' : '−'} {fmt(p.b)}
            </span>{' '}
            = {slot}
          </>
        ) : null}
      </p>
      <HelpGate
        visible={help.visible || phase === 'right' || p.kind === 'sequence'}
        onReveal={help.reveal}
      >
        <div className="rana__line">
          <FrogLine
            lo={lo}
            hi={hi}
            frog={phase === 'right' || !trip.tappable ? (jumps.at(-1)?.to ?? trip.start) : frog}
            jumps={jumps}
            spots={spots}
            dashed={phase === 'right' ? dashed : []}
            {...(phase === 'ask' && trip.tappable && help.visible && nextSpot !== undefined
              ? {
                  onLand: (n: number) => {
                    if (n !== nextSpot) return;
                    setJumps((js) => [...js, { from: frog, to: n }]);
                    play('pop');
                  },
                }
              : {})}
            maxTo={nextSpot ?? end}
            label={t('rana.title')}
            format={fmt}
          />
        </div>
      </HelpGate>
      <p className="hint">
        {phase === 'right' && r !== null
          ? t('rana.roundFix', {
              d: fmt(Math.abs(r - (rounding?.t === 'gap' ? rounding.from : r))),
            })
          : help.visible
            ? r !== null
              ? t('rana.hintRound', { r: fmt(r) })
              : t('rana.hintTens', { hopped: fmt(Math.abs(frog - trip.start)) })
            : p.kind === 'sequence'
              ? t('rana.seqPrompt')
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
