import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { check, choiceSets } from '../../core/check';
import type { AttemptInput } from '../../core/attempts';
import type { Rng } from '../../core/rng';
import type { Problem, StrategyStep, SupportLevel } from '../../core/types';
import { AnswerInput } from '../../games/shared/AnswerInput';
import { Feedback } from '../../games/shared/Feedback';
import { HelpGate } from '../../games/shared/HelpGate';
import { Quantity } from '../../games/shared/Quantity';
import { Replay, type ReplayStep } from '../../games/shared/Replay';
import { stepSentence, traceSentences } from '../../games/shared/narration';
import { useAnswerEntry } from '../../games/shared/useAnswerEntry';
import { useFormat } from '../../games/shared/useFormat';
import { useHelp } from '../../games/shared/useHelp';
import { buzz, play } from '../../juice/sound';
import { PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { Button } from '../../ui/Button';
import { addendsFill, BondDiagram, fivesFill, NumberLine, TenFrame } from '../../visuals';

interface Props {
  problem: Problem;
  rng: Rng;
  support: SupportLevel;
  helpDelayMs: number | null;
  answerMode: 'choices' | 'keypad';
  locale: string;
  game: string;
  /** Placement: no help, no replay, and an "I don't know" button. */
  placement?: boolean;
  /** Homework with the help switched off: numbers only, no picture. */
  noHelp?: boolean;
  flagged: boolean;
  onAttempt(a: AttemptInput): void;
  onReplayWatched(): void;
  /** Called when the problem is over (after the praise or the replay). */
  onDone(correct: boolean): void;
}

/** Any problem from the engine, with its picture as time-delay help. */
export function ProblemCard(props: Props) {
  const { problem, rng, support, helpDelayMs, answerMode, locale, placement, onAttempt, onDone } =
    props;
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const bare = placement || props.noHelp;
  const help = useHelp(bare ? 'numbers' : support, bare ? null : helpDelayMs);
  const [phase, setPhase] = useState<'ask' | 'right' | 'replay'>('ask');
  const [flashOn, setFlashOn] = useState(problem.prompt.kind === 'count');
  const shownAt = useRef(0);
  const pickRef = useRef<(v: number) => void>(() => undefined);
  const range: [number, number] =
    problem.prompt.kind === 'missing' ? [0, problem.prompt.total] : [0, 20];
  const sets = useMemo(() => choiceSets(problem, rng.shuffle, range), [problem, rng]); // eslint-disable-line react-hooks/exhaustive-deps
  const choices = help.visible ? sets.few : sets.many;
  const entry = useAnswerEntry({
    onSubmit: (v) => pickRef.current(v),
    enabled: phase === 'ask',
    ...(answerMode === 'choices' ? { choices } : {}),
  });

  useEffect(() => {
    shownAt.current = performance.now();
    const q = problem.prompt;
    if (q.kind === 'binary') {
      const words = locale === 'en' ? { '+': 'plus', '-': 'minus' } : { '+': 'más', '-': 'menos' };
      void speak(`${fmt(q.a)} ${words[q.op]} ${fmt(q.b)}`, locale);
    }
    if (problem.prompt.kind === 'count') {
      const id = window.setTimeout(() => setFlashOn(false), 2000);
      return () => window.clearTimeout(id);
    }
    // once per problem
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problem]);

  const submit = (value: number | null) => {
    if (phase !== 'ask') return;
    const r = value === null ? { correct: false } : check(problem, value);
    onAttempt({
      skill: problem.skill,
      problemKey: problem.key,
      game: props.game,
      response: value ?? -1,
      correct: r.correct,
      ...('misconception' in r && r.misconception ? { misconception: r.misconception } : {}),
      latencyMs: Math.round(performance.now() - shownAt.current),
      ...help.usage(),
      hints: 0,
      flaggedHard: props.flagged,
      countingGap: problem.countingGap,
    });
    if (r.correct) {
      setPhase('right');
      play('correct');
      buzz();
      window.setTimeout(() => onDone(true), placement ? PACE.placementNext : PACE.nextAfterRight);
    } else if (placement) {
      window.setTimeout(() => onDone(false), PACE.placementWrong);
    } else {
      window.setTimeout(() => setPhase('replay'), PACE.toReplay);
    }
  };
  // eslint-disable-next-line react-hooks/refs -- latest submit for keyboard entry, read only in handlers
  pickRef.current = submit;

  if (phase === 'replay') {
    return (
      <Replay
        steps={traceReplay(problem, ts, fmt)}
        locale={locale}
        onWatched={props.onReplayWatched}
        onContinue={() => onDone(false)}
      />
    );
  }

  const p = problem.prompt;
  return (
    <div className="pcard">
      {p.kind === 'count' ? (
        <div className={`flash__stage ${flashOn || phase === 'right' ? 'is-visible' : ''}`}>
          {flashOn || phase === 'right' ? (
            <Quantity n={p.n} arrangement={p.arrangement} label="" />
          ) : (
            <span className="pcard__q">{t('flash.prompt')}</span>
          )}
        </div>
      ) : (
        <>
          <p className="equation" aria-live="polite">
            <Expr
              problem={problem}
              slot={phase === 'right' ? fmt(problem.answer) : entry.buffer || '?'}
              filled={phase === 'right'}
            />
          </p>
          {!bare && (
            <HelpGate visible={help.visible || phase === 'right'} onReveal={help.reveal}>
              <ProblemPicture problem={problem} />
            </HelpGate>
          )}
        </>
      )}
      <Feedback praise={phase === 'right' ? 0 : null} />
      <AnswerInput
        mode={answerMode}
        choices={choices}
        buffer={entry.buffer}
        press={entry.press}
        onPick={submit}
        disabled={phase !== 'ask'}
      />
      {placement && phase === 'ask' && (
        <Button variant="ghost" icon="🤷" onClick={() => submit(null)}>
          {t('dontKnow')}
        </Button>
      )}
    </div>
  );
}

function Expr({ problem, slot, filled }: { problem: Problem; slot: string; filled: boolean }) {
  const fmt = useFormat();
  const p = problem.prompt;
  const box = <span className={`equation__slot ${filled ? 'is-filled' : ''}`}>{slot}</span>;
  if (p.kind === 'missing')
    return (
      <>
        <span>{fmt(p.total)}</span> = <span>{fmt(p.known)}</span> + {box}
      </>
    );
  if (p.kind === 'binary')
    return (
      <>
        <span>
          {fmt(p.a)} {p.op === '+' ? '+' : '−'} {fmt(p.b)}
        </span>{' '}
        = {box}
      </>
    );
  if (p.kind === 'half')
    return (
      <>
        <span>½ × {fmt(p.n)}</span> = {box}
      </>
    );
  return box;
}

/** The picture for any problem (static: the games have the hands-on versions). */
function ProblemPicture({ problem }: { problem: Problem }) {
  const p = problem.prompt;
  if (p.kind === 'missing' && p.total <= 10) {
    return (
      <TenFrame
        cells={Array.from({ length: p.total }, (_, i) => (i < p.known ? 'a' : null))}
        ghost={Array.from({ length: p.total - p.known }, (_, k) => p.known + k)}
        label=""
      />
    );
  }
  if (p.kind === 'missing')
    return <BondDiagram whole={p.total} parts={[p.known, null]} highlight={1} label="" />;
  if (p.kind === 'half') return <TenFrame cells={fivesFill(Math.min(p.n, 10))} label="" />;
  if (p.kind === 'binary' && p.op === '+' && p.a + p.b <= 20) {
    const big = Math.max(p.a, p.b);
    const small = Math.min(p.a, p.b);
    return (
      <div className="puente__frames">
        <TenFrame cells={addendsFill(big, 0)} label="" cell={48} />
        <TenFrame cells={addendsFill(0, small)} label="" cell={48} />
      </div>
    );
  }
  if (p.kind === 'binary' && p.op === '-' && p.a <= 20) {
    return (
      <div className="puente__frames">
        <TenFrame cells={fivesFill(Math.min(p.a, 10))} label="" cell={48} />
        <TenFrame cells={addendsFill(0, Math.max(0, p.a - 10))} label="" cell={48} />
      </div>
    );
  }
  return null;
}

/**
 * A replay for any trace: bond diagrams for splits, a number line for the
 * jumps (used by practice and by "¿Cómo se hace?").
 */
export function traceReplay(
  problem: Pick<Problem, 'strategy' | 'prompt'>,
  ts: Parameters<typeof traceSentences>[1],
  fmt: (n: number) => string,
): ReplayStep[] {
  const steps = problem.strategy.steps;
  const p = problem.prompt;
  if (p.kind === 'count') {
    return steps.map((s) => ({
      sentence: stepSentence(s, ts, fmt),
      visual: <Quantity n={p.n} arrangement={p.arrangement} label="" />,
    }));
  }
  const jumps: { from: number; to: number; label: string }[] = [];
  const marks = new Set<number>();
  return steps.map((s: StrategyStep) => {
    const sentence = stepSentence(s, ts, fmt);
    if (s.t === 'split') {
      return {
        sentence,
        visual: (
          <BondDiagram
            whole={s.whole}
            parts={s.parts}
            highlight={0}
            label={sentence}
            format={fmt}
          />
        ),
      };
    }
    if (
      (s.t === 'add' || s.t === 'sub') &&
      !(s.a < 10 && s.b < 10 && p.kind === 'binary' && problem.strategy.strategy === 'count-up')
    ) {
      jumps.push({ from: s.a, to: s.result, label: `${s.t === 'add' ? '+' : '−'}${fmt(s.b)}` });
      marks.add(s.a).add(s.result);
    }
    if (s.t === 'gap') {
      marks.add(s.from).add(s.to);
      if (problem.strategy.strategy === 'count-up')
        jumps.push({ from: s.from, to: s.to, label: `+${fmt(s.gap)}` });
    }
    const all = [...marks];
    if (!all.length) return { sentence, visual: <p className="equation">{sentence}</p> };
    const min = Math.min(...all);
    const max = Math.max(...all);
    return {
      sentence,
      visual: (
        <NumberLine
          min={min - Math.max(1, Math.round((max - min) * 0.1))}
          max={max + Math.max(1, Math.round((max - min) * 0.1))}
          marks={all}
          emphasize={all.find((m) => m % 10 === 0 && m !== 0)}
          jumps={[...jumps]}
          label={sentence}
          format={fmt}
          width={560}
        />
      ),
    };
  });
}
