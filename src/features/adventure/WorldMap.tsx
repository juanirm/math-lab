import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile, useApp } from '../../app/store';
import type { Stars } from '../../core/mastery';
import { GemCounter, XpBar } from '../../juice/Hud';
import { updateProfile } from '../../storage';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Companion } from '../companion/Companion';
import { Hatch } from '../companion/Hatch';
import { usePlayer } from '../play/usePlayer';
import { ISLANDS, islandStars, unlockedIslands } from './world';

/** The kid's home: the Archipiélago de los Números (GAMIFICATION §2). */
export function WorldMap() {
  const { t } = useTranslation(['world', 'profiles']);
  const profile = useActiveProfile();
  const leave = useApp((s) => s.leaveProfile);
  const refresh = useApp((s) => s.refreshProfiles);
  const { state, level } = usePlayer(profile?.id ?? '');
  if (!profile || !state || !level) return null;

  const best = state.progress.bestStars as Partial<Record<string, Stars>>;
  const open = unlockedIslands(best, state.progress.unlockedIslands);

  if (!profile.companion) {
    return (
      <div className="screen world">
        <Hatch
          onNamed={async (name) => {
            await updateProfile({
              ...profile,
              companion: { name, hatchedAt: new Date().toISOString() },
            });
            await refresh();
          }}
        />
      </div>
    );
  }

  return (
    <div className="screen world">
      <header className="world__bar">
        <Button
          variant="ghost"
          icon="👥"
          aria-label={t('profiles:home.switch')}
          onClick={() => {
            leave();
            navigate('/');
          }}
        >
          <Avatar avatar={profile.avatar} size={44} />
        </Button>
        <h1 className="world__title">{t('title')}</h1>
        <div className="world__stats">
          <XpBar info={level} />
          <GemCounter gems={state.gems} />
        </div>
      </header>

      <div className="sea" role="list">
        <svg
          className="sea__waves"
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d={pathThrough(ISLANDS.map((i) => [i.x, i.y * 0.6]))} className="sea__route" />
        </svg>
        {ISLANDS.map((island) => {
          const unlocked = open.has(island.id);
          const stars = islandStars(island, best);
          return (
            <div
              key={island.id}
              role="listitem"
              className="sea__slot"
              style={{ left: `${island.x}%`, top: `${island.y}%` }}
            >
              <button
                type="button"
                className={`island ${unlocked ? '' : 'is-locked'}`}
                disabled={!unlocked}
                onClick={() => navigate(`/play/${profile.id}/island/${island.id}`)}
                aria-label={`${t(`islands.${island.id}`)}. ${t('stars', { count: stars.got, max: stars.max })}`}
              >
                <span className="island__emoji" aria-hidden="true">
                  {unlocked ? island.emoji : '☁️'}
                </span>
                <span className="island__name">{t(`islands.${island.id}`)}</span>
                <span className="island__stars" aria-hidden="true">
                  {unlocked ? `⭐ ${stars.got}/${stars.max}` : '🔒'}
                </span>
              </button>
            </div>
          );
        })}
        <div className="sea__fog" style={{ left: '88%', top: '18%' }} aria-label={t('fog')}>
          ☁️☁️
          <span>{t('fog')}</span>
        </div>
        <div className="world__companion">
          <Companion
            name={profile.companion.name}
            say={t('companion.greet', { name: profile.companion.name })}
          />
        </div>
      </div>
    </div>
  );
}

function pathThrough(points: [number, number][]): string {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ');
}
