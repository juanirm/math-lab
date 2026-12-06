import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile } from '../../app/store';
import { play } from '../../juice/sound';
import { Burst } from '../../juice/Hud';
import {
  decideRedemption,
  getParentSettings,
  listParentRewards,
  listRedemptions,
  requestReward,
  spendableGems,
  verifySecret,
  type ParentReward,
  type Redemption,
} from '../../storage';
import { Button } from '../../ui/Button';
import { PinPad } from '../../ui/PinPad';
import { Screen } from '../../ui/Screen';

/**
 * The kid "buys" a real reward with gems; a grown-up approves it with the PIN,
 * now or later from the parent area (GAMIFICATION §3).
 */
export function RewardShop() {
  const { t } = useTranslation('homework');
  const profile = useActiveProfile();
  const [rewards, setRewards] = useState<ParentReward[]>([]);
  const [requests, setRequests] = useState<Redemption[]>([]);
  const [gems, setGems] = useState(0);
  const [asking, setAsking] = useState<Redemption | null>(null);
  const [error, setError] = useState<string>();
  const [yay, setYay] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const pid = profile?.id;

  useEffect(() => {
    if (!pid) return;
    let cancelled = false;
    void Promise.all([listParentRewards(), listRedemptions(pid), spendableGems(pid)]).then(
      ([r, q, g]) => {
        if (cancelled) return;
        setRewards(r);
        setRequests(q);
        setGems(g);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [pid, tick]);

  if (!profile) return null;
  const reload = () => setTick((n) => n + 1);
  const toMap = () => navigate(`/play/${profile.id}`);

  if (asking) {
    return (
      <div className="screen rest">
        <p className="rw__asking">
          {asking.emoji} {asking.title}
        </p>
        <PinPad
          title={t('rewards.pin')}
          error={error}
          onComplete={async (pin) => {
            const p = await getParentSettings();
            if (p.pin && (await verifySecret(pin, p.pin))) {
              await decideRedemption(asking.id, true);
              play('star');
              setYay(asking.title);
              setAsking(null);
              setError(undefined);
              reload();
              return true;
            }
            setError(t('rewards.wrongPin'));
            return false;
          }}
        />
        <Button variant="ghost" icon="⏳" onClick={() => setAsking(null)}>
          {t('rewards.later')}
        </Button>
      </div>
    );
  }

  const waiting = (r: ParentReward) =>
    requests.some((q) => q.rewardId === r.id && q.status === 'pending');

  return (
    <Screen title={`🎁 ${t('rewards.kidTitle')}`} onBack={toMap}>
      <p className="rw__gems">{t('rewards.spendable', { count: gems })}</p>
      {yay && (
        <div className="rw__yay" role="status">
          <Burst emoji="🎉" count={12} />
          🎉 {yay}: {t('rewards.yay')}
        </div>
      )}
      {rewards.length === 0 && <p className="hw__center">{t('rewards.kidEmpty')}</p>}
      <ul className="rw__grid">
        {rewards.map((r) => {
          const short = r.price - gems;
          const pending = requests.find((q) => q.rewardId === r.id && q.status === 'pending');
          return (
            <li key={r.id} className="card rw__item">
              <span className="rw__big" aria-hidden="true">
                {r.emoji}
              </span>
              <strong>{r.title}</strong>
              <span className="rw__price">💎 {r.price}</span>
              {pending ? (
                <Button icon="🔐" onClick={() => setAsking(pending)}>
                  {t('rewards.waiting')}
                </Button>
              ) : short > 0 ? (
                <span className="muted">{t('rewards.notEnough', { count: short })}</span>
              ) : (
                <Button
                  variant="primary"
                  icon="✨"
                  disabled={waiting(r)}
                  onClick={() =>
                    void requestReward(profile.id, r).then((q) => {
                      reload();
                      if (q) setAsking(q);
                    })
                  }
                >
                  {t('rewards.want')}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="muted hw__center">{t('rewards.askAdult')}</p>
    </Screen>
  );
}
