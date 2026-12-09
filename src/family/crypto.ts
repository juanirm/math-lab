import {
  b64UrlToBytes,
  bytesToB64Url,
  CONFIG_MAX_BYTES,
  parsePayload,
  readEnvelope,
  signedText,
  type ConfigEnvelope,
  type FamilyPayload,
  type Pairing,
  type PublicKeyXY,
} from '../codec/family';
import {
  parseProgress,
  progressHeader,
  PROGRESS_MAX_BYTES,
  readProgressEnvelope,
  type ProgressEnvelope,
  type ProgressPayload,
} from '../codec/progress';
import { attempt, b64, CodecError, id, int, record } from '../codec/validate';

/**
 * Signing and encryption for the family config (FAMILY-SYNC §3, §5, §9),
 * with the browser's Web Crypto: ECDSA P-256 / SHA-256 signatures and
 * AES-256-GCM encryption. Encrypt, then sign; verify before decrypting.
 */

const subtle = () => globalThis.crypto.subtle;
const ECDSA = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIGN = { name: 'ECDSA', hash: 'SHA-256' } as const;
const enc = new TextEncoder();
const dec = new TextDecoder();
const buf = (b: Uint8Array) => b as Uint8Array<ArrayBuffer>;

export const randomB64 = (bytes: number) =>
  bytesToB64Url(globalThis.crypto.getRandomValues(new Uint8Array(bytes)));

/** Everything the author needs; the private key is never extractable once stored. */
export interface AuthorKeys {
  familyId: string;
  keyId: string;
  privateKey: CryptoKey;
  pub: PublicKeyXY;
  /** AES-256-GCM family key, base64url (it travels in the pairing code). */
  enc: string;
}

/** The secret parts, only ever inside the passphrase-locked backup. */
interface KeyMaterial {
  familyId: string;
  keyId: string;
  d: string;
  x: string;
  y: string;
  enc: string;
}

async function importPrivate(m: KeyMaterial): Promise<CryptoKey> {
  return subtle().importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', d: m.d, x: m.x, y: m.y, ext: false },
    ECDSA,
    false,
    ['sign'],
  );
}

/**
 * New keys for a family. Returns the keys to keep (private key not
 * extractable) and the backup file, locked with the parent's passphrase.
 */
export async function createAuthorKeys(
  passphrase: string,
): Promise<{ keys: AuthorKeys; backup: string }> {
  const pair = await subtle().generateKey(ECDSA, true, ['sign', 'verify']);
  const jwk = await subtle().exportKey('jwk', pair.privateKey);
  const material: KeyMaterial = {
    familyId: `fam_${randomB64(16)}`,
    keyId: `k_${randomB64(6)}`,
    d: jwk.d!,
    x: jwk.x!,
    y: jwk.y!,
    enc: randomB64(32),
  };
  return { keys: await keysFrom(material), backup: await lockBackup(material, passphrase) };
}

async function keysFrom(m: KeyMaterial): Promise<AuthorKeys> {
  return {
    familyId: m.familyId,
    keyId: m.keyId,
    privateKey: await importPrivate(m),
    pub: { x: m.x, y: m.y },
    enc: m.enc,
  };
}

// ---------- key backup (PBKDF2-SHA-256, 600 000 rounds → AES-GCM) ----------

const PBKDF2_ROUNDS = 600_000;
export const PASSPHRASE_MIN = 10;

async function passKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await subtle().importKey('raw', enc.encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return subtle().deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: buf(salt), iterations: PBKDF2_ROUNDS },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function lockBackup(m: KeyMaterial, passphrase: string): Promise<string> {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const data = await subtle().encrypt(
    { name: 'AES-GCM', iv: buf(iv) },
    await passKey(passphrase, salt),
    enc.encode(JSON.stringify(m)),
  );
  return JSON.stringify({
    app: 'math-lab',
    kind: 'family-keys',
    v: 1,
    salt: bytesToB64Url(salt),
    iv: bytesToB64Url(iv),
    data: bytesToB64Url(new Uint8Array(data)),
  });
}

/** Opens a key backup with its passphrase; null when the file or passphrase is wrong. */
export async function unlockBackup(text: string, passphrase: string): Promise<AuthorKeys | null> {
  if (text.length > 8000) return null;
  const file = attempt(() => {
    const r = record(JSON.parse(text) as unknown, 'keys', [
      'app',
      'kind',
      'v',
      'salt',
      'iv',
      'data',
    ]);
    if (r.app !== 'math-lab' || r.kind !== 'family-keys' || r.v !== 1) throw new CodecError('keys');
    return {
      salt: b64(r.salt, 'salt', 22),
      iv: b64(r.iv, 'iv', 16),
      data: b64(r.data, 'data', 4000),
    };
  });
  if (!file) return null;
  try {
    const plain = await subtle().decrypt(
      { name: 'AES-GCM', iv: buf(b64UrlToBytes(file.iv)) },
      await passKey(passphrase, b64UrlToBytes(file.salt)),
      buf(b64UrlToBytes(file.data)),
    );
    const r = record(JSON.parse(dec.decode(plain)) as unknown, 'keys', [
      'familyId',
      'keyId',
      'd',
      'x',
      'y',
      'enc',
    ]);
    return await keysFrom({
      familyId: id(r.familyId, 'familyId', 32),
      keyId: id(r.keyId, 'keyId', 32),
      d: b64(r.d, 'd', 43),
      x: b64(r.x, 'x', 43),
      y: b64(r.y, 'y', 43),
      enc: b64(r.enc, 'enc', 43),
    });
  } catch {
    return null;
  }
}

// ---------- the config file ----------

async function aesKey(encB64: string, use: KeyUsage): Promise<CryptoKey> {
  return subtle().importKey('raw', buf(b64UrlToBytes(encB64)), 'AES-GCM', false, [use]);
}

async function publicKey(pub: PublicKeyXY): Promise<CryptoKey> {
  return subtle().importKey('jwk', { kty: 'EC', crv: 'P-256', x: pub.x, y: pub.y }, ECDSA, false, [
    'verify',
  ]);
}

/** Encrypts and signs a config: the text of the `.mlab` file to upload. */
export async function sealConfig(
  keys: AuthorKeys,
  payload: FamilyPayload,
  rev: number,
  now = new Date(),
): Promise<string> {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const cipher = await subtle().encrypt(
    { name: 'AES-GCM', iv: buf(iv) },
    await aesKey(keys.enc, 'encrypt'),
    enc.encode(JSON.stringify(payload)),
  );
  const head: Omit<ConfigEnvelope, 'sig'> = {
    app: 'math-lab',
    kind: 'family-config',
    v: 1,
    familyId: keys.familyId,
    keyId: keys.keyId,
    rev,
    issuedAt: now.toISOString(),
    iv: bytesToB64Url(iv),
    ciphertext: bytesToB64Url(new Uint8Array(cipher)),
  };
  const sig = await subtle().sign(SIGN, keys.privateKey, enc.encode(signedText(head)));
  return JSON.stringify({ ...head, sig: bytesToB64Url(new Uint8Array(sig)) });
}

/** Why a config was refused; each has its own message for the parent. */
export type RefusedReason =
  | 'tooBig'
  | 'html'
  | 'notMathLab'
  | 'otherFamily'
  | 'badSignature'
  | 'old'
  | 'future'
  | 'cantDecrypt'
  | 'badContent';

export type Opened =
  | { ok: true; payload: FamilyPayload; rev: number; issuedAt: string }
  | { ok: false; reason: RefusedReason; rev?: number };

const DAY = 24 * 60 * 60 * 1000;

/**
 * Checks a fetched config in the order of FAMILY-SYNC §9: shape, family,
 * signature (before anything inside is read), revision, date, decryption,
 * then the strict validator. `lastRev` 0 accepts any revision.
 */
export async function openConfig(
  text: string,
  pairing: Pick<Pairing, 'familyId' | 'keyId' | 'pub' | 'enc'>,
  lastRev: number,
  now = new Date(),
): Promise<Opened> {
  if (enc.encode(text).length > CONFIG_MAX_BYTES) return { ok: false, reason: 'tooBig' };
  if (/^\s*</.test(text)) return { ok: false, reason: 'html' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'notMathLab' };
  }
  const env = attempt(() => readEnvelope(raw));
  if (!env) return { ok: false, reason: 'notMathLab' };
  if (env.familyId !== pairing.familyId || env.keyId !== pairing.keyId) {
    return { ok: false, reason: 'otherFamily' };
  }
  let valid: boolean;
  try {
    valid = await subtle().verify(
      SIGN,
      await publicKey(pairing.pub),
      buf(b64UrlToBytes(env.sig)),
      enc.encode(signedText(env)),
    );
  } catch {
    valid = false;
  }
  if (!valid) return { ok: false, reason: 'badSignature' };
  if (env.rev <= lastRev) return { ok: false, reason: 'old', rev: env.rev };
  if (Date.parse(env.issuedAt) > now.getTime() + DAY) return { ok: false, reason: 'future' };
  let plain: string;
  try {
    const bytes = await subtle().decrypt(
      { name: 'AES-GCM', iv: buf(b64UrlToBytes(env.iv)) },
      await aesKey(pairing.enc, 'decrypt'),
      buf(b64UrlToBytes(env.ciphertext)),
    );
    plain = dec.decode(bytes);
  } catch {
    return { ok: false, reason: 'cantDecrypt' };
  }
  let inner: unknown;
  try {
    inner = JSON.parse(plain);
  } catch {
    return { ok: false, reason: 'badContent' };
  }
  const payload = parsePayload(inner);
  if (!payload) return { ok: false, reason: 'badContent' };
  return { ok: true, payload, rev: int(env.rev, 'rev', 1, 1e9), issuedAt: env.issuedAt };
}

// ---------- the progress file (tablet → computer, FAMILY-SYNC §11) ----------

/**
 * Encrypts a progress export with the family key. The tablet can't sign (it
 * has no private key); AES-GCM still proves the file was made with the family
 * key and wasn't changed, and the header is bound to it as additional data.
 */
export async function sealProgress(
  family: Pick<Pairing, 'familyId' | 'enc'>,
  payload: ProgressPayload,
): Promise<string> {
  const head = { familyId: family.familyId, exportedAt: payload.exportedAt };
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const cipher = await subtle().encrypt(
    { name: 'AES-GCM', iv: buf(iv), additionalData: enc.encode(progressHeader(head)) },
    await aesKey(family.enc, 'encrypt'),
    enc.encode(JSON.stringify(payload)),
  );
  const file: ProgressEnvelope = {
    app: 'math-lab',
    kind: 'progress',
    v: 1,
    ...head,
    iv: bytesToB64Url(iv),
    ciphertext: bytesToB64Url(new Uint8Array(cipher)),
  };
  return JSON.stringify(file);
}

export type ProgressRefused =
  'tooBig' | 'notMathLab' | 'otherFamily' | 'cantDecrypt' | 'badContent';

export async function openProgress(
  text: string,
  family: Pick<Pairing, 'familyId' | 'enc'>,
): Promise<{ ok: true; payload: ProgressPayload } | { ok: false; reason: ProgressRefused }> {
  if (text.length > (PROGRESS_MAX_BYTES * 4) / 3 + 4096) return { ok: false, reason: 'tooBig' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'notMathLab' };
  }
  const env = attempt(() => readProgressEnvelope(raw));
  if (!env) return { ok: false, reason: 'notMathLab' };
  if (env.familyId !== family.familyId) return { ok: false, reason: 'otherFamily' };
  let plain: string;
  try {
    const bytes = await subtle().decrypt(
      {
        name: 'AES-GCM',
        iv: buf(b64UrlToBytes(env.iv)),
        additionalData: enc.encode(progressHeader(env)),
      },
      await aesKey(family.enc, 'decrypt'),
      buf(b64UrlToBytes(env.ciphertext)),
    );
    plain = dec.decode(bytes);
  } catch {
    return { ok: false, reason: 'cantDecrypt' };
  }
  let inner: unknown;
  try {
    inner = JSON.parse(plain);
  } catch {
    return { ok: false, reason: 'badContent' };
  }
  const payload = parseProgress(inner);
  if (!payload || payload.exportedAt !== env.exportedAt) return { ok: false, reason: 'badContent' };
  return { ok: true, payload };
}

// ---------- signed homework links (FAMILY-SYNC §10) ----------

/** Signs a homework link's code with the author key: the part after `~` in the link. */
export async function signCode(privateKey: CryptoKey, code: string): Promise<string> {
  const sig = await subtle().sign(SIGN, privateKey, enc.encode(`math-lab:hw:1:${code}`));
  return bytesToB64Url(new Uint8Array(sig));
}

export async function verifyCode(pub: PublicKeyXY, code: string, sig: string): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{80,90}$/.test(sig)) return false;
  try {
    return await subtle().verify(
      SIGN,
      await publicKey(pub),
      buf(b64UrlToBytes(sig)),
      enc.encode(`math-lab:hw:1:${code}`),
    );
  } catch {
    return false;
  }
}

// ---------- fingerprint ----------

const FINGERPRINT_EMOJI = [...'🦊🌵🚲🍋🐢🎈🌙🍄🐳🎸🌻🚀🍉🦉🧩🐝🍩🦀🌈⚓🐙🍎🦒🎲🌋🐧🍒🦕🎺🌰🐞🍇'];

/** 4 emoji from the public key; the desktop and the tablet must show the same ones. */
export async function fingerprint(pub: PublicKeyXY): Promise<string[]> {
  const hash = new Uint8Array(await subtle().digest('SHA-256', enc.encode(`${pub.x}.${pub.y}`)));
  return [0, 1, 2, 3].map((i) => FINGERPRINT_EMOJI[hash[i]! % FINGERPRINT_EMOJI.length]!);
}
