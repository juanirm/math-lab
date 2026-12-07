interface ClockProps {
  /**
   * Minutes since 12:00 on the dial (core/clock.ts). It can grow past 12:59
   * or go below 1:00: the hands just keep turning, so turning the knob never
   * makes them spin back the long way.
   */
  time: number;
  /** The hand the help is talking about, drawn brighter. */
  highlight?: 'hour' | 'minute' | null;
  /** Label the first `fives` five-minute marks outside the dial (5, 10, 15…). */
  fives?: number;
  /** Show every five-minute label, dim, so the kid can count by fives. */
  fivesRing?: boolean;
  /** Which hands are drawn: a help for setting the clock adds them one by one. */
  hands?: 'both' | 'hour' | 'none';
  label: string;
}

const C = 120;
const polar = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
};

/**
 * A clock with hands (Track E). The short hand is thick and blue, the long
 * hand thin and orange, the same in every picture and caption. The hour
 * hand moves with the minutes, like a real clock: at 2:45 it is almost at
 * the 3.
 */
export function Clock({
  time,
  highlight = null,
  fives = 0,
  fivesRing = false,
  hands = 'both',
  label,
}: ClockProps) {
  const minuteDeg = time * 6;
  const hourDeg = time * 0.5;
  const ring = fivesRing || fives > 0;
  return (
    <svg
      className={`model clockface ${ring ? 'has-ring' : ''}`}
      viewBox={ring ? '-22 -22 284 284' : '0 0 240 240'}
      role="img"
      aria-label={label}
    >
      <circle className="clockface__rim" cx={C} cy={C} r={114} />
      <circle className="clockface__face" cx={C} cy={C} r={106} />
      {Array.from({ length: 60 }, (_, i) => {
        const big = i % 5 === 0;
        const a = polar(i * 6, 104);
        const b = polar(i * 6, big ? 92 : 98);
        return (
          <line
            key={i}
            className={`clockface__tick ${big ? 'is-five' : ''} ${i > 0 && i <= fives * 5 && big ? 'is-lit' : ''}`}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
          />
        );
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const p = polar(n * 30, 76);
        return (
          <text key={n} className="clockface__num" x={p.x} y={p.y} dy="0.36em">
            {n}
          </text>
        );
      })}
      {ring &&
        Array.from({ length: 12 }, (_, i) => {
          const k = i + 1;
          const p = polar(k * 30, 126);
          return (
            <text
              key={k}
              className={`clockface__five ${k <= fives ? 'is-lit' : ''}`}
              x={p.x}
              y={p.y}
              dy="0.36em"
            >
              {k === 12 ? 0 : k * 5}
            </text>
          );
        })}
      {hands !== 'none' && (
        <g
          className={`clockface__hand clockface__hand--hour ${highlight === 'hour' ? 'is-on' : ''} ${highlight === 'minute' ? 'is-off' : ''}`}
          style={{ transform: `rotate(${hourDeg}deg)` }}
        >
          <line x1={C} y1={C + 12} x2={C} y2={C - 54} />
        </g>
      )}
      {hands === 'both' && (
        <g
          className={`clockface__hand clockface__hand--minute ${highlight === 'minute' ? 'is-on' : ''} ${highlight === 'hour' ? 'is-off' : ''}`}
          style={{ transform: `rotate(${minuteDeg}deg)` }}
        >
          <line x1={C} y1={C + 16} x2={C} y2={C - 88} />
        </g>
      )}
      <circle className="clockface__pin" cx={C} cy={C} r={7} />
    </svg>
  );
}

/** A digital clock: 3:15. */
export function DigitalClock({ text, label }: { text: string; label?: string }) {
  return (
    <span className="digiclock" role="img" aria-label={label ?? text}>
      {text}
    </span>
  );
}
