import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { answerRange, check, choiceSets } from '../../core/check';
import { getGenerator } from '../../core/generators';
import type { Problem } from '../../core/types';
import { buzz, play } from '../../juice/sound';
import { afterBoth, PACE } from '../../juice/timing';
import { speak } from '../../juice/speech';
import { Button } from '../../ui/Button';
import { MoneyPiece, MoneyRow, useMoneyScale } from '../../visuals';
import { traceReplay } from '../../features/practice/ProblemCard';
import { AnswerInput } from '../shared/AnswerInput';
import { Feedback } from '../shared/Feedback';
import { GameShell } from '../shared/GameShell';
import { Replay } from '../shared/Replay';
import { stepSentence, traceSentences } from '../shared/narration';
import { useAnswerEntry } from '../shared/useAnswerEntry';
import { useFormat, useMoney } from '../shared/useFormat';
import { useHelp } from '../shared/useHelp';
import { useRound, type Round } from '../shared/useRound';
import type { GameProps } from '../types';
import { MoneyPicture } from './MoneyPicture';
import { isMoneyPrompt, moneyBeats, walletFor } from './model';
import { PayTray } from './PayTray';

export type MoneyGameId = 'mercadillo' | 'vuelta';

/**
 * El Mercadillo and La Vuelta (Track D) share one flow, like the Track C
 * games: the problem first; the help (time-delay) moves one step per
 * "Siguiente paso"; counting is answered by choosing, paying and change by
 * putting coins on the tray. A miss shows the replay of the strategy.
 */
export function MoneyGame(props: GameProps & { game: MoneyGameId }) {
  const gen = getGenerator(props.level.skill)!;
  const round = useRound(gen, props.level.params, props.rng, props.rounds);
  const { onRoundEnd } = props;
  useEffect(() => {
    if (round.done) onRoundEnd({ total: round.total, correctFirstTry: round.correctFirstTry() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.done]);
  if (round.done) return null;
  return <MoneyProblem key={round.position} {...props} problem={round.problem} round={round} />;
}

type Phase = 'ask' | 'right' | 'replay';

function MoneyProblem({
  game,
  problem,
  round,
  rng,
  level,
  support,
  helpDelayMs,
  locale,
  onAttempt,
  onReplayWatched,
  onFlagHard,
  onExit,
}: GameProps & { game: MoneyGameId; problem: Problem; round: Round }) {
  const { t } = useTranslation('games');
  const ts = useTranslation('strategies').t;
  const fmt = useFormat();
  const money = useMoney();
  const size = useMoneyScale();
  const help = useHelp(support, helpDelayMs);
  const [phase, setPhase] = useState<Phase>('ask');
  const [beat, setBeat] = useState(0);
  const [flagged, setFlagged] = useState(false);
  const [praise, setPraise] = useState<number | null>(null);
  const shownAt = useRef(0);
  const pickRef = useRef<(v: number) => void>(() => undefined);
  const p = problem.prompt;
  const beats = moneyBeats(problem);

  const sets = useMemo(
    () => choiceSets(problem, rng.shuffle, answerRange(problem), { many: 6, few: 4 }),
    [problem, rng],
  );
  // Fixed for the whole problem: choices that change size move under the kid's finger.
  const choices = support === 'objects' ? sets.few : sets.many;
  // Amounts with a comma are chosen, not typed (DECISIONS 2026-12-07-021).
  const entry = useAnswerEntry({ onSubmit: (v) => pickRef.current(v), enabled: false });
  const levelPieces = (level.params as { pieces?: number[] }).pieces;
  const wallet = useMemo(() => walletFor(problem, levelPieces), [problem, levelPieces]);

  useEffect(() => {
    shownAt.current = performance.now();
    void speak(spoken(), locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The tap that opened the help must not also take its first step.
  const helpAt = useRef(0);
  useEffect(() => {
    if (help.visible) helpAt.current = performance.now();
  }, [help.visible]);

  if (!isMoneyPrompt(p)) return null;

  function spoken(): string {
    if (p.kind === 'money') return t('mercadillo.countQ');
    if (p.kind === 'pay') return t('mercadillo.payQ', { price: money(p.price) });
    if (p.kind === 'change')
      return t('vuelta.changeQ', { price: money(p.price), paid: money(p.paid) });
    return '';
  }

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
        speak(traceSentences(problem.strategy, ts, money).at(-1) ?? '', locale),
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
        steps={traceReplay(problem, ts, fmt, money)}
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
  const step = beat > 0 ? problem.strategy.steps[beat - 1] : undefined;
  const caption = step ? stepSentence(step, ts, money) : t(`${game}.tapHint` as 'vuelta.tapHint');
  const showTotal = support !== 'numbers';

  return shell(
    <div className={`moneygame moneygame--${game}`}>
      <h2 className="game__prompt">{spoken()}</h2>
      {p.kind === 'money' && (
        <>
          <MoneyRow pieces={p.items} label={spoken()} scale={size.purse} />
          <p className="equation" aria-live="polite">
            <span className={`equation__slot ${right ? 'is-filled' : ''}`}>
              {right ? money(problem.answer) : '?'}
            </span>
          </p>
        </>
      )}
      {p.kind === 'pay' && <p className="pricetag">{money(p.price)}</p>}
      {p.kind === 'change' && (
        <div className="moneygame__deal">
          <p className="pricetag">{money(p.price)}</p>
          <span className="moneygame__with">{t('vuelta.with')}</span>
          <MoneyPiece cents={p.paid} scale={size.purse} />
        </div>
      )}
      {help.visible || right ? (
        <div className="moneygame__help">
          <MoneyPicture problem={problem} beat={beat} label={caption} money={money} />
          <p className="times__caption" aria-live="polite">
            {caption}
          </p>
          <div className="times__next">
            {!right && beat < beats && (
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
      {p.kind === 'money' ? (
        <AnswerInput
          mode="choices"
          choices={choices}
          buffer={entry.buffer}
          press={entry.press}
          onPick={pick}
          disabled={right}
          format={money}
        />
      ) : (
        <PayTray
          pieces={wallet}
          money={money}
          {...(p.kind === 'change' ? { from: p.price } : {})}
          showTotal={showTotal}
          disabled={right}
          submitLabel={p.kind === 'pay' ? t('money.pay') : t('money.give')}
          submitIcon={p.kind === 'pay' ? '🛒' : '🤝'}
          onSubmit={pick}
        />
      )}
    </div>,
  );
}
