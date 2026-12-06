import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile } from '../../app/store';
import type { ChestKind } from '../../core/collection';
import { play } from '../../juice/sound';
import { claimQuest, openChest } from '../../storage';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { ChestArt, ChestOverlay } from './ChestOverlay';
import { FamilyGoal } from './FamilyGoal';
import { useKidWorld, type ChestState, type QuestState } from './useKidWorld';

const QUEST_ICON: Record<QuestState['kind'], string> = {
  correct: '✅',
  rounds: '🏁',
  noHelp: '🧠',
  hard: '💪',
  game: '🎮',
};

/** Daily quests, the weekly target and the family goal (GAMIFICATION §3). */
export function QuestsScreen() {
  const { t } = useTranslation(['collection', 'games']);
  const profile = useActiveProfile();
  const { world, reload } = useKidWorld(profile?.id);
  const [chest, setChest] = useState<{ id: string; kind: ChestKind } | null>(null);
  if (!profile || !world) return <div className="screen" />;
  const pid = profile.id;

  const label = (q: QuestState) =>
    q.kind === 'rounds'
      ? t('quests.rounds', { count: q.target })
      : q.kind === 'game'
        ? t('quests.game', {
            target: q.target,
            game: t(`games:${q.game as 'rana'}.title`),
          })
        : t(`quests.${q.kind}`, { target: q.target });

  const chestButton = (c: ChestState, kind: ChestKind) =>
    c.ready && !c.opened ? (
      <Button variant="primary" size="lg" onClick={() => setChest({ id: c.id, kind })}>
        <ChestArt small /> {t(`chest.${kind}`)}
      </Button>
    ) : null;

  return (
    <Screen title={`📜 ${t('quests.title')}`} onBack={() => navigate(`/play/${pid}`)}>
      <div className="pform collection">
        <section className="card">
          <h2 className="card__title">{t('quests.today')}</h2>
          <ul className="qlist">
            {world.quests.map((q) => (
              <li key={q.index} className={`qlist__row ${q.claimed ? 'is-claimed' : ''}`}>
                <span className="qlist__icon" aria-hidden="true">
                  {QUEST_ICON[q.kind]}
                </span>
                <div className="qlist__text">
                  <strong>{label(q)}</strong>
                  <span
                    className="quest__bar"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={q.target}
                    aria-valuenow={q.progress}
                  >
                    <span style={{ width: `${Math.round((q.progress / q.target) * 100)}%` }} />
                  </span>
                  <span className="muted">
                    {q.progress}/{q.target}
                  </span>
                </div>
                {q.claimed ? (
                  <span className="qlist__done">✓ {t('quests.claimed')}</span>
                ) : q.done ? (
                  <Button
                    variant="primary"
                    icon="💎"
                    onClick={() =>
                      void claimQuest(pid, world.today, q.index).then(() => {
                        play('gem');
                        reload();
                      })
                    }
                  >
                    {t('quests.claim')}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
          {world.dayChest.ready ? (
            world.dayChest.opened ? (
              <p className="muted">{t('quests.come')}</p>
            ) : (
              <div className="row row--center">
                <p>{t('quests.allDone')}</p>
                {chestButton(world.dayChest, 'day')}
              </div>
            )
          ) : null}
        </section>

        <section className="card">
          <h2 className="card__title">🗓️ {t('week.title')}</h2>
          <p className="muted">{t('week.intro')}</p>
          <WeekSlots filled={world.week.filled} slots={world.week.slots} />
          {world.weekChest.ready && !world.weekChest.opened && (
            <div className="row row--center">
              <p>{t('week.full')}</p>
              {chestButton(world.weekChest, 'week')}
            </div>
          )}
          {world.lastWeekChest && (
            <div className="row row--center">
              <p>{t('week.lastFull')}</p>
              {chestButton(world.lastWeekChest, 'week')}
            </div>
          )}
        </section>

        <FamilyGoal />
      </div>
      {chest && (
        <ChestOverlay
          title={t(`chest.${chest.kind}`)}
          open={() => openChest(pid, chest.id, world.open)}
          onClose={() => {
            setChest(null);
            reload();
          }}
        />
      )}
    </Screen>
  );
}

/** Slots to fill this week: filled ones glow, empty ones just wait. */
export function WeekSlots({ filled, slots }: { filled: number; slots: number }) {
  const { t } = useTranslation('collection');
  return (
    <div className="week-slots" role="img" aria-label={t('strip.week', { filled, slots })}>
      {Array.from({ length: slots }, (_, i) => (
        <span key={i} className={`week-slots__slot ${i < filled ? 'is-on' : ''}`}>
          {i < filled ? '⭐' : ''}
        </span>
      ))}
    </div>
  );
}
