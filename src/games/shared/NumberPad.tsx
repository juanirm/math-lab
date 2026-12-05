import { useTranslation } from 'react-i18next';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Backspace', '0', 'Enter'] as const;

/** On-screen keypad for typing the answer (answer mode "keypad"). */
export function NumberPad({
  onKey,
  disabled,
  canSubmit,
}: {
  onKey(k: string): void;
  disabled?: boolean;
  canSubmit: boolean;
}) {
  const { t } = useTranslation('games');
  return (
    <div className="numpad" role="group" aria-label={t('typeAnswer')}>
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          className={`numpad__key ${k === 'Enter' ? 'numpad__key--ok' : ''}`}
          disabled={disabled || (k === 'Enter' && !canSubmit)}
          aria-label={k === 'Backspace' ? t('erase') : k === 'Enter' ? t('ok') : k}
          onClick={() => onKey(k)}
        >
          {k === 'Backspace' ? '⌫' : k === 'Enter' ? '✓' : k}
        </button>
      ))}
    </div>
  );
}
