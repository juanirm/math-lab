import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile, useApp } from '../../app/store';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';

/** Phase 0 placeholder for the kid's home (the world map arrives in Phase 1). */
export function KidHome() {
  const { t } = useTranslation('profiles');
  const profile = useActiveProfile();
  const leave = useApp((s) => s.leaveProfile);
  if (!profile) return null;

  return (
    <Screen className="kidhome">
      <div className="kidhome__hero">
        <Avatar avatar={profile.avatar} size={200} />
        <h1>{t('home.hello', { name: profile.nickname })}</h1>
        <p>{t('home.comingSoon')}</p>
      </div>
      <footer className="picker__footer">
        <Button
          variant="ghost"
          icon="👥"
          onClick={() => {
            leave();
            navigate('/');
          }}
        >
          {t('home.switch')}
        </Button>
      </footer>
    </Screen>
  );
}
