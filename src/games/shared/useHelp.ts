import { useEffect, useRef, useState } from 'react';
import type { SupportLevel } from '../../core/types';

const PEEK_MS = 2500;

/**
 * Time-delay help (LEARNING §3, DECISIONS 2026-12-05-021): the problem starts
 * with numbers only, so the kid tries from memory first. At the picture and
 * objects levels the visual model appears by itself after `delayMs`
 * (0 = at once, null = only when asked). At the numbers level help is a
 * short peek on request. There is never a visible countdown.
 */
export function useHelp(support: SupportLevel, delayMs: number | null) {
  const auto = support !== 'numbers' && delayMs !== null;
  const [shown, setShown] = useState(auto && delayMs === 0);
  const [peeking, setPeeking] = useState(false);
  const tapped = useRef(false);
  const usedRef = useRef(auto && delayMs === 0);

  useEffect(() => {
    if (!auto || delayMs === 0) return;
    const id = window.setTimeout(() => {
      usedRef.current = true;
      setShown(true);
    }, delayMs!);
    return () => window.clearTimeout(id);
    // the delay is fixed for the life of one problem
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!peeking) return;
    const id = window.setTimeout(() => setPeeking(false), PEEK_MS);
    return () => window.clearTimeout(id);
  }, [peeking]);

  return {
    /** The model is on screen right now. */
    visible: shown || peeking,
    /** It stays on screen (picture/objects after the delay or a tap). */
    stays: shown,
    /** "Ver ayuda": show it now. */
    reveal() {
      tapped.current = true;
      usedRef.current = true;
      if (support === 'numbers') setPeeking(true);
      else setShown(true);
    },
    /** Force it on (e.g. for the replay after a mistake). */
    show() {
      usedRef.current = true;
      setShown(true);
    },
    /** For the attempt log: the support actually used, and whether the kid asked. */
    usage(): { support: SupportLevel; peeked: boolean; offered: SupportLevel } {
      return {
        support: usedRef.current ? support : 'numbers',
        peeked: tapped.current,
        offered: support,
      };
    },
  };
}

export type Help = ReturnType<typeof useHelp>;
