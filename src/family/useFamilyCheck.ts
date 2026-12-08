import { useEffect, useRef } from 'react';
import { useApp } from '../app/store';
import { checkNow } from './sync';

/** Where a check must wait: in a game, a homework or a boss (FAMILY-SYNC §8). */
const BUSY = /^\/play\/[^/]+\/(game|hw|boss|placement|hard|lab)(\/|$)/;

/**
 * A linked tablet looks for a new family config when the app opens and when
 * the parent area opens: at most every 15 minutes (sync.ts), never in the
 * middle of an activity. The kids never wait for it and never see errors.
 */
export function useFamilyCheck(path: string): void {
  const load = useApp((s) => s.load);
  const running = useRef(false);
  const area = path.startsWith('/parent') ? 'parent' : BUSY.test(path) ? 'busy' : 'app';
  useEffect(() => {
    if (area === 'busy' || running.current) return;
    running.current = true;
    void checkNow()
      .then((r) => (r.state === 'applied' ? load() : undefined))
      .catch(() => undefined)
      .finally(() => {
        running.current = false;
      });
  }, [area, load]);
}
