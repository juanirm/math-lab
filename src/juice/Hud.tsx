import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { LevelInfo } from '../core/rewards';
import { REWARD_RULES } from '../core/rewards';

/** 💎 balance; bumps and shows "+n" when it grows. */
export function GemCounter({ gems }: { gems: number }) {
  const { t, i18n } = useTranslation('world');
  const prev = useRef(gems);
  const [delta, setDelta] = useState<{ n: number; id: number } | null>(null);
  useEffect(() => {
    const d = gems - prev.current;
    prev.current = gems;
    if (d > 0) {
      const id = window.setTimeout(() => setDelta({ n: d, id: Date.now() }), 0);
      return () => window.clearTimeout(id);
    }
  }, [gems]);
  return (
    <span className="gems" aria-label={t('gems', { count: gems })}>
      <span className="gems__icon" aria-hidden="true">
        💎
      </span>
      <span key={gems} className="gems__n">
        {new Intl.NumberFormat(i18n.language).format(gems)}
      </span>
      {delta && (
        <span key={delta.id} className="gems__delta" aria-hidden="true">
          +{delta.n}
        </span>
      )}
    </span>
  );
}

/** Level badge with a gentle XP bar. */
export function XpBar({ info }: { info: LevelInfo }) {
  const { t } = useTranslation('world');
  const pct = Math.round((info.into / info.needed) * 100);
  return (
    <span className="xp" aria-label={t('level', { level: info.level })}>
      <span className="xp__badge">{info.level}</span>
      <span className="xp__bar" aria-hidden="true">
        <span className="xp__fill" style={{ width: `${pct}%` }} />
      </span>
    </span>
  );
}

/** Combo meter: fills on correct answers, pauses on mistakes. No timer. */
export function ComboMeter({ meter, pulse }: { meter: number; pulse: number }) {
  const { t } = useTranslation('games');
  const n = REWARD_RULES.gems.comboEvery;
  return (
    <span
      key={pulse}
      className={`combo ${pulse ? 'is-pulse' : ''}`}
      aria-label={`${t('combo')} ${meter}/${n}`}
    >
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={`combo__pip ${i < meter ? 'is-on' : ''}`} />
      ))}
    </span>
  );
}

/** A burst of gems or stars (CSS only; calm under reduced motion). */
export function Burst({ emoji = '💎', count = 10 }: { emoji?: string; count?: number }) {
  return (
    <span className="burst" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="burst__p"
          style={
            { '--a': `${(360 / count) * i}deg`, '--d': `${80 + (i % 3) * 30}px` } as CSSProperties
          }
        >
          {emoji}
        </span>
      ))}
    </span>
  );
}
