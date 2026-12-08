import { useEffect, useState } from 'react';
import { ageInMonths, slowAreas } from '../../core/helpTiming';
import type { Stars } from '../../core/mastery';
import { kidReport } from '../../core/report';
import { skillRows, type SkillRow, type SkillStatus } from '../../core/skillTable';
import { getKidSettings, getProgress, listAttempts } from '../../storage';

export const STATUS_ICON: Record<SkillStatus, string> = {
  struggling: '🆘',
  ready: '🌱',
  learning: '🚶',
  mastered: '🏆',
  early: '⏳',
};
/** The table for one kid; with no kids yet, every skill as never played. */
export function useSkillRows(profileId: string | null): SkillRow[] | null {
  const [data, setData] = useState<{ id: string | null; rows: SkillRow[] } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!profileId) {
        if (!cancelled) setData({ id: null, rows: skillRows([], {}) });
        return;
      }
      const now = new Date();
      const [attempts, progress, kid] = await Promise.all([
        listAttempts(profileId),
        getProgress(profileId),
        getKidSettings(profileId),
      ]);
      const best = progress.bestStars as Partial<Record<string, Stars>>;
      const age = kid.birth ? ageInMonths(kid.birth, now) : null;
      const slow = slowAreas(attempts, age, { limit: 99 }).map((a) => a.skill);
      if (!cancelled)
        setData({ id: profileId, rows: skillRows(kidReport(attempts, best, now), best, slow) });
    })();
    return () => {
      cancelled = true;
    };
  }, [profileId]);
  return data && data.id === profileId ? data.rows : null;
}
