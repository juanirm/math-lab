import type { CounterKind } from './types';

interface Props {
  kind: CounterKind;
  cx: number;
  cy: number;
  r: number;
  /** Animate in (pop). */
  pop?: boolean;
  className?: string;
}

/** A counter: blue circle or orange square with an inner ring, so colour is never the only cue. */
export function Counter({ kind, cx, cy, r, pop, className = '' }: Props) {
  const cls = `counter counter--${kind} ${pop ? 'counter--pop' : ''} ${className}`;
  if (kind === 'a') {
    return (
      <g className={cls} style={{ transformOrigin: `${cx}px ${cy}px` }}>
        <circle cx={cx} cy={cy} r={r} />
      </g>
    );
  }
  const s = r * 1.75;
  return (
    <g className={cls} style={{ transformOrigin: `${cx}px ${cy}px` }}>
      <rect x={cx - s / 2} y={cy - s / 2} width={s} height={s} rx={r * 0.35} />
      <rect
        className="counter__ring"
        x={cx - s / 4}
        y={cy - s / 4}
        width={s / 2}
        height={s / 2}
        rx={r * 0.15}
      />
    </g>
  );
}
