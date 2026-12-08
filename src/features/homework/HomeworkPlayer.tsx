import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile } from '../../app/store';
import type { AttemptInput } from '../../core/attempts';
import {
  blockProblems,
  blockRng,
  missedProblems,
  resultTotals,
  totalItems,
  type Block,
  type BlockResult,
  type HomeworkResult,
} from '../../core/homework';
import { createRng, deriveSeed } from '../../core/rng';
import { roundMistakes, type Answer, type Mistake } from '../../core/review';
import type { Problem, SupportLevel } from '../../core/types';
import { GAME_LOADERS, LazyGame } from '../../games/registry';
import { HudContext } from '../../games/shared/hudContext';
import type { GameId, GameLevel } from '../../games/types';
import { Burst } from '../../juice/Hud';
import { homeworkSticker, stickerById } from '../../core/collection';
import {
  getCollection,
  getKidAssignment,
  grantSticker,
  saveKidAssignment,
  saveResult,
  type HomeworkProgress,
  type KidAssignment,
} from '../../storage';
import { Button } from '../../ui/Button';
import { Companion } from '../companion/Companion';
import { MistakeReview } from '../play/MistakeReview';
import { useRecorder } from '../play/useRecorder';
import { PracticeShell } from '../practice/PracticeShell';
import { ProblemCard } from '../practice/ProblemCard';
import { doneItems } from './doneItems';
import { resultLink } from './links';
import { ShareBox } from './ShareBox';

type Current = NonNullable<HomeworkProgress['current']>;
const EMPTY: Current = { correct: 0, total: 0, ms: 0, helped: 0 };

/**
 * The kid does the homework (DESIGN §3.4): block by block, with pause and
 * resume, replays on mistakes, and no play-time limit (GAMIFICATION §6).
 */
export function HomeworkPlayer({ assignmentId }: { assignmentId: string }) {
  const { t, i18n } = useTranslation(['homework', 'games', 'collection']);
  const profile = useActiveProfile();
  const rec = useRecorder({ source: 'homework' });
  const [hw, setHw] = useState<KidAssignment | null | undefined>(undefined);
  const [going, setGoing] = useState(false);
  const [finished, setFinished] = useState<{
    result: HomeworkResult;
    gems: number;
    sticker: string | null;
    /** For "Repasar fallos"; emptied once reviewed. */
    mistakes: Mistake[];
  } | null>(null);
  const [reviewing, setReviewing] = useState(false);
  /** Answers inside game blocks, this sitting (exercise answers are in the progress). */
  const gameAnswers = useRef<Answer[]>([]);
  const [sharing, setSharing] = useState(false);
  const itemStart = useRef(0);
  const last = useRef<{ correct: boolean; helped: boolean; response: number } | null>(null);

  const profileId = profile?.id;
  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;
    void getKidAssignment(`${assignmentId}:${profileId}`).then((x) => {
      if (cancelled) return;
      setHw(x ?? null);
      // Not (or no longer) this kid's homework: back to the map.
      if (!x) navigate(`/play/${profileId}`, { replace: true });
    });
    return () => {
      cancelled = true;
    };
  }, [assignmentId, profileId]);

  if (!profile) return null;
  const toMap = () => navigate(`/play/${profile.id}`);
  const name = profile.companion?.name ?? '';
  if (hw === undefined || !rec.ready) return <div className="screen" />;
  if (hw === null) return null;
  const a = hw.assignment;
  const total = totalItems(a.blocks);

  const buildResult = (p: HomeworkProgress): HomeworkResult => ({
    v: 1,
    id: `${a.id}:${a.seed}`,
    assignmentId: a.id,
    title: a.title,
    kid: profile.nickname,
    seed: a.seed,
    blocks: a.blocks,
    results: p.results,
    startedAt: p.startedAt ?? new Date().toISOString(),
    finishedAt: p.finishedAt ?? new Date().toISOString(),
  });

  // ---------- review ----------
  if (finished && reviewing) {
    return (
      <MistakeReview
        timed={false}
        mistakes={finished.mistakes}
        onDone={() => {
          setReviewing(false);
          setFinished({ ...finished, mistakes: [] });
        }}
      />
    );
  }

  // ---------- done ----------
  if (finished || hw.progress.finishedAt) {
    const result = finished?.result ?? buildResult(hw.progress);
    const sum = resultTotals(result);
    return (
      <div className="screen summary">
        <div className="summary__card card">
          <Burst emoji="📚" count={12} />
          <h1>{t('kid.finished')}</h1>
          {finished && (
            <p className="summary__gems">💎 {t('games:roundGems', { gems: finished.gems })}</p>
          )}
          {finished?.sticker && (
            <p className="summary__star">
              <span className="sticker sticker--big" aria-hidden="true">
                {stickerById(finished.sticker)?.emoji}
              </span>{' '}
              {t('collection:homework.sticker', {
                name: t(
                  `collection:stickers.${finished.sticker}` as 'collection:stickers.homework-owl',
                ),
              })}
            </p>
          )}
          <p className="muted">{t('kid.score', sum)}</p>
          {name && <Companion mood="cheer" name={name} size={140} />}
          {!!finished?.mistakes.length && (
            <div className="summary__review">
              <p>{t('games:review.offer', { count: finished.mistakes.length })}</p>
              <Button variant="primary" size="lg" icon="🔍" onClick={() => setReviewing(true)}>
                {t('games:review.start', { count: finished.mistakes.length })}
              </Button>
            </div>
          )}
          {sharing ? (
            <ShareBox url={resultLink(result)} intro={t('share.result')} title={a.title} />
          ) : (
            <p className="muted">{t('kid.sent')}</p>
          )}
          <div className="row row--center">
            {!sharing && (
              <Button icon="📤" onClick={() => setSharing(true)}>
                {t('kid.send')}
              </Button>
            )}
            <Button variant="primary" size="lg" icon="🗺️" onClick={toMap}>
              {t('games:toMap')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- intro ----------
  if (!going) {
    const done = doneItems(hw);
    return (
      <div className="screen summary">
        <div className="summary__card card hw__intro">
          <h1>📚 {a.title}</h1>
          {a.message && (
            <div className="hw__note">
              <span className="muted">{t('kid.from')}</span>
              <p>“{a.message}”</p>
            </div>
          )}
          {name && <Companion mood="cheer" name={name} size={120} />}
          <p className="muted">{t('kid.progress', { done, total })}</p>
          <p className="muted">⏳ {t('kid.noTime')}</p>
          <div className="row row--center">
            <Button icon="🗺️" onClick={toMap}>
              {t('games:toMap')}
            </Button>
            <Button
              variant="primary"
              size="lg"
              icon="▶"
              onClick={() => {
                itemStart.current = performance.now();
                setGoing(true);
              }}
            >
              {done ? t('kid.continue') : t('kid.start')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- playing ----------
  const progress = hw.progress;
  const block = a.blocks[progress.block]!;
  const current = progress.current ?? EMPTY;
  const support: SupportLevel = !block.hints
    ? 'numbers'
    : block.support === 'adaptive'
      ? rec.supportFor(block.skill)
      : block.support;
  const helpDelayMs = block.hints ? rec.helpDelayFor(block.skill) : null;
  const overall = progress.results.reduce((n, r) => n + r.total, 0) + progress.item;

  const save = (p: HomeworkProgress) => {
    const next = { ...hw, progress: p };
    setHw(next);
    void saveKidAssignment(next);
  };

  /** Closes the block (or the whole homework) with this block's numbers. */
  const closeBlock = (b: Block, res: Omit<BlockResult, 'blockId'>) => {
    const results = [...progress.results, { blockId: b.id, ...res }];
    const { current: _done, ...rest } = progress;
    const nextBlock = progress.block + 1;
    if (nextBlock < a.blocks.length) {
      save({ ...rest, block: nextBlock, item: 0, results });
      return;
    }
    const p: HomeworkProgress = {
      ...rest,
      block: nextBlock,
      item: 0,
      results,
      finishedAt: new Date().toISOString(),
    };
    save(p);
    const result = buildResult(p);
    void saveResult(result);
    const mistakes = roundMistakes([
      ...missedProblems(result).map((m) => ({
        problem: m.problem,
        correct: false,
        response: m.given,
      })),
      ...gameAnswers.current,
    ]);
    // A rare homework sticker for the album (GAMIFICATION §3), seeded by the assignment.
    const pid = profile.id;
    rec.homeworkDone(a.reward, (gems) => {
      void getCollection(pid)
        .then(async (c) => {
          const id = homeworkSticker(a.id, new Set(Object.keys(c.stickers)));
          return id && (await grantSticker(pid, id)) ? id : null;
        })
        .then((sticker) => setFinished({ result, gems, sticker, mistakes }));
    });
  };

  const title = `📚 ${a.title}`;
  const exit = toMap; // progress is saved after every answer: leaving is a pause

  if (block.kind === 'game') {
    return (
      <HomeworkGame
        key={`${progress.block}`}
        block={block}
        seed={a.seed}
        support={support}
        helpDelayMs={helpDelayMs}
        rec={rec}
        locale={i18n.language}
        onExit={exit}
        onProblem={(x) => gameAnswers.current.push(x)}
        onEnd={(res) => closeBlock(block, res)}
      />
    );
  }

  return (
    <ExerciseBlockView
      key={`${progress.block}-${progress.item}`}
      title={title}
      seed={a.seed}
      block={block}
      item={progress.item}
      overall={overall}
      total={total}
      support={support}
      helpDelayMs={helpDelayMs}
      rec={rec}
      locale={i18n.language}
      onExit={exit}
      onAnswer={(x) => {
        last.current = x;
      }}
      onDone={() => {
        const x = last.current;
        last.current = null;
        const now = performance.now();
        const answers = [...(current.answers ?? []), x ? x.response : null];
        const next: Current = {
          correct: current.correct + (x?.correct ? 1 : 0),
          total: current.total + 1,
          ms: current.ms + Math.round(now - (itemStart.current || now)),
          helped: current.helped + (x?.helped ? 1 : 0),
          answers,
        };
        itemStart.current = now;
        if (progress.item + 1 < block.count) {
          save({
            ...progress,
            item: progress.item + 1,
            current: next,
            startedAt: progress.startedAt ?? new Date().toISOString(),
          });
        } else {
          closeBlock(block, next);
        }
      }}
    />
  );
}

type Recorder = ReturnType<typeof useRecorder>;

function ExerciseBlockView(props: {
  title: string;
  seed: string;
  block: Extract<Block, { kind: 'exercise' }>;
  item: number;
  overall: number;
  total: number;
  support: SupportLevel;
  helpDelayMs: number | null;
  rec: Recorder;
  locale: string;
  onExit(): void;
  onAnswer(x: { correct: boolean; helped: boolean; response: number }): void;
  onDone(): void;
}) {
  const { block, seed, item, rec } = props;
  const problems = useMemo(() => blockProblems(seed, block), [seed, block]);
  const rng = useMemo(
    () => createRng(deriveSeed(seed, block.id, 'choices', item)),
    [seed, block, item],
  );
  const [flagged, setFlagged] = useState(false);
  const problem = problems[item];
  if (!problem) return null;
  return (
    <PracticeShell
      title={props.title}
      hud={rec.hud}
      current={props.overall + 1}
      total={props.total}
      flagged={flagged}
      onFlagHard={() => {
        setFlagged(true);
        rec.onFlagHard(block.skill);
      }}
      onExit={props.onExit}
    >
      <ProblemCard
        problem={problem}
        rng={rng}
        support={props.support}
        helpDelayMs={props.helpDelayMs}
        answerMode={rec.answerMode}
        locale={props.locale}
        game="homework"
        noHelp={!block.hints}
        flagged={flagged}
        onAttempt={(a: AttemptInput) => {
          props.onAnswer({
            correct: a.correct,
            helped: a.support !== 'numbers',
            response: a.response,
          });
          rec.onAttempt(a);
        }}
        onReplayWatched={() => rec.onReplayWatched(block.skill)}
        onDone={props.onDone}
      />
      {rec.celebrations}
    </PracticeShell>
  );
}

/** A game round inside homework: same game, seeded rounds, results to the block. */
function HomeworkGame(props: {
  block: Extract<Block, { kind: 'game' }>;
  seed: string;
  support: SupportLevel;
  helpDelayMs: number | null;
  rec: Recorder;
  locale: string;
  onExit(): void;
  onProblem(x: Answer): void;
  onEnd(res: Omit<BlockResult, 'blockId'>): void;
}) {
  const { block, rec } = props;
  const [level, setLevel] = useState<GameLevel | null>(null);
  const rng = useMemo(() => blockRng(props.seed, block), [props.seed, block]);
  const started = useRef(0);
  const helped = useRef(0);
  const game = block.game as GameId;

  useEffect(() => {
    let cancelled = false;
    started.current = performance.now();
    const load = GAME_LOADERS[game];
    if (!load) return;
    void load().then((mod) => {
      if (!cancelled) setLevel(mod.levels.find((l) => l.id === block.level) ?? mod.levels[0]!);
    });
    return () => {
      cancelled = true;
    };
  }, [game, block.level]);

  const Game = LazyGame[game];
  if (!level || !Game) return <div className="screen" />;
  return (
    <HudContext.Provider value={rec.hud}>
      <Suspense fallback={<div className="screen" />}>
        <Game
          level={level}
          rng={rng}
          rounds={block.rounds}
          hints={block.hints}
          support={props.support}
          helpDelayMs={props.helpDelayMs}
          answerMode={rec.answerMode}
          locale={props.locale}
          onAttempt={(a, problem?: Problem) => {
            if (a.support !== 'numbers') helped.current += 1;
            if (problem) props.onProblem({ problem, correct: a.correct, response: a.response });
            rec.onAttempt(a);
          }}
          onReplayWatched={rec.onReplayWatched}
          onFlagHard={rec.onFlagHard}
          onExplore={rec.onExplore}
          onDrop={rec.onDrop}
          subtractionMethod={rec.subtractionMethod}
          onRoundEnd={(r) =>
            props.onEnd({
              correct: r.correctFirstTry,
              total: r.total,
              ms: Math.round(performance.now() - started.current),
              helped: helped.current,
            })
          }
          onExit={props.onExit}
        />
      </Suspense>
      {rec.celebrations}
    </HudContext.Provider>
  );
}
