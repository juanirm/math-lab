import { Suspense, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile } from '../../app/store';
import { createRng, seedFrom } from '../../core/rng';
import { HudContext } from '../../games/shared/hudContext';
import { GAME_LOADERS, LazyGame } from '../../games/registry';
import type { GameId, GameLevel } from '../../games/types';
import { RestScreen } from './time';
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

  useEffect(() => {
    let cancelled = false;
    void GAME_LOADERS[gameId]().then((mod) => {
      if (!cancelled) setLevel(mod.levels.find((l) => l.id === levelId) ?? mod.levels[0]!);
    });
    return () => {
      cancelled = true;
    };
  }, [gameId, levelId]);

  const rng = useMemo(() => createRng(seedFrom(Math.random)), [roundKey]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!profile) return null;
  if (rec.timeUp) return <RestScreen />;
  if (!level || !rec.ready) return <div className="screen" />;
  const exit = () => navigate(`/play/${profile.id}`);

  if (summary) {
    return (
      <RoundSummary
        summary={summary}
        onMap={exit}
        onAgain={() => {
          rec.newRound();
          setSummary(null);
          setRoundKey((k) => k + 1);
        }}
      />
    );
  }

  const Game = LazyGame[gameId];
  return (
    <HudContext.Provider value={rec.hud}>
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
          onAttempt={rec.onAttempt}
          onReplayWatched={rec.onReplayWatched}
          onFlagHard={rec.onFlagHard}
          onExplore={rec.onExplore}
          onDrop={rec.onDrop}
          subtractionMethod={rec.subtractionMethod}
          onRoundEnd={(r) => rec.endRound(r.total, r.correctFirstTry, setSummary)}
          onExit={exit}
        />
      </Suspense>
      {rec.celebrations}
    </HudContext.Provider>
  );
}
