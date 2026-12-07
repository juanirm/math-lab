import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useFormat } from './useFormat';

interface Props {
  values: readonly number[];
  onPick(value: number): void;
  disabled?: boolean;
  /** Visual style: floating bubbles (Amigos) or plain big buttons. */
  variant?: 'bubbles' | 'buttons';
  /** How a value is written; numbers through Intl by default. */
  format?: (n: number) => string;
}

/** Big tap targets for answers. A wrong pick gets a soft wobble, never a red X. */
export function Choices({ values, onPick, disabled, variant = 'buttons', format }: Props) {
  const { t } = useTranslation('games');
  const numbers = useFormat();
  const fmt = format ?? numbers;
  const [wobble, setWobble] = useState<number | null>(null);
  return (
    <div className={`choices choices--${variant}`} role="group" aria-label={t('choices')}>
      {values.map((v, i) => (
        <button
          key={`${v}-${i}`}
          type="button"
          className={`choice ${wobble === v ? 'is-wobble' : ''}`}
          style={{ animationDelay: `${(i * 0.37) % 1.4}s` }}
          disabled={disabled}
          onClick={() => {
            setWobble(v);
            onPick(v);
          }}
          onAnimationEnd={() => setWobble(null)}
        >
          {fmt(v)}
        </button>
      ))}
    </div>
  );
}
