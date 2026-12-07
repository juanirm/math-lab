import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { play } from '../../juice/sound';
import { Button } from '../../ui/Button';
import { MoneyRow, useMoneyScale, Wallet } from '../../visuals';

interface Props {
  /** The kinds of coins and notes in the purse. */
  pieces: readonly number[];
  money: (cents: number) => string;
  /** Change: the price the kid counts up from (shown before the tray). */
  from?: number;
  /** Show the running total (objects and picture levels). */
  showTotal: boolean;
  disabled: boolean;
  submitLabel: string;
  submitIcon: string;
  onSubmit(total: number): void;
}

/**
 * Paying with coins (Track D): tap a coin or note in the purse to put it on
 * the tray, tap it on the tray to take it back, then pay. Change is counted
 * up from the price: 3,40 € and 0,60 € make 4 €.
 */
export function PayTray({
  pieces,
  money,
  from,
  showTotal,
  disabled,
  submitLabel,
  submitIcon,
  onSubmit,
}: Props) {
  const { t } = useTranslation('games');
  const size = useMoneyScale();
  const [tray, setTray] = useState<number[]>([]);
  const total = tray.reduce((a, b) => a + b, 0);
  const add = (c: number) => {
    if (disabled || tray.length >= 12) return;
    play('pop');
    setTray((xs) => [...xs, c]);
  };
  const remove = (i: number) => {
    if (disabled) return;
    play('tap');
    setTray((xs) => xs.filter((_, k) => k !== i));
  };
  const sum =
    from === undefined
      ? t('money.trayTotal', { total: money(total) })
      : t('money.countUp', { from: money(from), tray: money(total), sum: money(from + total) });
  return (
    <div className="paytray">
      <div className="paytray__tray" aria-live="polite">
        {tray.length ? (
          <MoneyRow
            pieces={tray}
            label={sum}
            onTap={remove}
            tapLabel={(c) => t('money.takeBack', { piece: money(c) })}
            scale={size.tray}
          />
        ) : (
          <p className="paytray__empty muted">{t('money.trayEmpty')}</p>
        )}
      </div>
      <p className="paytray__total">{showTotal && tray.length > 0 ? sum : ' '}</p>
      <Wallet
        pieces={pieces}
        onPick={add}
        label={(c) => t('money.put', { piece: money(c) })}
        disabled={disabled}
        scale={size.wallet}
      />
      <Button
        variant="primary"
        size="lg"
        icon={submitIcon}
        disabled={disabled || tray.length === 0}
        onClick={() => onSubmit(total)}
      >
        {submitLabel}
      </Button>
    </div>
  );
}
