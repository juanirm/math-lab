import { beforeEach, describe, expect, it } from 'vitest';
import { exportAll, importAll, parseBackup, BackupError } from './backup';
import { closeDb, getDb, resetDbForTests } from './db';
import { migrateRecord, MigrationError, type RecordMigration } from './migrations';
import {
  createProfile,
  deleteProfile,
  getKidSettings,
  getParentSettings,
  listProfiles,
  saveKidSettings,
  saveParentSettings,
} from './repos';
import { hashSecret, picturePasswordSecret, verifySecret } from './secret';
import { STORE_NAMES } from './schema';

beforeEach(async () => {
  await resetDbForTests();
});

const kid = { nickname: 'Kid A', avatar: 'fox', locale: 'es-ES' as const };

describe('profiles', () => {
  it('creates profiles with default kid settings', async () => {
    const p = await createProfile(kid);
    expect(await listProfiles()).toEqual([p]);
    const s = await getKidSettings(p.id);
    expect(s).toMatchObject({ dailyMinutes: 30, playDays: 'weekdays', profileId: p.id });
  });

  it('kid settings written before help/answer options existed read with defaults', async () => {
    const p = await createProfile(kid);
    const db = await getDb();
    await db.put('settings', {
      v: 1,
      key: `kid:${p.id}`,
      profileId: p.id,
      updatedAt: '',
      dailyMinutes: 15,
      playDays: 'everyday',
    });
    expect(await getKidSettings(p.id)).toMatchObject({
      dailyMinutes: 15,
      helpDelay: 'auto',
      helpPercentile: 75,
      answerMode: 'choices',
    });
  });

  it('keeps only the birth month and year, and clears them on request', async () => {
    const p = await createProfile(kid);
    expect((await getKidSettings(p.id)).birth).toBeUndefined();
    await saveKidSettings(p.id, { birth: { year: 2018, month: 3 }, helpPercentile: 90 });
    expect(await getKidSettings(p.id)).toMatchObject({
      birth: { year: 2018, month: 3 },
      helpPercentile: 90,
    });
    await saveKidSettings(p.id, { dailyMinutes: 15 });
    expect((await getKidSettings(p.id)).birth).toEqual({ year: 2018, month: 3 });
    await saveKidSettings(p.id, { birth: null });
    expect((await getKidSettings(p.id)).birth).toBeUndefined();
  });

  it('saves per-kid daily time and play days', async () => {
    const p = await createProfile(kid);
    await saveKidSettings(p.id, { dailyMinutes: 45, playDays: 'everyday' });
    expect(await getKidSettings(p.id)).toMatchObject({ dailyMinutes: 45, playDays: 'everyday' });
  });

  it('deleting a profile removes its scoped records only', async () => {
    const a = await createProfile(kid);
    const b = await createProfile({ ...kid, nickname: 'Kid B' });
    const db = await getDb();
    await db.put('attempts', { v: 1, id: 'x1', profileId: a.id });
    await db.put('attempts', { v: 1, id: 'x2', profileId: b.id });
    await deleteProfile(a.id);
    expect((await listProfiles()).map((p) => p.id)).toEqual([b.id]);
    expect(await db.getAll('attempts')).toEqual([{ v: 1, id: 'x2', profileId: b.id }]);
    expect(await db.get('settings', `kid:${a.id}`)).toBeUndefined();
  });
});

describe('secrets', () => {
  it('verifies the PIN it hashed and rejects others', async () => {
    const h = await hashSecret('1234');
    expect(await verifySecret('1234', h)).toBe(true);
    expect(await verifySecret('1235', h)).toBe(false);
    await saveParentSettings({ pin: h });
    expect((await getParentSettings()).pin).toEqual(h);
  });

  it('picture passwords ignore order', () => {
    expect(picturePasswordSecret(['b', 'c', 'a'])).toBe(picturePasswordSecret(['a', 'b', 'c']));
  });
});

describe('migrations', () => {
  const migrations: RecordMigration[] = [
    { store: 'profiles', from: 1, migrate: (r) => ({ ...r, v: 2, colour: 'blue' }) },
  ];

  it('upgrades step by step to the target version', () => {
    expect(migrateRecord('profiles', { v: 1, id: 'a' }, migrations, 2)).toEqual({
      v: 2,
      id: 'a',
      colour: 'blue',
    });
  });

  it('treats records without v as v0', () => {
    expect(migrateRecord('profiles', { id: 'a' })).toEqual({ id: 'a', v: 1 });
  });

  it('returns null for current records and refuses newer ones', () => {
    expect(migrateRecord('profiles', { v: 1, id: 'a' })).toBeNull();
    expect(() => migrateRecord('profiles', { v: 9, id: 'a' })).toThrow(MigrationError);
  });

  it('upgrades stored records when the database opens', async () => {
    const db = await getDb();
    await db.put('profiles', { id: 'old', nickname: 'x' });
    await closeDb();
    const reopened = await getDb();
    expect(await reopened.get('profiles', 'old')).toEqual({ id: 'old', nickname: 'x', v: 1 });
  });
});

describe('backup', () => {
  it('round-trips every store through JSON', async () => {
    const p = await createProfile(kid);
    await saveParentSettings({ pin: await hashSecret('4321') });
    const db = await getDb();
    await db.put('attempts', {
      v: 1,
      id: 'a1',
      profileId: p.id,
      at: '2026-12-01T10:00:00.000Z',
      skill: 'A4',
      problemKey: '8+2',
      source: 'adventure',
      response: 10,
      correct: true,
      latencyMs: 2000,
      support: 'numbers',
      peeked: false,
      hints: 0,
      flaggedHard: false,
      countingGap: 2,
    });

    const json = JSON.stringify(await exportAll());
    const backup = parseBackup(json);
    expect(Object.keys(backup.stores).sort()).toEqual([...STORE_NAMES].sort());

    await resetDbForTests();
    expect(await listProfiles()).toEqual([]);
    await importAll(backup);
    expect(await listProfiles()).toEqual([p]);
    expect(await (await getDb()).get('attempts', 'a1')).toMatchObject({ correct: true });
    expect(await verifySecret('4321', (await getParentSettings()).pin!)).toBe(true);
  });

  it('import replaces existing data', async () => {
    const backup = parseBackup(JSON.stringify(await exportAll())); // empty
    await createProfile(kid);
    await importAll(backup);
    expect(await listProfiles()).toEqual([]);
  });

  it('upgrades old records on import', () => {
    const backup = parseBackup(
      JSON.stringify({
        app: 'math-lab',
        format: 1,
        dbVersion: 1,
        stores: { profiles: [{ id: 'p', nickname: 'x', avatar: 'fox' }], unknownStore: [{}] },
      }),
    );
    expect(backup.stores.profiles).toEqual([{ id: 'p', nickname: 'x', avatar: 'fox', v: 1 }]);
    expect(backup.stores).not.toHaveProperty('unknownStore');
  });

  it.each([
    ['not json', 'notJson'],
    ['{"app":"other"}', 'notMathLab'],
    ['{"app":"math-lab","format":2,"dbVersion":1,"stores":{}}', 'tooNew'],
    ['{"app":"math-lab","format":1,"dbVersion":99,"stores":{}}', 'tooNew'],
    ['{"app":"math-lab","format":1,"dbVersion":1,"stores":{"profiles":[{"v":1}]}}', 'invalid'],
    [
      '{"app":"math-lab","format":1,"dbVersion":1,"stores":{"profiles":[{"id":"a","v":7}]}}',
      'tooNew',
    ],
  ])('rejects %s', (text, reason) => {
    try {
      parseBackup(text);
      expect.fail('should throw');
    } catch (e) {
      expect(e).toBeInstanceOf(BackupError);
      expect((e as BackupError).reason).toBe(reason);
    }
  });
});
