import { PHONE_PORTRAIT, useMediaQuery } from '../../ui/useMediaQuery';

interface Jump {
  from: number;
  to: number;
}

interface Props {
  lo: number;
  hi: number;
  frog: number;
  jumps: readonly Jump[];
  /** Flag at the target (distance mode). */
  target?: number;
  /** Tap a landing spot (only ahead of the frog, up to `maxTo`). */
  onLand?: (n: number) => void;
  maxTo: number;
  /**
   * Only these points are drawn and can be landed on (2-digit lines, B2, B4,
   * B7); the line is to scale between lo and hi. Missing = every whole number.
   */
  spots?: readonly number[];
  /** Arcs drawn dashed: a hop we only imagine (compensation's rounding). */
  dashed?: readonly number[];
  label: string;
  format: (n: number) => string;
}

/** Open number line with a frog; every spot ahead is a big tap target. */
export function FrogLine({
  lo,
  hi,
  frog,
  jumps,
  target,
  onLand,
  maxTo,
  spots,
  dashed = [],
  label,
  format,
}: Props) {
  // On an upright phone a narrower drawing keeps the numbers and pads big.
  const phone = useMediaQuery(PHONE_PORTRAIT);
  const width = phone ? 420 : 720;
  const pad = phone ? 24 : 36;
  const y = 150;
  const step = (width - pad * 2) / (hi - lo);
  const x = (n: number) => pad + (n - lo) * step;
  return (
    <svg
      className="model frogline"
      viewBox={`0 0 ${width} 210`}
      width={width}
      height={210}
      role="img"
      aria-label={label}
    >
      <line className="nline__line" x1={pad - 20} x2={width - pad + 20} y1={y} y2={y} />
      {jumps.map((j, i) => {
        const x1 = x(j.from);
        const x2 = x(j.to);
        const mid = (x1 + x2) / 2;
        const rise = Math.min(110, 40 + Math.abs(x2 - x1) * 0.3);
        return (
          <g key={i} className={`nline__jump ${dashed.includes(i) ? 'is-dashed' : ''}`}>
            <path d={`M ${x1} ${y - 6} Q ${mid} ${y - rise * 2} ${x2} ${y - 6}`} pathLength={1} />
            <text x={mid} y={y - rise - 12} textAnchor="middle">
              {j.to >= j.from ? '+' : '−'}
              {format(Math.abs(j.to - j.from))}
            </text>
          </g>
        );
      })}
      {(spots ?? Array.from({ length: hi - lo + 1 }, (_, k) => lo + k)).map((n) => {
        const ahead = onLand && (maxTo >= frog ? n > frog && n <= maxTo : n < frog && n >= maxTo);
        return (
          <g
            key={n}
            className={`frogline__spot ${n % 10 === 0 ? 'is-ten' : ''} ${ahead ? 'is-tappable' : ''}`}
            onClick={ahead ? () => onLand(n) : undefined}
          >
            <rect
              x={x(n) - (spots ? 28 : step / 2)}
              y={y - 70}
              width={spots ? 56 : step}
              height={130}
              fill="transparent"
            />
            <line x1={x(n)} x2={x(n)} y1={y - 10} y2={y + 10} />
            <text x={x(n)} y={y + 40} textAnchor="middle">
              {format(n)}
            </text>
            {ahead && <circle className="frogline__pad" cx={x(n)} cy={y} r={phone ? 17 : 14} />}
          </g>
        );
      })}
      {target !== undefined && (
        <text className="frogline__flag" x={x(target)} y={y - 18} textAnchor="middle" fontSize={34}>
          🏁
        </text>
      )}
      <text
        className="frogline__frog"
        x={x(frog)}
        y={y - 14}
        textAnchor="middle"
        fontSize={44}
        style={{ transition: 'x var(--dur-med)' }}
      >
        🐸
      </text>
    </svg>
  );
}
