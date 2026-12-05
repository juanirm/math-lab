import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** Keeps the model's space; shows a "Ver ayuda" button until help is visible. */
export function HelpGate({
  visible,
  onReveal,
  children,
}: {
  visible: boolean;
  onReveal(): void;
  children: ReactNode;
}) {
  const { t } = useTranslation('games');
  return (
    <div className={`peek ${visible ? 'is-open' : ''}`}>
      <div className="peek__content" aria-hidden={!visible}>
        {children}
      </div>
      {!visible && (
        <button type="button" className="peek__cover" onClick={onReveal}>
          <span aria-hidden="true">👀</span> {t('peek')}
        </button>
      )}
    </div>
  );
}
