import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { totalItems } from '../../core/homework';
import type { KidAssignment } from '../../storage';
import { Button } from '../../ui/Button';
import { doneItems } from './doneItems';

/** Homework as quests on the kid's home screen, with a progress bar (DESIGN §3.4). */
export function HomeworkQuests({ profileId, list }: { profileId: string; list: KidAssignment[] }) {
  const { t } = useTranslation('homework');
  if (!list.length) return null;
  return (
    <ul className="quests">
      {list.map((k) => {
        const total = totalItems(k.assignment.blocks);
        const done = doneItems(k);
        return (
          <li key={k.id} className="quest card">
            <span className="quest__icon" aria-hidden="true">
              📚
            </span>
            <div className="quest__text">
              <strong>{t('kid.quest', { title: k.assignment.title })}</strong>
              <span
                className="quest__bar"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={done}
                aria-label={t('kid.progress', { done, total })}
              >
                <span style={{ width: `${Math.round((done / total) * 100)}%` }} />
              </span>
            </div>
            <Button
              variant="primary"
              icon="▶"
              onClick={() =>
                navigate(`/play/${profileId}/hw/${encodeURIComponent(k.assignment.id)}`)
              }
            >
              {done ? t('kid.continue') : t('kid.start')}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
