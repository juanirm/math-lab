import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile } from '../../app/store';
import type { Attempt } from '../../core/attempts';
import { weakSkills } from '../../core/explore';
import { getGenerator } from '../../core/generators';
import type { Stars } from '../../core/mastery';
import { createRng, seedFrom } from '../../core/rng';
import { problemLook } from '../../core/sameLook';
import type { Problem, SkillId } from '../../core/types';
import { getProgress, listAttempts } from '../../storage';
import { ISLANDS, islandSkills, openIslands } from '../adventure/world';
import { RestScreen } from '../play/time';
import { RoundSummary, useRecorder, type RoundSummaryData } from '../play/useRecorder';
import { PracticeShell } from '../practice/PracticeShell';
import { ProblemCard } from '../practice/ProblemCard';

const SESSION = 8;

/**
 * "Lo que me cuesta" (GAMIFICATION §4): one tap, a short mixed session from
 * the kid's hardest skills, with boosted gems for choosing hard things.
 */
export function HardPractice() {
  const { t, i18n } = useTranslation(['world', 'games']);
  const profile = useActiveProfile();
  const rec = useRecorder({ source: 'explore', boostAll: true });
  const rng = useMemo(() => createRng(seedFrom(Math.random)), []);
  const [plan, setPlan] = useState<Problem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [firstTry, setFirstTry] = useState(0);
  const [flagged, setFlagged] = useState(false);
  const [summary, setSummary] = useState<RoundSummaryData | null>(null);
  const profileId = profile?.id;

  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;
    void (async () => {
      const [all, progress] = await Promise.all([listAttempts(profileId), getProgress(profileId)]);
      const bySkill: Partial<Record<SkillId, Attempt[]>> = {};
      for (const a of all) (bySkill[a.skill] ??= []).push(a);
      const best = progress.bestStars as Partial<Record<string, Stars>>;
      let skills = weakSkills(bySkill, best, new Date()).map((w) => w.skill);
      if (!skills.length) {
        // Nothing hard yet: the open skills with the fewest stars.
        const open = openIslands(progress, Object.keys(bySkill));
        skills = ISLANDS.filter((i) => open.has(i.id))
          .flatMap(islandSkills)
          .sort((a, b) => (best[a] ?? 0) - (best[b] ?? 0))
          .slice(0, 2);
      }
      const problems: Problem[] = [];
      const seen = new Set<string>();
      for (let i = 0; problems.length < SESSION && i < SESSION * 20; i++) {
        const gen = getGenerator(skills[i % skills.length]!);
        if (!gen) continue;
        const p = gen.generate(rng, gen.defaults);
        if (!seen.has(problemLook(p))) {
          seen.add(problemLook(p));
          problems.push(p);
        }
      }
      if (!cancelled) setPlan(problems);
    })();
    return () => {
      cancelled = true;
    };
  }, [profileId, rng]);

  if (!profile) return null;
  if (rec.timeUp) return <RestScreen />;
  const exit = () => navigate(`/play/${profile.id}`);
  if (summary) return <RoundSummary summary={summary} onMap={exit} title={t('explore.done')} />;
  if (!plan || !rec.ready) return <div className="screen" />;
  const problem = plan[index]!;

  return (
    <PracticeShell
      title={`💪 ${t('doors.hard')}`}
      hud={rec.hud}
      current={index + 1}
      total={plan.length}
      flagged={flagged}
      onFlagHard={() => {
        setFlagged(true);
        rec.onFlagHard(problem.skill);
      }}
      onExit={exit}
    >
      <ProblemCard
        key={index}
        problem={problem}
        rng={rng}
        support={rec.supportFor(problem.skill)}
        helpDelayMs={rec.helpDelayFor(problem.skill)}
        answerMode={rec.answerMode}
        locale={i18n.language}
        game="hard"
        flagged={flagged}
        onAttempt={rec.onAttempt}
        onReplayWatched={() => rec.onReplayWatched(problem.skill)}
        onDone={(correct) => {
          const first = firstTry + (correct ? 1 : 0);
          setFirstTry(first);
          setFlagged(false);
          if (index + 1 < plan.length) setIndex(index + 1);
          else rec.endRound(plan.length, first, setSummary);
        }}
      />
      {rec.celebrations}
    </PracticeShell>
  );
}
