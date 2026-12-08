import { HELP_PERCENTILES, type HelpPercentile } from '../core/helpTiming';
import type { Assignment } from '../core/homework';
import type { SubtractionMethod } from '../core/types';
import { readAssignment } from './homework';
import {
  attempt,
  b64,
  CodecError,
  id,
  int,
  isoTime,
  list,
  oneOf,
  opt,
  record,
  text,
} from './validate';

/**
 * The family config file and the pairing code (FAMILY-SYNC §4–5). Pure
 * shapes and readers; the crypto lives in src/family/.
 */

export const CONFIG_MAX_BYTES = 256 * 1024;
export const LINK_MAX = 2000;
export const NICKNAME_MAX = 24;
const B64_MAX = 400_000;

// The setting values a config may carry. A test in src/family checks they
// match storage/schema.ts.
export const CODEC_LOCALES = ['es-ES', 'en'] as const;
export const CODEC_DAILY_MINUTES = [15, 30, 45, 60] as const;
export const CODEC_PLAY_DAYS = ['weekdays', 'everyday'] as const;
export const CODEC_HELP_DELAYS = ['auto', 0, 3, 5, 8, 'ask'] as const;
export const CODEC_ANSWER_MODES = ['choices', 'keypad'] as const;
export const CODEC_SUB_METHODS: readonly SubtractionMethod[] = ['borrow', 'equal'];
/** The avatar ids of `ui/art` (a test keeps the two lists equal). */
export const CODEC_AVATARS = [
  'fox',
  'owl',
  'turtle',
  'octopus',
  'cat',
  'dog',
  'panda',
  'frog',
  'lion',
  'unicorn',
  'dino',
  'penguin',
] as const;

// ---------- pairing (QR code, once per device) ----------

export const PAIR_PREFIX = 'mathlab-pair:1:';

/** The public half of an ECDSA P-256 key: only x and y travel. */
export interface PublicKeyXY {
  x: string;
  y: string;
}

export interface Pairing {
  familyId: string;
  keyId: string;
  pub: PublicKeyXY;
  /** AES-256-GCM family key, base64url. */
  enc: string;
  url: string;
}

const readPub = (x: unknown, path: string): PublicKeyXY => {
  const r = record(x, path, ['x', 'y']);
  return { x: b64(r.x, `${path}.x`, 43), y: b64(r.y, `${path}.y`, 43) };
};

export function readPairing(x: unknown): Pairing {
  const r = record(x, 'pairing', ['familyId', 'keyId', 'pub', 'enc', 'url']);
  const url = checkLink(r.url);
  if (!url) throw new CodecError('pairing.url');
  const enc = b64(r.enc, 'pairing.enc', 43);
  if (enc.length !== 43) throw new CodecError('pairing.enc');
  return {
    familyId: id(r.familyId, 'pairing.familyId', 32),
    keyId: id(r.keyId, 'pairing.keyId', 32),
    pub: readPub(r.pub, 'pairing.pub'),
    enc,
    url,
  };
}

/** `mathlab-pair:1:<base64url JSON>`, as the QR code or the pasted text carries it. */
export function encodePairing(p: Pairing): string {
  return PAIR_PREFIX + toB64Url(JSON.stringify(p));
}

export function decodePairing(code: string): Pairing | null {
  const c = code.trim();
  if (!c.startsWith(PAIR_PREFIX) || c.length > 4000) return null;
  return attempt(() => {
    let json: unknown;
    try {
      json = JSON.parse(fromB64Url(c.slice(PAIR_PREFIX.length)));
    } catch {
      throw new CodecError('pairing');
    }
    return readPairing(json);
  });
}

// ---------- the file on the host ----------

export interface ConfigEnvelope {
  app: 'math-lab';
  kind: 'family-config';
  v: 1;
  familyId: string;
  keyId: string;
  /** Only goes up; one per "Publicar". */
  rev: number;
  issuedAt: string;
  iv: string;
  ciphertext: string;
  sig: string;
}

/** What the signature covers, in this fixed order (FAMILY-SYNC §5.1). */
export const SIGNED_FIELDS = [
  'app',
  'kind',
  'v',
  'familyId',
  'keyId',
  'rev',
  'issuedAt',
  'iv',
  'ciphertext',
] as const;

export function signedText(e: Omit<ConfigEnvelope, 'sig'>): string {
  return JSON.stringify(SIGNED_FIELDS.map((k) => e[k]));
}

export function readEnvelope(x: unknown): ConfigEnvelope {
  const r = record(x, 'file', [...SIGNED_FIELDS, 'sig']);
  return {
    app: oneOf(r.app, 'file.app', ['math-lab'] as const),
    kind: oneOf(r.kind, 'file.kind', ['family-config'] as const),
    v: oneOf(r.v, 'file.v', [1] as const),
    familyId: id(r.familyId, 'file.familyId', 32),
    keyId: id(r.keyId, 'file.keyId', 32),
    rev: int(r.rev, 'file.rev', 1, 1e9),
    issuedAt: isoTime(r.issuedAt, 'file.issuedAt'),
    iv: b64(r.iv, 'file.iv', 16),
    ciphertext: b64(r.ciphertext, 'file.ciphertext', B64_MAX),
    sig: b64(r.sig, 'file.sig', 128),
  };
}

// ---------- what's inside (after decrypting) ----------

export interface FamilyKid {
  /** The kid's profile id on the author's desktop. */
  id: string;
  nickname: string;
  /** Missing in files published before avatars were sent: the tablet keeps its own. */
  avatar?: (typeof CODEC_AVATARS)[number];
  /**
   * The picture password's salted hash, as the desktop stores it; null: no password.
   * Missing in files published before passwords were sent: the tablet keeps its own.
   */
  picturePassword?: { hash: string; salt: string } | null;
  locale: (typeof CODEC_LOCALES)[number];
  dailyMinutes: (typeof CODEC_DAILY_MINUTES)[number];
  playDays: (typeof CODEC_PLAY_DAYS)[number];
  helpDelay: (typeof CODEC_HELP_DELAYS)[number];
  helpPercentile: HelpPercentile;
  answerMode: (typeof CODEC_ANSWER_MODES)[number];
  subtractionMethod: SubtractionMethod;
}

export interface FamilyHomework {
  assignment: Assignment;
  /** Family kid ids it is for. */
  kids: string[];
}

export interface FamilyReward {
  id: string;
  title: string;
  emoji: string;
  price: number;
}

export interface FamilyPayload {
  v: 1;
  kids: FamilyKid[];
  homework: FamilyHomework[];
  rewards: FamilyReward[];
}

export const MAX_KIDS = 8;
export const MAX_HOMEWORK = 50;
export const MAX_REWARDS = 30;

function readKid(x: unknown, path: string): FamilyKid {
  const r = record(x, path, [
    'id',
    'nickname',
    'avatar',
    'picturePassword',
    'locale',
    'dailyMinutes',
    'playDays',
    'helpDelay',
    'helpPercentile',
    'answerMode',
    'subtractionMethod',
  ]);
  const avatar = opt(r.avatar, (v) => oneOf(v, `${path}.avatar`, CODEC_AVATARS));
  const picturePassword =
    r.picturePassword === null
      ? null
      : opt(r.picturePassword, (v) => readSecretHash(v, `${path}.picturePassword`));
  return {
    id: id(r.id, `${path}.id`),
    nickname: text(r.nickname, `${path}.nickname`, NICKNAME_MAX, { min: 1 }),
    ...(avatar ? { avatar } : {}),
    ...(picturePassword !== undefined ? { picturePassword } : {}),
    locale: oneOf(r.locale, `${path}.locale`, CODEC_LOCALES),
    dailyMinutes: oneOf(r.dailyMinutes, `${path}.dailyMinutes`, CODEC_DAILY_MINUTES),
    playDays: oneOf(r.playDays, `${path}.playDays`, CODEC_PLAY_DAYS),
    helpDelay: oneOf(r.helpDelay, `${path}.helpDelay`, CODEC_HELP_DELAYS),
    helpPercentile: oneOf(r.helpPercentile, `${path}.helpPercentile`, HELP_PERCENTILES),
    answerMode: oneOf(r.answerMode, `${path}.answerMode`, CODEC_ANSWER_MODES),
    subtractionMethod: oneOf(r.subtractionMethod, `${path}.subtractionMethod`, CODEC_SUB_METHODS),
  };
}

const HEX = (len: number) => new RegExp(`^[0-9a-f]{${len}}$`);

/** A salted SHA-256 (storage/secret): 64 hex characters, salt 32. */
function readSecretHash(x: unknown, path: string): { hash: string; salt: string } {
  const r = record(x, path, ['hash', 'salt']);
  const hex = (v: unknown, p: string, len: number) => {
    if (typeof v !== 'string' || !HEX(len).test(v)) throw new CodecError(p);
    return v;
  };
  return { hash: hex(r.hash, `${path}.hash`, 64), salt: hex(r.salt, `${path}.salt`, 32) };
}

function readReward(x: unknown, path: string): FamilyReward {
  const r = record(x, path, ['id', 'title', 'emoji', 'price']);
  return {
    id: id(r.id, `${path}.id`),
    title: text(r.title, `${path}.title`, 60, { min: 1 }),
    emoji: text(r.emoji, `${path}.emoji`, 8, { min: 1 }),
    price: int(r.price, `${path}.price`, 1, 10_000),
  };
}

export function readPayload(x: unknown): FamilyPayload {
  const r = record(x, 'config', ['v', 'kids', 'homework', 'rewards']);
  int(r.v, 'config.v', 1, 1);
  const kids = list(r.kids, 'config.kids', MAX_KIDS, readKid);
  const kidIds = new Set(kids.map((k) => k.id));
  if (kidIds.size !== kids.length) throw new CodecError('config.kids');
  const homework = list(r.homework, 'config.homework', MAX_HOMEWORK, (h, path) => {
    const hr = record(h, path, ['assignment', 'kids']);
    const forKids = list(hr.kids, `${path}.kids`, MAX_KIDS, (k, p) => id(k, p));
    if (!forKids.length || forKids.some((k) => !kidIds.has(k))) {
      throw new CodecError(`${path}.kids`);
    }
    return { assignment: readAssignment(hr.assignment, `${path}.assignment`), kids: forKids };
  });
  return {
    v: 1,
    kids,
    homework,
    rewards: list(r.rewards, 'config.rewards', MAX_REWARDS, readReward),
  };
}

export const parsePayload = (x: unknown) => attempt(() => readPayload(x));

// ---------- links (FAMILY-SYNC §8) ----------

/**
 * Is this a link the app may fetch? https only, no user or password, no IP
 * address, localhost or private-network name, at most 2 000 characters.
 * Returns the link as the URL parser writes it, or null.
 */
export function checkLink(x: unknown): string | null {
  if (typeof x !== 'string' || !x || x.length > LINK_MAX) return null;
  let u: URL;
  try {
    u = new URL(x.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  if (!host.includes('.') || host.startsWith('[')) return null; // localhost, IPv6 literals
  if (/^\d+(\.\d+){3}$/.test(host)) return null; // IPv4 literals
  if (/\.(local|localhost|internal|lan|home|test|invalid|example)$/.test(host)) return null;
  return u.href;
}

export type LinkHost = 'drive' | 'dropbox' | 'github' | 'other';

/**
 * Known share links → direct file links (FAMILY-SYNC §8). Drive needs the
 * app's public API key; without one, Drive links can't be read.
 */
export function normalizeLink(
  link: string,
  driveKey?: string,
): { url: string; host: LinkHost } | null {
  const href = checkLink(link);
  if (!href) return null;
  const u = new URL(href);
  const host = u.hostname;
  if (host === 'drive.google.com' || host === 'docs.google.com') {
    const fileId = /\/d\/([\w-]{10,})/.exec(u.pathname)?.[1] ?? u.searchParams.get('id');
    if (!fileId || !/^[\w-]{10,}$/.test(fileId) || !driveKey) return null;
    const key = encodeURIComponent(driveKey);
    return {
      url: `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media&key=${key}`,
      host: 'drive',
    };
  }
  if (host === 'www.dropbox.com' || host === 'dropbox.com') {
    u.hostname = 'dl.dropboxusercontent.com';
    u.searchParams.delete('dl');
    u.searchParams.delete('raw');
    return { url: u.href, host: 'dropbox' };
  }
  if (host === 'dl.dropboxusercontent.com') return { url: u.href, host: 'dropbox' };
  if (host === 'gist.github.com') {
    const [user, gist] = u.pathname.split('/').filter(Boolean);
    if (!user || !gist) return null;
    return { url: `https://gist.githubusercontent.com/${user}/${gist}/raw`, host: 'github' };
  }
  if (host === 'github.com') {
    const m = /^\/([^/]+)\/([^/]+)\/blob\/(.+)$/.exec(u.pathname);
    if (!m) return null;
    return { url: `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}`, host: 'github' };
  }
  if (host.endsWith('githubusercontent.com')) return { url: u.href, host: 'github' };
  return { url: u.href, host: 'other' };
}

// ---------- base64url (pure, no browser) ----------

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function bytesToB64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const chars = [(n >> 18) & 63, (n >> 12) & 63, (n >> 6) & 63, n & 63];
    out += chars
      .slice(0, i + 2 < bytes.length ? 4 : i + 1 < bytes.length ? 3 : 2)
      .map((c) => B64[c])
      .join('');
  }
  return out;
}

export function b64UrlToBytes(s: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1) throw new CodecError('base64');
  const out: number[] = [];
  for (let i = 0; i < s.length; i += 4) {
    const chunk = s.slice(i, i + 4);
    const n = [...chunk].reduce((acc, ch, k) => acc | (B64.indexOf(ch) << (18 - 6 * k)), 0);
    out.push((n >> 16) & 255);
    if (chunk.length > 2) out.push((n >> 8) & 255);
    if (chunk.length > 3) out.push(n & 255);
  }
  return new Uint8Array(out);
}

const toB64Url = (s: string) => bytesToB64Url(new TextEncoder().encode(s));
const fromB64Url = (s: string) =>
  new TextDecoder('utf-8', { fatal: true }).decode(b64UrlToBytes(s));
