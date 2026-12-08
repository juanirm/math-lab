import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../app/store';
import {
  decideRedemption,
  deleteParentReward,
  getReader,
  listParentRewards,
  listRedemptions,
  saveParentReward,
  type ParentReward,
  type Redemption,
} from '../../storage';
import { Button } from '../../ui/Button';

const REWARD_EMOJI = ['🎁', '📱', '🍕', '🛝', '🎬', '🍦', '🎲', '📚', '⚽', '🌙'] as const;

/** Parent area: real-world rewards with a gem price, and requests to approve (GAMIFICATION §3). */
export function RewardsCard() {
  const { t } = useTranslation('homework');
  const tp = useTranslation('parent').t;
  const profiles = useApp((s) => s.profiles);
  const [rewards, setRewards] = useState<ParentReward[]>([]);
  const [requests, setRequests] = useState<Redemption[]>([]);
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState<string>(REWARD_EMOJI[0]);
  const [price, setPrice] = useState(50);
  const [tick, setTick] = useState(0);
  // A linked tablet gets its rewards from the parents' computer (FAMILY-SYNC §5.2).
  const [managed, setManaged] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([listParentRewards(), listRedemptions(), getReader()]).then(([r, q, f]) => {
      if (cancelled) return;
      setRewards(r);
      setRequests(q);
      setManaged(!!f && f.rev > 0);
    });
    return () => {
      cancelled = true;
    };
  }, [tick]);
  const reload = () => setTick((n) => n + 1);
  const nick = (id: string) => profiles.find((p) => p.id === id)?.nickname ?? '?';
  const pending = requests.filter((r) => r.status === 'pending');
  const history = requests.filter((r) => r.status !== 'pending').slice(0, 10);

  return (
    <section className="card">
      <h2 className="card__title">🎁 {t('rewards.title')}</h2>
      <p className="muted">{t('rewards.intro')}</p>

      <h3 className="hw__sub">{t('rewards.pending')}</h3>
      {pending.length === 0 && <p className="muted">{t('rewards.noPending')}</p>}
      <ul className="plist">
        {pending.map((r) => (
          <li key={r.id} className="plist__row plist__row--wrap">
            <div className="plist__info">
              <strong>
                {r.emoji}{' '}
                {t('rewards.asked', { name: nick(r.profileId), title: r.title, price: r.price })}
              </strong>
            </div>
            <div className="row">
              <Button
                variant="ghost"
                onClick={() => void decideRedemption(r.id, false).then(reload)}
              >
                {t('rewards.decline')}
              </Button>
              <Button
                variant="primary"
                icon="✓"
                onClick={() => void decideRedemption(r.id, true).then(reload)}
              >
                {t('rewards.approve')}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <ul className="plist">
        {rewards.length === 0 && <li className="muted">{t('rewards.empty')}</li>}
        {rewards.map((r) => (
          <li key={r.id} className="plist__row">
            <span className="rw__emoji" aria-hidden="true">
              {r.emoji}
            </span>
            <div className="plist__info">
              <strong>{r.title}</strong>
              <span className="muted">💎 {r.price}</span>
            </div>
            {!managed && (
              <Button
                variant="ghost"
                icon="🗑️"
                aria-label={t('rewards.delete')}
                onClick={() => void deleteParentReward(r.id).then(reload)}
              />
            )}
          </li>
        ))}
      </ul>

      {managed && <p className="msg msg--ok">🔒 {tp('family.managedRewards')}</p>}
      {!managed && (
        <form
          className="rw__form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            void saveParentReward({ title, emoji, price }).then(() => {
              setTitle('');
              reload();
            });
          }}
        >
          <label className="field">
            <span className="field__label">{t('rewards.name')}</span>
            <input
              className="field__input"
              value={title}
              maxLength={60}
              placeholder={t('rewards.namePlaceholder')}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <fieldset className="field">
            <legend className="field__label">{t('rewards.emoji')}</legend>
            <div className="rw__emojis" role="radiogroup">
              {REWARD_EMOJI.map((em) => (
                <button
                  key={em}
                  type="button"
                  role="radio"
                  aria-checked={em === emoji}
                  className="rw__pick"
                  onClick={() => setEmoji(em)}
                >
                  {em}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="field">
            <span className="field__label">{t('rewards.price')}</span>
            <input
              className="field__input"
              type="number"
              inputMode="numeric"
              min={1}
              max={9999}
              value={price}
              onChange={(e) => setPrice(Math.max(1, Number(e.target.value) || 1))}
            />
          </label>
          <Button type="submit" variant="primary" icon="＋" disabled={!title.trim()}>
            {t('rewards.add')}
          </Button>
        </form>
      )}

      {history.length > 0 && (
        <>
          <h3 className="hw__sub">{t('rewards.history')}</h3>
          <ul className="plist">
            {history.map((r) => (
              <li key={r.id} className="plist__row">
                <div className="plist__info">
                  <span>
                    {r.emoji} {nick(r.profileId)}: {r.title} (💎 {r.price})
                  </span>
                  <span className="muted">
                    {r.status === 'approved' ? `✓ ${t('rewards.approved')}` : t('rewards.declined')}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
