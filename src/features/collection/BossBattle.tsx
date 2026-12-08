import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile } from '../../app/store';
import { BOSS, chestId, type IslandId } from '../../core/collection';
import { getGenerator } from '../../core/generators';
import { createRng, seedFrom } from '../../core/rng';
import { problemLook } from '../../core/sameLook';
import type { Problem } from '../../core/types';
import { Burst } from '../../juice/Hud';
import { buzz, play } from '../../juice/sound';
import { beatBoss, openChest } from '../../storage';
import { Button } from '../../ui/Button';
import { ISLANDS, islandSkills } from '../adventure/world';
import { Companion } from '../companion/Companion';
import { RestScreen } from '../play/time';
import { useRecorder, type RoundSummaryData } from '../play/useRecorder';
import { PracticeShell } from '../practice/PracticeShell';
import { ProblemCard } from '../practice/ProblemCard';
import { ChestArt, ChestOverlay } from './ChestOverlay';
import { useKidWorld } from './useKidWorld';

/**
 * The island's boss (DESIGN §4, GAMIFICATION §3): a funny troll made of
 * numbers. Each right answer knocks a piece off; after a few misses it just
 * retreats and comes back later. You can't lose.
 */
export function BossBattle({ islandId }: { islandId: string }) {
  const { t, i18n } = useTranslation(['collection', 'world', 'games']);
  const profile = useActiveProfile();
  const rec = useRecorder({ source: 'review' });
  const { world } = useKidWorld(profile?.id);
  const island = ISLANDS.find((i) => i.id === islandId);
  const rng = useMemo(() => createRng(seedFrom(Math.random)), []);
  const plan = useMemo(() => {
    if (!island) return [];
    const skills = islandSkills(island);
    const out: Problem[] = [];
    const seen = new Set<string>();
    const total = BOSS.pieces + BOSS.spare;
    for (let i = 0; out.length < total && i < total * 30; i++) {
      const gen = getGenerator(skills[i % skills.length]!);
      if (!gen) continue;
      const p = gen.generate(rng, gen.defaults);
      if (!seen.has(problemLook(p))) {
        seen.add(problemLook(p));
        out.push(p);
      }
    }
    return rng.shuffle(out);
  }, [island, rng]);
  const [phase, setPhase] = useState<'intro' | 'play' | 'end'>('intro');
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState<number>(BOSS.pieces);
  const [firstTry, setFirstTry] = useState(0);
  const [flagged, setFlagged] = useState(false);
  const [end, setEnd] = useState<{
    won: boolean;
    first: boolean;
    summary: RoundSummaryData;
  } | null>(null);
  const [chest, setChest] = useState(false);
  const [chestDone, setChestDone] = useState(false);

  if (!profile || !island) return null;
  if (rec.timeUp) return <RestScreen />;
  if (!world || !rec.ready) return <div className="screen" />;
  const pid = profile.id;
  const bossName = t(`stickers.${island.id}-boss` as 'stickers.bay-boss');
  const toIsland = () => navigate(`/play/${pid}/island/${island.id}`);
  const unlocked = islandSkills(island).every((s) => (world.best[s] ?? 0) >= 1);
  if (!unlocked || !world.open.includes(island.id)) {
    toIsland();
    return null;
  }
  const companion = profile.companion?.name ?? '';

  if (phase === 'intro') {
    return (
      <div className="screen summary">
        <div className="summary__card card boss__intro">
          <BossArt left={BOSS.pieces} />
          <h1>{bossName}</h1>
          <p className="boss__say">{t('boss.intro', { name: bossName })}</p>
          <div className="row row--center">
            <Button onClick={toIsland}>{t('boss.toIsland')}</Button>
            <Button variant="primary" size="lg" icon="⚔️" onClick={() => setPhase('play')}>
              {t('boss.start')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'end' && end) {
    return (
      <div className="screen summary">
        <div className="summary__card card">
          {end.won ? (
            <>
              <Burst emoji="🧌" count={14} />
              <h1>{t('boss.won', { name: bossName })}</h1>
              <p>{end.first ? t('boss.wonText') : t('boss.again')}</p>
              {end.first && <span className="sticker sticker--big">🧌</span>}
              {end.first && !chestDone && (
                <Button variant="primary" size="lg" onClick={() => setChest(true)}>
                  <ChestArt small /> {t('chest.boss')}
                </Button>
              )}
            </>
          ) : (
            <>
              <BossArt left={left} away />
              <h1>{t('boss.retreat', { name: bossName })}</h1>
              <p>{t('boss.retreatText')}</p>
            </>
          )}
          <p className="summary__gems">💎 {t('games:roundGems', { gems: end.summary.gems })}</p>
          {companion && <Companion mood="cheer" name={companion} size={120} />}
          <div className="row row--center">
            <Button size="lg" icon="🏝️" onClick={toIsland}>
              {t('boss.toIsland')}
            </Button>
          </div>
        </div>
        {chest && (
          <ChestOverlay
            title={t('chest.boss')}
            open={() => openChest(pid, chestId('boss', island.id), world.open)}
            onClose={() => {
              setChest(false);
              setChestDone(true);
            }}
          />
        )}
      </div>
    );
  }

  const problem = plan[index];
  if (!problem) return null;
  const finish = (won: boolean, first: number, total: number) =>
    rec.endRound(total, first, (summary) => {
      void (won ? beatBoss(pid, island.id as IslandId) : Promise.resolve(false)).then((isFirst) => {
        setEnd({ won, first: isFirst, summary });
        setPhase('end');
      });
    });

  return (
    <PracticeShell
      title={`🧌 ${bossName}`}
      hud={rec.hud}
      current={index + 1}
      total={plan.length}
      flagged={flagged}
      onFlagHard={() => {
        setFlagged(true);
        rec.onFlagHard(problem.skill);
      }}
      onExit={toIsland}
    >
      <div className="boss__mini">
        <BossArt left={left} small />
        <span className="muted">{t('boss.pieces', { count: left })}</span>
      </div>
      <ProblemCard
        key={index}
        problem={problem}
        rng={rng}
        support={rec.supportFor(problem.skill)}
        helpDelayMs={rec.helpDelayFor(problem.skill)}
        answerMode={rec.answerMode}
        locale={i18n.language}
        game="boss"
        flagged={flagged}
        onAttempt={rec.onAttempt}
        onReplayWatched={() => rec.onReplayWatched(problem.skill)}
        onDone={(correct) => {
          const first = firstTry + (correct ? 1 : 0);
          const nextLeft = correct ? left - 1 : left;
          if (correct) {
            play('combo');
            buzz(25);
          }
          setFirstTry(first);
          setLeft(nextLeft);
          setFlagged(false);
          if (nextLeft <= 0) finish(true, first, index + 1);
          else if (index + 1 >= plan.length) finish(false, first, index + 1);
          else setIndex(index + 1);
        }}
      />
      {rec.celebrations}
    </PracticeShell>
  );
}

/** The troll: number blocks stacked into a funny shape. Knocked-off blocks fly away. */
export function BossArt({
  left,
  small = false,
  away = false,
}: {
  left: number;
  small?: boolean;
  away?: boolean;
}) {
  // Head, two arms, body, two legs: the last ones listed fall first.
  const blocks = [
    { x: 40, y: 10, n: 7 }, // head
    { x: 40, y: 50, n: 3 }, // body
    { x: 4, y: 46, n: 5 }, // arm
    { x: 76, y: 46, n: 9 }, // arm
    { x: 24, y: 90, n: 2 }, // leg
    { x: 56, y: 90, n: 8 }, // leg
  ].slice(0, BOSS.pieces);
  return (
    <svg
      className={`boss ${small ? 'boss--small' : ''} ${away ? 'boss--away' : ''}`}
      viewBox="0 0 116 126"
      aria-hidden="true"
    >
      {blocks.map((b, i) => (
        <g key={i} className={`boss__block ${i >= left ? 'is-off' : ''}`}>
          {i === 0 && (
            <path
              className="boss__horns"
              d={`M${b.x + 4} ${b.y + 6} l-4 -12 10 6 Z M${b.x + 32} ${b.y + 6} l4 -12 -10 6 Z`}
            />
          )}
          <rect x={b.x} y={b.y} width="36" height="36" rx="8" />
          {i === 0 ? (
            <g className="boss__face">
              <circle cx={b.x + 11} cy={b.y + 14} r="3.5" />
              <circle cx={b.x + 25} cy={b.y + 14} r="3.5" />
              <path d={`M${b.x + 10} ${b.y + 24} q8 6 16 0`} />
            </g>
          ) : (
            <text x={b.x + 18} y={b.y + 19} textAnchor="middle" dominantBaseline="central">
              {b.n}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
