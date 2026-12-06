import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FAMILY_BUILDS, familyProgress } from '../../core/collection';
import { familyXp } from '../../storage';

/**
 * The family goal (GAMIFICATION §3): every kid's XP builds one thing
 * together. Only the total shows, never who did what.
 */
export function FamilyGoal() {
  const { t } = useTranslation('collection');
  const [xp, setXp] = useState<number | null>(null);
  useEffect(() => {
    let cancelled = false;
    void familyXp().then((n) => !cancelled && setXp(n));
    return () => {
      cancelled = true;
    };
  }, []);
  if (xp === null) return null;
  const f = familyProgress(xp);
  const build = FAMILY_BUILDS[f.build]!;
  return (
    <section className="card family">
      <h2 className="card__title">🏡 {t('family.title')}</h2>
      <p className="muted">{t('family.intro')}</p>
      <div className="family__row">
        <div className="family__tower" aria-hidden="true">
          <span className="family__emoji">{f.pieces >= f.of ? build.emoji : '🏗️'}</span>
          <div className="family__blocks">
            {Array.from({ length: f.of }, (_, i) => (
              <span key={i} className={i < f.pieces ? 'is-on' : ''} />
            ))}
          </div>
        </div>
        <div>
          <p>
            <strong>
              {f.allDone
                ? t('family.allDone')
                : t('family.building', { build: t(`family.builds.${build.id}`) })}
            </strong>
          </p>
          <p className="muted">{t('family.pieces', { pieces: f.pieces, of: f.of })}</p>
          {f.done > 0 && (
            <p className="family__done" aria-label={t('family.done')}>
              {FAMILY_BUILDS.slice(0, f.done)
                .map((b) => b.emoji)
                .join(' ')}{' '}
              {t('family.done')}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
