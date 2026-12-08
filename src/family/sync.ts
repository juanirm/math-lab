import {
  decodePairing,
  encodePairing,
  normalizeLink,
  readPayload,
  type FamilyHomework,
  type FamilyPayload,
  type Pairing,
} from '../codec/family';
import { CodecError } from '../codec/validate';
import {
  applyFamilyConfig,
  createProfile,
  getAuthor,
  getKidSettings,
  getReader,
  listKidAssignments,
  listParentRewards,
  listProfiles,
  listSentAssignments,
  saveAuthor,
  saveReader,
  type AuthorRecord,
  type ReaderRecord,
} from '../storage';
import {
  createAuthorKeys,
  fingerprint,
  openConfig,
  sealConfig,
  unlockBackup,
  type AuthorKeys,
  type RefusedReason,
} from './crypto';
import { isAvatarId } from '../ui/art';
import { fetchConfigText } from './fetch';

/**
 * The family config flows (FAMILY-SYNC §4–9): the author (parents' desktop)
 * makes keys, publishes and tests the link; the reader (tablet) pairs,
 * checks the link and applies new configs.
 */

const DRIVE_KEY = (import.meta.env.VITE_DRIVE_API_KEY as string | undefined) || undefined;
export const CHECK_EVERY_MS = 15 * 60 * 1000;

export type LinkProblem = 'badLink' | 'cors' | 'timeout' | 'status' | RefusedReason;

/** Where a link really points (Drive and Dropbox share links → the file). */
export function directLink(link: string): string | null {
  return normalizeLink(link, DRIVE_KEY)?.url ?? null;
}

async function fetchAndOpen(
  link: string,
  pairing: Pick<Pairing, 'familyId' | 'keyId' | 'pub' | 'enc'>,
  lastRev: number,
  fetchFn?: typeof fetch,
) {
  const url = directLink(link);
  if (!url) return { ok: false as const, reason: 'badLink' as LinkProblem };
  const got = await fetchConfigText(url, fetchFn ? { fetchFn } : {});
  if (!got.ok) {
    const reason: LinkProblem =
      got.reason === 'network'
        ? 'cors'
        : got.reason === 'tooBig'
          ? 'tooBig'
          : got.reason === 'timeout'
            ? 'timeout'
            : 'status';
    return { ok: false as const, reason };
  }
  return openConfig(got.text, pairing, lastRev);
}

// ---------- author (the parents' desktop) ----------

const recordFrom = (keys: AuthorKeys, backup: string, rev = 0): AuthorRecord => ({
  v: 1,
  key: 'family:author',
  familyId: keys.familyId,
  keyId: keys.keyId,
  privateKey: keys.privateKey,
  pub: keys.pub,
  enc: keys.enc,
  rev,
  backup,
});

/** Makes the family keys. Returns the locked key backup for the parent to save. */
export async function becomeAuthor(passphrase: string): Promise<string> {
  const { keys, backup } = await createAuthorKeys(passphrase);
  await saveAuthor(recordFrom(keys, backup));
  return backup;
}

/** Restores authoring on another computer from the key backup. */
export async function restoreAuthor(backupText: string, passphrase: string): Promise<boolean> {
  const keys = await unlockBackup(backupText, passphrase);
  if (!keys) return false;
  await saveAuthor(recordFrom(keys, backupText));
  return true;
}

/** Everything the desktop's parent area holds for the kids, as a config payload. */
export async function buildPayload(): Promise<FamilyPayload> {
  const profiles = await listProfiles();
  const kids = await Promise.all(
    profiles.map(async (p) => {
      const s = await getKidSettings(p.id);
      return {
        id: p.id,
        nickname: p.nickname,
        ...(isAvatarId(p.avatar) ? { avatar: p.avatar } : {}),
        picturePassword: p.picturePassword
          ? { hash: p.picturePassword.hash, salt: p.picturePassword.salt }
          : null,
        locale: p.locale,
        dailyMinutes: s.dailyMinutes,
        playDays: s.playDays,
        helpDelay: s.helpDelay,
        helpPercentile: s.helpPercentile,
        answerMode: s.answerMode,
        subtractionMethod: s.subtractionMethod,
      };
    }),
  );
  const sent = new Map((await listSentAssignments()).map((s) => [s.id, s.assignment]));
  const byAssignment = new Map<string, FamilyHomework>();
  for (const k of await listKidAssignments()) {
    const original = sent.get(k.assignment.id);
    if (!original) continue;
    const entry = byAssignment.get(original.id) ?? { assignment: original, kids: [] };
    entry.kids.push(k.profileId);
    byAssignment.set(original.id, entry);
  }
  const rewards = (await listParentRewards()).map(({ id, title, emoji, price }) => ({
    id,
    title,
    emoji,
    price,
  }));
  return { v: 1, kids, homework: [...byAssignment.values()].slice(0, 50), rewards };
}

const EPOCH = Date.UTC(2026, 0, 1);
/**
 * Revisions follow the clock (minutes since 2026), so keys restored on
 * another computer still publish above anything published before; two
 * publishes in the same minute just count up.
 */
export const nextRev = (last: number, now = Date.now()) =>
  Math.max(last + 1, Math.floor((now - EPOCH) / 60_000));

export type Published = { ok: true; text: string; rev: number } | { ok: false; field: string };

/** "Publicar": the next revision, checked, encrypted and signed. */
export async function publish(now = new Date()): Promise<Published> {
  const author = await getAuthor();
  if (!author) return { ok: false, field: 'keys' };
  const payload = await buildPayload();
  try {
    readPayload(payload); // the tablet will refuse it if this doesn't pass
  } catch (e) {
    if (e instanceof CodecError) return { ok: false, field: e.path };
    throw e;
  }
  const rev = nextRev(author.rev, now.getTime());
  const text = await sealConfig(author, payload, rev, now);
  await saveAuthor({ ...author, rev, publishedAt: now.toISOString() });
  return { ok: true, text, rev };
}

export type LinkTest = { ok: true } | { ok: false; reason: LinkProblem | 'older'; rev?: number };

/** "Probar enlace": fetched exactly like the tablet will (FAMILY-SYNC §7). */
export async function testLink(link: string, fetchFn?: typeof fetch): Promise<LinkTest> {
  const author = await getAuthor();
  if (!author) return { ok: false, reason: 'notMathLab' };
  const opened = await fetchAndOpen(link, author, 0, fetchFn);
  if (!opened.ok) return { ok: false, reason: opened.reason };
  if (opened.rev < author.rev) return { ok: false, reason: 'older', rev: opened.rev };
  await saveAuthor({ ...author, url: link.trim(), testedAt: new Date().toISOString() });
  return { ok: true };
}

/** The pairing code for the QR code; only once a link has passed the test. */
export function pairingCode(a: AuthorRecord): string | null {
  if (!a.url) return null;
  return encodePairing({
    familyId: a.familyId,
    keyId: a.keyId,
    pub: a.pub,
    enc: a.enc,
    url: a.url,
  });
}

// ---------- reader (the tablet) ----------

/** Reads a scanned or pasted pairing code; shows its fingerprint before trusting it. */
export async function readPairingCode(
  code: string,
): Promise<{ pairing: Pairing; emoji: string[] } | null> {
  const pairing = decodePairing(code);
  return pairing ? { pairing, emoji: await fingerprint(pairing.pub) } : null;
}

/** The parent confirmed the fingerprint: keep the pairing and fetch at once. */
export async function pair(pairing: Pairing, fetchFn?: typeof fetch): Promise<CheckResult> {
  await saveReader({
    v: 1,
    key: 'family:reader',
    pairing,
    pairedAt: new Date().toISOString(),
    rev: 0,
    mapping: {},
  });
  return checkNow({ force: true, ...(fetchFn ? { fetchFn } : {}) });
}

export type CheckResult =
  | { state: 'none' | 'skipped' | 'same' | 'applied' }
  | { state: 'needsMapping' }
  | { state: 'refused'; reason: LinkProblem };

/**
 * Checks the link (at most every 15 minutes unless forced). A good, newer
 * config is applied at once if every kid is mapped; otherwise it waits for
 * the parent. Failures keep the last good config.
 */
export async function checkNow(
  opts: { force?: boolean; fetchFn?: typeof fetch; now?: Date } = {},
): Promise<CheckResult> {
  const reader = await getReader();
  if (!reader) return { state: 'none' };
  const now = opts.now ?? new Date();
  const last = reader.checkedAt ? Date.parse(reader.checkedAt) : 0;
  if (!opts.force && now.getTime() - last < CHECK_EVERY_MS) return { state: 'skipped' };
  const at = now.toISOString();
  const opened = await fetchAndOpen(reader.pairing.url, reader.pairing, reader.rev, opts.fetchFn);
  if (!opened.ok) {
    if (opened.reason === 'old' && 'rev' in opened && opened.rev === reader.rev) {
      const { lastError: _ok, ...rest } = reader;
      await saveReader({ ...rest, checkedAt: at });
      return { state: 'same' };
    }
    await saveReader({ ...reader, checkedAt: at, lastError: { reason: opened.reason, at } });
    return { state: 'refused', reason: opened.reason };
  }
  const meta = { rev: opened.rev, issuedAt: opened.issuedAt };
  if (opened.payload.kids.some((k) => !reader.mapping[k.id])) {
    const { lastError: _ok, ...rest } = reader;
    await saveReader({ ...rest, checkedAt: at, pending: { payload: opened.payload, ...meta } });
    return { state: 'needsMapping' };
  }
  await applyFamilyConfig(opened.payload, reader, meta, now);
  return { state: 'applied' };
}

/**
 * The parent said which local profile each family kid is ('new' makes one),
 * then the waiting config is applied.
 */
export async function mapKids(
  choice: Record<string, string | 'new'>,
): Promise<ReaderRecord | null> {
  const reader = await getReader();
  if (!reader?.pending) return null;
  const mapping = { ...reader.mapping };
  for (const kid of reader.pending.payload.kids) {
    const pick = choice[kid.id];
    if (!pick) return null;
    mapping[kid.id] =
      pick === 'new'
        ? (
            await createProfile({
              nickname: kid.nickname,
              avatar: kid.avatar ?? 'fox',
              locale: kid.locale,
            })
          ).id
        : pick;
  }
  const { pending } = reader;
  return applyFamilyConfig(pending.payload, { ...reader, mapping }, pending);
}

/** The link moved (e.g. from Dropbox to Drive): no new pairing needed. */
export async function changeLink(link: string): Promise<boolean> {
  const reader = await getReader();
  const url = directLink(link) ? link.trim() : null;
  if (!reader || !url) return false;
  const { checkedAt: _again, ...rest } = reader;
  await saveReader({ ...rest, pairing: { ...reader.pairing, url } });
  return true;
}
