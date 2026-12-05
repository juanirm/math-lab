import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useApp } from '../../app/store';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { LanguageSwitch } from '../../ui/LanguageSwitch';
import { Screen } from '../../ui/Screen';

export function ProfilePicker() {
  const { t } = useTranslation('profiles');
  const profiles = useApp((s) => s.profiles);
  const enterProfile = useApp((s) => s.enterProfile);

  const pick = (id: string, hasPassword: boolean) => {
    if (hasPassword) return navigate(`/unlock/${id}`);
    enterProfile(id);
    navigate(`/play/${id}`);
  };

  return (
    <Screen className="picker">
      <h1 className="picker__title">{t('whoIsPlaying')}</h1>
      {profiles.length === 0 ? (
        <p className="picker__empty">{t('empty')}</p>
      ) : (
        <ul className="picker__grid">
          {profiles.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="picker__tile"
                onClick={() => pick(p.id, !!p.picturePassword)}
              >
                <Avatar avatar={p.avatar} size={168} />
                <span className="picker__name">{p.nickname}</span>
                {p.picturePassword && (
                  <span className="picker__lock" aria-hidden="true">
                    🔒
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      <footer className="picker__footer picker__footer--split">
        <LanguageSwitch />
        <Button variant="ghost" icon="🔐" onClick={() => navigate('/parent')}>
          {t('grownUps')}
        </Button>
      </footer>
    </Screen>
  );
}
