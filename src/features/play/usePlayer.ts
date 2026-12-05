import { useCallback, useEffect, useState } from 'react';
import { balance, levelForXp } from '../../core/rewards';
import { getProgress, listRewards, type ProgressRecord } from '../../storage';

interface PlayerState {
  gems: number;
  xp: number;
  progress: ProgressRecord;
}

async function load(profileId: string): Promise<PlayerState> {
  const [rewards, progress] = await Promise.all([listRewards(profileId), getProgress(profileId)]);
  return { gems: balance(rewards, 'gems'), xp: balance(rewards, 'xp'), progress };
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
