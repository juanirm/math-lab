interface Jump {
  from: number;
  to: number;
  label: string;
}

interface Props {
  min: number;
  max: number;
  /** Points to label on the line (an open line only shows the ones that matter). */
  marks: readonly number[];
  jumps?: readonly Jump[];
  /** Mark drawn bigger (usually 10, the ten we bridge through). */
  emphasize?: number | undefined;
  label: string;
  format?: (n: number) => string;
  width?: number;
}

/** Open number line with friendly jumps (8 → 10 → 13). */
export function NumberLine({
  min,
  max,
  marks,
  jumps = [],
  emphasize,
  label,
  format = String,
  width = 560,
}: Props) {
  const pad = 30;
  const y = 120;
  const x = (n: number) => pad + ((n - min) / Math.max(1, max - min)) * (width - pad * 2);
  return (
    <svg
      className="model nline"
      viewBox={`0 0 ${width} 170`}
      width={width}
      height={170}
      role="img"
      aria-label={label}
    >
      <line className="nline__line" x1={pad - 16} x2={width - pad + 16} y1={y} y2={y} />
      {jumps.map((j, i) => {
        const x1 = x(j.from);
        const x2 = x(j.to);
        const mid = (x1 + x2) / 2;
        const rise = Math.min(80, 30 + Math.abs(x2 - x1) * 0.35);
        return (
          <g key={i} className="nline__jump" style={{ animationDelay: `${i * 0.6}s` }}>
            <path d={`M ${x1} ${y - 4} Q ${mid} ${y - rise * 2} ${x2} ${y - 4}`} pathLength={1} />
            <text x={mid} y={y - rise - 10} textAnchor="middle">
              {j.label}
            </text>
          </g>
        );
      })}
      {marks.map((m) => (
        <g key={m} className={`nline__mark ${m === emphasize ? 'is-emph' : ''}`}>
          <line x1={x(m)} x2={x(m)} y1={y - 12} y2={y + 12} />
          <text x={x(m)} y={y + 38} textAnchor="middle">
            {format(m)}
          </text>
        </g>
      ))}
    </svg>
  );
}
