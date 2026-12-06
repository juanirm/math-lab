import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile, useApp } from '../../app/store';
import { isWearSlot, SHOP, type ShopItem } from '../../core/collection';
import { Burst, GemCounter } from '../../juice/Hud';
import { play } from '../../juice/sound';
import { readMs } from '../../juice/timing';
import { buyItem } from '../../storage';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { useKidWorld } from './useKidWorld';

const GROUPS = [
  { id: 'wear', icon: '👕', match: (i: ShopItem) => isWearSlot(i.slot) },
  { id: 'house', icon: '🪑', match: (i: ShopItem) => i.slot === 'house' },
  { id: 'garden', icon: '🌳', match: (i: ShopItem) => i.slot === 'garden' },
] as const;

/**
 * The shop (GAMIFICATION §3): gems buy clothes for the companion and things
 * for its house and garden. The kid's own choice, so no PIN; level-ups bring
 * new things. Nothing bought changes the maths.
 */
export function ShopScreen() {
  const { t } = useTranslation('collection');
  const profile = useActiveProfile();
  const loadLook = useApp((s) => s.loadLook);
  const { world, reload } = useKidWorld(profile?.id);
  const [asking, setAsking] = useState<ShopItem | null>(null);
  const [yay, setYay] = useState<ShopItem | null>(null);
  if (!profile || !world) return <div className="screen" />;
  const pid = profile.id;
  const name = profile.companion?.name ?? '';
  const itemName = (i: ShopItem) => t(`items.${i.id}` as 'items.bow');

  const buy = (item: ShopItem) =>
    void buyItem(pid, item.id).then((r) => {
      setAsking(null);
      if (r === 'ok') {
        play('levelUp');
        setYay(item);
        window.setTimeout(() => setYay(null), readMs(t('shop.bought'), 3000));
        void loadLook(pid);
      }
      reload();
    });

  return (
    <Screen
      title={`🛍️ ${t('shop.title')}`}
      onBack={() => navigate(`/play/${pid}/home`)}
      actions={<GemCounter gems={world.spendable} />}
    >
      <div className="pform collection">
        <p className="muted">{t('shop.intro', { name })}</p>
        {GROUPS.map((g) => (
          <section key={g.id} className="card">
            <h2 className="card__title">
              {g.icon} {t(`shop.${g.id}`)}
            </h2>
            <ul className="shop__grid">
              {SHOP.filter(g.match).map((item) => {
                const owned = world.collection.items.includes(item.id);
                const locked = item.level > world.level.level;
                const missing = item.price - world.spendable;
                return (
                  <li
                    key={item.id}
                    className={`shop__item ${owned ? 'is-owned' : ''} ${locked ? 'is-locked' : ''}`}
                  >
                    <span className="shop__emoji" aria-hidden="true">
                      {locked ? '🔒' : item.emoji}
                    </span>
                    <strong className="shop__name">{locked ? '?' : itemName(item)}</strong>
                    {owned ? (
                      <span className="shop__owned">✓ {t('shop.owned')}</span>
                    ) : locked ? (
                      <span className="muted">{t('shop.level', { level: item.level })}</span>
                    ) : (
                      <Button
                        variant={missing > 0 ? 'ghost' : 'primary'}
                        onClick={() => setAsking(item)}
                        aria-label={`${t('shop.buy')} ${itemName(item)}, ${item.price}`}
                      >
                        💎 {item.price}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {asking && (
        <div className="chest-overlay" role="dialog" aria-modal="true">
          <div className="chest-overlay__card card">
            <span className="shop__emoji shop__emoji--big" aria-hidden="true">
              {asking.emoji}
            </span>
            {asking.price > world.spendable ? (
              <>
                <p>{t('shop.poor', { missing: asking.price - world.spendable })}</p>
                <Button variant="primary" size="lg" onClick={() => setAsking(null)}>
                  {t('chest.ok')}
                </Button>
              </>
            ) : (
              <>
                <p>
                  <strong>
                    {t('shop.confirm', { item: itemName(asking), price: asking.price })}
                  </strong>
                </p>
                <div className="row row--center">
                  <Button size="lg" onClick={() => setAsking(null)}>
                    {t('shop.no')}
                  </Button>
                  <Button variant="primary" size="lg" icon="💎" onClick={() => buy(asking)}>
                    {t('shop.yes')}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {yay && (
        <div className="toast" role="status">
          <Burst emoji={yay.emoji} count={10} />
          {yay.emoji} {t('shop.bought')}
        </div>
      )}
    </Screen>
  );
}
