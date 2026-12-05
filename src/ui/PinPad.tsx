import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  title: string;
  hint?: string | undefined;
  error?: string | undefined;
  length?: number;
  /** Called with the full PIN; return false (or a promise of false) to shake and clear. */
  onComplete(pin: string): void | boolean | Promise<void | boolean>;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'] as const;

/** Big numeric keypad for the parent PIN. Also accepts a physical keyboard. */
export function PinPad({ title, hint, error, length = 4, onComplete }: Props) {
  const { t } = useTranslation('parent');
  const [pin, setPinState] = useState('');
  const [shake, setShake] = useState(0);
  // Refs, not state, so fast taps or typing never read a stale value.
  const pinRef = useRef('');
  const busyRef = useRef(false);
  const completeRef = useRef(onComplete);

  const setPin = (next: string) => {
    pinRef.current = next;
    setPinState(next);
  };

  const press = (key: string) => {
    if (busyRef.current) return;
    const current = pinRef.current;
    if (key === '⌫') return setPin(current.slice(0, -1));
    if (!/^\d$/.test(key) || current.length >= length) return;
    const next = current + key;
    setPin(next);
    if (next.length === length) {
      busyRef.current = true;
      void Promise.resolve(completeRef.current(next)).then((ok) => {
        busyRef.current = false;
        setPin('');
        if (ok === false) setShake((s) => s + 1);
      });
    }
  };
  const pressRef = useRef(press);
  useLayoutEffect(() => {
    completeRef.current = onComplete;
    pressRef.current = press;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) pressRef.current(e.key);
      else if (e.key === 'Backspace') pressRef.current('⌫');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="pinpad">
      <h2 className="pinpad__title">{title}</h2>
      {hint && <p className="pinpad__hint">{hint}</p>}
      <div
        key={shake}
        className={`pinpad__dots ${shake ? 'pinpad__dots--shake' : ''}`}
        aria-live="polite"
        aria-label={`${pin.length} / ${length}`}
      >
        {Array.from({ length }, (_, i) => (
          <span key={i} className={`pinpad__dot ${i < pin.length ? 'is-filled' : ''}`} />
        ))}
      </div>
      <p className="pinpad__error" role="alert">
        {error ?? ''}
      </p>
      <div className="pinpad__keys">
        {KEYS.map((k, i) =>
          k === '' ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              type="button"
              className="pinpad__key"
              aria-label={k === '⌫' ? t('pin.erase') : t('pin.digit', { digit: k })}
              onClick={() => press(k)}
            >
              {k}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
