import { useTranslation } from 'react-i18next';
import { digitalTime, minuteOf, saidHour } from '../../core/clock';
import { PAIR, type Quantity, type Unit } from '../../core/measure';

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

/** How times and durations are written (Track E). Times are minutes (core/clock.ts). */
export interface ClockFormat {
  /** The Spanish way: las 3 y cuarto, la 1 menos 10. */
  words(time: number): string;
  /** 3:15 */
  digital(time: number): string;
  /** 1 h 35 min */
  duration(minutes: number): string;
}

export function useClock(): ClockFormat {
  const { t } = useTranslation('games');
  return clockFormatter(t as unknown as ClockT);
}

type ClockT = (key: string, options?: Record<string, unknown>) => string;

export function clockFormatter(t: ClockT): ClockFormat {
  return {
    digital: digitalTime,
    words(time) {
      const m = minuteOf(time);
      const count = saidHour(time);
      if (m === 0) return t('clock.oclock', { count });
      if (m === 30) return t('clock.half', { count });
      if (m === 15) return t('clock.quarterPast', { count });
      if (m === 45) return t('clock.quarterTo', { count });
      return m < 30 ? t('clock.past', { count, m }) : t('clock.to', { count, m: 60 - m });
    },
    duration(minutes) {
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      if (!h) return t('clock.min', { m });
      return m ? t('clock.hMin', { h, m }) : t('clock.h', { h });
    },
  };
}

/** Without translations (parent lines, tests): digital times and h / min. */
export const plainClock: ClockFormat = {
  digital: digitalTime,
  words: digitalTime,
  duration: (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return [h ? `${h} h` : '', m || !h ? `${m} min` : ''].filter(Boolean).join(' ');
  },
};

/** How amounts with units are written (Track G): 7 cm, 1.500 g, 2 m 35 cm. */
export interface MeasureFormat {
  num(n: number): string;
  /** The unit's symbol in this language (l in Spanish schools, L in English). */
  unit(u: Unit): string;
  /** 7 cm */
  amount(n: number, u: Unit): string;
  /** 2 m 35 cm: a number of big units and small units. */
  mixed(q: Quantity, big: number, small: number): string;
}

const NBSP = '\u00a0';

export function useMeasure(): MeasureFormat {
  const { t, i18n } = useTranslation('games');
  return measureFormatter(formatter(i18n.language), (u) => t(`measure.unit.${u}`));
}

export function measureFormatter(
  num: (n: number) => string,
  unit: (u: Unit) => string = (u) => u,
): MeasureFormat {
  const amount = (n: number, u: Unit) => `${num(n)}${NBSP}${unit(u)}`;
  return {
    num,
    unit,
    amount,
    mixed(q, big, small) {
      const { big: b, small: s } = PAIR[q];
      return [big ? amount(big, b) : '', small || !big ? amount(small, s) : '']
        .filter(Boolean)
        .join(' ');
    },
  };
}
