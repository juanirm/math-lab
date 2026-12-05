import type { CounterKind, ModelMode } from './types';
import { Counter } from './Counter';

export interface TenFrameProps {
  /** One entry per cell, filled left to right, top row first (5-structured). */
  cells: readonly (CounterKind | null)[];
  mode?: ModelMode;
  /** Tap a cell (objects mode). */
  onCellTap?: (index: number) => void;
  /** Cells drawn with a dashed outline ("to fill"). */
  ghost?: readonly number[];
  /** Cells that glow (e.g. the counters that made ten). */
  highlight?: readonly number[];
  /** Cells whose counters just arrived (pop animation). */
  popped?: readonly number[];
  label: string;
  /** Cell size in px (min 56 for touch targets). */
  cell?: number;
}

/** A 2×5 ten-frame (or 1×5 five-frame when cells.length is 5). */
export function TenFrame({
  cells,
  mode = 'picture',
  onCellTap,
  ghost = [],
  highlight = [],
  popped = [],
  label,
  cell = 64,
}: TenFrameProps) {
  const cols = 5;
  const rows = Math.ceil(cells.length / cols);
  const pad = 6;
  const w = cols * cell + pad * 2;
  const h = rows * cell + pad * 2;
  const interactive = mode === 'objects' && !!onCellTap;
  return (
    <svg
      className={`model tenframe ${interactive ? 'is-interactive' : ''}`}
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      role="img"
      aria-label={label}
    >
      <rect className="tenframe__bg" x={2} y={2} width={w - 4} height={h - 4} rx={14} />
      {cells.map((c, i) => {
        const x = pad + (i % cols) * cell;
        const y = pad + Math.floor(i / cols) * cell;
        const cx = x + cell / 2;
        const cy = y + cell / 2;
        return (
          <g
            key={i}
            className={`tenframe__cell ${highlight.includes(i) ? 'is-highlight' : ''}`}
            onClick={interactive ? () => onCellTap(i) : undefined}
          >
            <rect
              className="tenframe__slot"
              x={x + 2}
              y={y + 2}
              width={cell - 4}
              height={cell - 4}
              rx={8}
            />
            {ghost.includes(i) && !c && (
              <circle className="tenframe__ghost" cx={cx} cy={cy} r={cell * 0.3} />
            )}
            {c && (
              <Counter
                key={`${i}-${c}`}
                kind={c}
                cx={cx}
                cy={cy}
                r={cell * 0.32}
                pop={popped.includes(i)}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
