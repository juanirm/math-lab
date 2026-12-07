import { useTranslation } from 'react-i18next';

/** Numbers through Intl in the current language (LEARNING §7). */
export function useFormat(): (n: number) => string {
  const { i18n } = useTranslation();
  return formatter(i18n.language);
}

/**
 * Spain writes 3.405 with the point (LEARNING §7), but Intl leaves 4-digit
 * numbers ungrouped in Spanish, so grouping is forced from 1.000 up.
 */
export function formatter(locale: string): (n: number) => string {
  const nf = new Intl.NumberFormat(locale, { useGrouping: 'always' } as Intl.NumberFormatOptions);
  return (n: number) => nf.format(n);
}

/** Euros from cents, as written in Spain: 2,50 €, 3 € (LEARNING §7). */
export function useMoney(): (cents: number) => string {
  const { i18n } = useTranslation();
  return moneyFormatter(i18n.language);
}

export function moneyFormatter(locale: string): (cents: number) => string {
  const opts = { style: 'currency', currency: 'EUR', useGrouping: 'always' } as const;
  const whole = new Intl.NumberFormat(locale, {
    ...opts,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  } as Intl.NumberFormatOptions);
  const cents = new Intl.NumberFormat(locale, {
    ...opts,
    minimumFractionDigits: 2,
  } as Intl.NumberFormatOptions);
  return (c: number) => (c % 100 === 0 ? whole.format(c / 100) : cents.format(c / 100));
}
