import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { Screen } from '../../ui/Screen';
import guideEs from '../../i18n/es/guide.json';

type SectionId = keyof typeof guideEs.sections;
const SECTIONS = Object.keys(guideEs.sections) as SectionId[];

/** Everything the app does, for the parent, one short section per feature. */
export function ParentGuide() {
  const { t } = useTranslation('guide');
  return (
    <Screen title={t('title')} onBack={() => navigate('/parent')} className="guide">
      <p className="guide__intro">{t('intro')}</p>
      {SECTIONS.map((id, i) => (
        <details key={id} className="card guide__section" open={i === 0}>
          <summary>{t(`sections.${id}.title`)}</summary>
          {t(`sections.${id}.text`)
            .split('\n')
            .map((line) => (
              <p key={line}>{line}</p>
            ))}
        </details>
      ))}
    </Screen>
  );
}
