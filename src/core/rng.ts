import type { Seed } from './types';

/**
 * Seeded random numbers (ARCHITECTURE §4.1). The same seed always gives the
 * same sequence, on every device, so homework and game rounds are reproducible.
 */
export interface Rng {
  /** Float in [0, 1). */
  next(): number;
  /** Integer in [min, max], both inclusive. */
  int(min: number, max: number): number;
  pick<T>(xs: readonly T[]): T;
  shuffle<T>(xs: readonly T[]): T[];
  chance(p: number): boolean;
}

/** 32-bit FNV-1a then a murmur-style finaliser: good spread for short seeds. */
export function hashSeed(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** mulberry32: tiny, fast, and plenty for picking numbers for kids. */
export function createRng(seed: Seed): Rng {
  let a = hashSeed(seed);
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new RangeError(`int(${min}, ${max})`);
    }
    return min + Math.floor(next() * (max - min + 1));
  };
  return {
    next,
    int,
    pick: (xs) => {
      if (xs.length === 0) throw new RangeError('pick from empty list');
      return xs[int(0, xs.length - 1)]!;
    },
    shuffle: (xs) => {
      const out = [...xs];
      for (let i = out.length - 1; i > 0; i--) {
        const j = int(0, i);
        [out[i], out[j]] = [out[j]!, out[i]!];
      }
      return out;
    },
    chance: (p) => next() < p,
  };
}

/** A child seed: `hash(parent + parts)`, e.g. one per homework block (ARCHITECTURE §4.1). */
export function deriveSeed(seed: Seed, ...parts: (string | number)[]): Seed {
  return hashSeed([seed, ...parts].join('/')).toString(36);
}

/** A fresh seed from a random source the caller provides (core never touches Math.random). */
export function seedFrom(random: () => number): Seed {
  return Math.floor(random() * 2 ** 32).toString(36);
}
