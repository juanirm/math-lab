import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PICTURES, PICTURE_IDS, PICTURE_PASSWORD_LENGTH, type PictureId } from '../../ui/art';

interface Props {
  /** Called once 3 pictures are chosen. Return false to clear the choice (wrong password). */
  onComplete(pictures: PictureId[]): void | boolean | Promise<void | boolean>;
}

/** 3×3 picture grid; the kid taps 3 pictures (any order). No reading needed. */
export function PictureGrid({ onComplete }: Props) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<PictureId[]>([]);

  const toggle = (id: PictureId) => {
    if (chosen.includes(id)) return setChosen(chosen.filter((c) => c !== id));
    const next = [...chosen, id];
    setChosen(next);
    if (next.length === PICTURE_PASSWORD_LENGTH) {
      void Promise.resolve(onComplete(next)).then((ok) => {
        if (ok === false) setChosen([]);
      });
    }
  };

  return (
    <div className="pictures">
      <div className="pictures__slots" aria-hidden="true">
        {Array.from({ length: PICTURE_PASSWORD_LENGTH }, (_, i) => (
          <span key={i} className="pictures__slot">
            {chosen[i] ? PICTURES[chosen[i]] : ''}
          </span>
        ))}
      </div>
      <div className="pictures__grid">
        {PICTURE_IDS.map((id) => (
          <button
            key={id}
            type="button"
            className="pictures__btn"
            aria-pressed={chosen.includes(id)}
            aria-label={t(`pictures.${id}`)}
            onClick={() => toggle(id)}
          >
            <span aria-hidden="true">{PICTURES[id]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
