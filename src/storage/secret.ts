import type { SecretHash } from './schema';

/**
 * Hashes the parent PIN and picture passwords. This keeps kids out of each
 * other's profiles and out of the parent area; it is not security against an
 * adult with the tablet (ARCHITECTURE §6).
 */
export async function hashSecret(secret: string, salt = randomSalt()): Promise<SecretHash> {
  const bytes = new TextEncoder().encode(`${salt}:${secret}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return { hash: toHex(new Uint8Array(digest)), salt };
}

export async function verifySecret(secret: string, stored: SecretHash): Promise<boolean> {
  const { hash } = await hashSecret(secret, stored.salt);
  return hash === stored.hash;
}

/** Picture passwords: 3 of 9 pictures, order does not matter. */
export function picturePasswordSecret(pictures: readonly string[]): string {
  return [...pictures].sort().join('|');
}

export const isValidPin = (pin: string) => /^\d{4}$/.test(pin);

function randomSalt(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(16)));
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
