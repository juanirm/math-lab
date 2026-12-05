import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ModelMode } from './types';

interface Props {
  mode: ModelMode;
  /** Called each time the kid peeks (logged in the attempt). */
  onPeek?: () => void;
  children: ReactNode;
  /** How long a peek lasts. */
  ms?: number;
}

/** "Hidden" level: the model is covered; a tap shows it for a moment (DESIGN §4.2). */
export function Peekable({ mode, onPeek, children, ms = 2500 }: Props) {
  const { t } = useTranslation('games');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => setOpen(false), ms);
    return () => window.clearTimeout(id);
  }, [open, ms]);
  if (mode !== 'hidden') return <>{children}</>;
  return (
    <div className={`peek ${open ? 'is-open' : ''}`}>
      <div className="peek__content" aria-hidden={!open}>
        {children}
      </div>
      {!open && (
        <button
          type="button"
          className="peek__cover"
          onClick={() => {
            setOpen(true);
            onPeek?.();
          }}
        >
          <span aria-hidden="true">👀</span> {t('peek')}
        </button>
      )}
    </div>
  );
}
