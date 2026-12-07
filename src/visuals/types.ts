import type { SupportLevel } from '../core/types';

/**
 * Every model supports the three CPA levels (DESIGN §4.2):
 * objects (tap/drag to change), picture (look), hidden (tap to peek; logged).
 */
export type ModelMode = 'objects' | 'picture' | 'hidden';

export const modeFor = (support: SupportLevel): ModelMode =>
  support === 'objects' ? 'objects' : support === 'picture' ? 'picture' : 'hidden';

/** Counter kinds: 'a' = blue filled circle, 'b' = orange ringed square (shape cue). */
export type CounterKind = 'a' | 'b';

/** 7 → five 'a' then two 'b' (5-structure, LEARNING §3). */
export function fivesFill(n: number, size = 10): (CounterKind | null)[] {
  return Array.from({ length: size }, (_, i) => (i < n ? (i < 5 ? 'a' : 'b') : null));
}

/** 8 then 2 more: the first addend 'a', the second 'b'. */
export function addendsFill(a: number, b: number, size = 10): (CounterKind | null)[] {
  return Array.from({ length: size }, (_, i) => (i < a ? 'a' : i < a + b ? 'b' : null));
}

/** Place initials as written in Spanish schools; English uses Th, H, T, O. */
export const PLACE_SHORT: Record<string, readonly string[]> = {
  es: ['U', 'D', 'C', 'UM'],
  en: ['O', 'T', 'H', 'Th'],
};
export const placeShort = (lang: string, place: number) =>
  (PLACE_SHORT[lang.slice(0, 2)] ?? PLACE_SHORT.es!)[place]!;

/** 347 → [7, 4, 3] (units first), padded to `places`. */
export function countsOf(n: number, places = String(n).length): number[] {
  return Array.from({ length: places }, (_, p) => Math.floor(n / 10 ** p) % 10);
}
