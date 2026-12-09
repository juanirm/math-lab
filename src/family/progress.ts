import type { ProgressKid, ProgressPayload } from '../codec/progress';
import type { Attempt } from '../core/attempts';
import { lastDays } from '../core/report';
import { dayKey } from '../core/time';
import type { SkillId, SupportLevel } from '../core/types';
import {
  getAuthor,
  getDayTime,
  getProfile,
  getProgress,
  getReader,
  getSnapshot,
  listAttempts,
  listProfiles,
  saveSnapshot,
} from '../storage';
import { openProgress, sealProgress, type ProgressRefused } from './crypto';

/**
 * Progress from the tablet to the parents' computer (FAMILY-SYNC §11). The
 * tablet exports every linked kid under the computer's profile ids; the
 * computer keeps each one as a read-only snapshot for its report and the
 * homework builder. A snapshot never changes anything on the tablet.
 */

const DAYS = 30;

async function kidProgress(localId: string, familyId: string, now: Date): Promise<ProgressKid> {
  const [profile, progress, attempts] = await Promise.all([
    getProfile(localId),
    getProgress(localId),
    listAttempts(localId),
  ]);
  const days = await Promise.all(
    lastDays(now, DAYS).map(async (day) => ({
      day,
      minutes: Math.round((await getDayTime(localId, day)).usedMs / 60_000),
    })),
  );
  return {
    id: familyId,
    nickname: profile?.nickname ?? '?',
    bestStars: progress.bestStars as ProgressKid['bestStars'],
    support: progress.support as ProgressKid['support'],
    days,
    // Filed under the computer's profile id; the computer reads them as that kid's.
    attempts: attempts.map((a) => ({ ...a, profileId: familyId })),
  };
}

/** The tablet's linked kids, as the computer knows them. Null when not linked. */
export async function buildProgress(now = new Date()): Promise<ProgressPayload | null> {
  const reader = await getReader();
  if (!reader || reader.rev === 0) return null;
  const local = new Set((await listProfiles()).map((p) => p.id));
  const kids: ProgressKid[] = [];
  for (const [familyId, localId] of Object.entries(reader.mapping)) {
    if (local.has(localId)) kids.push(await kidProgress(localId, familyId, now));
  }
  return { v: 1, exportedAt: now.toISOString(), kids };
}

/** The encrypted `.mlab` progress file, or null when the tablet isn't linked. */
export async function progressFile(
  now = new Date(),
): Promise<{ name: string; text: string } | null> {
  const reader = await getReader();
  const payload = await buildProgress(now);
  if (!reader || !payload) return null;
  const text = await sealProgress(reader.pairing, payload);
  return { name: `progreso-${dayKey(now)}.mlab`, text };
}

export type KidImport = { nickname: string; state: 'saved' | 'older' | 'unknown'; answers: number };

/** Opens a progress file on the parents' computer and keeps one snapshot per known kid. */
export async function importProgress(
  text: string,
  now = new Date(),
): Promise<
  | { ok: true; kids: KidImport[]; exportedAt: string }
  | { ok: false; reason: ProgressRefused | 'notAuthor' }
> {
  const author = await getAuthor();
  if (!author) return { ok: false, reason: 'notAuthor' };
  const opened = await openProgress(text, author);
  if (!opened.ok) return opened;
  const { payload } = opened;
  const kids: KidImport[] = [];
  for (const kid of payload.kids) {
    const base = { nickname: kid.nickname, answers: kid.attempts.length };
    if (!(await getProfile(kid.id))) {
      kids.push({ ...base, state: 'unknown' });
      continue;
    }
    const old = await getSnapshot(kid.id);
    if (old && old.exportedAt >= payload.exportedAt) {
      kids.push({ ...base, state: 'older' });
      continue;
    }
    await saveSnapshot({
      profileId: kid.id,
      exportedAt: payload.exportedAt,
      importedAt: now.toISOString(),
      nickname: kid.nickname,
      bestStars: kid.bestStars,
      support: kid.support,
      days: kid.days,
      attempts: kid.attempts,
    });
    kids.push({ ...base, state: 'saved' });
  }
  return { ok: true, kids, exportedAt: payload.exportedAt };
}

/** Where a kid's numbers come from: the tablet's snapshot on the computer, else this device. */
export interface ProgressSource {
  attempts: Attempt[];
  bestStars: Partial<Record<SkillId, 0 | 1 | 2 | 3>>;
  support: Partial<Record<SkillId, SupportLevel>>;
  /** Minutes per day, or null to read this device's play time. */
  days: { day: string; minutes: number }[] | null;
  /** Set when the numbers are the tablet's snapshot. */
  snapshotAt: string | null;
}

export async function progressSource(profileId: string): Promise<ProgressSource> {
  const snap = await getSnapshot(profileId);
  if (snap) {
    return {
      attempts: snap.attempts.map((a) => ({ ...a, profileId })),
      bestStars: snap.bestStars,
      support: snap.support,
      days: snap.days,
      snapshotAt: snap.exportedAt,
    };
  }
  const [attempts, progress] = await Promise.all([listAttempts(profileId), getProgress(profileId)]);
  return {
    attempts,
    bestStars: progress.bestStars as ProgressSource['bestStars'],
    support: progress.support as ProgressSource['support'],
    days: null,
    snapshotAt: null,
  };
}

/** A file that isn't a progress file, but that parents may pick by mistake. */
export type OtherFile = 'spreadsheet' | 'backup' | 'familyConfig' | 'familyKeys';

/**
 * What a refused file is, when we can tell: the CSV zip, a backup or the family
 * files. The card then says which file to bring instead of "not a progress file".
 */
export function otherFileKind(name: string, text: string): OtherFile | null {
  const lower = name.toLowerCase();
  if (text.startsWith('PK') || /\.(zip|csv)$/.test(lower)) return 'spreadsheet';
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as { app?: unknown; kind?: unknown; format?: unknown };
  if (r.app !== 'math-lab') return null;
  if (r.kind === 'family-config') return 'familyConfig';
  if (r.kind === 'family-keys') return 'familyKeys';
  if (r.format !== undefined && r.kind === undefined) return 'backup';
  return null;
}
