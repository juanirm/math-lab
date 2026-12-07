import type { TFunction } from 'i18next';
import { digitalTime } from '../../core/clock';
import { isCountQuestion, type GeoQuestion } from '../../core/geometry';
import { PAIR, unitOf } from '../../core/measure';
import type { Problem } from '../../core/types';

/** Place initials as written in Spanish schools (UM, C, D, U). */
const PLACE_LETTER = ['U', 'D', 'C', 'UM'] as const;

/** Money problems (Track D) are in cents. */
export const isMoney = (problem: Pick<Problem, 'prompt'>) =>
  ['money', 'pay', 'change'].includes(problem.prompt.kind);

/** A problem as one line of text, for the parent (builder preview, results). */
export function problemText(
  problem: Problem,
  fmt: (n: number) => string,
  money: (cents: number) => string = (c) => `${fmt(c / 100)} €`,
): string {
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
    case 'money':
      return `${p.items.map(money).join(' + ')} = ?`;
    case 'pay':
      return `🪙 → ${money(p.price)}`;
    case 'change':
      return `${money(p.paid)} − ${money(p.price)} = ?`;
    case 'clock':
      return `🕒 ${digitalTime(p.time)} → ?`;
    case 'setClock':
      return `${digitalTime(p.time)} → 🕒`;
    case 'duration':
      return `${digitalTime(p.start)} → ${digitalTime(p.end)} = ? min`;
    case 'later':
      return `${digitalTime(p.start)} + ${p.minutes} min = ?`;
    case 'shape':
      return `${SHAPE_ICON[p.ask]} ?`;
    case 'ruler':
      return `📏 ${fmt(p.from)} → ${fmt(p.to)} = ? cm`;
    case 'unit':
      return `${fmt(p.value)} ? (${p.options.map((o) => unitOf(o)).join(', ')})`;
    case 'jug':
      return `🫗 ${fmt(p.ml)}? ml`;
    case 'weights':
      return `⚖️ ${p.items.map((g) => `${fmt(g)} g`).join(' + ')} = ?`;
    case 'convert': {
      const { big, small } = PAIR[p.quantity];
      if (p.to === 'big') return `${fmt(p.small)} ${small} = ? ${big}`;
      const amount = p.part
        ? `${p.part === 2 ? '½' : '¼'} ${big}`
        : [p.big ? `${fmt(p.big)} ${big}` : '', p.small ? `${fmt(p.small)} ${small}` : '']
            .filter(Boolean)
            .join(' ');
      return `${amount} = ? ${small}`;
    }
    case 'fill': {
      const { big, small, factor } = PAIR[p.quantity];
      return `${fmt(p.have)} ${small} + ? = ${fmt(p.target / factor)} ${big}`;
    }
  }
}

/** One picture per kind of geometry question, for the parent's one-line text. */
const SHAPE_ICON: Record<GeoQuestion, string> = {
  line: '〰️',
  position: '🛤️',
  angle: '📐',
  polygon: '🔷',
  sides: '🔷',
  countSides: '🔷 #',
  countVertices: '🔷 #',
  triSides: '🔺',
  triAngles: '🔺',
  quad: '🟪',
  quadFamily: '🟪',
  countRight: '🟪 ∟ #',
  countParallel: '🟪 ∥ #',
};

/** How an answer (or a kid's response) is written for the parent. */
export function answerText(
  problem: Problem,
  n: number,
  fmt: (n: number) => string,
  money: (cents: number) => string,
  /** Geometry names (Track F): the name of a GEO code. */
  geo?: (code: number) => string,
): string {
  if (isMoney(problem)) return money(n);
  const q = problem.prompt;
  if (q.kind === 'shape' && !isCountQuestion(q.ask) && geo) return geo(n);
  const k = problem.prompt.kind;
  if (k === 'clock' || k === 'setClock' || k === 'later') return digitalTime(n);
  if (k === 'duration') return `${fmt(n)} min`;
  if (q.kind === 'unit') return `${fmt(q.value)} ${unitOf(n) ?? '?'}`;
  if (q.kind === 'convert' && q.to === 'big') return `${fmt(n)} ${PAIR[q.quantity].big}`;
  if (q.kind === 'convert' || q.kind === 'fill') return `${fmt(n)} ${PAIR[q.quantity].small}`;
  if (k === 'ruler') return `${fmt(n)} cm`;
  if (k === 'jug') return `${fmt(n)} ml`;
  if (k === 'weights') return `${fmt(n)} g`;
  return fmt(n);
}

/** "Puente del Diez · Sumar cruzando el 10" for a game block or map stage. */
export function stageName(t: TFunction<['homework', 'games']>, s: { game: string; level: string }) {
  const game = s.game as 'amigos';
  return `${t(`games:${game}.title`)} · ${t(`games:${game}.levels.${s.level as 'five'}`)}`;
}
