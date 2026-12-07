import { useTranslation } from 'react-i18next';
import { digitAt } from '../core/strategies';
import type { StrategyStep } from '../core/types';
import { placeShort } from './BaseTenBlocks';

interface Props {
  op: '+' | '-';
  a: number;
  b: number;
  /** The column steps done so far (from the trace, in order). */
  steps: readonly StrategyStep[];
  /** The column being worked now. */
  now?: number | null;
  /** Digits the kid typed for the column now (shown in the result row). */
  typing?: string;
  label: string;
  format?: (n: number) => string;
}

/**
 * A sum or subtraction in columns, as written in a Spanish notebook (B9):
 * place headers, carries (*llevadas*) small above the next column, borrowed
 * digits crossed out with the new one above, and in "me llevo una" the
 * small 10 next to the top digit and the +1 under the next column.
 */
export function ColumnBoard({ op, a, b, steps, now = null, typing = '', label }: Props) {
  const { i18n } = useTranslation();
  const cols = steps.filter((s) => s.t === 'col');
  const lastPlace = cols.at(-1)?.t === 'col' ? (cols.at(-1) as { place: number }).place : -1;
  const width = Math.max(String(a).length, String(b).length, lastPlace + 1, (now ?? 0) + 1);
  const places = Array.from({ length: width }, (_, i) => width - 1 - i);
  const carryAbove = new Map<number, number>();
  const plusBelow = new Map<number, number>();
  const tenBefore = new Set<number>();
  const newTop = new Map<number, number>();
  const result = new Map<number, number>();
  for (const s of steps) {
    if (s.t === 'col') {
      result.set(s.place, s.digit);
      if (s.op === '+' && s.carry) carryAbove.set(s.place + 1, s.carry);
      if (s.op === '-' && s.carry) {
        tenBefore.add(s.place);
        plusBelow.set(s.place + 1, s.carry);
      }
    }
    if (s.t === 'borrow') {
      newTop.set(s.place, (newTop.get(s.place) ?? s.top) + 10);
      newTop.set(s.place + 1, (newTop.get(s.place + 1) ?? s.nextTop) - 1);
    }
  }
  const cell = (p: number, n: number, k: string, cls = '') => (
    <span key={k} className={`colb__cell ${cls} ${p === now ? 'is-now' : ''}`}>
      {p < String(n).length ? digitAt(n, p) : ''}
    </span>
  );
  return (
    <div className="colb" role="img" aria-label={label} style={{ ['--cols' as string]: width + 1 }}>
      <span className="colb__op" />
      {places.map((p) => (
        <span key={`h${p}`} className={`colb__head ${p === now ? 'is-now' : ''}`}>
          {placeShort(i18n.language, p)}
        </span>
      ))}
      <span className="colb__op" />
      {places.map((p) => (
        <span key={`c${p}`} className="colb__carry">
          {carryAbove.get(p) ?? (newTop.has(p) ? newTop.get(p) : '')}
        </span>
      ))}
      <span className="colb__op" />
      {places.map((p) =>
        cell(
          p,
          a,
          `a${p}`,
          `${newTop.has(p) ? 'is-crossed' : ''} ${tenBefore.has(p) ? 'has-ten' : ''}`,
        ),
      )}
      <span className="colb__op">{op === '+' ? '+' : '−'}</span>
      {places.map((p) => (
        <span key={`b${p}`} className={`colb__cell ${p === now ? 'is-now' : ''}`}>
          {p < String(b).length ? digitAt(b, p) : ''}
          {plusBelow.has(p) && <sup className="colb__plus">+{plusBelow.get(p)}</sup>}
        </span>
      ))}
      <span className="colb__rule" />
      <span className="colb__op" />
      {places.map((p) => (
        <span key={`r${p}`} className={`colb__cell colb__res ${p === now ? 'is-now' : ''}`}>
          {result.has(p) && !(p > 0 && places.every((q) => q < p || !result.get(q)))
            ? result.get(p)
            : p === now
              ? typing || '?'
              : ''}
        </span>
      ))}
    </div>
  );
}
