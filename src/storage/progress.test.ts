import { beforeEach, describe, expect, it } from 'vitest';
import type { Attempt } from '../core/attempts';
import { closeDb, getDb, resetDbForTests } from './db';
import {
  addAttempt,
  addRewards,
  getProgress,
  listAttempts,
  listRewards,
  saveProgress,
} from './progress';
import { createProfile, deleteProfile } from './repos';

beforeEach(resetDbForTests);

const attempt = (profileId: string, skill: 'A4' | 'A8', i: number): Attempt => ({
  v: 1,
  id: `${profileId}-${skill}-${i}`,
  profileId,
  at: new Date(2026, 11, 5, 10, 0, i).toISOString(),
  skill,
  problemKey: 'k',
  source: 'adventure',
  response: 1,
  correct: true,
  latencyMs: 1000,
  support: 'picture',
  peeked: false,
  hints: 0,
  flaggedHard: false,
  countingGap: 1,
});

describe('attempt log and ledger', () => {
  it('lists attempts per kid and per skill, oldest first', async () => {
    const a = await createProfile({ nickname: 'A', avatar: 'fox', locale: 'es-ES' });
    const b = await createProfile({ nickname: 'B', avatar: 'owl', locale: 'es-ES' });
    for (const i of [3, 1, 2]) await addAttempt(attempt(a.id, 'A8', i));
    await addAttempt(attempt(a.id, 'A4', 9));
    await addAttempt(attempt(b.id, 'A8', 1));
    expect((await listAttempts(a.id, 'A8')).map((x) => x.id)).toEqual([
      `${a.id}-A8-1`,
      `${a.id}-A8-2`,
      `${a.id}-A8-3`,
    ]);
    expect(await listAttempts(a.id)).toHaveLength(4);
    expect(await listAttempts(b.id)).toHaveLength(1);
  });

  it('deleting a profile removes its attempts, rewards and progress', async () => {
    const a = await createProfile({ nickname: 'A', avatar: 'fox', locale: 'es-ES' });
    await addAttempt(attempt(a.id, 'A8', 1));
    await addRewards([
      { v: 1, id: 'r1', profileId: a.id, at: '', kind: 'gems', amount: 2, reason: 'correct' },
    ]);
    await saveProgress({ ...(await getProgress(a.id)), bestStars: { A8: 2 } });
    await deleteProfile(a.id);
    expect(await listAttempts(a.id)).toEqual([]);
    expect(await listRewards(a.id)).toEqual([]);
    expect((await getProgress(a.id)).bestStars).toEqual({});
  });

  it('upgrades a v1 database to the current version without losing data', async () => {
    await closeDb();
    // Build a v1 database by hand, as Phase 0 left it.
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('math-lab', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore('profiles', { keyPath: 'id' });
        db.createObjectStore('settings', { keyPath: 'key' });
        for (const s of ['assignments', 'attempts', 'rewards', 'quests']) {
          db.createObjectStore(s, { keyPath: 'id' }).createIndex('profileId', 'profileId');
        }
        for (const s of ['parentRewards', 'results']) db.createObjectStore(s, { keyPath: 'id' });
        db.createObjectStore('cache', { keyPath: 'key' });
      };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('attempts', 'readwrite');
        tx.objectStore('attempts').put(attempt('p1', 'A8', 1));
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
      };
      req.onerror = () => reject(req.error);
    });
    const db = await getDb();
    expect(db.version).toBe(3);
    expect(await listAttempts('p1', 'A8')).toHaveLength(1);
    expect(db.objectStoreNames.contains('redemptions')).toBe(true);
  });
});
