import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { check, choiceSets } from '../../core/check';
import type { BondParams } from '../../core/generators';
import { GENERATORS } from '../../core/generators';
import type { Problem } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { afterBoth, PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { BondDiagram, modeFor, TenFrame, type CounterKind } from '../../visuals';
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

type Phase = 'ask' | 'right' | 'replay';

const generatorFor = (skill: string) =>
  skill === 'A3' ? GENERATORS.A3 : skill === 'A5' ? GENERATORS.A5 : GENERATORS.A4;

/**
 * Amigos del 10 (DESIGN §4.3, A3–A5): the frame shows the number that floated
 * in; the kid catches its partner. Original design.
 */
export function AmigosGame(props: GameProps) {
  const gen = generatorFor(props.level.skill);
  const round = useRound(gen, props.level.params as BondParams, props.rng, props.rounds);
  const { onRoundEnd } = props;
  useEffect(() => {
    if (round.done) onRoundEnd({ total: round.total, correctFirstTry: round.correctFirstTry() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.done]);
  if (round.done) return null;
  return <AmigosProblem key={round.position} {...props} problem={round.problem} round={round} />;
}

/** One problem; remounted for each new problem, so its state starts fresh. */
function AmigosProblem({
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
  const [phase, setPhase] = useState<Phase>('ask');
  const [added, setAdded] = useState(0);
  const [flagged, setFlagged] = useState(false);
  const [praise, setPraise] = useState<number | null>(null);
  const shownAt = useRef(0);
  const firstTryOk = useRef(true);
  const help = useHelp(support, helpDelayMs);
  const pickRef = useRef<(v: number) => void>(() => undefined);

  const sets = useMemo(
    () =>
      choiceSets(problem, rng.shuffle, [
        0,
        problem.prompt.kind === 'missing' ? problem.prompt.total : 10,
      ]),
    [problem, rng],
  );
  // From memory: twice the options (harder to guess). With the help: fewer.
  const choices = help.visible ? sets.few : sets.many;
  const entry = useAnswerEntry({
    onSubmit: (v) => pickRef.current(v),
    enabled: phase === 'ask',
    ...(answerMode === 'choices' ? { choices } : {}),
  });

  // Say the problem when it appears; latency counts from here.
  useEffect(() => {
    shownAt.current = performance.now();
    if (problem.prompt.kind !== 'missing') return;
    void speak(
      t('amigos.spoken', { known: fmt(problem.prompt.known), total: fmt(problem.prompt.total) }),
      locale,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (problem.prompt.kind !== 'missing') return null;
  const { total, known } = problem.prompt;
  const mode = modeFor(support);
  const answer = problem.answer;

  const cells = (filledPartner: number): (CounterKind | null)[] =>
    Array.from({ length: total }, (_, i) =>
      i < known ? 'a' : i < known + filledPartner ? 'b' : null,
    );
  const partnerCells = Array.from({ length: answer }, (_, k) => known + k);

  const pick = (value: number) => {
    if (phase !== 'ask') return;
    const result = check(problem, value);
    onAttempt(
      {
        skill: problem.skill,
        problemKey: problem.key,
        game: 'amigos',
        response: value,
        correct: result.correct,
        ...(result.misconception ? { misconception: result.misconception } : {}),
        latencyMs: Math.round(performance.now() - shownAt.current),
        ...help.usage(),
        hints: added > 0 ? 1 : 0,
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
      // The next problem waits for the spoken sentence (timing pass).
      void afterBoth(
        speak(
          ts('bondSummary', { known: fmt(known), answer: fmt(answer), total: fmt(total) }),
          locale,
        ),
        PACE.nextAfterRight,
      ).then(() => {
        setPraise(null);
        round.next();
      });
    } else {
      firstTryOk.current = false;
      window.setTimeout(() => setPhase('replay'), PACE.toReplay);
    }
  };

  // eslint-disable-next-line react-hooks/refs -- latest pick for keyboard entry, read only in handlers
  pickRef.current = pick;

  if (phase === 'replay') {
    return (
      <GameShell
        title={t('amigos.title')}
        current={round.position}
        total={round.total}
        dots={round.dots}
        flagged={flagged}
        onFlagHard={() => undefined}
        onExit={onExit}
      >
        <Replay
          steps={replaySteps(
            problem,
            traceSentences(problem.strategy, ts, fmt),
            ts('bondSummary', {
              known: fmt(known),
              answer: fmt(answer),
              total: fmt(total),
            }),
          )}
          locale={locale}
          onWatched={() => onReplayWatched(problem.skill)}
          onContinue={() => {
            round.insertSimilar(problem);
            round.next();
          }}
        />
      </GameShell>
    );
  }

  const shown = phase === 'right' ? answer : added;
  return (
    <GameShell
      title={t('amigos.title')}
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
      <div className="amigos">
        <h2 className="game__prompt">{t('amigos.prompt', { total: fmt(total) })}</h2>
        <p className="equation" aria-live="polite">
          <span>{fmt(known)}</span> +{' '}
          <span className={`equation__slot ${phase === 'right' ? 'is-filled' : ''}`}>
            {phase === 'right' ? fmt(answer) : entry.buffer || '?'}
          </span>{' '}
          = <span>{fmt(total)}</span>
        </p>
        <div className={`amigos__frame ${phase === 'right' ? 'is-complete' : ''}`}>
          <HelpGate visible={phase === 'right' || help.visible} onReveal={help.reveal}>
            <TenFrame
              cells={cells(shown)}
              mode={phase === 'ask' && help.visible ? mode : 'picture'}
              ghost={phase === 'ask' ? partnerCells : []}
              highlight={phase === 'right' ? partnerCells : []}
              popped={
                phase === 'right'
                  ? partnerCells
                  : Array.from({ length: added }, (_, k) => known + k)
              }
              onCellTap={(i) => {
                // Objects: tap an empty cell to add a partner counter, a partner counter to take it back.
                if (i >= known + added && added < answer) setAdded(added + 1);
                else if (i >= known && i < known + added) setAdded(added - 1);
                play('pop');
              }}
              label={`${known} / ${total}`}
            />
          </HelpGate>
          {mode === 'objects' && phase === 'ask' && help.visible && (
            <p className="hint">{t('amigos.tapCells')}</p>
          )}
        </div>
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
    </GameShell>
  );
}

function replaySteps(problem: Problem, sentences: string[], summary: string): ReplayStep[] {
  if (problem.prompt.kind !== 'missing') return [];
  const { total, known } = problem.prompt;
  const answer = problem.answer;
  const partner = Array.from({ length: answer }, (_, k) => known + k);
  const frame = (fill: number, hl: number[]) => (
    <TenFrame
      cells={Array.from({ length: total }, (_, i) =>
        i < known ? 'a' : i < known + fill ? 'b' : null,
      )}
      ghost={partner}
      highlight={hl}
      popped={hl}
      label={`${known} + ${fill}`}
    />
  );
  return [
    {
      sentence: sentences[0] ?? summary,
      visual: (
        <div className="replay__row">
          {frame(0, [])}
          <BondDiagram
            whole={total}
            parts={[known, null]}
            highlight={1}
            label={sentences[0] ?? ''}
          />
        </div>
      ),
    },
    {
      sentence: summary,
      visual: (
        <div className="replay__row">
          {frame(answer, partner)}
          <BondDiagram whole={total} parts={[known, answer]} highlight={1} label={summary} />
        </div>
      ),
    },
  ];
}
