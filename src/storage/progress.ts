import type { Attempt } from '../core/attempts';
import type { RewardEntry } from '../core/rewards';
import type { SkillId } from '../core/types';
import { getDb } from './db';
import type { ProgressRecord } from './schema';

/** Attempt log and reward ledger repositories (ARCHITECTURE §4.4, §4.6). */

export async function addAttempt(attempt: Attempt): Promise<void> {
  await (await getDb()).put('attempts', attempt);
}

/** One kid's attempts (optionally one skill), oldest first. */
export async function listAttempts(profileId: string, skill?: SkillId): Promise<Attempt[]> {
  const db = await getDb();
  const all = (
    skill
      ? await db.getAllFromIndex('attempts', 'profileSkill', [profileId, skill])
      : await db.getAllFromIndex('attempts', 'profileId', profileId)
  ) as Attempt[];
  return all.sort((a, b) => a.at.localeCompare(b.at));
}

export async function addRewards(entries: RewardEntry[]): Promise<void> {
  if (!entries.length) return;
  const tx = (await getDb()).transaction('rewards', 'readwrite');
  await Promise.all([...entries.map((e) => tx.store.put(e)), tx.done]);
}

export async function listRewards(profileId: string): Promise<RewardEntry[]> {
  const db = await getDb();
  return (await db.getAllFromIndex('rewards', 'profileId', profileId)) as RewardEntry[];
}

const progressKey = (profileId: string) => `${profileId}:progress` as const;

export async function getProgress(profileId: string): Promise<ProgressRecord> {
  const db = await getDb();
  const stored = (await db.get('cache', progressKey(profileId))) as ProgressRecord | undefined;
  if (stored && stored.parentOpenedAll === undefined && stored.unlockedIslands?.length) {
    return { ...stored, parentOpenedAll: true };
  }
  return (
    stored ?? {
      v: 1,
      key: progressKey(profileId),
      profileId,
      updatedAt: new Date().toISOString(),
      bestStars: {},
      support: {},
    }
  );
}

export async function saveProgress(record: ProgressRecord): Promise<ProgressRecord> {
  const next = { ...record, updatedAt: new Date().toISOString() };
  await (await getDb()).put('cache', next);
  return next;
}

/** Store `cache`, key `<profileId>:time:<YYYY-MM-DD>`: play time today (GAMIFICATION §6). */
export interface DayTime {
  v: 1;
  key: `${string}:time:${string}`;
  profileId: string;
  day: string;
  usedMs: number;
  /** Extra time the parent granted today with the PIN. */
  extraMs: number;
  /** The parent lifted the limit for the rest of today. */
  unlocked?: boolean;
  updatedAt: string;
}

export async function getDayTime(profileId: string, day: string): Promise<DayTime> {
  const key = `${profileId}:time:${day}` as const;
  const stored = (await (await getDb()).get('cache', key)) as DayTime | undefined;
  return (
    stored ?? {
      v: 1,
      key,
      profileId,
      day,
      usedMs: 0,
      extraMs: 0,
      updatedAt: new Date().toISOString(),
    }
  );
}

export async function saveDayTime(rec: DayTime): Promise<void> {
  await (await getDb()).put('cache', { ...rec, updatedAt: new Date().toISOString() });
}

