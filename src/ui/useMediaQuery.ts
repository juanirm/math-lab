import { useSyncExternalStore } from 'react';

/** A phone held upright (e.g. a Pixel 9, about 412 px wide). Matches `phone.css`. */
export const PHONE_PORTRAIT = '(max-width: 599px) and (orientation: portrait)';

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== 'function') return () => undefined;
      const mq = window.matchMedia(query);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    },
    () => (typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : false),
    () => false,
  );
}
