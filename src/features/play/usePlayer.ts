import { useCallback, useEffect, useState } from 'react';
import { balance, levelForXp } from '../../core/rewards';
import { getProgress, listAttempts, listRewards, type ProgressRecord } from '../../storage';

interface PlayerState {
  gems: number;
  xp: number;
  progress: ProgressRecord;
  /** Skills with at least one attempt (islands reached by playing stay open). */
  playedSkills: string[];
}

async function load(profileId: string): Promise<PlayerState> {
  const [rewards, progress, attempts] = await Promise.all([
    listRewards(profileId),
    getProgress(profileId),
    listAttempts(profileId),
  ]);
  return {
    gems: balance(rewards, 'gems'),
    xp: balance(rewards, 'xp'),
    progress,
    playedSkills: [
      ...new Set(attempts.filter((a) => a.source !== 'placement').map((a) => a.skill)),
    ],
  };
}

/** Gems, XP level and progress for the kid's HUD and map. */
export function usePlayer(profileId: string) {
  const [state, setState] = useState<PlayerState | null>(null);
  useEffect(() => {
    let cancelled = false;
    void load(profileId).then((s) => !cancelled && setState(s));
    return () => {
      cancelled = true;
    };
  }, [profileId]);
  const reload = useCallback(() => load(profileId).then(setState), [profileId]);
  return { state, level: state ? levelForXp(state.xp) : null, reload };
}
