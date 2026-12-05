import { Counter } from './Counter';

/** Dice positions on a 3×3 grid, for 1–5. */
const DICE: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [2, 0],
    [0, 2],
    [2, 2],
  ],
  5: [
    [0, 0],
    [2, 0],
    [1, 1],
    [0, 2],
    [2, 2],
  ],
};

/**
 * A quantity as dot patterns (LEARNING §3): dice patterns up to 5, then "five
 * and some", the second group in the other colour and shape. Never 10 loose
 * identical dots to count one by one.
 */
export function Dots({ n, label, size = 220 }: { n: number; label: string; size?: number }) {
  const groups = n <= 5 ? [n] : [5, n - 5];
  const cell = 34;
  const box = cell * 3 + 20;
  const w = groups.length * box + (groups.length - 1) * 24;
  return (
    <svg
      className="model dots"
      viewBox={`0 0 ${w} ${box}`}
      width={(size * w) / box / (groups.length > 1 ? 1.4 : 1)}
      height={size / (groups.length > 1 ? 1.4 : 1)}
      role="img"
      aria-label={label}
    >
      {groups.map((g, gi) => {
        const x0 = gi * (box + 24);
        return (
          <g key={gi}>
            <rect
              className="dots__card"
              x={x0 + 2}
              y={2}
              width={box - 4}
              height={box - 4}
              rx={16}
            />
            {DICE[g]!.map(([cx, cy], i) => (
              <Counter
                key={i}
                kind={gi === 0 ? 'a' : 'b'}
                cx={x0 + 10 + cx * cell + cell / 2}
                cy={10 + cy * cell + cell / 2}
                r={13}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
