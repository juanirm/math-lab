/**
 * How long a message stays on screen (backlog: messages went by too fast).
 * Sized for a young or slow reader: about 11 letters a second, plus a moment
 * to notice it, and never under 2.5 s. When the message is also spoken, the
 * caller waits for whichever ends last.
 */
export const READ = {
  /** Time to notice a message before reading it. */
  baseMs: 1000,
  /** Per letter: ~11 letters a second, slower than an adult. */
  perCharMs: 90,
  minMs: 2500,
} as const;

export function readMs(text: string, minMs: number = READ.minMs): number {
  return Math.max(minMs, READ.baseMs + text.length * READ.perCharMs);
}

/** The pace between problems (backlog: the timing pass). */
export const PACE = {
  /** After a right answer: the praise and the companion's cheer can be read. */
  nextAfterRight: 2000,
  /** After a wrong answer, before "¡Vamos a verlo!": the kid sees what happened. */
  toReplay: 1000,
  /** "Mapa del tesoro" moves faster: it's a check, not practice. */
  placementNext: 900,
  placementWrong: 600,
} as const;

export const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/** Resolves when both the spoken sentence and the minimum time are over. */
export function afterBoth(spoken: Promise<void>, ms: number): Promise<void> {
  return Promise.all([spoken, wait(ms)]).then(() => undefined);
}
