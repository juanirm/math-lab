import { useEffect, useState } from 'react';
import { ageInMonths, slowAreas } from '../../core/helpTiming';
import type { Stars } from '../../core/mastery';
import { kidReport } from '../../core/report';
import { skillRows, type SkillRow, type SkillStatus } from '../../core/skillTable';
import { progressSource } from '../../family/progress';
import { getKidSettings } from '../../storage';

export const STATUS_ICON: Record<SkillStatus, string> = {
  struggling: '🆘',
  ready: '🌱',
  learning: '🚶',
  mastered: '🏆',
  early: '⏳',
};
/**
 * One kid's skill table. On the parents' computer it reads the tablet's
 * progress snapshot when there is one (FAMILY-SYNC §11).
 */
export async function kidSkillRows(profileId: string, now = new Date()): Promise<SkillRow[]> {
  const [src, kid] = await Promise.all([progressSource(profileId), getKidSettings(profileId)]);
  const best = src.bestStars as Partial<Record<string, Stars>>;
  const age = kid.birth ? ageInMonths(kid.birth, now) : null;
  const slow = slowAreas(src.attempts, age, { limit: 99 }).map((a) => a.skill);
  return skillRows(kidReport(src.attempts, best, now), best, slow);
}

/** The table for one kid; with no kids yet, every skill as never played. */
export function useSkillRows(profileId: string | null): SkillRow[] | null {
  const [data, setData] = useState<{ id: string | null; rows: SkillRow[] } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void (profileId ? kidSkillRows(profileId) : Promise.resolve(skillRows([], {}))).then((rows) => {
      if (!cancelled) setData({ id: profileId, rows });
    });
    return () => {
      cancelled = true;
    };
  }, [profileId]);
  return data && data.id === profileId ? data.rows : null;
}
