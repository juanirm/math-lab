import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { Locale } from '../storage/schema';
import { namespaces, resources } from './resources';

export const DEFAULT_LOCALE: Locale = 'es-ES';

void i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  ns: namespaces,
  defaultNS: 'common',
  interpolation: { escapeValue: false }, // React escapes
  returnNull: false,
});

export function setLocale(locale: Locale): void {
  if (i18n.language !== locale) void i18n.changeLanguage(locale);
  document.documentElement.lang = locale;
}

/** Numbers always go through Intl: 3.405 in Spain, 3,405 in English (LEARNING §7). */
export function formatNumber(n: number, locale: string = i18n.language): string {
  return new Intl.NumberFormat(locale).format(n);
}

export default i18n;
