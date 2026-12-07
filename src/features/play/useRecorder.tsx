import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useActiveProfile } from '../../app/store';
import type { Attempt, AttemptInput } from '../../core/attempts';
import { bestStars, nextSupport, skillMastery, type Stars } from '../../core/mastery';
import {
  applyEvent,
  balance,
  levelForXp,
  NEW_COMBO,
  type ComboState,
  type DomainEvent,
  type RewardEntry,
} from '../../core/rewards';
import type { SkillId, SubtractionMethod, SupportLevel } from '../../core/types';
import type { HudState } from '../../games/shared/hudContext';
import { Burst } from '../../juice/Hud';
import { buzz, play } from '../../juice/sound';
import { readMs } from '../../juice/timing';
import {
  addAttempt,
  addRewards,
  getKidSettings,
  getProgress,
  listAttempts,
  listRewards,
  newId,
  saveProgress,
  type ProgressRecord,
} from '../../storage';
import { Button } from '../../ui/Button';
import { Companion, type Mood } from '../companion/Companion';
import { useTimeGate } from './time';

export const DEFAULT_SUPPORT: SupportLevel = 'objects'; // error-free start (LEARNING §3)

export interface RecorderOptions {
  source: Attempt['source'];
  /** "Lo que me cuesta": every skill counts as hard (boosted gems). */
  boostAll?: boolean;
}

interface Loaded {
  progress: ProgressRecord;
  gems: number;
  xp: number;
  helpDelayMs: number | null;
  answerMode: 'choices' | 'keypad';
  subtractionMethod: SubtractionMethod;
}

/**
 * Everything that happens when a kid answers, for any activity (games,
 * "Lo que me cuesta", "Mapa del tesoro"): attempt log → stars → support
 * adaptation → rewards → juice (ARCHITECTURE §4.4–4.6).
 */
export function useRecorder({ source, boostAll = false }: RecorderOptions) {
  const profile = useActiveProfile();
  const { t } = useTranslation(['games', 'world']);
  const { gate } = useTimeGate();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [supportBySkill, setSupportBySkill] = useState<Partial<Record<SkillId, SupportLevel>>>({});
  const [hud, setHud] = useState<HudState>({
    gems: 0,
    comboMeter: 0,
    comboPulse: 0,
    companion: null,
  });
  const [starToast, setStarToast] = useState(0);
  const [levelToast, setLevelToast] = useState<number | null>(null);
  const [timeUp, setTimeUp] = useState(false);

  const state = useRef<Loaded | null>(null);
  const attempts = useRef(new Map<SkillId, Attempt[]>());
  const combo = useRef<ComboState>(NEW_COMBO);
  const round = useRef({ gems: 0, stars: [] as SkillId[] });
  const queue = useRef(Promise.resolve());
  const gateRef = useRef(gate);
  useEffect(() => {
    gateRef.current = gate;
  }, [gate]);

  const profileId = profile?.id;
  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;
    void (async () => {
      const [progress, rewards, kid] = await Promise.all([
        getProgress(profileId),
        listRewards(profileId),
        getKidSettings(profileId),
      ]);
      if (cancelled) return;
      const l: Loaded = {
        progress,
        gems: balance(rewards, 'gems'),
        xp: balance(rewards, 'xp'),
        helpDelayMs: kid.helpDelay === 'ask' ? null : kid.helpDelay * 1000,
        answerMode: kid.answerMode,
        subtractionMethod: kid.subtractionMethod,
      };
      state.current = l;
      setSupportBySkill(progress.support as Partial<Record<SkillId, SupportLevel>>);
      setLoaded(l);
      setHud((h) => ({ ...h, gems: l.gems }));
    })();
    return () => {
      cancelled = true;
    };
  }, [profileId]);

  const companionName = profile?.companion?.name ?? '';

  // Each bubble stays long enough to read (timing pass).
  const say = (mood: Mood, text: string | null, ms = text ? readMs(text) : 1800) => {
    if (!companionName) return;
    setHud((h) => ({ ...h, companion: { name: companionName, mood, say: text } }));
    window.setTimeout(
      () => setHud((h) => ({ ...h, companion: { name: companionName, mood: 'idle', say: null } })),
      ms,
    );
  };

  const reward = async (events: DomainEvent[]) => {
    const s = state.current;
    if (!s || !profileId) return;
    const entries: RewardEntry[] = [];
    let comboDone = false;
    for (const e of events) {
      const out = applyEvent(e, combo.current);
      combo.current = out.combo;
      comboDone ||= out.comboCompleted;
      const at = new Date().toISOString();
      for (const r of out.rewards) entries.push({ ...r, v: 1, id: newId(), profileId, at });
    }
    await addRewards(entries);
    const gems = balance(entries, 'gems');
    const xpBefore = s.xp;
    s.gems += gems;
    s.xp += balance(entries, 'xp');
    round.current.gems += gems;
    setHud((h) => ({
      ...h,
      gems: s.gems,
      comboMeter: combo.current.meter,
      comboPulse: comboDone ? h.comboPulse + 1 : h.comboPulse,
    }));
    if (comboDone) {
      play('combo');
      buzz(30);
    }
    const after = levelForXp(s.xp).level;
    if (after > levelForXp(xpBefore).level) {
      play('levelUp');
      setLevelToast(after);
      window.setTimeout(
        () => setLevelToast(null),
        readMs(t('world:companion.levelUp', { level: after }), 3500),
      );
    }
  };

  // Serialize async work so attempts and rewards are stored in order.
  const enqueue = (job: () => Promise<void>) => {
    queue.current = queue.current.then(job).catch((e) => console.error(e));
  };

  const skillAttempts = async (skill: SkillId) => {
    let list = attempts.current.get(skill);
    if (!list) {
      list = await listAttempts(profileId!, skill);
      attempts.current.set(skill, list);
    }
    return list;
  };

  const onAttempt = (input: AttemptInput) =>
    enqueue(async () => {
      const s = state.current;
      if (!s || !profileId) return;
      const attempt: Attempt = {
        ...input,
        v: 1,
        id: newId(),
        profileId,
        at: new Date().toISOString(),
        source,
      };
      await addAttempt(attempt);
      const list = await skillAttempts(input.skill);
      list.push(attempt);

      const skill = input.skill;
      const prevBest = (s.progress.bestStars[skill] ?? 0) as Stars;
      const best = bestStars(prevBest, skillMastery(skill, list).current);
      const current = (s.progress.support[skill] as SupportLevel | undefined) ?? DEFAULT_SUPPORT;
      const nextSup = source === 'placement' ? current : nextSupport(current, list, skill);
      const events: DomainEvent[] = [
        {
          type: 'AttemptRecorded',
          attempt,
          skillStars: prevBest,
          hardSkill: boostAll || list.slice(-20).some((a) => a.flaggedHard),
        },
      ];
      if (best > prevBest) {
        events.push({ type: 'StarEarned', skill, stars: best });
        round.current.stars.push(skill);
        play('star');
        // It stays until the kid taps it, so it never hangs over the next problem.
        setStarToast((n) => n + 1);
      }
      s.progress = await saveProgress({
        ...s.progress,
        bestStars: { ...s.progress.bestStars, [skill]: best },
        support: { ...s.progress.support, [skill]: nextSup },
      });
      setSupportBySkill((m) => ({ ...m, [skill]: nextSup }));
      say(
        input.correct ? 'cheer' : 'comfort',
        input.correct
          ? t(`world:companion.cheer${(list.length % 3) + 1}` as 'world:companion.cheer1')
          : t('world:companion.comfort'),
      );
      await reward(events);
      // At the time limit the current problem finishes, then the companion says goodbye.
      if (!gateRef.current.canPlay) window.setTimeout(() => setTimeUp(true), 1500);
    });

  return {
    ready: !!loaded,
    helpDelayMs: loaded?.helpDelayMs ?? 5000,
    answerMode: loaded?.answerMode ?? 'choices',
    subtractionMethod: loaded?.subtractionMethod ?? ('borrow' as SubtractionMethod),
    /** ¿Dónde Cae?: closer drops pay extra gems. */
    onDrop: (skill: SkillId, distance: number) =>
      enqueue(() => reward([{ type: 'Dropped', skill, distance }])),
    progress: loaded?.progress ?? null,
    supportFor: (skill: SkillId): SupportLevel => supportBySkill[skill] ?? DEFAULT_SUPPORT,
    hud:
      hud.companion || !companionName
        ? hud
        : { ...hud, companion: { name: companionName, mood: 'idle' as Mood, say: null } },
    timeUp,
    onAttempt,
    onReplayWatched: (skill: SkillId) => enqueue(() => reward([{ type: 'ReplayWatched', skill }])),
    onFlagHard: (skill: SkillId) => {
      say('cheer', t('games:hardThanks'));
      enqueue(() => reward([{ type: 'FlaggedHard', skill }]));
    },
    onExplore: (skill: SkillId) => enqueue(() => reward([{ type: 'Explored', skill }])),
    /** Pays the round bonus, then gives the summary to show. */
    endRound: (total: number, correctFirstTry: number, then: (s: RoundSummaryData) => void) =>
      enqueue(async () => {
        await reward([{ type: 'RoundEnded', correct: correctFirstTry, total }]);
        play('star');
        then({ total, correctFirstTry, gems: round.current.gems, stars: [...round.current.stars] });
      }),
    /** Homework finished: pays the bonus, then gives the gems earned in this sitting. */
    homeworkDone: (bonus: number, then: (gems: number) => void) =>
      enqueue(async () => {
        await reward([{ type: 'HomeworkCompleted', bonus }]);
        play('star');
        then(round.current.gems);
      }),
    newRound: () => {
      round.current = { gems: 0, stars: [] };
      combo.current = NEW_COMBO;
      setHud((h) => ({ ...h, comboMeter: 0 }));
    },
    celebrations: (
      <Celebrations
        starToast={starToast}
        levelToast={levelToast}
        onStarTap={() => {
          play('tap');
          setStarToast(0);
        }}
      />
    ),
  };
}

export interface RoundSummaryData {
  total: number;
  correctFirstTry: number;
  gems: number;
  stars: SkillId[];
}

function Celebrations({
  starToast,
  levelToast,
  onStarTap,
}: {
  starToast: number;
  levelToast: number | null;
  onStarTap(): void;
}) {
  const { t } = useTranslation(['games', 'world']);
  return (
    <>
      {starToast > 0 && (
        <div className="celebrate celebrate--modal" role="dialog" aria-label={t('games:newStar')}>
          <Burst emoji="⭐" count={14} />
          <span className="celebrate__text">{t('games:newStar')}</span>
          <button
            type="button"
            className="celebrate__star celebrate__tap"
            onClick={onStarTap}
            aria-label={t('games:tapStar')}
            autoFocus
          >
            ⭐
          </button>
          <span className="celebrate__hint">{t('games:tapStar')}</span>
        </div>
      )}
      {levelToast && (
        <div className="toast" role="status">
          🎉 {t('world:companion.levelUp', { level: levelToast })}
        </div>
      )}
    </>
  );
}

/** The end-of-round card, shared by games and practice. */
export function RoundSummary({
  summary,
  onMap,
  onAgain,
  title,
}: {
  summary: RoundSummaryData;
  onMap(): void;
  onAgain?: () => void;
  title?: ReactNode;
}) {
  const { t } = useTranslation('games');
  const profile = useActiveProfile();
  const name = profile?.companion?.name ?? '';
  return (
    <div className="screen summary">
      <div className="summary__card card">
        <Burst emoji={summary.stars.length ? '⭐' : '💎'} count={12} />
        <h1>{title ?? t('roundDone')}</h1>
        {summary.stars.length > 0 && <p className="summary__star">⭐ {t('newStar')}</p>}
        <p className="summary__gems">💎 {t('roundGems', { gems: summary.gems })}</p>
        <p className="muted">
          {t('roundCorrect', { correct: summary.correctFirstTry, total: summary.total })}
        </p>
        {name && <Companion mood="cheer" name={name} size={140} />}
        <div className="row row--center">
          <Button size="lg" icon="🗺️" onClick={onMap}>
            {t('toMap')}
          </Button>
          {onAgain && (
            <Button variant="primary" size="lg" icon="↻" onClick={onAgain}>
              {t('playAgain')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
