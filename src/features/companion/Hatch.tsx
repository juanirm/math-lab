import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { EGG_IDS, hatchFrom, type CreatureId, type EggId } from '../../core/creatures';
import { play } from '../../juice/sound';
import { speak } from '../../juice/speech';
import { Button } from '../../ui/Button';
import { Companion } from './Companion';

const SUGGESTIONS = ['Pipo', 'Lumi', 'Tico'];
const MAX_NAME = 14;

/** Each egg's look: shell colour and the little marks on it. */
function EggArt({ egg, taps, size }: { egg: EggId; taps: number; size: number }) {
  return (
    <svg
      viewBox="0 0 120 150"
      width={size}
      height={size * 1.25}
      aria-hidden="true"
      className={`egg egg--${egg}`}
    >
      <ellipse cx="60" cy="82" rx="50" ry="62" className="egg__shell" />
      {egg === 'sea' && (
        <g className="egg__mark">
          <path d="M18 70 q10 -8 20 0 t20 0 t20 0 t20 0" />
          <path d="M14 100 q10 -8 20 0 t20 0 t20 0 t20 0" />
        </g>
      )}
      {egg === 'forest' && (
        <g className="egg__mark egg__mark--fill">
          <path d="M36 52 q12 -14 22 0 q-10 10 -22 0 z" />
          <path d="M66 104 q12 -14 22 0 q-10 10 -22 0 z" />
          <path d="M30 98 q8 -10 16 0 q-8 8 -16 0 z" />
        </g>
      )}
      {egg === 'sky' && (
        <g className="egg__mark egg__mark--fill">
          <path d="M40 46 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z" />
          <path d="M80 86 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z" />
          <circle cx="44" cy="104" r="4" />
          <circle cx="78" cy="50" r="3" />
        </g>
      )}
      {taps >= 1 && <path d="M30 80 l12 -8 l8 10 l10 -12 l9 9" className="hatch__crack" />}
      {taps >= 2 && <path d="M58 79 l10 8 l10 -10 l12 7" className="hatch__crack" />}
    </svg>
  );
}

/**
 * Day one (GAMIFICATION §2, backlog item 1): the kid picks one of three eggs,
 * taps it open, meets the creature inside and names it.
 */
export function Hatch({
  profileId,
  onNamed,
}: {
  profileId: string;
  onNamed(name: string, kind: CreatureId): void;
}) {
  const { t, i18n } = useTranslation('world');
  const [egg, setEgg] = useState<EggId | null>(null);
  const [taps, setTaps] = useState(0);
  const [name, setName] = useState('');
  const hatched = egg !== null && taps >= 3;
  const kind = egg ? hatchFrom(egg, profileId) : null;
  const who = kind ? t(`creatures.${kind}`) : '';

  useEffect(() => {
    if (hatched) void speak(t('companion.hatched', { creature: who }), i18n.language);
  }, [hatched, who, t, i18n.language]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (n && kind) onNamed(n, kind);
  };

  if (!egg) {
    return (
      <div className="hatch" role="dialog" aria-label={t('eggs.pick')}>
        <h2>{t('eggs.pick')}</h2>
        <div className="hatch__eggs">
          {EGG_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className="hatch__pick"
              onClick={() => {
                setEgg(id);
                play('tap');
              }}
            >
              <EggArt egg={id} taps={0} size={150} />
              <span>{t(`eggs.${id}`)}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="hatch" role="dialog" aria-label={t('companion.tapEgg')}>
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
            <EggArt egg={egg} taps={taps} size={180} />
          </button>
        </>
      ) : (
        <form className="hatch__form" onSubmit={submit}>
          <Companion mood="cheer" size={180} look={null} kind={kind!} />
          <h2>{t('companion.hatched', { creature: who })}</h2>
          <p>{t('companion.nameIt')}</p>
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
