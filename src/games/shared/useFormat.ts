import { useTranslation } from 'react-i18next';

/** Numbers through Intl in the current language (LEARNING §7). */
export function useFormat(): (n: number) => string {
  const { i18n } = useTranslation();
  const nf = new Intl.NumberFormat(i18n.language);
  return (n: number) => nf.format(n);
}
