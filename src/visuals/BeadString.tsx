import type { ModelMode } from './types';

interface Props {
  /** Beads pushed to the left (the value shown). */
  value: number;
  total?: 10 | 20;
  mode?: ModelMode;
  onChange?: (value: number) => void;
  label: string;
}

/**
 * A bead string / rekenrek: groups of 5 in alternating colours and shapes
 * (round blue, square orange), like the Spanish ábaco (LEARNING §3).
 * Tapping a bead moves it and every bead before it (objects mode).
 */
export function BeadString({ value, total = 20, mode = 'picture', onChange, label }: Props) {
  const bead = 34;
  const gapGroups = 6;
  const slack = bead * 3; // empty wire between the moved beads and the rest
  const groupGap = (i: number) => Math.floor(i / 5) * gapGroups;
  const w = total * bead + (total / 5) * gapGroups + slack + 24;
  const h = bead + 28;
  const interactive = mode === 'objects' && !!onChange;
  const xOf = (i: number) => 12 + i * bead + groupGap(i) + (i >= value ? slack : 0);
  return (
    <svg
      className={`model beads ${interactive ? 'is-interactive' : ''}`}
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      role="img"
      aria-label={label}
    >
      <line className="beads__wire" x1={4} x2={w - 4} y1={h / 2} y2={h / 2} />
      {Array.from({ length: total }, (_, i) => {
        const kind = Math.floor(i / 5) % 2 === 0 ? 'a' : 'b';
        const x = xOf(i);
        const cy = h / 2;
        const tap = interactive ? () => onChange(i < value ? i : i + 1) : undefined;
        return (
          <g key={i} className={`bead bead--${kind} ${i < value ? 'is-moved' : ''}`} onClick={tap}>
            <rect className="bead__hit" x={x} y={0} width={bead} height={h} />
            {kind === 'a' ? (
              <circle cx={x + bead / 2} cy={cy} r={bead / 2 - 2} />
            ) : (
              <rect x={x + 3} y={cy - bead / 2 + 3} width={bead - 6} height={bead - 6} rx={7} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
