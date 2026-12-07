import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile } from '../../app/store';
import type { Stars } from '../../core/mastery';
import { usePlayer } from '../play/usePlayer';
import { Screen } from '../../ui/Screen';
import { Button } from '../../ui/Button';
import { ISLANDS, islandSkills, openIslands, recommendedStage } from './world';
import { useKidWorld } from '../collection/useKidWorld';

const GAME_EMOJI = {
  amigos: '🫧',
  puente: '🌉',
  flash: '⚡',
  separa: '🧺',
  rana: '🐸',
  tienda: '🧱',
  donde: '📍',
  huerto: '🥕',
  tablas: '✖️',
  reparto: '🍰',
  mercadillo: '🛒',
  vuelta: '🧾',
  torre: '🕰️',
  falta: '⏳',
  lapiz: '✏️',
  formas: '🏙️',
  taller: '🪚',
  cocina: '🍳',
} as const;

/** An island: its games (stages), with the suggested one marked. */
export function IslandScreen({ islandId }: { islandId: string }) {
  const { t } = useTranslation(['world', 'games', 'collection']);
  const profile = useActiveProfile();
  const { state } = usePlayer(profile?.id ?? '');
  const { world } = useKidWorld(profile?.id);
  const island = ISLANDS.find((i) => i.id === islandId);
  if (!profile || !state) return null;
  const best = state.progress.bestStars as Partial<Record<string, Stars>>;
  if (!island || !openIslands(state.progress, state.playedSkills).has(island.id)) {
    navigate(`/play/${profile.id}`, { replace: true });
    return null;
  }
  const rec = recommendedStage(island, best);
  return (
    <Screen
      title={`${island.emoji} ${t(`islands.${island.id}`)}`}
      onBack={() => navigate(`/play/${profile.id}`)}
    >
      <ul className="stages">
        {island.stages.map((stage, i) => {
          const stars = best[stage.skill] ?? 0;
          return (
            <li key={`${stage.game}-${stage.level}`}>
              <button
                type="button"
                className={`stage ${i === rec ? 'is-rec' : ''}`}
                onClick={() => navigate(`/play/${profile.id}/game/${stage.game}/${stage.level}`)}
              >
                <span className="stage__emoji" aria-hidden="true">
                  {GAME_EMOJI[stage.game]}
                </span>
                <span className="stage__text">
                  <strong>{t(`games:${stage.game}.title`)}</strong>
                  <span>
                    {t(`games:${stage.game}.levels.${stage.level}` as 'games:amigos.levels.five')}
                  </span>
                </span>
                <span className="stage__stars" aria-label={t('stars', { count: stars, max: 3 })}>
                  {[1, 2, 3].map((n) => (
                    <span key={n} className={n <= stars ? 'is-on' : ''}>
                      ★
                    </span>
                  ))}
                </span>
                {i === rec && <span className="stage__rec">{t('recommended')}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <BossDoor
        name={t(`collection:stickers.${island.id}-boss` as 'collection:stickers.bay-boss')}
        ready={islandSkills(island).every((s) => (best[s] ?? 0) >= 1)}
        beaten={!!world?.collection.bosses.includes(island.id)}
        onGo={() => navigate(`/play/${profile.id}/boss/${island.id}`)}
      />
    </Screen>
  );
}

/** The island's troll: open once every game here has a star (GAMIFICATION §3). */
function BossDoor(props: { name: string; ready: boolean; beaten: boolean; onGo(): void }) {
  const { t } = useTranslation('collection');
  return (
    <div className={`boss-door ${props.ready ? '' : 'is-locked'}`}>
      <span className="boss-door__icon" aria-hidden="true">
        {props.ready ? '🧌' : '🔒'}
      </span>
      <div className="boss-door__text">
        <strong>{t('boss.button', { name: props.name })}</strong>
        <span className="muted">
          {!props.ready ? t('boss.locked') : props.beaten ? t('boss.beaten') : ''}
        </span>
      </div>
      {props.ready && (
        <Button
          variant={props.beaten ? 'secondary' : 'primary'}
          size="lg"
          icon="⚔️"
          onClick={props.onGo}
        >
          {t('boss.start')}
        </Button>
      )}
    </div>
  );
}
