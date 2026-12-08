import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { check, choiceSets } from '../../core/check';
import { GENERATORS, type BondParams } from '../../core/generators';
import type { Problem, SkillId } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { afterBoth, PACE, readMs } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { Button } from '../../ui/Button';
import { BondDiagram, TenFrame, type CounterKind } from '../../visuals';
import { AnswerInput } from '../shared/AnswerInput';
import { Feedback } from '../shared/Feedback';
import { GameShell } from '../shared/GameShell';
import { HelpGate } from '../shared/HelpGate';
import { Replay } from '../shared/Replay';
import { traceSentences } from '../shared/narration';
import { useAnswerEntry } from '../shared/useAnswerEntry';
import { useFormat } from '../shared/useFormat';
import { useHelp } from '../shared/useHelp';
import type { GameProps } from '../types';

const WHOLES_PER_ROUND = 2;
const QUIZ_PER_WHOLE = 3;

/**
 * Separa y Junta (DESIGN §4.3, A3/A5): split a number into two baskets and
 * find every way; then three quick "n = a + ?" from memory, which are the
 * real attempts. Original design.
 */
export function SeparaGame(props: GameProps) {
  const { level, rng, onRoundEnd } = props;
  const params = level.params as BondParams;
  const wholes = useMemo(
    () => rng.shuffle(params.wholes).concat(rng.shuffle(params.wholes)).slice(0, WHOLES_PER_ROUND),
    [params, rng],
  );
  const [i, setI] = useState(0);
  const tally = useRef({ total: 0, first: 0 });
  useEffect(() => {
    if (i >= wholes.length)
      onRoundEnd({ total: tally.current.total, correctFirstTry: tally.current.first });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);
  if (i >= wholes.length) return null;
  return (
    <SeparaWhole
      key={i}
      {...props}
      whole={wholes[i]!}
      position={i + 1}
      count={wholes.length}
      onDone={(total, first) => {
        tally.current.total += total;
        tally.current.first += first;
        setI(i + 1);
      }}
    />
  );
}

function SeparaWhole(
  props: GameProps & {
    whole: number;
    position: number;
    count: number;
    onDone(total: number, first: number): void;
  },
) {
  const { whole, level, onExit, onFlagHard, onExplore, locale } = props;
  const { t } = useTranslation('games');
  const fmt = useFormat();
  const skill = level.skill;
  const [left, setLeft] = useState(whole);
  const [found, setFound] = useState<number[]>([]); // left parts found
  const [quiz, setQuiz] = useState<number | null>(null); // index into quiz problems
  const [flagged, setFlagged] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const quizScore = useRef({ total: 0, first: 0 });
  const right = whole - left;
  const all = whole - 1;

  useEffect(() => {
    void speak(t('separa.spoken', { n: fmt(whole) }), locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const quizProblems = useMemo(() => {
    const knowns = props.rng
      .shuffle(Array.from({ length: all }, (_, k) => k + 1))
      .slice(0, QUIZ_PER_WHOLE);
    return knowns.map((k) => bondProblem(skill, whole, k));
  }, [all, whole, skill, props.rng]);

  const shell = (children: ReactNode, current: number) => (
    <GameShell
      title={t('separa.title')}
      current={current}
      total={props.count}
      flagged={flagged}
      onFlagHard={() => {
        setFlagged(true);
        onFlagHard(skill);
      }}
      onExit={onExit}
    >
      {children}
    </GameShell>
  );

  if (quiz !== null) {
    const problem = quizProblems[quiz]!;
    return shell(
      <QuizProblem
        key={quiz}
        {...props}
        problem={problem}
        found={found}
        flagged={flagged}
        onNext={(firstTry) => {
          quizScore.current.first += firstTry ? 1 : 0;
          quizScore.current.total += 1;
          if (quiz + 1 < quizProblems.length) setQuiz(quiz + 1);
          else props.onDone(quizScore.current.total, quizScore.current.first);
        }}
      />,
      props.position,
    );
  }

  const move = (toRight: boolean) => {
    const next = toRight ? left - 1 : left + 1;
    if (next < 0 || next > whole) return;
    setLeft(next);
    setNote(null);
    play('pop');
  };

  const record = () => {
    if (left === 0 || right === 0) return;
    if (found.includes(left)) {
      setNote(t('separa.already'));
      return;
    }
    const next = [...found, left];
    setFound(next);
    setNote(null);
    play('correct');
    buzz();
    onExplore?.(skill);
    void speak(`${fmt(left)} y ${fmt(right)}`, locale);
    if (next.length === all) {
      play('star');
      // The quiz waits until "you found them all" has been said and read.
      void afterBoth(speak(t('separa.allFound'), locale), readMs(t('separa.allFound'))).then(() =>
        setQuiz(0),
      );
    }
  };

  const cells = (n: number, kind: CounterKind): (CounterKind | null)[] =>
    Array.from({ length: 10 }, (_, k) => (k < n ? kind : null));

  return shell(
    <div className="separa">
      <h2 className="game__prompt">{t('separa.prompt', { n: fmt(whole) })}</h2>
      <div className="separa__baskets">
        <button
          type="button"
          className="separa__basket"
          onClick={() => move(true)}
          aria-label={t('separa.toRight')}
        >
          <TenFrame cells={cells(left, 'a')} label={fmt(left)} cell={44} />
          <span className="separa__n">{fmt(left)}</span>
        </button>
        <span className="separa__plus">+</span>
        <button
          type="button"
          className="separa__basket"
          onClick={() => move(false)}
          aria-label={t('separa.toLeft')}
        >
          <TenFrame cells={cells(right, 'b')} label={fmt(right)} cell={44} />
          <span className="separa__n">{fmt(right)}</span>
        </button>
      </div>
      <div className="row row--center">
        <Button
          icon="◀"
          onClick={() => move(false)}
          disabled={left === whole}
          aria-label={t('separa.toLeft')}
        />
        <Button
          variant="primary"
          size="lg"
          icon="✓"
          onClick={record}
          disabled={left === 0 || right === 0}
        >
          {t('separa.thisOne')}
        </Button>
        <Button
          icon="▶"
          onClick={() => move(true)}
          disabled={left === 0}
          aria-label={t('separa.toRight')}
        />
      </div>
      <p className="hint" role="status">
        {note ?? t('separa.progress', { found: found.length, all })}
      </p>
      <FoundLadder whole={whole} found={found} />
    </div>,
    props.position,
  );
}

/** All the ways, in order; found ones filled in, the rest blank (a pattern to notice). */
function FoundLadder({
  whole,
  found,
  showGaps = false,
}: {
  whole: number;
  found: number[];
  showGaps?: boolean;
}) {
  const fmt = useFormat();
  return (
    <ol className="ladder" aria-label="">
      {Array.from({ length: whole - 1 }, (_, k) => k + 1).map((a) => (
        <li key={a} className={found.includes(a) ? 'is-found' : ''}>
          {found.includes(a) || showGaps
            ? `${fmt(a)} + ${found.includes(a) ? fmt(whole - a) : '?'}`
            : '·'}
        </li>
      ))}
    </ol>
  );
}

function bondProblem(skill: SkillId, total: number, known: number): Problem {
  const gen = skill === 'A3' ? GENERATORS.A3 : GENERATORS.A5;
  // Build directly (the generator's constraints apply: 1..total−1).
  return {
    key: `${total}=${known}+?`,
    skill: gen.id,
    prompt: { kind: 'missing', total, known },
    answer: total - known,
    strategy: {
      strategy: 'bond',
      steps: [{ t: 'split', whole: total, parts: [known, total - known] }],
      result: total - known,
    },
    countingGap: total - known,
  };
}

function QuizProblem({
  problem,
  found,
  flagged,
  rng,
  support,
  helpDelayMs,
  answerMode,
  locale,
  onAttempt,
  onReplayWatched,
  onNext,
}: GameProps & {
  problem: Problem;
  found: number[];
  flagged: boolean;
  onNext(firstTry: boolean): void;
}) {
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const help = useHelp(support, helpDelayMs);
  const [phase, setPhase] = useState<'ask' | 'right' | 'replay'>('ask');
  const [praise, setPraise] = useState<number | null>(null);
  const shownAt = useRef(0);
  const pickRef = useRef<(v: number) => void>(() => undefined);
  const total = problem.prompt.kind === 'missing' ? problem.prompt.total : 10;
  const known = problem.prompt.kind === 'missing' ? problem.prompt.known : 0;
  const sets = useMemo(() => choiceSets(problem, rng.shuffle, [0, total]), [problem, rng, total]);
  const choices = help.visible ? sets.few : sets.many;
  const entry = useAnswerEntry({
    onSubmit: (v) => pickRef.current(v),
    enabled: phase === 'ask',
    ...(answerMode === 'choices' ? { choices } : {}),
  });
  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  const pick = (value: number) => {
    if (phase !== 'ask') return;
    const r = check(problem, value);
    onAttempt(
      {
        skill: problem.skill,
        problemKey: problem.key,
        game: 'separa',
        response: value,
        correct: r.correct,
        ...(r.misconception ? { misconception: r.misconception } : {}),
        latencyMs: Math.round(performance.now() - shownAt.current),
        ...help.usage(),
        hints: 0,
        flaggedHard: flagged,
        countingGap: problem.countingGap,
      },
      problem,
    );
    if (r.correct) {
      setPhase('right');
      setPraise(0);
      play('correct');
      window.setTimeout(() => onNext(true), PACE.nextAfterRight);
    } else window.setTimeout(() => setPhase('replay'), PACE.toReplay);
  };
  // eslint-disable-next-line react-hooks/refs -- latest pick for keyboard entry, read only in handlers
  pickRef.current = pick;

  if (phase === 'replay') {
    const s = ts('bondSummary', {
      known: fmt(known),
      answer: fmt(problem.answer),
      total: fmt(total),
    });
    return (
      <Replay
        steps={[
          {
            sentence: traceSentences(problem.strategy, ts, fmt)[0]!,
            visual: (
              <BondDiagram
                whole={total}
                parts={[known, problem.answer]}
                highlight={1}
                label={s}
                format={fmt}
              />
            ),
          },
        ]}
        locale={locale}
        onWatched={() => onReplayWatched(problem.skill)}
        onContinue={() => onNext(false)}
      />
    );
  }

  return (
    <div className="separa">
      <h2 className="game__prompt">{t('separa.quiz')}</h2>
      <p className="equation" aria-live="polite">
        <span>{fmt(total)}</span> = <span>{fmt(known)}</span> +{' '}
        <span className={`equation__slot ${phase === 'right' ? 'is-filled' : ''}`}>
          {phase === 'right' ? fmt(problem.answer) : entry.buffer || '?'}
        </span>
      </p>
      <HelpGate visible={help.visible} onReveal={help.reveal}>
        <FoundLadder whole={total} found={found} showGaps />
      </HelpGate>
      <Feedback praise={praise} />
      <AnswerInput
        mode={answerMode}
        choices={choices}
        buffer={entry.buffer}
        press={entry.press}
        onPick={pick}
        disabled={phase !== 'ask'}
        variant="bubbles"
      />
    </div>
  );
}
