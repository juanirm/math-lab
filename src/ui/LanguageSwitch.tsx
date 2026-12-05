import { useTranslation } from 'react-i18next';
import { useApp } from '../app/store';
import { LOCALES } from '../storage';
import { FLAGS } from './flags';

/** Tablet language switch with flags, for the profile picker. */
export function LanguageSwitch() {
  const { t } = useTranslation('parent');
  const device = useApp((s) => s.device);
  const update = useApp((s) => s.updateDevice);
  if (!device) return null;
  return (
    <div className="langswitch" role="radiogroup" aria-label={t('device.language')}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={device.locale === l}
          className="langswitch__opt"
          onClick={() => void update({ locale: l })}
        >
          <span className="langswitch__flag" aria-hidden="true">
            {FLAGS[l]}
          </span>
          {t(`languages.${l}`)}
        </button>
      ))}
    </div>
  );
}
