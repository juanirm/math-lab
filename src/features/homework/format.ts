import type { TFunction } from 'i18next';
import type { Problem } from '../../core/types';

/** Place initials as written in Spanish schools (UM, C, D, U). */
const PLACE_LETTER = ['U', 'D', 'C', 'UM'] as const;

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
    case 'build':
      return `${p.counts.map((c) => `${fmt(c.count)}${PLACE_LETTER[c.place]}`).join(' + ')} = ?`;
    case 'digit':
      return `${fmt(p.n)} → ${PLACE_LETTER[p.place]}?`;
    case 'sequence':
      return `${p.terms.map(fmt).join(', ')}, ?`;
    case 'locate':
      return `${fmt(p.min)} ··· ${fmt(p.n)}? ··· ${fmt(p.max)}`;
    case 'column':
      return `${fmt(p.a)} ${p.op === '+' ? '+' : '−'} ${fmt(p.b)} = ? ▥`;
    case 'groups':
      return `${fmt(p.groups)} × ${fmt(p.size)} = ? ●`;
    case 'times':
      return `${fmt(p.a)} × ${fmt(p.b)} = ?`;
    case 'divide':
      return p.form === 'casita' ? `${fmt(p.a)} ⌊${fmt(p.b)}` : `${fmt(p.a)} ÷ ${fmt(p.b)} = ?`;
  }
}

/** "Puente del Diez · Sumar cruzando el 10" for a game block or map stage. */
export function stageName(t: TFunction<['homework', 'games']>, s: { game: string; level: string }) {
  const game = s.game as 'amigos';
  return `${t(`games:${game}.title`)} · ${t(`games:${game}.levels.${s.level as 'five'}`)}`;
}
