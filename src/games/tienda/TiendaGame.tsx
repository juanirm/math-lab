import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { answerRange, check, choiceSets } from '../../core/check';
import { GENERATORS } from '../../core/generators';
import { columnAdd, columnSub } from '../../core/strategies';
import type { Generator, Place, Problem, StrategyStep, SubtractionMethod } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { Button } from '../../ui/Button';
import { Segmented } from '../../ui/Segmented';
import { BaseTenBlocks, ColumnBoard, countsOf, placeShort } from '../../visuals';
import { traceReplay } from '../../features/practice/ProblemCard';
import { AnswerInput } from '../shared/AnswerInput';
import { Choices } from '../shared/Choices';
import { Feedback } from '../shared/Feedback';
import { GameShell } from '../shared/GameShell';
import { HelpGate } from '../shared/HelpGate';
import { Replay } from '../shared/Replay';
import { stepSentence } from '../shared/narration';
import { useAnswerEntry } from '../shared/useAnswerEntry';
import { useFormat } from '../shared/useFormat';
import { useHelp } from '../shared/useHelp';
import { useRound, type Round } from '../shared/useRound';
import type { GameProps } from '../types';
import {
  benchAfter,
  breakDown,
  columnGroups,
  isCarryDown,
  pendingTrade,
  tradeUp,
  valueOf,
  type Counts,
} from './model';

const GEN: Record<string, Generator<unknown>> = {
  B1: GENERATORS.B1 as Generator<unknown>,
  B6: GENERATORS.B6 as Generator<unknown>,
  B8: GENERATORS.B8 as Generator<unknown>,
  B9: GENERATORS.B9 as Generator<unknown>,
};

/**
 * Tienda de Bloques (DESIGN §4.3, B1, B6, B8, B9): base-ten blocks. Build
 * numbers, read them, swap 10 units for a ten, join and take away 2-digit
 * numbers, and work column sums and subtractions with the carries
 * (*llevadas*) made visible. Original design.
 */
export function TiendaGame(props: GameProps) {
  const gen = GEN[props.level.skill]!;
  const round = useRound(gen, props.level.params, props.rng, props.rounds);
  const { onRoundEnd } = props;
  useEffect(() => {
    if (round.done) onRoundEnd({ total: round.total, correctFirstTry: round.correctFirstTry() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.done]);
  if (round.done) return null;
  return <TiendaProblem key={round.position} {...props} problem={round.problem} round={round} />;
}

type Phase = 'ask' | 'right' | 'replay';

function TiendaProblem(props: GameProps & { problem: Problem; round: Round }) {
  const { problem, round, rng, support, helpDelayMs, locale, onAttempt, onFlagHard, onExit } =
    props;
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const help = useHelp(support, helpDelayMs);
  const [phase, setPhase] = useState<Phase>('ask');
  const [flagged, setFlagged] = useState(false);
  const [praise, setPraise] = useState<number | null>(null);
  const [method, setMethod] = useState<SubtractionMethod>(props.subtractionMethod ?? 'borrow');
  const hints = useRef(0);
  const shownAt = useRef(0);
  const firstTryOk = useRef(true);
  // Build prompts on the "tens" and "big" levels: half the time the kid builds the number.
  const [make] = useState(
    () =>
      problem.prompt.kind === 'build' &&
      problem.prompt.counts.every((c) => c.count < 10) &&
      rng.chance(0.5),
  );
  const p = problem.prompt;
  const trace = useMemo(
    () =>
      p.kind === 'column'
        ? p.op === '+'
          ? columnAdd(p.a, p.b)
          : columnSub(p.a, p.b, method)
        : problem.strategy,
    [p, method, problem.strategy],
  );

  useEffect(() => {
    shownAt.current = performance.now();
    const words = locale === 'en' ? { '+': 'plus', '-': 'minus' } : { '+': 'más', '-': 'menos' };
    if (p.kind === 'binary' || p.kind === 'column')
      void speak(`${fmt(p.a)} ${words[p.op]} ${fmt(p.b)}`, locale);
    if (make) void speak(t('tienda.make', { n: fmt(problem.answer) }), locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = (response: number) => {
    if (phase !== 'ask') return;
    const r = check(problem, response);
    onAttempt(
      {
        skill: problem.skill,
        problemKey: problem.key,
        game: 'tienda',
        response,
        correct: r.correct,
        ...(r.misconception ? { misconception: r.misconception } : {}),
        latencyMs: Math.round(performance.now() - shownAt.current),
        ...help.usage(),
        hints: hints.current,
        flaggedHard: flagged,
        countingGap: problem.countingGap,
      },
      problem,
    );
    if (r.correct) {
      if (firstTryOk.current) round.markFirstTry();
      setPhase('right');
      setPraise((x) => (x ?? -1) + 1);
      play('correct');
      buzz();
      window.setTimeout(() => {
        setPraise(null);
        round.next();
      }, PACE.nextAfterRight);
    } else {
      firstTryOk.current = false;
      window.setTimeout(() => setPhase('replay'), PACE.toReplay);
    }
  };
  const helped = () => {
    hints.current += 1;
    play('pop');
  };

  const shell = (children: ReactNode) => (
    <GameShell
      title={t('tienda.title')}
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
      <div className="tienda">{children}</div>
    </GameShell>
  );

  if (phase === 'replay') {
    return shell(
      <Replay
        steps={traceReplay({ ...problem, strategy: trace }, ts, fmt)}
        locale={locale}
        onWatched={() => props.onReplayWatched(problem.skill)}
        onContinue={() => {
          round.insertSimilar(problem);
          round.next();
        }}
      />,
    );
  }

  if (p.kind === 'column') {
    return shell(
      <ColumnWork
        problem={problem}
        steps={trace.steps}
        method={method}
        onMethod={setMethod}
        help={help}
        done={phase !== 'ask'}
        answerMode={props.answerMode}
        onHint={helped}
        onFinish={finish}
        praise={praise}
      />,
    );
  }

  if (make && p.kind === 'build') {
    return shell(
      <MakeNumber
        target={problem.answer}
        places={Math.max(...p.counts.map((c) => c.place)) + 1}
        showTotal={help.visible}
        onReveal={help.reveal}
        done={phase !== 'ask'}
        onFinish={finish}
        praise={praise}
      />,
    );
  }

  return shell(
    <ReadOrSum
      problem={problem}
      help={help}
      done={phase !== 'ask'}
      rngShuffle={rng.shuffle}
      answerMode={props.answerMode}
      onHint={helped}
      onFinish={finish}
      praise={praise}
    />,
  );
}

type HelpApi = ReturnType<typeof useHelp>;

/** Read a number from blocks (B1, B8), or join/take away 2-digit numbers (B6). */
function ReadOrSum({
  problem,
  help,
  done,
  rngShuffle,
  answerMode,
  onHint,
  onFinish,
  praise,
}: {
  problem: Problem;
  help: HelpApi;
  done: boolean;
  rngShuffle: <T>(xs: readonly T[]) => T[];
  answerMode: 'choices' | 'keypad';
  onHint(): void;
  onFinish(v: number): void;
  praise: number | null;
}) {
  const { t, i18n } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const p = problem.prompt;
  const sets = useMemo(
    () => choiceSets(problem, rngShuffle, answerRange(problem)),
    [problem, rngShuffle],
  );
  const choices = help.visible ? sets.few : sets.many;
  const pickRef = useRef<(v: number) => void>(onFinish);
  // eslint-disable-next-line react-hooks/refs -- latest handler for keyboard entry
  pickRef.current = onFinish;
  const entry = useAnswerEntry({
    onSubmit: (v) => pickRef.current(v),
    enabled: !done,
    maxDigits: Math.max(2, String(problem.answer).length),
    ...(answerMode === 'choices' ? { choices } : {}),
  });

  const start: Counts = useMemo(() => {
    if (p.kind === 'build') {
      const c: number[] = [];
      p.counts.forEach((x) => (c[x.place] = x.count));
      return Array.from(c, (x) => x ?? 0);
    }
    if (p.kind === 'digit') return countsOf(p.n);
    if (p.kind === 'binary') return countsOf(p.a, 2);
    return [];
  }, [p]);
  const [bench, setBench] = useState<Counts>(start);
  const [joined, setJoined] = useState(false);
  const [taken, setTaken] = useState<Counts | null>(null);

  const slot = (
    <span className={`equation__slot ${done ? 'is-filled' : ''}`}>
      {done ? fmt(problem.answer) : entry.buffer || '?'}
    </span>
  );
  let question: ReactNode = null;
  let hint = '';
  if (p.kind === 'build') {
    question = (
      <>
        <span>
          {p.counts.map((c, i) => (
            <span key={c.place}>
              {i > 0 && ' + '}
              {fmt(c.count)}
              <small className="equation__place"> {placeShort(i18n.language, c.place)}</small>
            </span>
          ))}
        </span>{' '}
        = {slot}
      </>
    );
    hint = t('tienda.whatNumber');
  } else if (p.kind === 'digit') {
    question = (
      <span className="equation__q">
        {t('tienda.digitQ', { n: fmt(p.n), place: ts(`placeName.${p.place}`) })} {slot}
      </span>
    );
  } else if (p.kind === 'binary') {
    question = (
      <>
        <span>
          {fmt(p.a)} {p.op === '+' ? '+' : '−'} {fmt(p.b)}
        </span>{' '}
        = {slot}
      </>
    );
    hint = t(p.op === '+' ? 'tienda.sumHint' : 'tienda.takeHint');
  }

  // The bench's buttons (help actions; each counts as a hint).
  const actions: ReactNode[] = [];
  const trade = pendingTrade(bench);
  if (p.kind === 'binary' && p.op === '+' && !joined) {
    actions.push(
      <Button
        key="join"
        icon="🤝"
        onClick={() => {
          onHint();
          setJoined(true);
          setBench(countsOf(p.a, 2).map((n, i) => n + (countsOf(p.b, 2)[i] ?? 0)));
        }}
      >
        {t('tienda.join')}
      </Button>,
    );
  }
  if (trade !== null && (p.kind !== 'binary' || joined)) {
    actions.push(
      <Button
        key="trade"
        variant="primary"
        icon="🔁"
        onClick={() => {
          onHint();
          setBench(tradeUp(bench, trade));
        }}
      >
        {t('tienda.trade', {
          from: ts(`placeName.${trade}`),
          to: ts(`placeOne.${(trade + 1) as Place}`),
        })}
      </Button>,
    );
  }
  if (p.kind === 'binary' && p.op === '-' && !taken) {
    const need = countsOf(p.b, 2);
    if ((bench[0] ?? 0) < need[0]!) {
      actions.push(
        <Button
          key="break"
          icon="🔨"
          onClick={() => {
            onHint();
            setBench(breakDown(bench, 1));
          }}
        >
          {t('tienda.break', { from: ts('placeOne.1'), to: ts('placeName.0') })}
        </Button>,
      );
    } else {
      actions.push(
        <Button
          key="take"
          variant="primary"
          icon="➖"
          onClick={() => {
            onHint();
            setTaken(need);
            setBench(bench.map((n, i) => n - (need[i] ?? 0)));
          }}
        >
          {t('tienda.takeAway', { n: fmt(p.b) })}
        </Button>,
      );
    }
  }

  const blocks =
    p.kind === 'binary' && p.op === '+' && !joined ? (
      <div className="trays">
        <BaseTenBlocks counts={countsOf(p.a, 2)} label={fmt(p.a)} small />
        <span className="trays__second">
          <span className="trays__op">+</span>
          <BaseTenBlocks counts={countsOf(p.b, 2)} label={fmt(p.b)} small />
        </span>
      </div>
    ) : (
      <BaseTenBlocks
        counts={bench}
        removed={taken ?? []}
        places={start.length}
        highlight={p.kind === 'digit' ? p.place : null}
        label={hint}
      />
    );

  return (
    <>
      <p className="equation" aria-live="polite">
        {question}
      </p>
      <HelpGate visible={help.visible || done} onReveal={help.reveal}>
        <div className="tienda__bench">
          {blocks}
          {!done && actions.length > 0 && <div className="row row--center">{actions}</div>}
        </div>
      </HelpGate>
      {hint && <p className="hint">{hint}</p>}
      <Feedback praise={praise} />
      <AnswerInput
        mode={answerMode}
        choices={choices}
        buffer={entry.buffer}
        press={entry.press}
        onPick={onFinish}
        disabled={done}
      />
    </>
  );
}

/** "Construye el 47": add and remove blocks, then check (B1, B8). */
function MakeNumber({
  target,
  places,
  showTotal,
  onReveal,
  done,
  onFinish,
  praise,
}: {
  target: number;
  places: number;
  showTotal: boolean;
  onReveal(): void;
  done: boolean;
  onFinish(v: number): void;
  praise: number | null;
}) {
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const [bench, setBench] = useState<Counts>(() => Array.from({ length: places }, () => 0));
  const change = (place: number, d: number) => {
    play('pop');
    setBench((b) => b.map((n, i) => (i === place ? Math.max(0, Math.min(19, n + d)) : n)));
  };
  const total = valueOf(bench);
  return (
    <>
      <h2 className="game__prompt tienda__make">{t('tienda.make', { n: fmt(target) })}</h2>
      <BaseTenBlocks counts={bench} places={places} label={fmt(total)} />
      <p className="tienda__total" aria-live="polite">
        {showTotal || done ? t('tienda.total', { n: fmt(total) }) : ''}
      </p>
      <div className="tienda__shelf">
        {Array.from({ length: places }, (_, i) => places - 1 - i).map((place) => (
          <div key={place} className={`tienda__stock tienda__stock--p${place}`}>
            <button
              type="button"
              className="tienda__btn"
              disabled={done || bench[place] === 0}
              aria-label={t('tienda.remove', { name: ts(`placeOne.${place as Place}`) })}
              onClick={() => change(place, -1)}
            >
              −
            </button>
            <span className="tienda__stock-name">{ts(`placeName.${place as Place}`)}</span>
            <button
              type="button"
              className="tienda__btn tienda__btn--add"
              disabled={done}
              aria-label={t('tienda.add', { name: ts(`placeOne.${place as Place}`) })}
              onClick={() => change(place, +1)}
            >
              +
            </button>
          </div>
        ))}
      </div>
      <Feedback praise={praise} />
      <div className="row row--center">
        {!showTotal && !done && (
          <Button variant="ghost" icon="👀" onClick={onReveal}>
            {t('peek')}
          </Button>
        )}
        <Button
          variant="primary"
          size="lg"
          icon="✓"
          disabled={done || total === 0}
          onClick={() => onFinish(total)}
        >
          {t('ok')}
        </Button>
      </div>
    </>
  );
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

/** Column sums and subtractions, one column at a time, units first (B9). */
function ColumnWork({
  problem,
  steps,
  method,
  onMethod,
  help,
  done,
  answerMode,
  onHint,
  onFinish,
  praise,
}: {
  problem: Problem;
  steps: StrategyStep[];
  method: SubtractionMethod;
  onMethod(m: SubtractionMethod): void;
  help: HelpApi;
  done: boolean;
  answerMode: 'choices' | 'keypad';
  onHint(): void;
  onFinish(v: number): void;
  praise: number | null;
}) {
  const { t, i18n } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const tp = useTranslation('parent').t;
  const fmt = useFormat();
  const p = problem.prompt as Extract<Problem['prompt'], { kind: 'column' }>;
  const groups = useMemo(() => columnGroups(steps), [steps]);
  const [k, setK] = useState(0);
  const [shown, setShown] = useState<StrategyStep[]>([]);
  const [borrowShown, setBorrowShown] = useState(false);
  const g = groups[k];

  // The last carry comes down by itself; then the sum is done.
  useEffect(() => {
    if (done) return;
    if (g && isCarryDown(g)) {
      const id = window.setTimeout(() => {
        setShown((s) => [...s, g.col]);
        setK(k + 1);
      }, 500);
      return () => window.clearTimeout(id);
    }
    if (!g && k > 0) onFinish(problem.answer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);

  const pick = (d: number) => {
    if (!g || done) return;
    const ok = d === g.col.digit || (p.op === '+' && d === g.col.value);
    if (!ok) {
      const f = 10 ** g.col.place;
      onFinish(problem.answer - g.col.digit * f + (d % 10) * f);
      return;
    }
    const sentence = stepSentence(g.col, ts, fmt);
    void speak(sentence, i18n.language);
    play('pop');
    setShown((s) => [...s, ...(borrowShown ? [] : g.pre), g.col]);
    setBorrowShown(false);
    setK(k + 1);
  };
  const pickRef = useRef(pick);
  // eslint-disable-next-line react-hooks/refs -- latest handler for keyboard entry
  pickRef.current = pick;
  const entry = useAnswerEntry({
    onSubmit: (v) => pickRef.current(v),
    enabled: !done && !!g,
    ...(answerMode === 'choices' ? { choices: DIGITS } : {}),
  });

  const place = g?.col.place ?? null;
  // The trays follow the work: borrows break blocks; *me llevo una* shows
  // its extra ten (and the one more below) while that column is worked.
  const places = Math.max(String(p.a).length, String(p.b).length);
  const bench = benchAfter(p.a, p.b, places, [
    ...shown,
    ...(g && !done && p.op === '-' && method === 'equal' ? [g.col] : []),
  ]);
  return (
    <>
      {p.op === '-' && k === 0 && !done && (
        <Segmented
          label={t('tienda.method')}
          value={method}
          options={[
            { value: 'borrow', label: tp('profiles.subBorrow') },
            { value: 'equal', label: tp('profiles.subEqual') },
          ]}
          onChange={onMethod}
        />
      )}
      <ColumnBoard
        op={p.op}
        a={p.a}
        b={p.b}
        steps={shown}
        now={done ? null : place}
        typing={entry.buffer}
        label={`${fmt(p.a)} ${p.op === '+' ? '+' : '−'} ${fmt(p.b)}`}
      />
      {!done && g && g.pre.length > 0 && !borrowShown && (
        <Button
          icon="🔨"
          onClick={() => {
            onHint();
            setBorrowShown(true);
            setShown((s) => [...s, ...g.pre]);
          }}
        >
          {t('tienda.break', {
            from: ts(`placeOne.${(g.col.place + 1) as Place}`),
            to: ts(`placeName.${g.col.place}`),
          })}
        </Button>
      )}
      <HelpGate visible={help.visible || done} onReveal={help.reveal}>
        <div className={`trays ${places >= 3 ? 'trays--big' : ''}`}>
          <BaseTenBlocks counts={bench.top} highlight={place} label={fmt(p.a)} small />
          <span className="trays__second">
            <span className="trays__op">{p.op === '+' ? '+' : '−'}</span>
            <BaseTenBlocks counts={bench.bottom} highlight={place} label={fmt(p.b)} small />
          </span>
        </div>
      </HelpGate>
      <p className="hint">
        {place !== null && !done
          ? `${ts(`placeTitle.${place}`)}${place === 0 ? ` · ${t('tienda.colHint')}` : ''}`
          : ''}
      </p>
      <Feedback praise={praise} />
      <div className="tienda__digits">
        {answerMode === 'keypad' ? (
          <AnswerInput
            mode="keypad"
            choices={DIGITS}
            buffer={entry.buffer}
            press={entry.press}
            onPick={pick}
            disabled={done || !g}
          />
        ) : (
          <Choices values={DIGITS} onPick={pick} disabled={done || !g} />
        )}
      </div>
    </>
  );
}
