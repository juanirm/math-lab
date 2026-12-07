import { useEffect, useRef, useState } from 'react';
import type { SupportLevel } from '../../core/types';

/**
 * Time-delay help (LEARNING §3, DECISIONS 2026-12-05-021): the problem starts
 * with numbers only, so the kid tries from memory first. At the picture and
 * objects levels the visual model appears by itself after `delayMs`
 * (0 = at once, null = only when asked). At the numbers level it only comes
 * when asked. Once shown, help stays. There is never a visible countdown.
 */
export function useHelp(support: SupportLevel, delayMs: number | null) {
  const auto = support !== 'numbers' && delayMs !== null;
  const [shown, setShown] = useState(auto && delayMs === 0);
  const tapped = useRef(false);
  const usedRef = useRef(auto && delayMs === 0);
  // When the help came, from the problem's start: the time the kid had not
  // answered yet (core/helpTiming.ts). Set in effects and handlers only.
  const startRef = useRef(0);
  const helpAt = useRef<number | null>(auto && delayMs === 0 ? 0 : null);
  const mark = () => {
    if (helpAt.current === null) helpAt.current = Math.round(performance.now() - startRef.current);
  };

  useEffect(() => {
    startRef.current = performance.now();
  }, []);

  useEffect(() => {
    if (!auto || delayMs === 0) return;
    const id = window.setTimeout(() => {
      usedRef.current = true;
      mark();
      setShown(true);
    }, delayMs!);
    return () => window.clearTimeout(id);
    // the delay is fixed for the life of one problem
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    /** The model is on screen (and stays). */
    visible: shown,
    stays: shown,
    /** "Ver ayuda": show it now. */
    reveal() {
      tapped.current = true;
      usedRef.current = true;
      mark();
      setShown(true);
    },
    /** Force it on (e.g. for the replay after a mistake). */
    show() {
      usedRef.current = true;
      mark();
      setShown(true);
    },
    /** For the attempt log: the support actually used, and whether the kid asked. */
    usage(): { support: SupportLevel; peeked: boolean; offered: SupportLevel; helpAtMs?: number } {
      const used = usedRef.current;
      return {
        support: used ? support : 'numbers',
        peeked: tapped.current,
        offered: support,
        ...(used || tapped.current ? { helpAtMs: helpAt.current ?? 0 } : {}),
      };
    },
  };
}

export type Help = ReturnType<typeof useHelp>;
