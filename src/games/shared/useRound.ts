import { useMemo, useRef, useState } from 'react';
import { generateBlock } from '../../core/generators';
import { insertAfter, progressDots, type Outcome } from '../../core/progressDots';
import { seedFrom } from '../../core/rng';
import { sameLook } from '../../core/sameLook';
import type { Rng } from '../../core/rng';
import type { Generator, Problem } from '../../core/types';

const MAX_EXTRA = 5;

interface Slot {
  problem: Problem;
  /** Inserted after a mistake. */
  extra: boolean;
}

/**
 * A round: a block of problems with no repeats, plus "similar problems"
 * inserted after mistakes (capped, so a hard day never feels endless).
 */
export function useRound<P>(gen: Generator<P>, params: P, rng: Rng, rounds: number) {
  const block = useMemo(
    () => generateBlock(gen, seedFrom(rng.next), params, rounds),
    [gen, params, rng, rounds],
  );
  const [queue, setQueue] = useState<Slot[]>(() =>
    block.map((problem) => ({ problem, extra: false })),
  );
  const [index, setIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const extras = useRef(0);
  const firstTry = useRef(0);
  const okNow = useRef(false);

  /** A problem like `p`, but never one that looks the same as `p` or as the one after it. */
  const similar = (p: Problem, after: Problem | undefined): Problem | null => {
    if (extras.current >= MAX_EXTRA) return null;
    for (let i = 0; i < 40; i++) {
      const q = gen.generate(rng, params);
      const sameShape =
        q.prompt.kind === p.prompt.kind &&
        (q.prompt.kind !== 'missing' ||
          p.prompt.kind !== 'missing' ||
          q.prompt.total === p.prompt.total);
      if (sameShape && !sameLook(q, p) && !sameLook(q, after)) return q;
    }
    return null;
  };

  return {
    problem: queue[index]?.problem as Problem,
    /** 1-based position for the progress dots */
    position: index + 1,
    total: queue.length,
    done: index >= queue.length,
    /** The progress dots: amber where the first try went wrong, dashed for extras. */
    dots: progressDots(
      queue.length,
      index + 1,
      outcomes,
      queue.map((s) => s.extra),
    ),
    correctFirstTry: () => firstTry.current,
    markFirstTry: () => {
      firstTry.current += 1;
      okNow.current = true;
    },
    next: () => {
      const outcome: Outcome = okNow.current ? 'ok' : 'miss';
      okNow.current = false;
      setOutcomes((o) => {
        const copy = [...o];
        copy[index] = outcome;
        return copy;
      });
      setIndex((i) => i + 1);
    },
    /** After a mistake: insert a similar problem right after this one. */
    insertSimilar: (p: Problem) => {
      const q = similar(p, queue[index + 1]?.problem);
      if (!q) return;
      extras.current += 1;
      setQueue((qs) => insertAfter(qs, index, { problem: q, extra: true }));
    },
  };
}

export type Round = ReturnType<typeof useRound>;
