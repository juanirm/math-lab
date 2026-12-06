import type { TFunction } from 'i18next';
import type { Problem } from '../../core/types';

/** A problem as one line of text, for the parent (builder preview, results). */
export function problemText(problem: Problem, fmt: (n: number) => string): string {
  const p = problem.prompt;
  switch (p.kind) {
    case 'missing':
      return `${fmt(p.total)} = ${fmt(p.known)} + ?`;
    case 'binary':
      return `${fmt(p.a)} ${p.op === '+' ? '+' : '−'} ${fmt(p.b)} = ?`;
    case 'half':
      return `½ × ${fmt(p.n)} = ?`;
    case 'count':
      return `●×${fmt(p.n)} → ?`;
  }
}

/** "Puente del Diez · Sumar cruzando el 10" for a game block or map stage. */
export function stageName(t: TFunction<['homework', 'games']>, s: { game: string; level: string }) {
  const game = s.game as 'amigos';
  return `${t(`games:${game}.title`)} · ${t(`games:${game}.levels.${s.level as 'five'}`)}`;
}
