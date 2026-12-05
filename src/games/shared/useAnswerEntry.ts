import { useEffect, useRef, useState } from 'react';

interface Options {
  /** Submit a typed or tapped answer. */
  onSubmit(value: number): void;
  enabled: boolean;
  maxDigits?: number;
  /** In choices mode, typing a choice that no other choice starts with submits it. */
  choices?: readonly number[];
}

/**
 * Typed answers, from the on-screen keypad or a physical keyboard (a tablet
 * keyboard cover or a laptop). Digits fill the answer box, Backspace deletes,
 * Enter submits.
 */
export function useAnswerEntry({ onSubmit, enabled, maxDigits = 2, choices }: Options) {
  const [buffer, setBuffer] = useState('');
  const ref = useRef({ buffer: '', enabled, onSubmit, choices });
  useEffect(() => {
    ref.current = { buffer, enabled, onSubmit, choices };
  });

  const press = (key: string) => {
    const { buffer: b, enabled: on, onSubmit: submit, choices: cs } = ref.current;
    if (!on) return;
    if (key === 'Backspace') return setBuffer(b.slice(0, -1));
    if (key === 'Enter') {
      if (b) {
        setBuffer('');
        submit(Number(b));
      }
      return;
    }
    if (!/^\d$/.test(key) || b.length >= maxDigits) return;
    const next = b + key;
    if (cs) {
      const n = Number(next);
      const exact = cs.includes(n);
      const longer = cs.some((c) => String(c).length > next.length && String(c).startsWith(next));
      if (exact && !longer) {
        setBuffer('');
        submit(n);
        return;
      }
    }
    setBuffer(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^\d$/.test(e.key) || e.key === 'Backspace' || e.key === 'Enter') {
        e.preventDefault();
        press(e.key);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // press reads the latest values through the ref
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { buffer, press };
}
