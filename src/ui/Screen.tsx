import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';

interface Props {
  title?: ReactNode;
  onBack?: () => void;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Page shell: optional header with a back button, then scrollable content. */
export function Screen({ title, onBack, actions, children, className = '' }: Props) {
  const { t } = useTranslation();
  return (
    <div className={`screen ${className}`}>
      {(title || onBack || actions) && (
        <header className="screen__header">
          {onBack ? (
            <Button variant="ghost" icon="←" onClick={onBack}>
              {t('back')}
            </Button>
          ) : (
            <span />
          )}
          {title && <h1 className="screen__title">{title}</h1>}
          <div className="screen__actions">{actions}</div>
        </header>
      )}
      <main className="screen__main">{children}</main>
    </div>
  );
}
