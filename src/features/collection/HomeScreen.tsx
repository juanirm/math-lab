import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile, useApp } from '../../app/store';
import { homeItemScale, itemById, WEAR_SLOTS, type ShopItem } from '../../core/collection';
import { GemCounter } from '../../juice/Hud';
import { play } from '../../juice/sound';
import { placeItem, setWorn, toggleShown } from '../../storage';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { Companion } from '../companion/Companion';
import { useKidWorld } from './useKidWorld';

/**
 * The home base (GAMIFICATION §3): the companion's garden island and house,
 * decorated with what the kid bought, and the wardrobe. Cosmetic only.
 */
export function HomeScreen() {
  const { t } = useTranslation('collection');
  const profile = useActiveProfile();
  const loadLook = useApp((s) => s.loadLook);
  const { world, reload } = useKidWorld(profile?.id);
  if (!profile || !world) return <div className="screen" />;
  const pid = profile.id;
  const name = profile.companion?.name ?? '';
  const c = world.collection;
  const owned = (slot: ShopItem['slot']) =>
    c.items.map(itemById).filter((i): i is ShopItem => !!i && i.slot === slot);
  const shown = (slot: 'house' | 'garden') => owned(slot).filter((i) => !c.hidden.includes(i.id));
  const homeItems = [...owned('house'), ...owned('garden')];
  const after = () => {
    reload();
    void loadLook(pid);
  };
  const g = world.growth;

  return (
    <Screen
      title={`🏠 ${t('home.title')}`}
      onBack={() => navigate(`/play/${pid}`)}
      actions={
        <>
          <GemCounter gems={world.gems} />
          <Button variant="primary" icon="🛍️" onClick={() => navigate(`/play/${pid}/shop`)}>
            {t('home.shop')}
          </Button>
        </>
      }
    >
      <div className="pform collection home">
        <section className="home-scene home-scene--garden" aria-label={t('home.garden')}>
          <div className="home-scene__sea" aria-hidden="true" />
          <div className="home-scene__island" aria-hidden="true" />
          <button
            type="button"
            className="home-scene__cottage"
            aria-label={t('home.toHouse', { name })}
            onClick={() => {
              play('tap');
              document
                .getElementById('home-house')
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
          >
            <Cottage />
          </button>
          {shown('garden').map((i) => (
            <Movable
              key={i.id}
              item={i}
              at={c.placed[i.id] ?? i.at!}
              label={t('home.move', { item: t(`items.${i.id}` as 'items.tree') })}
              onPlace={(at) => void placeItem(pid, i.id, at).then(reload)}
            />
          ))}
          <div className="home-scene__companion">
            <Companion name={name} size={150} />
          </div>
        </section>
        {homeItems.length > 0 && <p className="home__drag muted">✋ {t('home.drag')}</p>}
        <p className="home__growth">
          🌱 {t('home.growth', { name, days: g.days })}{' '}
          {g.next ? t('home.nextGrowth', { next: g.next }) : t('home.grown', { name })}
        </p>

        <section
          id="home-house"
          className="home-scene home-scene--house"
          aria-label={t('home.house', { name })}
        >
          <h2 className="home-scene__label">{t('home.house', { name })}</h2>
          <div className="home-scene__floor" aria-hidden="true" />
          {shown('house').map((i) => (
            <Movable
              key={i.id}
              item={i}
              at={c.placed[i.id] ?? i.at!}
              label={t('home.move', { item: t(`items.${i.id}` as 'items.bed') })}
              onPlace={(at) => void placeItem(pid, i.id, at).then(reload)}
            />
          ))}
          {owned('house').length === 0 && <p className="home-scene__empty">{t('home.empty')}</p>}
        </section>

        <section className="card">
          <h2 className="card__title">👕 {t('home.wardrobe')}</h2>
          {WEAR_SLOTS.map((slot) => {
            const items = owned(slot);
            if (!items.length) return null;
            return (
              <div key={slot} className="wardrobe__row" role="radiogroup">
                <button
                  type="button"
                  role="radio"
                  aria-checked={!c.worn[slot]}
                  className="wardrobe__pick"
                  onClick={() => void setWorn(pid, slot, null).then(after)}
                >
                  {t('home.nothing')}
                </button>
                {items.map((i) => (
                  <button
                    key={i.id}
                    type="button"
                    role="radio"
                    aria-checked={c.worn[slot] === i.id}
                    aria-label={t(`items.${i.id}` as 'items.bow')}
                    className="wardrobe__pick"
                    onClick={() => {
                      play('tap');
                      void setWorn(pid, slot, i.id).then(after);
                    }}
                  >
                    {i.emoji}
                  </button>
                ))}
              </div>
            );
          })}
          {WEAR_SLOTS.every((s) => !owned(s).length) && <p className="muted">{t('home.empty')}</p>}
        </section>

        {homeItems.length > 0 && (
          <section className="card">
            <h2 className="card__title">
              🪑 {t('shop.house')} · 🌳 {t('shop.garden')}
            </h2>
            <ul className="plist">
              {homeItems.map((i) => {
                const hidden = c.hidden.includes(i.id);
                return (
                  <li key={i.id} className="plist__row">
                    <span className="rw__emoji" aria-hidden="true">
                      {i.emoji}
                    </span>
                    <div className="plist__info">
                      <strong>{t(`items.${i.id}` as 'items.tree')}</strong>
                    </div>
                    <Button
                      variant={hidden ? 'primary' : 'ghost'}
                      onClick={() => void toggleShown(pid, i.id).then(reload)}
                    >
                      {hidden ? t('home.put') : t('home.away')}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </Screen>
  );
}

/**
 * A house or garden item the kid can drag to a new spot (touch or mouse), or
 * move with the arrow keys. The spot is saved when it's let go.
 */
function Movable({
  item,
  at,
  label,
  onPlace,
}: {
  item: ShopItem;
  at: { x: number; y: number };
  label: string;
  onPlace(at: { x: number; y: number }): void;
}) {
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const start = useRef<{ px: number; py: number; moved: boolean } | null>(null);
  const pos = drag ?? at;

  const toPercent = (e: PointerEvent<HTMLButtonElement>) => {
    const scene = e.currentTarget.parentElement!.getBoundingClientRect();
    const clamp = (n: number) => Math.min(94, Math.max(6, n));
    return {
      x: clamp(((e.clientX - scene.left) / scene.width) * 100),
      y: clamp(((e.clientY - scene.top) / scene.height) * 100),
    };
  };

  return (
    <button
      type="button"
      className={`home-scene__item home-scene__item--movable ${drag ? 'is-dragging' : ''}`}
      style={
        {
          left: `${pos.x}%`,
          top: `${pos.y}%`,
          '--s': homeItemScale(item, pos),
        } as CSSProperties
      }
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = { px: e.clientX, py: e.clientY, moved: false };
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (!s) return;
        if (!s.moved && Math.hypot(e.clientX - s.px, e.clientY - s.py) < 6) return;
        s.moved = true;
        setDrag(toPercent(e));
      }}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (s?.moved) {
          const p = toPercent(e);
          play('tap');
          onPlace(p);
          // Keep showing the new spot until the saved one comes back.
          setDrag(p);
          window.setTimeout(() => setDrag(null), 400);
        }
      }}
      onPointerCancel={() => {
        start.current = null;
        setDrag(null);
      }}
      onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
        const step: Record<string, [number, number]> = {
          ArrowLeft: [-3, 0],
          ArrowRight: [3, 0],
          ArrowUp: [0, -3],
          ArrowDown: [0, 3],
        };
        const d = step[e.key];
        if (!d) return;
        e.preventDefault();
        onPlace({ x: at.x + d[0], y: at.y + d[1] });
      }}
    >
      {item.emoji}
    </button>
  );
}

/** The companion's little house on top of the island (original drawing). */
function Cottage() {
  return (
    <svg viewBox="0 0 100 90" aria-hidden="true" focusable="false">
      <rect x="66" y="12" width="10" height="22" rx="1" fill="#9a5b3c" />
      <rect
        x="18"
        y="42"
        width="64"
        height="44"
        rx="3"
        fill="#fbe7c6"
        stroke="#8a5a36"
        strokeWidth="3"
      />
      <path
        d="M8 46 L50 10 L92 46 Z"
        fill="#d9644a"
        stroke="#8a3a2a"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect x="42" y="58" width="16" height="28" rx="7" fill="#7a4a2c" />
      <circle cx="54" cy="73" r="1.8" fill="#f3c34a" />
      <rect
        x="24"
        y="54"
        width="13"
        height="13"
        rx="2"
        fill="#bfe6fb"
        stroke="#8a5a36"
        strokeWidth="2.5"
      />
      <rect
        x="63"
        y="54"
        width="13"
        height="13"
        rx="2"
        fill="#bfe6fb"
        stroke="#8a5a36"
        strokeWidth="2.5"
      />
      <circle cx="50" cy="32" r="5" fill="#fff7e0" stroke="#8a3a2a" strokeWidth="2" />
    </svg>
  );
}
