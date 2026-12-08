/**
 * The one strict validator for everything that comes from outside the app
 * (FAMILY-SYNC §10, DECISIONS 2026-12-08-009): the family config, the pairing
 * code, homework and results links. Pure: no React, no browser.
 *
 * Every reader builds a NEW object from an allow-list of fields, so unknown
 * names (`__proto__`, `constructor`…) never reach stored data. Anything out
 * of shape throws a CodecError; callers turn it into a plain "rejected".
 */

export class CodecError extends Error {
  constructor(public readonly path: string) {
    super(`invalid: ${path}`);
    this.name = 'CodecError';
  }
}

export type Raw = Record<string, unknown>;

/** A plain object whose keys are all in `allowed`; anything else is rejected. */
export function record(x: unknown, path: string, allowed: readonly string[]): Raw {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) throw new CodecError(path);
  const proto = Object.getPrototypeOf(x) as unknown;
  if (proto !== Object.prototype && proto !== null) throw new CodecError(path);
  for (const k of Object.keys(x)) {
    if (!allowed.includes(k)) throw new CodecError(`${path}.${k}`);
  }
  return x as Raw;
}

// Control characters, markup and links are never allowed in text fields.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u2028\u2029]/;
const MARKUP = /[<>]|https?:|www\.|javascript:|data:/i;

/** Free text shown to people: bounded, no markup, no links, no control characters. */
export function text(x: unknown, path: string, max: number, opts: { min?: number } = {}): string {
  if (typeof x !== 'string') throw new CodecError(path);
  if (x.length > max || x.length < (opts.min ?? 0)) throw new CodecError(path);
  if (CONTROL.test(x) || MARKUP.test(x)) throw new CodecError(path);
  return x;
}

/** An identifier: letters, digits, `-`, `_`, `:` and `.` only. */
export function id(x: unknown, path: string, max = 64): string {
  if (typeof x !== 'string' || !/^[A-Za-z0-9_.:-]+$/.test(x) || x.length > max) {
    throw new CodecError(path);
  }
  return x;
}

/** base64url, as made by the crypto helpers. */
export function b64(x: unknown, path: string, max: number): string {
  if (typeof x !== 'string' || !/^[A-Za-z0-9_-]*$/.test(x) || x.length > max) {
    throw new CodecError(path);
  }
  return x;
}

export function int(x: unknown, path: string, min: number, max: number): number {
  if (typeof x !== 'number' || !Number.isInteger(x) || x < min || x > max) {
    throw new CodecError(path);
  }
  return x;
}

export function num(x: unknown, path: string, min: number, max: number): number {
  if (typeof x !== 'number' || !Number.isFinite(x) || x < min || x > max) {
    throw new CodecError(path);
  }
  return x;
}

export function bool(x: unknown, path: string): boolean {
  if (typeof x !== 'boolean') throw new CodecError(path);
  return x;
}

export function oneOf<T>(x: unknown, path: string, values: readonly T[]): T {
  if (!values.includes(x as T)) throw new CodecError(path);
  return x as T;
}

export function list<T>(
  x: unknown,
  path: string,
  max: number,
  item: (v: unknown, path: string) => T,
): T[] {
  if (!Array.isArray(x) || x.length > max) throw new CodecError(path);
  return x.map((v, i) => item(v, `${path}[${i}]`));
}

/** A full ISO date-time as `Date#toISOString` writes it. */
export function isoTime(x: unknown, path: string): string {
  if (
    typeof x !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(x) ||
    Number.isNaN(Date.parse(x))
  ) {
    throw new CodecError(path);
  }
  return x;
}

/** A calendar date, YYYY-MM-DD. */
export function isoDay(x: unknown, path: string): string {
  if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x) || Number.isNaN(Date.parse(x))) {
    throw new CodecError(path);
  }
  return x;
}

/** `opt(raw.x, v => …)`: undefined stays undefined, anything else must pass. */
export function opt<T>(x: unknown, read: (v: unknown) => T): T | undefined {
  return x === undefined ? undefined : read(x);
}

/** Runs a reader and turns a CodecError into null (other errors still throw). */
export function attempt<T>(read: () => T): T | null {
  try {
    return read();
  } catch (e) {
    if (e instanceof CodecError) return null;
    throw e;
  }
}
