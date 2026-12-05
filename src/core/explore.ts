import type { Attempt } from './attempts';
import { countingSignal, skillMastery, type Stars } from './mastery';
import type { SkillId } from './types';

/**
 * "Lo que me cuesta" (GAMIFICATION §4): pick the kid's hardest skills from
 * the attempt log: flagged "¡Me cuesta!", low accuracy, counting suspected,
 * or dusty (mastered but not practised for a week).
 */
export interface WeakSkill {
  skill: SkillId;
  score: number;
  reasons: ('flagged' | 'accuracy' | 'counting' | 'dusty')[];
}

const DAY = 24 * 60 * 60 * 1000;

export function weakSkills(
  bySkill: Partial<Record<SkillId, Attempt[]>>,
  best: Partial<Record<string, Stars>>,
  now: Date,
  max = 3,
): WeakSkill[] {
  const out: WeakSkill[] = [];
  for (const [skill, attempts] of Object.entries(bySkill) as [SkillId, Attempt[]][]) {
    if (!attempts?.length) continue;
    const reasons: WeakSkill['reasons'] = [];
    let score = 0;
    if (attempts.slice(-30).some((a) => a.flaggedHard)) {
      reasons.push('flagged');
      score += 3;
    }
    const m = skillMastery(skill, attempts);
    if (attempts.length >= 5 && m.accuracy < 0.8) {
      reasons.push('accuracy');
      score += 2;
    }
    if (countingSignal(attempts).suspected) {
      reasons.push('counting');
      score += 2;
    }
    const last = new Date(attempts.at(-1)!.at).getTime();
    if ((best[skill] ?? 0) >= 3 && now.getTime() - last > 7 * DAY) {
      reasons.push('dusty');
      score += 1;
    }
    if (score > 0) out.push({ skill, score, reasons });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, max);
}
