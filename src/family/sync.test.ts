// @vitest-environment node
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { CODEC_AVATARS, decodePairing, type FamilyPayload, type Pairing } from '../codec/family';
import { AVATAR_IDS } from '../ui/art';
import type { Assignment } from '../core/homework';
import {
  assignToKid,
  createProfile,
  exportAll,
  getAuthor,
  getKidSettings,
  getProfile,
  getReader,
  importAll,
  listKidAssignments,
  listParentRewards,
  saveKidAssignment,
  saveParentReward,
  saveSentAssignment,
  updateProfile,
} from '../storage';
import { resetDbForTests } from '../storage/db';
import { createAuthorKeys, sealConfig } from './crypto';
import {
  becomeAuthor,
  buildPayload,
  checkNow,
  mapKids,
  nextRev,
  pair,
  pairingCode,
  publish,
  restoreAuthor,
  testLink,
} from './sync';

beforeEach(resetDbForTests);

const LINK = 'https://files.example.org/familia.mlab';
const serve = (text: string | (() => string)) =>
  (async () =>
    new Response(typeof text === 'string' ? text : text(), { status: 200 })) as typeof fetch;
const offline = (async () => {
  throw new TypeError('Failed to fetch');
}) as typeof fetch;

const hw = (id: string): Assignment => ({
  v: 1,
  id,
  title: `Deberes ${id}`,
  seed: `seed-${id}`,
  reward: 0,
  blocks: [{ id: 'b1', kind: 'exercise', skill: 'A4', count: 5, support: 'adaptive', hints: true }],
  createdAt: '2026-12-08T10:00:00.000Z',
});

const kid = {
  id: 'desk-kid-1',
  nickname: 'Peque',
  locale: 'es-ES',
  dailyMinutes: 45,
  playDays: 'everyday',
  helpDelay: 3,
  helpPercentile: 90,
  answerMode: 'keypad',
  subtractionMethod: 'equal',
} as const;

describe('the tablet (reader)', () => {
  const setup = async () => {
    const { keys } = await createAuthorKeys('a long passphrase');
    const pairing: Pairing = { ...keys, url: LINK };
    const file = (payload: FamilyPayload, rev: number) => sealConfig(keys, payload, rev);
    return { keys, pairing, file };
  };
  const base: FamilyPayload = {
    v: 1,
    kids: [kid],
    homework: [
      { assignment: hw('h1'), kids: [kid.id] },
      { assignment: hw('h2'), kids: [kid.id] },
    ],
    rewards: [{ id: 'r1', title: 'Elegir la cena', emoji: '🍕', price: 50 }],
  };

  it('pairs, asks which profile each kid is, then applies everything', async () => {
    const { pairing, file } = await setup();
    const local = await createProfile({ nickname: 'Tablet kid', avatar: 'frog', locale: 'en' });
    await saveParentReward({ title: 'Old reward', emoji: '🎁', price: 10 });

    const text = await file(base, 1);
    expect(await pair(pairing, serve(text))).toEqual({ state: 'needsMapping' });
    expect((await getReader())!.pending?.rev).toBe(1);

    await mapKids({ [kid.id]: local.id });
    expect(await getProfile(local.id)).toMatchObject({ nickname: 'Peque', locale: 'es-ES' });
    expect(await getKidSettings(local.id)).toMatchObject({
      dailyMinutes: 45,
      playDays: 'everyday',
      helpDelay: 3,
      answerMode: 'keypad',
      subtractionMethod: 'equal',
    });
    const assigned = await listKidAssignments(local.id);
    expect(assigned.map((a) => a.assignment.id).sort()).toEqual(['h1', 'h2']);
    expect(assigned.every((a) => a.family)).toBe(true);
    expect((await listParentRewards()).map((r) => r.title)).toEqual(['Elegir la cena']);
    expect(await getReader()).toMatchObject({ rev: 1, mapping: { [kid.id]: local.id } });
    expect((await getReader())!.pending).toBeUndefined();
  });

  it('brings the avatar and the picture password, and removes the password when the computer has none', async () => {
    const { pairing, file } = await setup();
    const local = await createProfile({ nickname: 'Tablet kid', avatar: 'frog', locale: 'en' });
    const lock = { hash: 'c'.repeat(64), salt: 'd'.repeat(32) };
    const withLock = { ...base, kids: [{ ...kid, avatar: 'owl' as const, picturePassword: lock }] };
    await pair(pairing, serve(await file(withLock, 1)));
    await mapKids({ [kid.id]: local.id });
    expect(await getProfile(local.id)).toMatchObject({ avatar: 'owl', picturePassword: lock });

    // A file published before avatars and passwords were sent leaves them alone.
    await checkNow({ force: true, fetchFn: serve(await file(base, 2)) });
    expect(await getProfile(local.id)).toMatchObject({ avatar: 'owl', picturePassword: lock });

    const noLock = { ...base, kids: [{ ...kid, avatar: 'dino' as const, picturePassword: null }] };
    await checkNow({ force: true, fetchFn: serve(await file(noLock, 3)) });
    const after = (await getProfile(local.id))!;
    expect(after.avatar).toBe('dino');
    expect(after.picturePassword).toBeUndefined();
  });

  it('makes a new profile when asked, and the next config needs no questions', async () => {
    const { pairing, file } = await setup();
    await pair(pairing, serve(await file(base, 1)));
    await mapKids({ [kid.id]: 'new' });
    const pid = (await getReader())!.mapping[kid.id]!;
    expect((await getProfile(pid))!.nickname).toBe('Peque');

    const next = { ...base, kids: [{ ...kid, dailyMinutes: 15 as const }] };
    expect(await checkNow({ force: true, fetchFn: serve(await file(next, 2)) })).toEqual({
      state: 'applied',
    });
    expect((await getKidSettings(pid)).dailyMinutes).toBe(15);
  });

  it('withdraws homework that left the config only if not started', async () => {
    const { pairing, file } = await setup();
    const local = await createProfile({ nickname: 'K', avatar: 'frog', locale: 'es-ES' });
    await pair(pairing, serve(await file(base, 1)));
    await mapKids({ [kid.id]: local.id });
    // The kid started h1; h2 untouched. A homework from a link stays too.
    const [h1] = (await listKidAssignments(local.id)).filter((a) => a.assignment.id === 'h1');
    await saveKidAssignment({ ...h1!, progress: { ...h1!.progress, item: 2 } });
    await assignToKid(hw('fromLink'), local.id);

    await checkNow({ force: true, fetchFn: serve(await file({ ...base, homework: [] }, 2)) });
    expect((await listKidAssignments(local.id)).map((a) => a.assignment.id).sort()).toEqual([
      'fromLink',
      'h1',
    ]);
  });

  it('keeps the last good config when the file is tampered with, old or unreachable', async () => {
    const { pairing, file } = await setup();
    const local = await createProfile({ nickname: 'K', avatar: 'frog', locale: 'es-ES' });
    const good = await file(base, 1);
    await pair(pairing, serve(good));
    await mapKids({ [kid.id]: local.id });

    const env = JSON.parse(await file({ ...base, kids: [{ ...kid, dailyMinutes: 60 }] }, 2)) as {
      rev: number;
    };
    const tampered = JSON.stringify({ ...env, rev: 99 });
    expect(await checkNow({ force: true, fetchFn: serve(tampered) })).toEqual({
      state: 'refused',
      reason: 'badSignature',
    });
    expect((await getKidSettings(local.id)).dailyMinutes).toBe(45);
    expect((await getReader())!.lastError?.reason).toBe('badSignature');

    expect(await checkNow({ force: true, fetchFn: serve(good) })).toEqual({ state: 'same' });
    expect((await getReader())!.lastError).toBeUndefined();
    expect(await checkNow({ force: true, fetchFn: offline })).toEqual({
      state: 'refused',
      reason: 'cors',
    });
    expect(await checkNow({ fetchFn: serve(good) })).toEqual({ state: 'skipped' });
    expect((await getKidSettings(local.id)).dailyMinutes).toBe(45);
  });

  it('never puts the pairing in a backup, nor takes one from it', async () => {
    const { pairing, file } = await setup();
    await pair(pairing, serve(await file(base, 1)));
    const backup = await exportAll();
    expect(JSON.stringify(backup)).not.toContain(pairing.enc);
    const injected = {
      ...backup,
      stores: {
        ...backup.stores,
        settings: [
          ...(backup.stores.settings ?? []),
          { key: 'family:author', v: 1, familyId: 'evil' },
        ],
      },
    };
    await importAll(injected);
    expect((await getReader())!.pairing).toEqual(pairing);
    expect(await getAuthor()).toBeUndefined();
  });
});

describe('the desktop (author)', () => {
  it('publishes, tests the link like the tablet, then offers the pairing code', async () => {
    const backup = await becomeAuthor('a long passphrase');
    const p = await createProfile({ nickname: 'Peque', avatar: 'frog', locale: 'es-ES' });
    await saveSentAssignment(hw('h1'));
    await assignToKid(hw('h1'), p.id);
    await saveParentReward({ title: 'Parque', emoji: '🌳', price: 30 });

    const first = await publish();
    if (!first.ok) throw new Error(first.field);
    expect(first.text).not.toContain('Peque');
    expect(pairingCode((await getAuthor())!)).toBeNull();

    expect(await testLink(LINK, serve(first.text))).toEqual({ ok: true });
    const code = pairingCode((await getAuthor())!)!;
    expect(decodePairing(code)).toMatchObject({
      url: LINK,
      familyId: (await getAuthor())!.familyId,
    });

    const second = await publish();
    expect(second.ok && second.rev > first.rev).toBe(true);
    expect(await testLink(LINK, serve(first.text))).toEqual({
      ok: false,
      reason: 'older',
      rev: first.rev,
    });
    expect(await testLink(LINK, serve('<html>Dropbox preview</html>'))).toMatchObject({
      reason: 'html',
    });
    expect(await testLink(LINK, offline)).toMatchObject({ reason: 'cors' });
    expect(await testLink('http://insecure.example.org/f', serve(first.text))).toMatchObject({
      reason: 'badLink',
    });

    // A new computer: restored keys publish above everything before.
    await resetDbForTests();
    expect(await restoreAuthor(backup, 'not the passphrase')).toBe(false);
    expect(await restoreAuthor(backup, 'a long passphrase')).toBe(true);
    const third = await publish(new Date(Date.now() + 5 * 60_000));
    expect(third.ok && second.ok && third.rev > second.rev).toBe(true);
  });

  it('refuses to publish what the tablet would refuse, naming the field', async () => {
    await becomeAuthor('a long passphrase');
    const p = await createProfile({ nickname: 'ok', avatar: 'frog', locale: 'es-ES' });
    await updateProfile({ ...p, nickname: 'Ana <3' });
    expect(await publish()).toEqual({ ok: false, field: 'config.kids[0].nickname' });
  });

  it("sends each kid's avatar and picture password, or null when there is none", async () => {
    const lock = { hash: 'e'.repeat(64), salt: 'f'.repeat(32) };
    await createProfile({
      nickname: 'Uno',
      avatar: 'panda',
      locale: 'es-ES',
      picturePassword: lock,
    });
    await createProfile({ nickname: 'Dos', avatar: 'cat', locale: 'es-ES' });
    const kids = (await buildPayload()).kids.sort((a, b) => a.nickname.localeCompare(b.nickname));
    expect(kids.map((k) => [k.nickname, k.avatar, k.picturePassword])).toEqual([
      ['Dos', 'cat', null],
      ['Uno', 'panda', lock],
    ]);
  });

  it('the config knows the same avatars as the app', () => {
    expect([...CODEC_AVATARS]).toEqual(AVATAR_IDS);
  });

  it('counts revisions up from the clock', () => {
    const t = Date.UTC(2026, 11, 8);
    expect(nextRev(0, t)).toBeGreaterThan(400_000);
    expect(nextRev(nextRev(0, t), t)).toBe(nextRev(0, t) + 1);
  });
});
