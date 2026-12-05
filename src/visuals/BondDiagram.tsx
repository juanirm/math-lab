interface Props {
  whole: number | null;
  parts: [number | null, number | null];
  /** Which circle glows: 'whole', 0 or 1. */
  highlight?: 'whole' | 0 | 1;
  label: string;
  format?: (n: number) => string;
}

/** Number bond: the whole on top, the two parts below (holds parts in view, low WM load). */
export function BondDiagram({ whole, parts, highlight, label, format = String }: Props) {
  const show = (n: number | null) => (n === null ? '?' : format(n));
  const circle = (
    cx: number,
    cy: number,
    r: number,
    v: number | null,
    hl: boolean,
    cls: string,
  ) => (
    <g
      className={`bond__node ${cls} ${hl ? 'is-highlight' : ''} ${v === null ? 'is-unknown' : ''}`}
    >
      <circle cx={cx} cy={cy} r={r} />
      <text x={cx} y={cy} dominantBaseline="central" textAnchor="middle">
        {show(v)}
      </text>
    </g>
  );
  return (
    <svg
      className="model bond"
      viewBox="0 0 240 200"
      width={240}
      height={200}
      role="img"
      aria-label={label}
    >
      <line className="bond__line" x1={120} y1={60} x2={60} y2={145} />
      <line className="bond__line" x1={120} y1={60} x2={180} y2={145} />
      {circle(120, 52, 44, whole, highlight === 'whole', 'bond__whole')}
      {circle(58, 150, 38, parts[0], highlight === 0, 'bond__part')}
      {circle(182, 150, 38, parts[1], highlight === 1, 'bond__part')}
    </svg>
  );
}
