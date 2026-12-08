import { useMemo, useRef, useState } from 'react';
import type { Rng } from '../../core/rng';
import type { Problem, SkillId } from '../../core/types';
import { sameLook } from '../../core/sameLook';
import { useTranslation } from 'react-i18next';
import { navigate } from '../../app/router';
import { useActiveProfile } from '../../app/store';
import { getGenerator } from '../../core/generators';
import {
  currentSkill,
  PLACEMENT_SKILLS,
  recordPlacement,
  startPlacement,
} from '../../core/placement';
import { createRng, seedFrom } from '../../core/rng';
import type { AttemptInput } from '../../core/attempts';
import { getProgress, saveProgress } from '../../storage';
import { Button } from '../../ui/Button';
import { islandsForPlacement } from '../adventure/world';
import { Companion } from '../companion/Companion';
import { useRecorder } from '../play/useRecorder';
import { PracticeShell } from '../practice/PracticeShell';
import { ProblemCard } from '../practice/ProblemCard';

/**
 * "Mapa del tesoro" (DESIGN §3.1): a short check that climbs the ladder and
 * opens the map up to where the kid needs to start. No help, no pressure:
 * "No lo sé" is always fine.
 */
export function Placement() {
  const { t, i18n } = useTranslation('world');
  const profile = useActiveProfile();
  const rec = useRecorder({ source: 'placement' });
  const rng = useMemo(() => createRng(seedFrom(Math.random)), []);
  const [state, setState] = useState(startPlacement);
  const [n, setN] = useState(0);
  const [result, setResult] = useState<string[] | null>(null);
  const last = useRef({ latency: 0, correct: false });
  const [problem, setProblem] = useState<Problem | null>(() =>
    makeProblem(rng, currentSkill(startPlacement()), undefined),
  );
  const skill = currentSkill(state);

  if (!profile) return null;
  const toMap = () => navigate(`/play/${profile.id}`);
  const name = profile.companion?.name ?? '';

  if (result) {
    return (
      <div className="screen summary">
        <div className="summary__card card">
          <h1>🗺️ {t('placement.done')}</h1>
          <p>{t('placement.opened', { count: result.length })}</p>
          <p className="placement__islands">
            {result.map((id) => t(`islands.${id as 'bay'}`)).join(' · ')}
          </p>
          {name && <Companion mood="cheer" name={name} size={140} />}
          <Button variant="primary" size="lg" icon="🗺️" onClick={toMap}>
            {t('placement.toMap')}
          </Button>
        </div>
      </div>
    );
  }
  if (!rec.ready || !problem || !skill) return <div className="screen" />;

  const finish = async (s: typeof state) => {
    const islands = islandsForPlacement(s.fluent, s.stoppedAt, s.stoppedAtB, s.stoppedAtC);
    const progress = await getProgress(profile.id);
    await saveProgress({
      ...progress,
      placement: {
        at: new Date().toISOString(),
        fluent: s.fluent,
        stoppedAt: s.stoppedAt,
        stoppedAtB: s.stoppedAtB,
        stoppedAtC: s.stoppedAtC,
      },
      placementSkipped: false,
    });
    setResult(islands);
  };

  return (
    <PracticeShell
      title={`🗺️ ${t('placement.title')}`}
      hud={rec.hud}
      current={Math.min(state.index + 1, PLACEMENT_SKILLS.length)}
      total={PLACEMENT_SKILLS.length}
      flagged={false}
      onFlagHard={null}
      onExit={toMap}
    >
      <p className="hint">{t('placement.intro')}</p>
      <ProblemCard
        key={n}
        problem={problem}
        rng={rng}
        support="numbers"
        helpDelayMs={null}
        answerMode={rec.answerMode}
        locale={i18n.language}
        game="placement"
        placement
        flagged={false}
        onAttempt={(a: AttemptInput) => {
          last.current = { latency: a.latencyMs, correct: a.correct };
          rec.onAttempt(a);
        }}
        onReplayWatched={() => undefined}
        onDone={() => {
          const next = recordPlacement(state, {
            correct: last.current.correct,
            latencyMs: last.current.latency,
          });
          setState(next);
          // A fresh problem every time, never the same one twice in a row.
          setProblem(makeProblem(rng, currentSkill(next), problem));
          setN(n + 1);
          if (next.done) void finish(next);
        }}
      />
      {rec.celebrations}
    </PracticeShell>
  );
}

function makeProblem(rng: Rng, skill: SkillId | null, last: Problem | undefined): Problem | null {
  if (!skill) return null;
  const gen = getGenerator(skill)!;
  let p = gen.generate(rng, gen.defaults);
  for (let i = 0; i < 20 && sameLook(p, last); i++) p = gen.generate(rng, gen.defaults);
  return p;
}
