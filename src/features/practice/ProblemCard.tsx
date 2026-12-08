import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { answerRange, check, choiceSets } from '../../core/check';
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
import {
  measureFormatter,
  plainClock,
  useClock,
  useFormat,
  useMeasure,
  useMoney,
  type ClockFormat,
  type MeasureFormat,
} from '../../games/shared/useFormat';
import {
  choiceFormat as measureChoiceFormat,
  isMeasurePrompt,
  measureHelpBeat,
  measureQuestion,
  stepUnit,
} from '../../games/measure/model';
import { MeasurePicture } from '../../games/measure/MeasurePicture';
import { MeasureStage } from '../../games/measure/MeasureStage';
import {
  choiceFormat,
  helpBeat,
  isTimePrompt,
  knobStep,
  timeQuestion,
} from '../../games/clock/model';
import { SetClock } from '../../games/clock/SetClock';
import {
  choiceLabel,
  findOverlay,
  geoHelpBeat,
  geoOverlay,
  geoQuestion,
  isShapePrompt,
} from '../../games/geo/model';
import { geoReplay } from '../../games/geo/replay';
import { TimePicture } from '../../games/clock/TimePicture';
import { isMoneyPrompt, walletFor } from '../../games/money/model';
import { MoneyPicture } from '../../games/money/MoneyPicture';
import { PayTray } from '../../games/money/PayTray';
import { useHelp } from '../../games/shared/useHelp';
import { beatOfStep, isTimes } from '../../games/times/model';
import { TimesPicture } from '../../games/times/TimesPicture';
import { buzz, play } from '../../juice/sound';
import { PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { Button } from '../../ui/Button';
import {
  Clock,
  DigitalClock,
  MoneyPiece,
  MoneyRow,
  ShapeFigure,
  useMoneyScale,
} from '../../visuals';
import {
  addendsFill,
  BaseTenBlocks,
  BondDiagram,
  ColumnBoard,
  countsOf,
  DropLine,
  fivesFill,
  NumberLine,
  placeShort,
  TenFrame,
} from '../../visuals';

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
  /** The replay's button (default "Probar una parecida"). */
  continueLabel?: string;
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
  const money = useMoney();
  const size = useMoneyScale();
  const clock = useClock();
  const measure = useMeasure();
  const isMoney = isMoneyPrompt(problem.prompt);
  const isMeasure = isMeasurePrompt(problem.prompt);
  const isTime = isTimePrompt(problem.prompt);
  const isShape = isShapePrompt(problem.prompt);
  // Amounts with a comma are chosen, not typed (DECISIONS 2026-12-07-021);
  // times too (DECISIONS 2026-12-07-024), the names of shapes, and amounts
  // with a unit (DECISIONS 2026-12-07-038).
  const mode = isMoney || isTime || isShape || isMeasure ? 'choices' : answerMode;
  const choiceText = isMoney
    ? money
    : isTimePrompt(problem.prompt)
      ? choiceFormat(problem.prompt, clock)
      : isShapePrompt(problem.prompt)
        ? choiceLabel(problem.prompt, ts, fmt)
        : isMeasurePrompt(problem.prompt)
          ? measureChoiceFormat(problem.prompt, measure)
          : undefined;
  const bare = placement || props.noHelp;
  const help = useHelp(bare ? 'numbers' : support, bare ? null : helpDelayMs);
  const [phase, setPhase] = useState<'ask' | 'right' | 'replay'>('ask');
  const [flashOn, setFlashOn] = useState(problem.prompt.kind === 'count');
  const shownAt = useRef(0);
  const pickRef = useRef<(v: number) => void>(() => undefined);
  const range = answerRange(problem);
  const [drop, setDrop] = useState<number | null>(null);
  const sets = useMemo(() => choiceSets(problem, rng.shuffle, range), [problem, rng]); // eslint-disable-line react-hooks/exhaustive-deps
  const choices = help.visible ? sets.few : sets.many;
  const entry = useAnswerEntry({
    onSubmit: (v) => pickRef.current(v),
    enabled: phase === 'ask',
    maxDigits: Math.max(2, String(problem.answer).length),
    ...(mode === 'choices' ? { choices } : {}),
  });

  useEffect(() => {
    shownAt.current = performance.now();
    const q = problem.prompt;
    if (q.kind === 'binary') {
      const words = locale === 'en' ? { '+': 'plus', '-': 'minus' } : { '+': 'más', '-': 'menos' };
      void speak(`${fmt(q.a)} ${words[q.op]} ${fmt(q.b)}`, locale);
    }
    if (q.kind === 'column') {
      const words = locale === 'en' ? { '+': 'plus', '-': 'minus' } : { '+': 'más', '-': 'menos' };
      void speak(`${fmt(q.a)} ${words[q.op]} ${fmt(q.b)}`, locale);
    }
    if (q.kind === 'locate') void speak(t('donde.spoken', { n: fmt(q.n) }), locale);
    if (isMoneyPrompt(q)) void speak(moneyQuestion(q, t, money), locale);
    if (isTimePrompt(q)) void speak(timeQuestion(q, t, clock), locale);
    if (isShapePrompt(q)) void speak(geoQuestion(q, problem.answer, t), locale);
    if (isMeasurePrompt(q)) void speak(measureQuestion(q, t, ts, measure), locale);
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
        steps={traceReplay(problem, ts, fmt, money, clock, measure)}
        locale={locale}
        onWatched={props.onReplayWatched}
        onContinue={() => onDone(false)}
        {...(props.continueLabel ? { continueLabel: props.continueLabel } : {})}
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
      ) : p.kind === 'locate' ? (
        <>
          <h2 className="game__prompt">{t('donde.prompt', { n: fmt(p.n) })}</h2>
          <DropLine
            min={p.min}
            max={p.max}
            value={drop}
            target={phase === 'right' ? p.n : null}
            {...(phase === 'ask' ? { onDrop: setDrop } : {})}
            label={t('donde.prompt', { n: fmt(p.n) })}
            format={fmt}
          />
          {phase === 'ask' && (
            <Button
              variant="primary"
              size="lg"
              icon="📍"
              disabled={drop === null}
              onClick={() => drop !== null && submit(drop)}
            >
              {t('ok')}
            </Button>
          )}
        </>
      ) : isShapePrompt(p) ? (
        <>
          <h2 className="game__prompt">{geoQuestion(p, problem.answer, t)}</h2>
          {!p.find && (
            <ShapeFigure
              figure={p.figure}
              // The help draws what to look at, but not the name.
              overlay={!bare && help.visible ? geoOverlay(problem, geoHelpBeat(problem)) : {}}
              label={geoQuestion(p, problem.answer, t)}
            />
          )}
          {!bare && !help.visible && (
            <Button variant="ghost" icon="👀" onClick={help.reveal}>
              {t('peek')}
            </Button>
          )}
        </>
      ) : isTimePrompt(p) ? (
        <>
          <h2 className="game__prompt">{timeQuestion(p, t, clock)}</h2>
          {p.kind === 'clock' &&
            (!bare && help.visible ? (
              // The help is the same clock, with the hands explained (not the answer).
              <TimePicture problem={problem} beat={2} label="" clock={clock} />
            ) : (
              <Clock time={p.time} label={timeQuestion(p, t, clock)} />
            ))}
          {p.kind === 'clock' && !bare && !help.visible && (
            <Button variant="ghost" icon="👀" onClick={help.reveal}>
              {t('peek')}
            </Button>
          )}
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
          {!bare && p.kind !== 'clock' && (
            <HelpGate visible={help.visible} onReveal={help.reveal}>
              <TimePicture
                problem={problem}
                beat={helpBeat(problem)}
                label=""
                clock={clock}
                small={p.kind === 'setClock'}
              />
            </HelpGate>
          )}
          {phase === 'right' && (
            <p className="pricetag is-answer">{choiceFormat(p, clock)(problem.answer)}</p>
          )}
        </>
      ) : isMeasurePrompt(p) ? (
        <>
          <h2 className="game__prompt">{measureQuestion(p, t, ts, measure)}</h2>
          <MeasureStage
            problem={problem}
            helpOn={!bare && help.visible}
            label={measureQuestion(p, t, ts, measure)}
            m={measure}
          />
          {!bare && (
            <HelpGate visible={help.visible} onReveal={help.reveal}>
              <MeasurePicture
                problem={problem}
                beat={measureHelpBeat(problem)}
                label=""
                m={measure}
              />
            </HelpGate>
          )}
          {phase === 'right' && (
            <p className="pricetag is-answer">{measureChoiceFormat(p, measure)(problem.answer)}</p>
          )}
        </>
      ) : isMoneyPrompt(p) ? (
        <>
          <h2 className="game__prompt">{moneyQuestion(p, t, money)}</h2>
          {p.kind === 'money' && (
            <MoneyRow pieces={p.items} label={moneyQuestion(p, t, money)} scale={size.purse} />
          )}
          {p.kind === 'pay' && <p className="pricetag">{money(p.price)}</p>}
          {p.kind === 'change' && (
            <div className="moneygame__deal">
              <p className="pricetag">{money(p.price)}</p>
              <span className="moneygame__with">{t('vuelta.with')}</span>
              <MoneyPiece cents={p.paid} scale={size.purse} />
            </div>
          )}
          {!bare && (
            <HelpGate visible={help.visible || phase === 'right'} onReveal={help.reveal}>
              <MoneyPicture
                problem={problem}
                beat={problem.strategy.steps.length}
                label=""
                money={money}
              />
            </HelpGate>
          )}
          {phase === 'right' && <p className="pricetag is-answer">{money(problem.answer)}</p>}
        </>
      ) : (
        <>
          {p.kind === 'column' && <ColumnBoard op={p.op} a={p.a} b={p.b} steps={[]} label="" />}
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
      {p.kind === 'setClock' ? (
        <SetClock
          step={knobStep(problem)}
          disabled={phase !== 'ask'}
          label={timeQuestion(p, t, clock)}
          onSubmit={submit}
        />
      ) : p.kind === 'pay' ? (
        <PayTray
          pieces={walletFor(problem)}
          money={money}
          showTotal={!bare && support !== 'numbers'}
          disabled={phase !== 'ask'}
          submitLabel={t('money.pay')}
          submitIcon="🛒"
          onSubmit={submit}
        />
      ) : (
        p.kind !== 'locate' && (
          <AnswerInput
            mode={mode}
            choices={choices}
            buffer={entry.buffer}
            press={entry.press}
            onPick={submit}
            disabled={phase !== 'ask'}
            {...(choiceText ? { format: choiceText } : {})}
            {...(isShapePrompt(p) && p.find
              ? {
                  render: (v: number) => (
                    <ShapeFigure
                      figure={p.find![p.options.indexOf(v)]!}
                      overlay={!bare && help.visible ? findOverlay(p, v) : {}}
                      label={choiceText ? choiceText(v) : ''}
                      small
                    />
                  ),
                }
              : {})}
          />
        )
      )}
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
  if (p.kind === 'build') return <BuildExpr counts={p.counts} box={box} />;
  if (p.kind === 'digit') return <DigitExpr n={p.n} place={p.place} box={box} />;
  if (p.kind === 'sequence')
    return (
      <>
        <span>{p.terms.map(fmt).join(', ')}</span>, {box}
      </>
    );
  if (p.kind === 'column')
    return (
      <>
        <span>
          {fmt(p.a)} {p.op === '+' ? '+' : '−'} {fmt(p.b)}
        </span>{' '}
        = {box}
      </>
    );
  if (p.kind === 'groups' || p.kind === 'times' || p.kind === 'divide') {
    const [a, b] = p.kind === 'groups' ? [p.groups, p.size] : [p.a, p.b];
    return (
      <>
        <span>
          {fmt(a)} {p.kind === 'divide' ? '÷' : '×'} {fmt(b)}
        </span>{' '}
        = {box}
      </>
    );
  }
  return box;
}

/** "4 D + 7 U = ?" (school initials; the picture shows the blocks). */
function BuildExpr({
  counts,
  box,
}: {
  counts: { place: number; count: number }[];
  box: ReactNode;
}) {
  const fmt = useFormat();
  const { i18n } = useTranslation();
  return (
    <>
      <span>
        {counts.map((c, i) => (
          <span key={c.place}>
            {i > 0 && ' + '}
            {fmt(c.count)}
            <small className="equation__place"> {placeShort(i18n.language, c.place)}</small>
          </span>
        ))}
      </span>{' '}
      = {box}
    </>
  );
}

function DigitExpr({ n, place, box }: { n: number; place: number; box: ReactNode }) {
  const fmt = useFormat();
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  return (
    <span className="equation__q">
      {t('tienda.digitQ', { n: fmt(n), place: ts(`placeName.${place as 0}`) })} {box}
    </span>
  );
}

/** Blocks for a whole number problem: one tray per number. */
function Trays({ ns, label }: { ns: number[]; label: string }) {
  return (
    <div className="trays">
      {ns.map((n, i) => (
        <BaseTenBlocks key={i} counts={countsOf(n)} label={label} small={ns.length > 1} />
      ))}
    </div>
  );
}

/** The picture for any problem (static: the games have the hands-on versions). */
function ProblemPicture({ problem }: { problem: Problem }) {
  const p = problem.prompt;
  const fmt = useFormat();
  if (isTimes(p)) return <TimesPicture problem={problem} beat={0} label="" format={fmt} />;
  if (p.kind === 'build') {
    const counts: number[] = [];
    p.counts.forEach((c) => (counts[c.place] = c.count));
    return <BaseTenBlocks counts={Array.from(counts, (c) => c ?? 0)} label="" />;
  }
  if (p.kind === 'digit')
    return <BaseTenBlocks counts={countsOf(p.n)} highlight={p.place} label="" />;
  if (p.kind === 'sequence') {
    const step = p.terms[1]! - p.terms[0]!;
    const all = [...p.terms];
    return (
      <NumberLine
        min={Math.min(...all) - 5}
        max={Math.max(...all) + 15}
        marks={all}
        jumps={all.slice(1).map((n, i) => ({
          from: all[i]!,
          to: n,
          label: `${step > 0 ? '+' : '−'}10`,
        }))}
        label=""
        format={fmt}
      />
    );
  }
  if (p.kind === 'column') return <Trays ns={[p.a, p.b]} label="" />;
  if (p.kind === 'binary' && Math.max(p.a, p.b) >= 20) {
    return <Trays ns={p.op === '+' ? [p.a, p.b] : [p.a]} label="" />;
  }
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
  money: (cents: number) => string = (c) => `${fmt(c / 100)} €`,
  clock: ClockFormat = plainClock,
  measure: MeasureFormat = measureFormatter(fmt),
): ReplayStep[] {
  const steps = problem.strategy.steps;
  const p = problem.prompt;
  if (isShapePrompt(p)) return geoReplay(problem, ts, fmt);
  if (isMeasurePrompt(p)) {
    // Measuring steps are amounts with a unit.
    const say = { m: measure, unit: stepUnit(p) };
    return steps.map((s, i) => {
      const sentence = stepSentence(s, ts, fmt, undefined, say);
      return {
        sentence,
        visual: <MeasurePicture problem={problem} beat={i + 1} label={sentence} m={measure} />,
      };
    });
  }
  if (isTimePrompt(p)) {
    // Time steps are times and minutes: they are read with the clock formatter.
    return steps.map((s, i) => {
      const sentence = stepSentence(s, ts, fmt, clock);
      return {
        sentence,
        visual: (
          <TimePicture
            problem={{ prompt: p, answer: problem.strategy.result }}
            beat={i + 1}
            label={sentence}
            clock={clock}
          />
        ),
      };
    });
  }
  if (isMoneyPrompt(p)) {
    // Money steps are in cents: they are read with the money formatter.
    return steps.map((s, i) => {
      const sentence = stepSentence(s, ts, money);
      return {
        sentence,
        visual: <MoneyPicture problem={problem} beat={i + 1} label={sentence} money={money} />,
      };
    });
  }
  if (p.kind === 'count') {
    return steps.map((s) => ({
      sentence: stepSentence(s, ts, fmt),
      visual: <Quantity n={p.n} arrangement={p.arrangement} label="" />,
    }));
  }
  if (isTimes(p)) {
    return steps.map((s, i) => {
      const sentence = stepSentence(s, ts, fmt);
      return {
        sentence,
        visual: (
          <TimesPicture
            problem={problem}
            beat={beatOfStep(problem, i)}
            label={sentence}
            format={fmt}
          />
        ),
      };
    });
  }
  const kind = problem.strategy.strategy;
  if (p.kind === 'locate') {
    return steps.map((s, i) => ({
      sentence: stepSentence(s, ts, fmt),
      visual: (
        <DropLine
          min={p.min}
          max={p.max}
          value={null}
          target={i === steps.length - 1 ? p.n : null}
          landmarks={steps.slice(0, i + 1).flatMap((x) => (x.t === 'between' ? [x.lo, x.hi] : []))}
          label=""
          format={fmt}
        />
      ),
    }));
  }
  if (kind.startsWith('column-') && (p.kind === 'column' || p.kind === 'binary')) {
    return steps.map((s, i) => {
      const done = steps.slice(0, i + 1);
      const now = s.t === 'col' || s.t === 'borrow' ? s.place : null;
      return {
        sentence: stepSentence(s, ts, fmt),
        visual: (
          <ColumnBoard op={p.op} a={p.a} b={p.b} steps={done} now={now} label="" format={fmt} />
        ),
      };
    });
  }
  if (kind === 'place-value') {
    return steps.map((s) => {
      const sentence = stepSentence(s, ts, fmt);
      let counts: number[] = [];
      if (p.kind === 'build') {
        p.counts.forEach((c) => (counts[c.place] = c.count));
        counts = Array.from(counts, (c) => c ?? 0);
      }
      if (s.t === 'place' || s.t === 'digit') counts = countsOf(s.n);
      const highlight = s.t === 'digit' ? s.place : s.t === 'trade' ? s.place : null;
      return {
        sentence,
        visual: <BaseTenBlocks counts={counts} highlight={highlight} label={sentence} />,
      };
    });
  }
  if (kind === 'split-tens' && p.kind === 'binary') {
    // Blocks, not a number line: tens join tens, units join units (B6).
    const { a, b } = p;
    const ta = Math.floor(a / 10);
    const tb = Math.floor(b / 10);
    const stages: number[][] = [
      countsOf(a, 2),
      countsOf(b, 2),
      [0, ta + tb],
      [(a % 10) + (b % 10), ta + tb],
      countsOf(a + b),
    ];
    return steps.map((s, i) => {
      const sentence = stepSentence(s, ts, fmt);
      return {
        sentence,
        visual:
          i < 2 ? (
            <div className="trays">
              <BaseTenBlocks counts={stages[0]!} label="" small />
              <BaseTenBlocks counts={stages[1]!} label="" small />
            </div>
          ) : (
            <BaseTenBlocks counts={stages[i] ?? stages[4]!} label={sentence} />
          ),
      };
    });
  }
  const jumps: { from: number; to: number; label: string }[] = [];
  const marks = new Set<number>();
  return steps.map((s: StrategyStep) => {
    const sentence = stepSentence(s, ts, fmt);
    if (s.t === 'adjust') {
      jumps.push({ from: s.a, to: s.result, label: `${s.op === '+' ? '+' : '−'}${fmt(s.b)}` });
      marks.add(s.a).add(s.result);
    }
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

/** The question of a money problem, as said and shown. */
function moneyQuestion(
  p: Extract<Problem['prompt'], { kind: 'money' | 'pay' | 'change' }>,
  t: ReturnType<typeof useTranslation<'games'>>['t'],
  money: (cents: number) => string,
): string {
  if (p.kind === 'money') return t('mercadillo.countQ');
  if (p.kind === 'pay') return t('mercadillo.payQ', { price: money(p.price) });
  return t('vuelta.changeQ', { price: money(p.price), paid: money(p.paid) });
}
