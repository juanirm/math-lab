import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile } from '../../app/store';
import type { AttemptInput } from '../../core/attempts';
import { roundMistakes, type Answer, type Mistake } from '../../core/review';
import { shouldShowIntro } from '../../core/intros';
import { createRng, seedFrom } from '../../core/rng';
import { getIntrosSeen, listAttempts, markIntroSeen } from '../../storage';
import { HudContext } from '../../games/shared/hudContext';
import { GAME_LOADERS, LazyGame } from '../../games/registry';
import type { GameId, GameLevel } from '../../games/types';
import type { Problem } from '../../core/types';
import { islandOfStage } from '../adventure/world';
import { MistakeReview } from './MistakeReview';
import { RestScreen } from './time';
import { TopicIntro } from './TopicIntro';
import { RoundSummary, useRecorder, type RoundSummaryData } from './useRecorder';

const ROUND = 10;

/**
 * Runs one game for the active kid. The game reports answers; the recorder
 * turns them into the attempt log, stars, support and rewards.
 */
export function PlaySession({ gameId, levelId }: { gameId: GameId; levelId: string }) {
  const profile = useActiveProfile();
  const { i18n } = useTranslation();
  const rec = useRecorder({ source: 'adventure' });
  const [level, setLevel] = useState<GameLevel | null>(null);
  const [roundKey, setRoundKey] = useState(0);
  const [summary, setSummary] = useState<RoundSummaryData | null>(null);
  /** The topic's explanation: 'first' before the game starts, 'again' over it. */
  const [intro, setIntro] = useState<'checking' | 'first' | 'again' | null>('checking');
  const lookedAtIntro = useRef(false);
  /** This round's answers, for "Repasar fallos" at the end. */
  const answers = useRef<Answer[]>([]);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void GAME_LOADERS[gameId]().then((mod) => {
      if (!cancelled) setLevel(mod.levels.find((l) => l.id === levelId) ?? mod.levels[0]!);
    });
    return () => {
      cancelled = true;
    };
  }, [gameId, levelId]);

  // The first time a kid meets a topic, its explanation comes before the game.
  const skill = level?.skill;
  useEffect(() => {
    if (!skill || !profile) return;
    let cancelled = false;
    void Promise.all([getIntrosSeen(profile.id), listAttempts(profile.id, skill)]).then(
      ([seen, attempts]) => {
        if (cancelled) return;
        const first = shouldShowIntro(skill, seen, attempts.length ? [skill] : []);
        if (!first) void markIntroSeen(profile.id, skill);
        setIntro(first ? 'first' : null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [skill, profile]);

  const rng = useMemo(() => createRng(seedFrom(Math.random)), [roundKey]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!profile) return null;
  if (rec.timeUp) return <RestScreen />;
  if (!level || !rec.ready || intro === 'checking') return <div className="screen" />;
  // Back to the island the game is on (its other games and the boss), not the map.
  const island = islandOfStage(gameId, level.id);
  const exit = () =>
    navigate(island ? `/play/${profile.id}/island/${island.id}` : `/play/${profile.id}`);
  const closeIntro = () => {
    void markIntroSeen(profile.id, level.skill);
    setIntro(null);
  };

  if (intro === 'first') {
    return (
      <div className="screen intro-screen">
        <TopicIntro skill={level.skill} params={level.params} onDone={closeIntro} />
      </div>
    );
  }

  if (summary && reviewing) {
    return (
      <MistakeReview
        mistakes={mistakes}
        onDone={() => {
          setReviewing(false);
          setMistakes([]);
        }}
      />
    );
  }

  if (summary) {
    return (
      <RoundSummary
        summary={summary}
        onMap={exit}
        backTo={island ? 'island' : 'map'}
        review={{ count: mistakes.length, onStart: () => setReviewing(true) }}
        onAgain={() => {
          rec.newRound();
          answers.current = [];
          setMistakes([]);
          setSummary(null);
          setRoundKey((k) => k + 1);
        }}
      />
    );
  }

  // Looking at the explanation in the middle of a problem counts as help.
  const onAttempt = (a: AttemptInput, problem?: Problem) => {
    const helped = lookedAtIntro.current;
    lookedAtIntro.current = false;
    if (problem) answers.current.push({ problem, correct: a.correct, response: a.response });
    rec.onAttempt(helped ? { ...a, peeked: true, helpAtMs: a.helpAtMs ?? 0 } : a);
  };
  const openIntro = () => {
    lookedAtIntro.current = true;
    setIntro('again');
  };

  const Game = LazyGame[gameId];
  return (
    <HudContext.Provider value={{ ...rec.hud, onIntro: openIntro }}>
      <Suspense fallback={<div className="screen" />}>
        <Game
          key={roundKey}
          level={level}
          rng={rng}
          rounds={ROUND}
          hints
          support={rec.supportFor(level.skill)}
          helpDelayMs={rec.helpDelayFor(level.skill)}
          answerMode={rec.answerMode}
          locale={i18n.language}
          onAttempt={onAttempt}
          onReplayWatched={rec.onReplayWatched}
          onFlagHard={rec.onFlagHard}
          onExplore={rec.onExplore}
          onDrop={rec.onDrop}
          subtractionMethod={rec.subtractionMethod}
          onRoundEnd={(r) => {
            setMistakes(roundMistakes(answers.current));
            rec.endRound(r.total, r.correctFirstTry, setSummary);
          }}
          onExit={exit}
        />
      </Suspense>
      {rec.celebrations}
      {intro === 'again' && (
        <div className="intro-overlay" role="presentation">
          <TopicIntro skill={level.skill} params={level.params} onDone={() => setIntro(null)} />
        </div>
      )}
    </HudContext.Provider>
  );
}
