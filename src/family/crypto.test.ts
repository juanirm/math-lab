// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  CODEC_ANSWER_MODES,
  CODEC_DAILY_MINUTES,
  CODEC_HELP_DELAYS,
  CODEC_LOCALES,
  CODEC_PLAY_DAYS,
  type FamilyPayload,
} from '../codec/family';
import { ANSWER_MODES, DAILY_MINUTES, HELP_DELAYS, LOCALES, PLAY_DAYS } from '../storage/schema';
import { createAuthorKeys, fingerprint, openConfig, sealConfig, unlockBackup } from './crypto';

const payload: FamilyPayload = {
  v: 1,
  kids: [
    {
      id: 'k1',
      nickname: 'Peque',
      locale: 'es-ES',
      dailyMinutes: 30,
      playDays: 'weekdays',
      helpDelay: 'auto',
      helpPercentile: 75,
      answerMode: 'choices',
      subtractionMethod: 'borrow',
    },
  ],
  homework: [],
  rewards: [],
};

const PASS = 'correct horse battery';
const { keys, backup } = await createAuthorKeys(PASS);
const pairing = { familyId: keys.familyId, keyId: keys.keyId, pub: keys.pub, enc: keys.enc };
const now = new Date('2026-12-08T12:00:00Z');

/** Flips one character of a base64url field, keeping it valid base64url. */
const flip = (s: string, at: number) =>
  s.slice(0, at) + (s[at] === 'A' ? 'B' : 'A') + s.slice(at + 1);

describe('family config crypto', () => {
  it('opens what it sealed, with the payload intact', async () => {
    const file = await sealConfig(keys, payload, 3, now);
    expect(await openConfig(file, pairing, 0, now)).toEqual({
      ok: true,
      payload,
      rev: 3,
      issuedAt: now.toISOString(),
    });
    // The host only ever sees ciphertext.
    expect(file).not.toContain('Peque');
  });

  it('refuses any changed byte: header, IV, ciphertext or signature', async () => {
    const env = JSON.parse(await sealConfig(keys, payload, 3, now)) as Record<string, unknown>;
    const variants = [
      { ...env, rev: 4 },
      { ...env, issuedAt: '2026-12-08T12:00:01.000Z' },
      { ...env, iv: flip(env.iv as string, 2) },
      { ...env, ciphertext: flip(env.ciphertext as string, 5) },
      { ...env, sig: flip(env.sig as string, 7) },
    ];
    for (const v of variants) {
      expect(await openConfig(JSON.stringify(v), pairing, 0, now)).toEqual({
        ok: false,
        reason: 'badSignature',
      });
    }
  });

  it('refuses a file signed by someone else, even with the right ids', async () => {
    const other = await createAuthorKeys('another passphrase');
    const forged = await sealConfig(
      { ...other.keys, familyId: keys.familyId, keyId: keys.keyId, enc: keys.enc },
      payload,
      9,
      now,
    );
    expect((await openConfig(forged, pairing, 0, now)).ok).toBe(false);
  });

  it('gives each problem its own reason', async () => {
    const file = await sealConfig(keys, payload, 3, now);
    const open = (text: string, lastRev = 0, at = now) => openConfig(text, pairing, lastRev, at);
    expect(await open('<!doctype html><p>Dropbox</p>')).toMatchObject({ reason: 'html' });
    expect(await open('{"hello":1}')).toMatchObject({ reason: 'notMathLab' });
    expect(await open('not json')).toMatchObject({ reason: 'notMathLab' });
    expect(await open(' '.repeat(300_000))).toMatchObject({ reason: 'tooBig' });
    expect(await open(file, 3)).toEqual({ ok: false, reason: 'old', rev: 3 });
    expect(await open(file, 5)).toMatchObject({ reason: 'old' });
    expect(await open(file, 0, new Date('2026-12-01T00:00:00Z'))).toMatchObject({
      reason: 'future',
    });
    expect(await openConfig(file, { ...pairing, familyId: 'fam_other' }, 0, now)).toMatchObject({
      reason: 'otherFamily',
    });
    expect(
      await openConfig(
        file,
        { ...pairing, enc: keys.enc.replace(/^./, (c) => (c === 'A' ? 'B' : 'A')) },
        0,
        now,
      ),
    ).toMatchObject({ reason: 'cantDecrypt' });
  });

  it('refuses a correctly signed file whose content breaks the rules', async () => {
    const bad = { ...payload, kids: [{ ...payload.kids[0]!, nickname: '<img src=x>' }] };
    const file = await sealConfig(keys, bad, 3, now);
    expect(await openConfig(file, pairing, 0, now)).toEqual({ ok: false, reason: 'badContent' });
  });

  it('restores the keys from the backup with the passphrase only', async () => {
    expect(await unlockBackup(backup, 'wrong passphrase')).toBeNull();
    expect(await unlockBackup('{"app":"math-lab"}', PASS)).toBeNull();
    const restored = await unlockBackup(backup, PASS);
    expect(restored).toMatchObject({ familyId: keys.familyId, keyId: keys.keyId, pub: keys.pub });
    expect(restored!.privateKey.extractable).toBe(false);
    const file = await sealConfig(restored!, payload, 4, now);
    expect((await openConfig(file, pairing, 3, now)).ok).toBe(true);
    expect(backup).not.toContain(keys.enc);
  });

  it('shows the same 4-emoji fingerprint for the same key, and another for another key', async () => {
    const a = await fingerprint(keys.pub);
    expect(a).toHaveLength(4);
    expect(await fingerprint({ ...keys.pub })).toEqual(a);
    const other = (await createAuthorKeys('x'.repeat(12))).keys;
    expect(await fingerprint(other.pub)).not.toEqual(a);
  });

  it('allows the same setting values as the stored settings', () => {
    expect([...CODEC_LOCALES]).toEqual([...LOCALES]);
    expect([...CODEC_DAILY_MINUTES]).toEqual([...DAILY_MINUTES]);
    expect([...CODEC_PLAY_DAYS]).toEqual([...PLAY_DAYS]);
    expect([...CODEC_HELP_DELAYS]).toEqual([...HELP_DELAYS]);
    expect([...CODEC_ANSWER_MODES]).toEqual([...ANSWER_MODES]);
  });
});
