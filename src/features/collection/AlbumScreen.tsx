import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile } from '../../app/store';
import { STICKER_SETS, STICKERS, type Sticker } from '../../core/collection';
import { Screen } from '../../ui/Screen';
import { useKidWorld } from './useKidWorld';

/**
 * The sticker album (álbum de cromos, GAMIFICATION §3): one page per island
 * and one for homework. Empty spots show what's missing and how to get it.
 */
export function AlbumScreen() {
  const { t } = useTranslation('collection');
  const profile = useActiveProfile();
  const { world } = useKidWorld(profile?.id);
  if (!profile || !world) return <div className="screen" />;
  const owned = world.collection.stickers;
  const got = STICKERS.filter((s) => owned[s.id]).length;

  const how = (s: Sticker) =>
    s.set === 'homework'
      ? t('album.howHomework')
      : s.rare
        ? t('album.howBoss')
        : t('album.howChest');

  return (
    <Screen title={`📒 ${t('album.title')}`} onBack={() => navigate(`/play/${profile.id}`)}>
      <div className="pform collection">
        <p className="album__count">
          <strong>{t('album.count', { got, total: STICKERS.length })}</strong>
        </p>
        {STICKER_SETS.map((set) => {
          const list = STICKERS.filter((s) => s.set === set);
          const n = list.filter((s) => owned[s.id]).length;
          return (
            <section key={set} className="card album__page">
              <h2 className="card__title">
                {t(`album.sets.${set}`)}{' '}
                <span className="muted">
                  {n}/{list.length}
                </span>
              </h2>
              <ul className="album__grid">
                {list.map((s) => {
                  const has = !!owned[s.id];
                  const name = t(`stickers.${s.id}` as 'stickers.bay-boat');
                  return (
                    <li
                      key={s.id}
                      className={`album__slot ${has ? 'is-owned' : ''} ${s.rare ? 'is-rare' : ''}`}
                      aria-label={has ? name : `${t('album.missing')}: ${how(s)}`}
                    >
                      <span className="sticker" aria-hidden="true">
                        {has ? s.emoji : '?'}
                      </span>
                      <span className="album__name">{has ? name : how(s)}</span>
                      {s.rare && <span className="album__rare">✨ {t('album.rare')}</span>}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </Screen>
  );
}
