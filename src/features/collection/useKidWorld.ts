import { useCallback, useEffect, useState } from 'react';
import {
  chestId,
  companionGrowth,
  dailyQuests,
  dayActivity,
  playedDays,
  questProgress,
  weekTarget,
  type Growth,
  type IslandId,
  type Quest,
  type WeekTarget,
} from '../../core/collection';
import type { Stars } from '../../core/mastery';
import { balance, levelForXp, type LevelInfo } from '../../core/rewards';
import { dayKey } from '../../core/time';
import {
  claimedQuests,
  getCollection,
  getKidSettings,
  getProgress,
  listAttempts,
  listRewards,
  spendableGems,
  type Collection,
  type ProgressRecord,
} from '../../storage';
import { ISLANDS, openIslands } from '../adventure/world';

export interface QuestState extends Quest {
  index: number;
  progress: number;
  done: boolean;
  claimed: boolean;
}

export interface ChestState {
  id: string;
  ready: boolean;
  opened: boolean;
}

export interface KidWorld {
  today: string;
  quests: QuestState[];
  dayChest: ChestState;
  week: WeekTarget;
  weekChest: ChestState;
  /** Last week's chest, if that week was completed and the chest is still closed. */
  lastWeekChest: ChestState | null;
  growth: Growth;
  collection: Collection;
  open: IslandId[];
  progress: ProgressRecord;
  best: Partial<Record<string, Stars>>;
  gems: number;
  /** Gems not held by pending real-world reward requests. */
  spendable: number;
  level: LevelInfo;
  /** Chests ready to open (for the map badge). */
  chestsReady: number;
}

async function load(profileId: string, now: Date): Promise<KidWorld> {
  const [attempts, ledger, kid, progress, collection, spendable] = await Promise.all([
    listAttempts(profileId),
    listRewards(profileId),
    getKidSettings(profileId),
    getProgress(profileId),
    getCollection(profileId),
    spendableGems(profileId),
  ]);
  const today = dayKey(now);
  const played = playedDays(attempts);
  const playedSkills = [
    ...new Set(attempts.filter((a) => a.source !== 'placement').map((a) => a.skill)),
  ];
  const openSet = openIslands(progress, playedSkills);
  const open = ISLANDS.filter((i) => openSet.has(i.id)).map((i) => i.id);
  const games = [
    ...new Set(
      ISLANDS.filter((i) => openSet.has(i.id)).flatMap((i) => i.stages.map((s) => s.game)),
    ),
  ];
  const activity = dayActivity(attempts, ledger, today);
  const claimed = claimedQuests(ledger, profileId, today);
  const quests = dailyQuests(profileId, today, games).map((q, index) => {
    const p = questProgress(q, activity);
    return { ...q, index, progress: p, done: p >= q.target, claimed: claimed.has(index) };
  });
  const chest = (id: string, ready: boolean): ChestState => ({
    id,
    ready,
    opened: collection.chests.includes(id),
  });
  const week = weekTarget(played, kid.playDays, now);
  const last = weekTarget(
    played,
    kid.playDays,
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7),
  );
  const lastChest = chest(chestId('week', last.week), last.complete);
  const dayChest = chest(
    chestId('day', today),
    quests.every((q) => q.done),
  );
  const weekChest = chest(chestId('week', week.week), week.complete);
  const lastWeekChest = lastChest.ready && !lastChest.opened ? lastChest : null;
  const xp = balance(ledger, 'xp');
  return {
    today,
    quests,
    dayChest,
    week,
    weekChest,
    lastWeekChest,
    growth: companionGrowth(played.size),
    collection,
    open,
    progress,
    best: progress.bestStars as Partial<Record<string, Stars>>,
    gems: balance(ledger, 'gems'),
    spendable,
    level: levelForXp(xp),
    chestsReady: [dayChest, weekChest, lastWeekChest].filter((c) => c && c.ready && !c.opened)
      .length,
  };
}

/** Everything Phase 4 shows for a kid, derived from the log, the ledger and the collection. */
export function useKidWorld(profileId: string | undefined) {
  const [world, setWorld] = useState<KidWorld | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;
    void load(profileId, new Date()).then((w) => !cancelled && setWorld(w));
    return () => {
      cancelled = true;
    };
  }, [profileId, tick]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { world, reload };
}
