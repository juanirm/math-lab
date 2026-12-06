import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile, useApp } from '../../app/store';
import type { Stars } from '../../core/mastery';
import { GemCounter, XpBar } from '../../juice/Hud';
import { updateProfile } from '../../storage';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { PHONE_PORTRAIT, useMediaQuery } from '../../ui/useMediaQuery';
import { Companion } from '../companion/Companion';
import { Hatch } from '../companion/Hatch';
import { usePlayer } from '../play/usePlayer';
import { RestScreen, useTimeGate } from '../play/time';
import { saveProgress } from '../../storage';
import { HomeworkQuests } from '../homework/HomeworkQuests';
import { useKidHomework } from '../homework/useKidHomework';
import { ISLANDS, islandStars, openIslands } from './world';

/** The kid's home: the Archipiélago de los Números (GAMIFICATION §2). */
export function WorldMap() {
  const { t } = useTranslation(['world', 'profiles']);
  const profile = useActiveProfile();
  const leave = useApp((s) => s.leaveProfile);
  const refresh = useApp((s) => s.refreshProfiles);
  const { state, level, reload } = usePlayer(profile?.id ?? '');
  const { gate } = useTimeGate();
  // On an upright phone the route runs top to bottom (x and y swap).
  const tall = useMediaQuery(PHONE_PORTRAIT);
  const homework = useKidHomework(profile?.id);
  // The top band is left free for the companion and its bubble.
  const tallTop = (x: number) => 10 + x * 0.9;
  const at = (x: number, y: number) =>
    tall ? { left: `${y}%`, top: `${tallTop(x)}%` } : { left: `${x}%`, top: `${y}%` };
  if (!profile || !state || !level) return null;
  if (!gate.canPlay) return <RestScreen />;

  const best = state.progress.bestStars as Partial<Record<string, Stars>>;
  const open = openIslands(state.progress, state.playedSkills);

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

      <HomeworkQuests profileId={profile.id} list={homework} />
      {!state.progress.placement && !state.progress.placementSkipped && (
        <div className="placement-ask card" role="dialog">
          <p>🗺️ {t('placement.prompt')}</p>
          <div className="row row--center">
            <Button
              variant="ghost"
              onClick={() =>
                void saveProgress({ ...state.progress, placementSkipped: true }).then(() =>
                  reload(),
                )
              }
            >
              {t('placement.later')}
            </Button>
            <Button
              variant="primary"
              size="lg"
              icon="🗺️"
              onClick={() => navigate(`/play/${profile.id}/placement`)}
            >
              {t('placement.go')}
            </Button>
          </div>
        </div>
      )}
      <div className={`sea ${tall ? 'sea--tall' : ''}`} role="list">
        <svg
          className="sea__waves"
          viewBox={tall ? '0 0 60 100' : '0 0 100 60'}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d={pathThrough(
              ISLANDS.map((i) => (tall ? [i.y * 0.6, tallTop(i.x)] : [i.x, i.y * 0.6])),
            )}
            className="sea__route"
          />
        </svg>
        {ISLANDS.map((island) => {
          const unlocked = open.has(island.id);
          const stars = islandStars(island, best);
          return (
            <div
              key={island.id}
              role="listitem"
              className="sea__slot"
              style={at(island.x, island.y)}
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
        <div className="sea__fog" style={at(88, 18)} aria-label={t('fog')}>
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
      <div className="world__doors">
        <Button size="lg" icon="💪" onClick={() => navigate(`/play/${profile.id}/hard`)}>
          {t('doors.hard')}
        </Button>
        <Button size="lg" icon="🧪" onClick={() => navigate(`/play/${profile.id}/lab`)}>
          {t('doors.lab')}
        </Button>
        <Button size="lg" icon="🎁" onClick={() => navigate(`/play/${profile.id}/rewards`)}>
          {t('doors.rewards')}
        </Button>
        {!state.progress.placement && (
          <Button size="lg" icon="🗺️" onClick={() => navigate(`/play/${profile.id}/placement`)}>
            {t('doors.treasure')}
          </Button>
        )}
      </div>
    </div>
  );
}

function pathThrough(points: [number, number][]): string {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ');
}
