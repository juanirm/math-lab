import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useApp } from '../../app/store';
import { picturePasswordSecret, verifySecret } from '../../storage';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { PictureGrid } from './PictureGrid';

export function PicturePasswordUnlock({ profileId }: { profileId: string }) {
  const { t } = useTranslation('profiles');
  const profile = useApp((s) => s.profiles.find((p) => p.id === profileId));
  const enterProfile = useApp((s) => s.enterProfile);
  const [tries, setTries] = useState(0);

  if (!profile) {
    navigate('/', { replace: true });
    return null;
  }

  const check = async (pictures: string[]) => {
    const ok =
      !profile.picturePassword ||
      (await verifySecret(picturePasswordSecret(pictures), profile.picturePassword));
    if (ok) {
      enterProfile(profile.id);
      navigate(`/play/${profile.id}`, { replace: true });
      return true;
    }
    setTries((n) => n + 1);
    return false;
  };

  return (
    <Screen className="unlock">
      <div className="unlock__head">
        <Avatar avatar={profile.avatar} size={112} />
        <h1>{t('picturePassword.title')}</h1>
        <p className="unlock__retry" role="status">
          {tries > 0 ? t('picturePassword.retry') : ''}
        </p>
      </div>
      <PictureGrid key={tries} onComplete={check} />
      <footer className="picker__footer">
        <Button variant="ghost" icon="←" onClick={() => navigate('/')}>
          {t('picturePassword.notMe')}
        </Button>
      </footer>
    </Screen>
  );
}
