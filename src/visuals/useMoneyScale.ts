import { useMediaQuery } from '../ui/useMediaQuery';

/** Phones and short landscape screens get smaller coins, so the purse fits. */
const COMPACT = '(max-width: 599px), (max-height: 820px)';

/** Size multipliers for the coins: the purse to count, the help, the purse to pay from, the tray. */
export function useMoneyScale() {
  const compact = useMediaQuery(COMPACT);
  return compact
    ? { purse: 1.15, row: 1, wallet: 1.05, tray: 0.95 }
    : { purse: 1.5, row: 1.25, wallet: 1.3, tray: 1.15 };
}
