import { Counter } from './Counter';
import type { CounterKind } from './types';

interface Props {
  rows: number;
  cols: number;
  /**
   * Column bands, left to right, in alternating colours and shapes: [5, 2]
   * shows ×7 as ×5 + ×2. Missing = one band.
   */
  bands?: readonly number[];
  /** Extra columns at the right drawn faded (×9 drawn as ×10 with one column taken away). */
  faded?: number;
  /** Draw each row as its own basket (equal groups, C1). */
  groups?: boolean;
  /** A cut after this many rows (splitting arrays, C6). */
  split?: number | null;
  /** Rows counted so far (skip counting): these glow and show their running total. */
  lit?: number;
  /** Running totals at the end of each lit row: 3, 6, 9… */
  tally?: boolean;
  /** Tap a row (objects level). */
  onRowTap?: (row: number) => void;
  label: string;
  format?: (n: number) => string;
}

const CELL = 34;
const GAP = 4;

/**
 * Arrays (DESIGN §4.2): `rows` rows of `cols` counters, read as rows × cols.
 * Bands colour the columns by a table's trick; a cut splits the rows; lit
 * rows show skip counting. Counters keep the 5-structure: after every 5
 * rows, and every 5 columns (or at each band's edge), there is a wider gap.
 */
export function ArrayGrid({
  rows,
  cols,
  bands,
  faded = 0,
  groups,
  split = null,
  lit = 0,
  tally,
  onRowTap,
  label,
  format = String,
}: Props) {
  const all = cols + faded;
  const bandOf = (c: number): CounterKind => {
    let edge = 0;
    for (const [i, w] of (bands ?? [cols]).entries()) {
      edge += w;
      if (c < edge) return i % 2 === 0 ? 'a' : 'b';
    }
    return 'a';
  };
  // Wider gaps every 5 columns, or at the trick's band edges when there are bands.
  const edges: number[] = [];
  if (bands && bands.length > 1) bands.reduce((e, w) => (edges.push(e + w), e + w), 0);
  const gapsBefore = (c: number) =>
    edges.length ? edges.filter((e) => e <= c && e < cols).length : Math.floor(c / 5);
  const colX = (c: number) => c * (CELL + GAP) + gapsBefore(c) * 8 + (groups ? 10 : 4);
  const rowGap = groups ? 14 : 4;
  const rowY = (r: number) =>
    r * (CELL + rowGap) +
    Math.floor(r / 5) * (groups ? 0 : 8) +
    (split !== null && r >= split ? 18 : 0) +
    4;
  const width = colX(all - 1) + CELL + (groups ? 10 : 4) + (tally ? 56 : 0);
  const height = rowY(rows - 1) + CELL + (groups ? 8 : 4);
  const interactive = !!onRowTap;
  return (
    <svg
      className={`model arraygrid ${interactive ? 'is-interactive' : ''}`}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={label}
    >
      {Array.from({ length: rows }, (_, r) => {
        const y = rowY(r);
        const on = r < lit;
        return (
          <g
            key={r}
            className={`arraygrid__row ${on ? 'is-lit' : ''}`}
            onClick={interactive ? () => onRowTap(r) : undefined}
          >
            {(groups || interactive) && (
              <rect
                className={groups ? 'arraygrid__basket' : 'arraygrid__hit'}
                x={2}
                y={y - (groups ? 4 : 2)}
                width={colX(all - 1) + CELL + (groups ? 6 : 2)}
                height={CELL + (groups ? 8 : 4)}
                rx={groups ? 14 : 6}
              />
            )}
            {Array.from({ length: all }, (_, c) => {
              const cx = colX(c) + CELL / 2;
              const cy = y + CELL / 2;
              return c < cols ? (
                <Counter key={c} kind={bandOf(c)} cx={cx} cy={cy} r={CELL * 0.38} />
              ) : (
                <circle key={c} className="arraygrid__faded" cx={cx} cy={cy} r={CELL * 0.38} />
              );
            })}
            {tally && on && (
              <text className="arraygrid__tally" x={width - 50} y={y + CELL * 0.72}>
                {format(cols * (r + 1))}
              </text>
            )}
          </g>
        );
      })}
      {split !== null && split > 0 && split < rows && (
        <line
          className="arraygrid__cut"
          x1={0}
          x2={colX(all - 1) + CELL + 8}
          y1={rowY(split) - 11}
          y2={rowY(split) - 11}
        />
      )}
    </svg>
  );
}
