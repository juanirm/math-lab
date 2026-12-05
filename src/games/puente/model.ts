import type { Problem } from '../../core/types';
import type { CounterKind } from '../../visuals';

/**
 * The two ten-frames of Puente del Diez, as data, for any point of the
 * strategy: `progress` counters moved (addition) or removed (subtraction).
 */
export interface BridgeSetup {
  op: '+' | '-';
  /** Addition: the bigger addend (starts in frame 1). Subtraction: the minuend. */
  a: number;
  /** Addition: the smaller addend. Subtraction: the subtrahend. */
  b: number;
  /** Counters to move/remove to reach exactly 10. */
  gap: number;
  /** What is left of b after the gap. */
  rest: number;
  answer: number;
  swapped: boolean;
}

export function setupFor(problem: Problem): BridgeSetup {
  if (problem.prompt.kind !== 'binary') throw new Error('Puente needs a + b or a − b');
  const { op, a, b } = problem.prompt;
  if (op === '+') {
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    return {
      op,
      a: big,
      b: small,
      gap: 10 - big,
      rest: small - (10 - big),
      answer: a + b,
      swapped: b > a,
    };
  }
  return { op, a, b, gap: a - 10, rest: b - (a - 10), answer: a - b, swapped: false };
}

export interface FramesState {
  f1: (CounterKind | null)[];
  f2: (CounterKind | null)[];
  /** Cells with a dashed outline: empty spaces to fill, or counters taken away. */
  ghost1: number[];
  ghost2: number[];
}

/** Frames after `progress` counters have been moved (+) or removed (−). */
export function framesAt(s: BridgeSetup, progress: number): FramesState {
  if (s.op === '+') {
    const moved = Math.min(progress, s.b);
    const f1 = Array.from({ length: 10 }, (_, i): CounterKind | null =>
      i < s.a ? 'a' : i < s.a + moved ? 'b' : null,
    );
    const f2 = Array.from({ length: 10 }, (_, i): CounterKind | null =>
      i < s.b - moved ? 'b' : null,
    );
    const ghost1 = Array.from({ length: s.gap }, (_, k) => s.a + k);
    return { f1, f2, ghost1, ghost2: [] };
  }
  // Subtraction: frame 1 holds 10, frame 2 holds a − 10; remove from frame 2 first.
  const removed = Math.min(progress, s.b);
  const fromF2 = Math.min(removed, s.gap);
  const fromF1 = removed - fromF2;
  const f1 = Array.from({ length: 10 }, (_, i): CounterKind | null =>
    i < 10 - fromF1 ? 'a' : null,
  );
  const f2 = Array.from({ length: 10 }, (_, i): CounterKind | null =>
    i < s.gap - fromF2 ? 'b' : null,
  );
  const ghost1 = Array.from({ length: fromF1 }, (_, k) => 9 - k);
  const ghost2 = Array.from({ length: fromF2 }, (_, k) => s.gap - 1 - k);
  return { f1, f2, ghost1, ghost2 };
}
