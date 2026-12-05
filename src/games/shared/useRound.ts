import { useMemo, useRef, useState } from 'react';
import { generateBlock } from '../../core/generators';
import { seedFrom } from '../../core/rng';
import type { Rng } from '../../core/rng';
import type { Generator, Problem } from '../../core/types';

const MAX_EXTRA = 5;

/**
 * A round: a block of problems with no repeats, plus "similar problems"
 * inserted after mistakes (capped, so a hard day never feels endless).
 */
export function useRound<P>(gen: Generator<P>, params: P, rng: Rng, rounds: number) {
  const block = useMemo(
    () => generateBlock(gen, seedFrom(rng.next), params, rounds),
    [gen, params, rng, rounds],
  );
  const [queue, setQueue] = useState<Problem[]>(block);
  const [index, setIndex] = useState(0);
  const extras = useRef(0);
  const firstTry = useRef(0);

  const similar = (p: Problem): Problem | null => {
    if (extras.current >= MAX_EXTRA) return null;
    for (let i = 0; i < 40; i++) {
      const q = gen.generate(rng, params);
      const sameShape =
        q.prompt.kind === p.prompt.kind &&
        (q.prompt.kind !== 'missing' ||
          p.prompt.kind !== 'missing' ||
          q.prompt.total === p.prompt.total);
      if (q.key !== p.key && sameShape) return q;
    }
    return null;
  };

  return {
    problem: queue[index]!,
    /** 1-based position for the progress dots */
    position: index + 1,
    total: queue.length,
    done: index >= queue.length,
    correctFirstTry: () => firstTry.current,
    markFirstTry: () => {
      firstTry.current += 1;
    },
    next: () => setIndex((i) => i + 1),
    /** After a mistake: insert a similar problem right after this one. */
    insertSimilar: (p: Problem) => {
      const q = similar(p);
      if (!q) return;
      extras.current += 1;
      setQueue((qs) => [...qs.slice(0, index + 1), q, ...qs.slice(index + 1)]);
    },
  };
}

export type Round = ReturnType<typeof useRound>;
