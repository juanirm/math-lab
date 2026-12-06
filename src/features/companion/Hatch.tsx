import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { play } from '../../juice/sound';
import { Button } from '../../ui/Button';
import { Companion } from './Companion';

const SUGGESTIONS = ['Pipo', 'Lumi', 'Tico'];
const MAX_NAME = 14;

/** Day one: tap the egg, it hatches, the kid names the creature (GAMIFICATION §2). */
export function Hatch({ onNamed }: { onNamed(name: string): void }) {
  const { t } = useTranslation('world');
  const [taps, setTaps] = useState(0);
  const [name, setName] = useState('');
  const hatched = taps >= 3;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (n) onNamed(n);
  };

  return (
    <div className="hatch" role="dialog" aria-label={t('companion.hatch')}>
      {!hatched ? (
        <>
          <h2>{t('companion.tapEgg')}</h2>
          <button
            type="button"
            className={`hatch__egg hatch__egg--${taps}`}
            onClick={() => {
              setTaps(taps + 1);
              play(taps === 2 ? 'star' : 'tap');
            }}
            aria-label="🥚"
          >
            <svg viewBox="0 0 120 150" width={180} height={225} aria-hidden="true">
              <ellipse cx="60" cy="82" rx="50" ry="62" className="hatch__shell" />
              <circle cx="40" cy="60" r="8" className="hatch__spot" />
              <circle cx="78" cy="96" r="11" className="hatch__spot" />
              <circle cx="70" cy="44" r="5" className="hatch__spot" />
              {taps >= 1 && <path d="M30 80 l12 -8 l8 10 l10 -12 l9 9" className="hatch__crack" />}
              {taps >= 2 && <path d="M58 79 l10 8 l10 -10 l12 7" className="hatch__crack" />}
            </svg>
          </button>
        </>
      ) : (
        <form className="hatch__form" onSubmit={submit}>
          <Companion mood="cheer" size={180} look={null} />
          <h2>{t('companion.hatch')}</h2>
          <div className="row">
            {SUGGESTIONS.map((s) => (
              <Button key={s} onClick={() => setName(s)} aria-pressed={name === s}>
                {s}
              </Button>
            ))}
          </div>
          <label className="field">
            <span className="visually-hidden">{t('companion.nameLabel')}</span>
            <input
              className="field__input"
              value={name}
              maxLength={MAX_NAME}
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
              placeholder="…"
            />
          </label>
          <Button type="submit" variant="primary" size="lg" disabled={!name.trim()} icon="✓">
            {t('companion.confirm')}
          </Button>
        </form>
      )}
    </div>
  );
}
