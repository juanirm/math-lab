import { NICKNAME_MAX } from './family';
import { readAttempt } from './progress';
import { CodecError, id, text } from './validate';

/**
 * Backups go through the codec too (FAMILY-SYNC §10). A backup holds every
 * store, so it is checked in two layers:
 * - every record is rebuilt as plain JSON data with bounded depth, sizes and
 *   no prototype keys (`__proto__`, `constructor`, `prototype`);
 * - the records people see or the reports count on are read strictly: the
 *   kids' nicknames and every answer.
 */

const MAX_DEPTH = 8;
const MAX_ARRAY = 60_000;
const MAX_STRING = 20_000;
const MAX_KEYS = 400;
const BANNED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** A fresh copy of JSON data within bounds; throws CodecError otherwise. */
export function plainData(x: unknown, path: string, depth = 0): unknown {
  if (depth > MAX_DEPTH) throw new CodecError(path);
  if (x === null || typeof x === 'boolean') return x;
  if (typeof x === 'number') {
    if (!Number.isFinite(x)) throw new CodecError(path);
    return x;
  }
  if (typeof x === 'string') {
    if (x.length > MAX_STRING) throw new CodecError(path);
    return x;
  }
  if (Array.isArray(x)) {
    if (x.length > MAX_ARRAY) throw new CodecError(path);
    return x.map((v, i) => plainData(v, `${path}[${i}]`, depth + 1));
  }
  if (typeof x === 'object') {
    const proto = Object.getPrototypeOf(x) as unknown;
    if (proto !== Object.prototype && proto !== null) throw new CodecError(path);
    const keys = Object.keys(x);
    if (keys.length > MAX_KEYS) throw new CodecError(path);
    const out: Record<string, unknown> = {};
    for (const k of keys) {
      if (BANNED_KEYS.has(k) || k.length > 200) throw new CodecError(`${path}.${k}`);
      out[k] = plainData((x as Record<string, unknown>)[k], `${path}.${k}`, depth + 1);
    }
    return out;
  }
  throw new CodecError(path);
}

/** One backup record of `store`, checked; the caller has already upgraded it. */
export function readBackupRecord(store: string, x: unknown, path: string): Record<string, unknown> {
  const r = plainData(x, path) as Record<string, unknown>;
  if (typeof r !== 'object' || r === null || Array.isArray(r)) throw new CodecError(path);
  if (store === 'profiles') {
    id(r.id, `${path}.id`);
    text(r.nickname, `${path}.nickname`, NICKNAME_MAX, { min: 1 });
    id(r.avatar, `${path}.avatar`, 32);
  }
  if (store === 'attempts') {
    const pid = id(r.profileId, `${path}.profileId`);
    return { ...readAttempt(r, path, pid, { withProfile: true }) };
  }
  return r;
}
