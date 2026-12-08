import { useEffect, useRef, useState } from 'react';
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
import {
  ISLANDS,
  islandsOfSea,
  islandStars,
  openIslands,
  rememberedSea,
  rememberSea,
  type Island,
} from './world';
import { Segmented } from '../../ui/Segmented';
import { IslandLand, SeaDecor } from './SeaArt';
import { setSeenStage } from '../../storage';
import { Burst } from '../../juice/Hud';
import { play } from '../../juice/sound';
import { speak } from '../../juice/speech';
import { readMs } from '../../juice/timing';
import { WeekSlots } from '../collection/QuestsScreen';
import { useKidWorld } from '../collection/useKidWorld';

/** The kid's home: the Archipiélago de los Números (GAMIFICATION §2). */
export function WorldMap() {
  const { t } = useTranslation(['world', 'profiles', 'collection']);
  const profile = useActiveProfile();
  const leave = useApp((s) => s.leaveProfile);
  const refresh = useApp((s) => s.refreshProfiles);
  const loadLook = useApp((s) => s.loadLook);
  const look = useApp((s) => s.look);
  const { world } = useKidWorld(profile?.id);
  const [grew, setGrew] = useState(false);
  const [sea, setSea] = useState<Island['sea'] | null>(() =>
    profile ? rememberedSea(profile.id) : null,
  );
  const pid = profile?.id;
  // Each growth stage is celebrated once, on the map.
  useEffect(() => {
    if (!pid) return;
    let cancelled = false;
    void loadLook(pid).then((l) => {
      if (!cancelled && l.stage > l.seenStage) {
        setGrew(true);
        play('levelUp');
        void setSeenStage(pid, l.stage);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pid, loadLook]);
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
  // A sea (Tracks B to D) appears once one of its islands is open.
  const seas = SEAS.filter((x) => x.id === 'A' || islandsOfSea(x.id).some((i) => open.has(i.id)));
  const shownSea: Island['sea'] =
    seas.length > 1 ? (sea && seas.some((x) => x.id === sea) ? sea : lastOpenSea(open)) : 'A';
  const islands = islandsOfSea(shownSea);

  if (!profile.companion) {
    return (
      <div className="screen world">
        <Hatch
          profileId={profile.id}
          onNamed={async (name, kind) => {
            await updateProfile({
              ...profile,
              companion: { name, kind, hatchedAt: new Date().toISOString() },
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
      {world && (
        <button
          type="button"
          className={`world__strip ${world.chestsReady ? 'has-chest' : ''}`}
          onClick={() => navigate(`/play/${profile.id}/quests`)}
        >
          <span>
            📜{' '}
            {t('collection:strip.quests', {
              done: world.quests.filter((q) => q.done).length,
              total: world.quests.length,
            })}
          </span>
          <span className="world__strip-week">
            🗓️ <WeekSlots filled={world.week.filled} slots={world.week.slots} />
          </span>
          {world.chestsReady > 0 && (
            <span className="world__strip-chest">🎁 {t('collection:strip.chest')}</span>
          )}
        </button>
      )}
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
      {seas.length > 1 && (
        <div className="world__seas">
          <Segmented
            label={t('seas.label')}
            value={shownSea}
            options={seas.map((x) => ({ value: x.id, label: `${x.emoji} ${t(`seas.${x.id}`)}` }))}
            onChange={(v) => {
              play('tap');
              setSea(v);
              rememberSea(profile.id, v);
            }}
          />
        </div>
      )}
      <div className={`sea ${tall ? 'sea--tall' : ''} sea--${shownSea}`} role="list">
        <svg
          className="sea__waves"
          viewBox={tall ? '0 0 60 100' : '0 0 100 60'}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d={pathThrough(
              islands.map((i) => (tall ? [i.y * 0.6, tallTop(i.x)] : [i.x, i.y * 0.6])),
            )}
            className="sea__route"
          />
        </svg>
        <SeaDecor at={at} />
        {islands.map((island, i) => {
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
                onClick={() => {
                  rememberSea(profile.id, island.sea);
                  navigate(`/play/${profile.id}/island/${island.id}`);
                }}
                aria-label={`${t(`islands.${island.id}`)}. ${t('stars', { count: stars.got, max: stars.max })}`}
              >
                <IslandLand variant={i} />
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
        {seas.length < SEAS.length && (
          <div className="sea__fog" style={at(88, 18)} aria-label={t('fog')}>
            ☁️☁️
            <span>{t('fog')}</span>
          </div>
        )}
        <CompanionTalk name={profile.companion.name} />
      </div>
      <div className="world__doors">
        <Button size="lg" icon="💪" onClick={() => navigate(`/play/${profile.id}/hard`)}>
          {t('doors.hard')}
        </Button>
        <Button size="lg" icon="🧪" onClick={() => navigate(`/play/${profile.id}/lab`)}>
          {t('doors.lab')}
        </Button>
        <Button size="lg" icon="🏠" onClick={() => navigate(`/play/${profile.id}/home`)}>
          {t('collection:doors.home')}
        </Button>
        <Button size="lg" icon="📒" onClick={() => navigate(`/play/${profile.id}/album`)}>
          {t('collection:doors.album')}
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
      {grew && look && (
        <div className="chest-overlay" role="dialog" aria-modal="true">
          <div className="chest-overlay__card card">
            <Burst emoji="🌱" count={14} />
            <h2>{t('collection:growth.title', { name: profile.companion.name })}</h2>
            <Companion name={profile.companion.name} mood="cheer" size={180} />
            <p>{t('collection:growth.text', { days: look.days })}</p>
            <Button variant="primary" size="lg" onClick={() => setGrew(false)}>
              {t('collection:growth.ok')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

const SEAS: { id: Island['sea']; emoji: string }[] = [
  { id: 'A', emoji: '🖐️' },
  { id: 'B', emoji: '🧱' },
  { id: 'C', emoji: '🌱' },
  { id: 'D', emoji: '🪙' },
  { id: 'E', emoji: '⏰' },
  { id: 'F', emoji: '✏️' },
  { id: 'F2', emoji: '🔷' },
  { id: 'G', emoji: '📏' },
];

/** The sea of the newest open island (where the kid is heading). */
function lastOpenSea(open: Set<string>): Island['sea'] {
  return [...ISLANDS].reverse().find((i) => open.has(i.id))?.sea ?? 'A';
}

function pathThrough(points: [number, number][]): string {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ');
}

const TIPS = 12;

/**
 * The companion on the map: it says hello, and each tap gives a tip or some
 * encouragement, spoken out loud (backlog item 5). The bubble stays long
 * enough to read, then gets out of the way of the islands.
 */
function CompanionTalk({ name }: { name: string }) {
  const { t, i18n } = useTranslation('world');
  const [said, setSaid] = useState<{ text: string; n: number }>(() => ({
    text: t('companion.greet', { name }),
    n: 0,
  }));
  const last = useRef(0);
  const talk = () => {
    let k = 1 + Math.floor(Math.random() * TIPS);
    if (k === last.current) k = (k % TIPS) + 1;
    last.current = k;
    const text = t(`companion.tips.${k}` as 'companion.tips.1');
    setSaid((s) => ({ text, n: s.n + 1 }));
    play('tap');
    void speak(text, i18n.language);
  };
  return (
    <button
      type="button"
      className="world__companion"
      aria-label={t('companion.talk', { name })}
      onClick={talk}
      style={{ ['--say-ms' as string]: `${readMs(said.text)}ms` }}
    >
      <Companion key={said.n} name={name} say={said.text} mood={said.n ? 'cheer' : 'idle'} />
    </button>
  );
}
