import type { Attempt } from '../core/attempts';
import { MISCONCEPTIONS, type Misconception } from '../core/check';
import { SKILL_IDS } from '../core/skills';
import { SUPPORT_LEVELS, type SkillId, type SupportLevel } from '../core/types';
import { CODEC_AVATARS, NICKNAME_MAX } from './family';
import {
  attempt,
  b64,
  bool,
  CodecError,
  id,
  int,
  isoDay,
  isoTime,
  list,
  oneOf,
  opt,
  record,
  text,
} from './validate';

/**
 * The progress file a paired tablet exports for the parents' computer
 * (FAMILY-SYNC §11): every kid's answers, stars and play time, encrypted with
 * the family key. The computer shows it as a read-only snapshot.
 */

export const PROGRESS_MAX_BYTES = 24 * 1024 * 1024;
export const MAX_ATTEMPTS = 50_000;
const MAX_DAYS = 60;

const SOURCES = ['adventure', 'explore', 'homework', 'placement', 'review'] as const;

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/;

/** A problem key ("8+5", "10=7+?", "count:5:dots"): short, no control characters. */
function problemKey(x: unknown, path: string): string {
  if (typeof x !== 'string' || !x || x.length > 80 || CONTROL.test(x)) throw new CodecError(path);
  return x;
}

const ATTEMPT_FIELDS = [
  'v',
  'id',
  'at',
  'skill',
  'problemKey',
  'source',
  'game',
  'response',
  'correct',
  'misconception',
  'latencyMs',
  'support',
  'offered',
  'helpAtMs',
  'peeked',
  'hints',
  'flaggedHard',
  'countingGap',
];

/**
 * One answer from outside (a progress file or a backup). `profileId` is the
 * profile it belongs to here; a backup also carries it in the record.
 */
export function readAttempt(
  x: unknown,
  path: string,
  profileId: string,
  opts: { withProfile?: boolean } = {},
): Attempt {
  const r = record(x, path, opts.withProfile ? [...ATTEMPT_FIELDS, 'profileId'] : ATTEMPT_FIELDS);
  if (opts.withProfile) id(r.profileId, `${path}.profileId`);
  const game = opt(r.game, (v) => id(v, `${path}.game`, 32));
  let misconception: Misconception | undefined;
  if (r.misconception !== undefined) {
    if (typeof r.misconception !== 'string') throw new CodecError(`${path}.misconception`);
    if ((MISCONCEPTIONS as readonly string[]).includes(r.misconception))
      misconception = r.misconception as Misconception;
  }
  const offered = opt(r.offered, (v) => oneOf(v, `${path}.offered`, SUPPORT_LEVELS));
  const helpAtMs = opt(r.helpAtMs, (v) => int(v, `${path}.helpAtMs`, 0, 3_600_000));
  return {
    v: oneOf(r.v, `${path}.v`, [1] as const),
    id: id(r.id, `${path}.id`),
    profileId,
    at: isoTime(r.at, `${path}.at`),
    skill: oneOf(r.skill, `${path}.skill`, SKILL_IDS),
    problemKey: problemKey(r.problemKey, `${path}.problemKey`),
    source: oneOf(r.source, `${path}.source`, SOURCES),
    ...(game ? { game } : {}),
    response: int(r.response, `${path}.response`, -1_000_000, 100_000_000),
    correct: bool(r.correct, `${path}.correct`),
    ...(misconception ? { misconception } : {}),
    latencyMs: int(r.latencyMs, `${path}.latencyMs`, 0, 3_600_000),
    support: oneOf(r.support, `${path}.support`, SUPPORT_LEVELS),
    ...(offered ? { offered } : {}),
    ...(helpAtMs !== undefined ? { helpAtMs } : {}),
    peeked: bool(r.peeked, `${path}.peeked`),
    hints: int(r.hints, `${path}.hints`, 0, 100),
    flaggedHard: bool(r.flaggedHard, `${path}.flaggedHard`),
    countingGap: int(r.countingGap, `${path}.countingGap`, 0, 100_000),
  };
}

/** Skill → value maps (best stars, support level): known skills only. */
function skillMap<T>(
  x: unknown,
  path: string,
  value: (v: unknown, path: string) => T,
): Partial<Record<SkillId, T>> {
  const r = record(x, path, SKILL_IDS);
  const out: Partial<Record<SkillId, T>> = {};
  for (const k of Object.keys(r) as SkillId[]) out[k] = value(r[k], `${path}.${k}`);
  return out;
}

export interface ProgressKid {
  /** The kid's profile id on the parents' computer (the family config's kid id). */
  id: string;
  nickname: string;
  avatar?: (typeof CODEC_AVATARS)[number];
  bestStars: Partial<Record<SkillId, 0 | 1 | 2 | 3>>;
  support: Partial<Record<SkillId, SupportLevel>>;
  /** Minutes played per day, most recent last. */
  days: { day: string; minutes: number }[];
  attempts: Attempt[];
}

export interface ProgressPayload {
  v: 1;
  exportedAt: string;
  kids: ProgressKid[];
}

function readKid(x: unknown, path: string): ProgressKid {
  const r = record(x, path, [
    'id',
    'nickname',
    'avatar',
    'bestStars',
    'support',
    'days',
    'attempts',
  ]);
  const kidId = id(r.id, `${path}.id`);
  const avatar = opt(r.avatar, (v) => oneOf(v, `${path}.avatar`, CODEC_AVATARS));
  return {
    id: kidId,
    nickname: text(r.nickname, `${path}.nickname`, NICKNAME_MAX, { min: 1 }),
    ...(avatar ? { avatar } : {}),
    bestStars: skillMap(r.bestStars, `${path}.bestStars`, (v, p) =>
      oneOf(v, p, [0, 1, 2, 3] as const),
    ),
    support: skillMap(r.support, `${path}.support`, (v, p) => oneOf(v, p, SUPPORT_LEVELS)),
    days: list(r.days, `${path}.days`, MAX_DAYS, (v, p) => {
      const d = record(v, p, ['day', 'minutes']);
      return { day: isoDay(d.day, `${p}.day`), minutes: int(d.minutes, `${p}.minutes`, 0, 1440) };
    }),
    attempts: list(r.attempts, `${path}.attempts`, MAX_ATTEMPTS, (v, p) =>
      readAttempt(v, p, kidId, { withProfile: true }),
    ),
  };
}

export function readProgress(x: unknown): ProgressPayload {
  const r = record(x, 'progress', ['v', 'exportedAt', 'kids']);
  return {
    v: oneOf(r.v, 'progress.v', [1] as const),
    exportedAt: isoTime(r.exportedAt, 'progress.exportedAt'),
    kids: list(r.kids, 'progress.kids', 8, readKid),
  };
}

export const parseProgress = (x: unknown) => attempt(() => readProgress(x));

/** What the `.mlab` progress file holds before decrypting. */
export interface ProgressEnvelope {
  app: 'math-lab';
  kind: 'progress';
  v: 1;
  familyId: string;
  exportedAt: string;
  iv: string;
  ciphertext: string;
}

export function readProgressEnvelope(x: unknown): ProgressEnvelope {
  const r = record(x, 'file', ['app', 'kind', 'v', 'familyId', 'exportedAt', 'iv', 'ciphertext']);
  return {
    app: oneOf(r.app, 'file.app', ['math-lab'] as const),
    kind: oneOf(r.kind, 'file.kind', ['progress'] as const),
    v: oneOf(r.v, 'file.v', [1] as const),
    familyId: id(r.familyId, 'file.familyId'),
    exportedAt: isoTime(r.exportedAt, 'file.exportedAt'),
    iv: b64(r.iv, 'file.iv', 32),
    ciphertext: b64(r.ciphertext, 'file.ciphertext', Math.ceil((PROGRESS_MAX_BYTES * 4) / 3)),
  };
}

/** The envelope's fields that are also authenticated by AES-GCM (additional data). */
export const progressHeader = (e: Pick<ProgressEnvelope, 'familyId' | 'exportedAt'>) =>
  JSON.stringify(['math-lab', 'progress', 1, e.familyId, e.exportedAt]);
