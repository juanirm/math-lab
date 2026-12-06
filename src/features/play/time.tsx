import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { dayKey, playGate, type PlayGate } from '../../core/time';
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
  addExtra(): Promise<void>;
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

  useEffect(() => {
    let cancelled = false;
    let last = Date.now();
    const evaluate = () => {
      const r = rec.current;
      if (!r) return;
      setGate(
        playGate(new Date(), limits.current.days, r.usedMs, limits.current.minutes, r.extraMs),
      );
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
          rec.current = { ...r, key: `${profileId}:time:${day}`, day, usedMs: 0, extraMs: 0 };
        rec.current!.usedMs += Math.min(now - last, TICK_MS * 2);
        void saveDayTime(rec.current!);
        evaluate();
      }
      last = now;
    }, TICK_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [profileId]);

  const addExtra = async () => {
    const r = rec.current;
    if (!r) return;
    r.extraMs += EXTRA_MS;
    await saveDayTime(r);
    setGate(playGate(new Date(), limits.current.days, r.usedMs, limits.current.minutes, r.extraMs));
  };

  return <TimeContext.Provider value={{ gate, addExtra }}>{children}</TimeContext.Provider>;
}

/** "¡Gran trabajo hoy!": the companion says goodbye; a parent can add 15 minutes. */
export function RestScreen() {
  const { t } = useTranslation('world');
  const profile = useActiveProfile();
  const leave = useApp((s) => s.leaveProfile);
  const { gate, addExtra } = useTimeGate();
  const [askPin, setAskPin] = useState(false);
  const [error, setError] = useState<string>();
  const homework = useKidHomework(profile?.id);
  const name = profile?.companion?.name ?? '';

  if (askPin) {
    return (
      <div className="screen rest">
        <PinPad
          title={t('rest.pin')}
          error={error}
          onComplete={async (pin) => {
            const p = await getParentSettings();
            if (p.pin && (await verifySecret(pin, p.pin))) {
              await addExtra();
              setAskPin(false);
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
