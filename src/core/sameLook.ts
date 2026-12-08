import type { Problem } from './types';

/**
 * Fields that only change how a problem is drawn or worded, not what the kid
 * works out: 5 as dots and 5 as fingers is the same "how many?" to a kid.
 */
const DRAWING = new Set(['arrangement', 'say', 'from', 'form']);

/**
 * What a problem looks like to the kid: its kind, its answer and its numbers in
 * any order (3 + 5 and 5 + 3 look the same). Two problems with the same look
 * must never come one right after the other.
 */
export function problemLook(p: Problem): string {
  const prompt = p.prompt;
  // A figure's coordinates differ every time; naming the same shape twice in a row still repeats.
  if (prompt.kind === 'shape') return `shape:${prompt.ask}:${p.answer}`;
  const nums: number[] = [];
  const words: string[] = [];
  const walk = (x: unknown, field: string) => {
    if (DRAWING.has(field)) return;
    if (typeof x === 'number') nums.push(x);
    else if (typeof x === 'string') words.push(`${field}=${x}`);
    else if (Array.isArray(x)) x.forEach((v) => walk(v, field));
    else if (x && typeof x === 'object')
      for (const [k, v] of Object.entries(x as Record<string, unknown>)) walk(v, k);
  };
  walk(prompt, '');
  nums.sort((a, b) => a - b);
  words.sort();
  return `${p.answer}|${nums.join(',')}|${words.join(',')}`;
}

export const sameLook = (a: Problem | undefined, b: Problem | undefined) =>
  !!a && !!b && problemLook(a) === problemLook(b);
