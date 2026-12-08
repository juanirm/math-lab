import type { FamilyPayload, Pairing, PublicKeyXY } from '../codec/family';
import type { Attempt } from '../core/attempts';
import { seedForKid } from '../core/homework';
import type { SkillId, SupportLevel } from '../core/types';
import { getDb } from './db';
import type { KidAssignment, ParentReward } from './homework';
import { DEFAULT_KID_SETTINGS, type KidSettings, type Profile } from './schema';

/**
 * The family config on this device (FAMILY-SYNC): the author's keys on the
 * parents' desktop, or the pairing on a kid's tablet. Both live in the
 * `settings` store under `family:*` keys, which backups leave out.
 */

export const AUTHOR_KEY = 'family:author';
export const READER_KEY = 'family:reader';

export interface AuthorRecord {
  v: 1;
  key: typeof AUTHOR_KEY;
  familyId: string;
  keyId: string;
  /** ECDSA P-256 signing key, not extractable. */
  privateKey: CryptoKey;
  pub: PublicKeyXY;
  enc: string;
  /** Last published revision (0: none yet). */
  rev: number;
  /** The key backup, locked with the parent's passphrase ("Guardar copia de las llaves"). */
  backup: string;
  publishedAt?: string;
  /** The link the parent tested; the pairing code carries it. */
  url?: string;
  testedAt?: string;
}

export interface ReaderRecord {
  v: 1;
  key: typeof READER_KEY;
  pairing: Pairing;
  pairedAt: string;
  /** Last applied revision (0: none yet). */
  rev: number;
  issuedAt?: string;
  appliedAt?: string;
  checkedAt?: string;
  /** Family kid id → local profile id. */
  mapping: Record<string, string>;
  /** A good config waiting for the parent to say which local profile each kid is. */
  pending?: { payload: FamilyPayload; rev: number; issuedAt: string };
  /** The last refusal, shown in the parent area (never to the kids). */
  lastError?: { reason: string; at: string };
  /** «Aceptar solo deberes firmados»: missing means on (FAMILY-SYNC §10). */
  onlySigned?: boolean;
}

export async function getAuthor(): Promise<AuthorRecord | undefined> {
  return (await (await getDb()).get('settings', AUTHOR_KEY)) as AuthorRecord | undefined;
}
export async function saveAuthor(r: AuthorRecord): Promise<void> {
  await (await getDb()).put('settings', r);
}
export async function getReader(): Promise<ReaderRecord | undefined> {
  return (await (await getDb()).get('settings', READER_KEY)) as ReaderRecord | undefined;
}
export async function saveReader(r: ReaderRecord): Promise<void> {
  await (await getDb()).put('settings', r);
}
/** Forget the keys (author) or the pairing (reader). Nothing else changes. */
export async function clearFamily(): Promise<void> {
  const db = await getDb();
  await db.delete('settings', AUTHOR_KEY);
  await db.delete('settings', READER_KEY);
}

/**
 * A kid's progress as exported by the tablet, kept on the parents' computer as
 * a read-only snapshot (FAMILY-SYNC §11). Under `family:` so backups leave it out.
 */
export interface SnapshotRecord {
  v: 1;
  key: `family:snapshot:${string}`;
  profileId: string;
  exportedAt: string;
  importedAt: string;
  nickname: string;
  bestStars: Partial<Record<SkillId, 0 | 1 | 2 | 3>>;
  support: Partial<Record<SkillId, SupportLevel>>;
  days: { day: string; minutes: number }[];
  attempts: Attempt[];
}

const snapshotKey = (profileId: string) => `family:snapshot:${profileId}` as const;

export async function getSnapshot(profileId: string): Promise<SnapshotRecord | undefined> {
  return (await (await getDb()).get('settings', snapshotKey(profileId))) as
    SnapshotRecord | undefined;
}
export async function saveSnapshot(r: Omit<SnapshotRecord, 'v' | 'key'>): Promise<void> {
  await (await getDb()).put('settings', { ...r, v: 1, key: snapshotKey(r.profileId) });
}
export async function deleteSnapshot(profileId: string): Promise<void> {
  await (await getDb()).delete('settings', snapshotKey(profileId));
}

/** Local profiles whose settings come from the family config (read-only here). */
export const managedProfiles = (r: ReaderRecord | undefined): Set<string> =>
  new Set(r && r.rev > 0 ? Object.values(r.mapping) : []);

const notStarted = (k: KidAssignment) =>
  k.progress.block === 0 &&
  k.progress.item === 0 &&
  !k.progress.startedAt &&
  k.progress.results.length === 0 &&
  !k.progress.current;

/**
 * Applies a checked config in ONE transaction: all of it or nothing
 * (FAMILY-SYNC §5.3). Only kids in `mapping` are touched. Homework is
 * idempotent by id; homework that left the config is withdrawn only if the
 * kid hasn't started it. The real-world rewards catalogue is replaced.
 */
export async function applyFamilyConfig(
  payload: FamilyPayload,
  reader: ReaderRecord,
  meta: { rev: number; issuedAt: string },
  now = new Date(),
): Promise<ReaderRecord> {
  const db = await getDb();
  const at = now.toISOString();
  const tx = db.transaction(['profiles', 'settings', 'assignments', 'parentRewards'], 'readwrite');
  const local = (familyId: string) => reader.mapping[familyId];

  for (const kid of payload.kids) {
    const pid = local(kid.id);
    if (!pid) continue;
    const profile = (await tx.objectStore('profiles').get(pid)) as Profile | undefined;
    if (!profile) continue;
    const updated: Profile = {
      ...profile,
      nickname: kid.nickname,
      locale: kid.locale,
      updatedAt: at,
    };
    if (kid.avatar) updated.avatar = kid.avatar;
    if (kid.picturePassword) updated.picturePassword = { ...kid.picturePassword };
    else if (kid.picturePassword === null) delete updated.picturePassword;
    await tx.objectStore('profiles').put(updated);
    const key = `kid:${pid}` as const;
    const old = (await tx.objectStore('settings').get(key)) as KidSettings | undefined;
    const next: KidSettings = {
      ...DEFAULT_KID_SETTINGS,
      ...old,
      v: 1,
      key,
      profileId: pid,
      updatedAt: at,
      dailyMinutes: kid.dailyMinutes,
      playDays: kid.playDays,
      helpDelay: kid.helpDelay,
      helpPercentile: kid.helpPercentile,
      answerMode: kid.answerMode,
      subtractionMethod: kid.subtractionMethod,
    };
    await tx.objectStore('settings').put(next);
  }

  const managed = new Set(Object.values(reader.mapping));
  const wanted = new Map<
    string,
    { assignment: FamilyPayload['homework'][number]['assignment']; pid: string }
  >();
  for (const h of payload.homework) {
    for (const k of h.kids) {
      const pid = local(k);
      if (pid) wanted.set(`${h.assignment.id}:${pid}`, { assignment: h.assignment, pid });
    }
  }
  const store = tx.objectStore('assignments');
  const existing = ((await store.getAll()) as { kind?: string }[]).filter(
    (r): r is KidAssignment => r.kind === 'kid',
  );
  for (const k of existing) {
    if (k.family && managed.has(k.profileId) && !wanted.has(k.id) && notStarted(k)) {
      await store.delete(k.id);
    }
  }
  const have = new Set(existing.map((k) => k.id));
  for (const [id, { assignment, pid }] of wanted) {
    if (have.has(id)) continue;
    const record: KidAssignment = {
      v: 1,
      id,
      kind: 'kid',
      profileId: pid,
      assignment: { ...assignment, seed: seedForKid(assignment.seed, pid) },
      assignedAt: at,
      progress: { block: 0, item: 0, results: [] },
      family: true,
    };
    await store.put(record);
  }

  const rewards = tx.objectStore('parentRewards');
  const before = new Map(
    ((await rewards.getAll()) as ParentReward[]).map((r) => [r.id, r.createdAt] as const),
  );
  await rewards.clear();
  for (const r of payload.rewards) {
    await rewards.put({ v: 1, ...r, createdAt: before.get(r.id) ?? at } satisfies ParentReward);
  }

  const { pending: _done, lastError: _ok, ...rest } = reader;
  const updated: ReaderRecord = {
    ...rest,
    rev: meta.rev,
    issuedAt: meta.issuedAt,
    appliedAt: at,
    checkedAt: at,
  };
  await tx.objectStore('settings').put(updated);
  await tx.done;
  return updated;
}
