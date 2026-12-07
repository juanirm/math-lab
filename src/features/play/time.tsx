import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { dayKey, grantExtra, playGate, type PlayGate } from '../../core/time';
import {
  getDayTime,
  getKidSettings,
  getParentSettings,
  saveDayTime,
  verifySecret,
  type DayTime,
} from '../../storage';
import { Button } from '../../ui/Button';
import { PinPad } from '../../ui/PinPad';
import { Companion } from '../companion/Companion';
import { navigate } from '../../app/router';
import { useActiveProfile, useApp } from '../../app/store';
import { HomeworkQuests } from '../homework/HomeworkQuests';
import { useKidHomework } from '../homework/useKidHomework';

const TICK_MS = 5000;
const EXTRA_MS = 15 * 60_000;

interface TimeState {
  gate: PlayGate;
  /** 15 more minutes from now, or no limit for the rest of today. */
  addExtra(kind?: 'extra' | 'day'): Promise<void>;
}

const TimeContext = createContext<TimeState>({
  gate: { canPlay: true, reason: 'ok' },
  addExtra: async () => {},
});
export const useTimeGate = () => useContext(TimeContext);

/**
 * Counts play time while a kid screen is visible (never shown as a countdown)
 * and decides whether play is allowed today (GAMIFICATION §6).
 */
export function TimeProvider({
  profileId,
  counting = true,
  children,
}: {
  profileId: string;
  /** False on homework: it doesn't use up play time. */
  counting?: boolean;
  children: ReactNode;
}) {
  const [gate, setGate] = useState<PlayGate>({ canPlay: true, reason: 'ok' });
  const rec = useRef<DayTime | null>(null);
  const countingRef = useRef(counting);
  useEffect(() => {
    countingRef.current = counting;
  }, [counting]);
  const limits = useRef<{ minutes: number; days: 'weekdays' | 'everyday' }>({
    minutes: 30,
    days: 'weekdays',
  });

  const gateOf = (r: DayTime) =>
    playGate(
      new Date(),
      limits.current.days,
      r.usedMs,
      limits.current.minutes,
      r.extraMs,
      r.unlocked ?? false,
    );

  useEffect(() => {
    let cancelled = false;
    let last = Date.now();
    const evaluate = () => {
      const r = rec.current;
      if (r) setGate(gateOf(r));
    };
    void (async () => {
      const [kid, today] = await Promise.all([
        getKidSettings(profileId),
        getDayTime(profileId, dayKey(new Date())),
      ]);
      if (cancelled) return;
      limits.current = { minutes: kid.dailyMinutes, days: kid.playDays };
      rec.current = today;
      evaluate();
    })();
    const id = window.setInterval(() => {
      const now = Date.now();
      const r = rec.current;
      if (r && countingRef.current && document.visibilityState === 'visible') {
        const day = dayKey(new Date());
        if (r.day !== day)
          rec.current = {
            ...r,
            key: `${profileId}:time:${day}`,
            day,
            usedMs: 0,
            extraMs: 0,
            unlocked: false,
          };
        // Time on the goodbye screen is not play time.
        if (gateOf(rec.current!).canPlay) {
          rec.current!.usedMs += Math.min(now - last, TICK_MS * 2);
          void saveDayTime(rec.current!);
        }
        evaluate();
      }
      last = now;
    }, TICK_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
    // gateOf only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const addExtra = async (kind: 'extra' | 'day' = 'extra') => {
    const r = rec.current;
    if (!r) return;
    if (kind === 'day') r.unlocked = true;
    else r.extraMs = grantExtra(r.usedMs, limits.current.minutes, r.extraMs, EXTRA_MS);
    await saveDayTime(r);
    setGate(gateOf(r));
  };

  return <TimeContext.Provider value={{ gate, addExtra }}>{children}</TimeContext.Provider>;
}

/**
 * "¡Gran trabajo hoy!": the companion says goodbye; with the PIN a parent can
 * add 15 minutes or lift the limit for the rest of today.
 */
export function RestScreen() {
  const { t } = useTranslation('world');
  const profile = useActiveProfile();
  const leave = useApp((s) => s.leaveProfile);
  const { gate, addExtra } = useTimeGate();
  const [askPin, setAskPin] = useState(false);
  const [choose, setChoose] = useState(false);
  const [error, setError] = useState<string>();
  const homework = useKidHomework(profile?.id);
  const name = profile?.companion?.name ?? '';

  if (choose) {
    return (
      <div className="screen rest">
        <div className="rest__card">
          <h1>{t('rest.chooseTitle')}</h1>
          <div className="row row--center">
            <Button icon="⏱️" onClick={() => void addExtra('extra')}>
              {t('rest.add15')}
            </Button>
            <Button icon="🔓" onClick={() => void addExtra('day')}>
              {t('rest.unlockDay')}
            </Button>
          </div>
          <Button variant="ghost" icon="←" onClick={() => setChoose(false)}>
            {t('rest.back')}
          </Button>
        </div>
      </div>
    );
  }
  if (askPin) {
    return (
      <div className="screen rest">
        <PinPad
          title={t('rest.pin')}
          error={error}
          onComplete={async (pin) => {
            const p = await getParentSettings();
            if (p.pin && (await verifySecret(pin, p.pin))) {
              setAskPin(false);
              setChoose(true);
              return true;
            }
            setError(t('rest.wrongPin'));
            return false;
          }}
        />
        <Button variant="ghost" icon="←" onClick={() => setAskPin(false)}>
          {t('rest.back')}
        </Button>
      </div>
    );
  }
  return (
    <div className="screen rest">
      <div className="rest__card">
        <Companion mood="cheer" name={name} size={180} />
        <h1>
          {gate.reason === 'rest-day' ? t('rest.restDay', { name }) : t('rest.timeUp', { name })}
        </h1>
        {/* Homework is still there: it doesn't use up play time. */}
        {profile && <HomeworkQuests profileId={profile.id} list={homework} />}
        <div className="row row--center">
          <Button
            icon="👥"
            onClick={() => {
              leave();
              navigate('/');
            }}
          >
            {t('rest.switch')}
          </Button>
          <Button variant="ghost" icon="🔐" onClick={() => setAskPin(true)}>
            {t('rest.more')}
          </Button>
        </div>
      </div>
    </div>
  );
}
