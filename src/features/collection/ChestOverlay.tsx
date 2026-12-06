import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { stickerById, type ChestContents } from '../../core/collection';
import { Burst } from '../../juice/Hud';
import { buzz, play } from '../../juice/sound';
import { Button } from '../../ui/Button';

/**
 * A chest to open (GAMIFICATION §3): the kid taps it, the lid flies open,
 * then gems and a sticker. Contents are seeded, so what's inside is fixed.
 */
export function ChestOverlay({
  title,
  open,
  onClose,
}: {
  title: string;
  /** Opens it for real; null if it was already open. */
  open(): Promise<ChestContents | null>;
  onClose(): void;
}) {
  const { t } = useTranslation('collection');
  const [contents, setContents] = useState<ChestContents | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const sticker = contents?.sticker ? stickerById(contents.sticker) : undefined;
  const opened = contents !== undefined;

  const tap = () => {
    if (busy || opened) return;
    setBusy(true);
    play('levelUp');
    buzz(40);
    void open().then((c) => {
      setContents(c);
      setBusy(false);
    });
  };

  return (
    <div className="chest-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="chest-overlay__card card">
        <h2>{title}</h2>
        <button
          type="button"
          className={`chest ${opened ? 'is-open' : ''}`}
          onClick={tap}
          disabled={opened}
          aria-label={t('chest.open')}
        >
          <ChestArt />
        </button>
        {!opened && <p className="chest-overlay__hint">{t('chest.tap')}</p>}
        {opened && (
          <div className="chest-overlay__loot" role="status">
            <Burst emoji={sticker ? sticker.emoji : '💎'} count={14} />
            {contents && (
              <p className="chest-overlay__gems">💎 {t('chest.gems', { gems: contents.gems })}</p>
            )}
            {sticker && (
              <p className="chest-overlay__sticker">
                <span className="sticker sticker--big" aria-hidden="true">
                  {sticker.emoji}
                </span>
                {t('chest.sticker', { name: t(`stickers.${sticker.id}` as 'stickers.bay-boat') })}
              </p>
            )}
            {contents && !contents.sticker && <p className="muted">{t('chest.full')}</p>}
            <Button variant="primary" size="lg" onClick={onClose}>
              {t('chest.ok')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/** An original little treasure chest. */
export function ChestArt({ small = false }: { small?: boolean }) {
  return (
    <svg
      className={`chest__art ${small ? 'chest__art--small' : ''}`}
      viewBox="0 0 120 100"
      aria-hidden="true"
    >
      <rect className="chest__base" x="14" y="46" width="92" height="46" rx="6" />
      <rect className="chest__band" x="14" y="58" width="92" height="8" />
      <g className="chest__lid">
        <path className="chest__base" d="M14 48 Q14 18 60 18 Q106 18 106 48 Z" />
        <rect className="chest__band" x="54" y="18" width="12" height="30" />
      </g>
      <rect className="chest__lock" x="52" y="52" width="16" height="16" rx="3" />
    </svg>
  );
}
