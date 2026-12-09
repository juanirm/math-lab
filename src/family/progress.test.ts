// @vitest-environment node
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Pairing } from '../codec/family';
import type { Attempt } from '../core/attempts';
import { encode, type Assignment } from '../core/homework';
import {
  addAttempt,
  createProfile,
  exportAll,
  getAuthor,
  getProgress,
  getSnapshot,
  parseBackup,
  saveProgress,
  saveReader,
  BackupError,
} from '../storage';
import { resetDbForTests } from '../storage/db';
import { checkHomeworkCode, homeworkCode, setOnlySigned } from './links';
import { importProgress, otherFileKind, progressFile, progressSource } from './progress';
import { becomeAuthor } from './sync';

beforeEach(resetDbForTests);

const attempt = (profileId: string, i: number, extra: Partial<Attempt> = {}): Attempt => ({
  v: 1,
  id: `a${i}`,
  profileId,
  at: new Date(Date.UTC(2026, 11, 1, 10, i)).toISOString(),
  skill: 'A4',
  problemKey: `${i}+2`,
  source: 'adventure',
  game: 'amigos',
  response: i + 2,
  correct: true,
  latencyMs: 2500,
  support: 'numbers',
  peeked: false,
  hints: 0,
  flaggedHard: false,
  countingGap: 2,
  ...extra,
});

/**
 * One IndexedDB plays both devices: the computer's keys and profile, and a
 * tablet pairing that maps the computer's kid to a "tablet" profile.
 */
async function family() {
  await becomeAuthor('a long passphrase');
  const author = (await getAuthor())!;
  const desk = await createProfile({ nickname: 'Peque', avatar: 'owl', locale: 'es-ES' });
  const tab = await createProfile({ nickname: 'Peque', avatar: 'owl', locale: 'es-ES' });
  const pairing: Pairing = {
    familyId: author.familyId,
    keyId: author.keyId,
    pub: author.pub,
    enc: author.enc,
    url: 'https://files.example.org/familia.mlab',
  };
  await saveReader({
    v: 1,
    key: 'family:reader',
    pairing,
    pairedAt: new Date().toISOString(),
    rev: 1,
    mapping: { [desk.id]: tab.id },
  });
  return { desk, tab, pairing };
}

describe('progress from the tablet to the computer', () => {
  it('exports the linked kids encrypted, and the computer keeps a snapshot', async () => {
    const { desk, tab } = await family();
    for (let i = 0; i < 6; i++) await addAttempt(attempt(tab.id, i, { correct: i !== 3 }));
    await saveProgress({ ...(await getProgress(tab.id)), bestStars: { A4: 2 } });

    const when = new Date(2026, 11, 9, 10, 0);
    const file = (await progressFile(when))!;
    expect(file.name).toBe('progreso-2026-12-09.mlab');
    // Only the envelope is readable; base64 can't hold the quotes around a name.
    expect(Object.keys(JSON.parse(file.text) as object)).toEqual([
      'app',
      'kind',
      'v',
      'familyId',
      'exportedAt',
      'iv',
      'ciphertext',
    ]);
    expect(file.text).not.toMatch(/"Peque"|"A4"|"amigos"/);

    const res = await importProgress(file.text);
    expect(res).toMatchObject({
      ok: true,
      kids: [{ nickname: 'Peque', state: 'saved', answers: 6 }],
    });
    const src = await progressSource(desk.id);
    expect(src.snapshotAt).toBe(when.toISOString());
    expect(src.attempts).toHaveLength(6);
    expect(src.attempts.every((a) => a.profileId === desk.id)).toBe(true);
    expect(src.bestStars).toEqual({ A4: 2 });
    expect(src.days).toHaveLength(30);

    // The same or an older file changes nothing; the snapshot stays out of backups.
    expect(await importProgress(file.text)).toMatchObject({ kids: [{ state: 'older' }] });
    const backup = await exportAll();
    expect(JSON.stringify(backup)).not.toContain('family:snapshot');
    expect(await getSnapshot(desk.id)).toBeDefined();
  });

  it('refuses a changed file, another family, or a kid the computer does not have', async () => {
    await family();
    const file = (await progressFile())!;
    const env = JSON.parse(file.text) as Record<string, string>;
    const flip = (s: string) => (s[5] === 'A' ? 'B' : 'A');
    const tampered = {
      ...env,
      ciphertext: env.ciphertext!.slice(0, 5) + flip(env.ciphertext!) + env.ciphertext!.slice(6),
    };
    expect(await importProgress(JSON.stringify(tampered))).toEqual({
      ok: false,
      reason: 'cantDecrypt',
    });
    const redated = { ...env, exportedAt: '2027-01-01T00:00:00.000Z' };
    expect(await importProgress(JSON.stringify(redated))).toEqual({
      ok: false,
      reason: 'cantDecrypt',
    });
    expect(await importProgress(JSON.stringify({ ...env, familyId: 'fam_other' }))).toEqual({
      ok: false,
      reason: 'otherFamily',
    });
    expect(await importProgress('<html>')).toEqual({ ok: false, reason: 'notMathLab' });
  });

  it('reads this device when there is no snapshot', async () => {
    const p = await createProfile({ nickname: 'Solo', avatar: 'cat', locale: 'es-ES' });
    await addAttempt(attempt(p.id, 1));
    const src = await progressSource(p.id);
    expect(src).toMatchObject({ snapshotAt: null, days: null });
    expect(src.attempts).toHaveLength(1);
  });
});

describe('signed homework links', () => {
  const hw: Assignment = {
    v: 1,
    id: 'h1',
    title: 'Deberes',
    seed: 'seed-h1',
    reward: 0,
    blocks: [
      { id: 'b1', kind: 'exercise', skill: 'A4', count: 5, support: 'adaptive', hints: true },
    ],
    createdAt: '2026-12-08T10:00:00.000Z',
  };

  it('a linked tablet takes only links signed on the computer, unless the parent says otherwise', async () => {
    await family();
    const signed = await homeworkCode(hw);
    expect(signed).toContain('~');
    expect(await checkHomeworkCode(signed)).toMatchObject({ ok: true, signed: true });

    const plain = encode(hw);
    expect(await checkHomeworkCode(plain)).toEqual({ ok: false, reason: 'unsigned' });
    const other = encode({ ...hw, title: 'Otros deberes' });
    expect(await checkHomeworkCode(`${other}~${signed.split('~')[1]}`)).toEqual({
      ok: false,
      reason: 'badSignature',
    });

    await setOnlySigned(false);
    expect(await checkHomeworkCode(plain)).toMatchObject({ ok: true, signed: false });
  });

  it('a tablet that is not linked takes any good link', async () => {
    expect(await checkHomeworkCode(encode(hw))).toMatchObject({ ok: true, signed: false });
    expect(await checkHomeworkCode('rubbish')).toEqual({ ok: false, reason: 'bad' });
  });
});

describe('backups through the codec', () => {
  const backup = (stores: object) =>
    JSON.stringify({ app: 'math-lab', format: 1, dbVersion: 1, stores });

  it('refuses prototype keys, broken answers and markup in nicknames', () => {
    const bad = [
      { profiles: [JSON.parse('{"id":"p","nickname":"A","avatar":"fox","__proto__":{"x":1}}')] },
      { attempts: [{ ...attempt('p', 1), skill: 'Z9' }] },
      { attempts: [{ ...attempt('p', 1), latencyMs: -5 }] },
      { profiles: [{ id: 'p', nickname: '<img src=x>', avatar: 'fox', locale: 'es-ES' }] },
    ];
    for (const stores of bad) {
      expect(() => parseBackup(backup(stores)), JSON.stringify(stores).slice(0, 80)).toThrow(
        BackupError,
      );
    }
    const ok = parseBackup(backup({ attempts: [attempt('p', 1)] }));
    expect(ok.stores.attempts).toHaveLength(1);
  });
});

describe('files picked by mistake', () => {
  it('names the CSV zip, a backup and the family files', () => {
    expect(otherFileKind('math-lab-datos-2026-12-09.zip', 'PK\u0003\u0004…')).toBe('spreadsheet');
    expect(otherFileKind('respuestas.csv', 'Niño;Fecha')).toBe('spreadsheet');
    expect(otherFileKind('copia.json', '{"app":"math-lab","format":1,"stores":{}}')).toBe('backup');
    expect(otherFileKind('familia.mlab', '{"app":"math-lab","kind":"family-config","v":1}')).toBe(
      'familyConfig',
    );
    expect(otherFileKind('llaves.json', '{"app":"math-lab","kind":"family-keys"}')).toBe(
      'familyKeys',
    );
  });
  it('says nothing about other files', () => {
    expect(otherFileKind('notes.txt', 'hello')).toBeNull();
    expect(otherFileKind('x.json', '{"app":"other","format":1}')).toBeNull();
    expect(otherFileKind('x.json', 'null')).toBeNull();
  });
});
