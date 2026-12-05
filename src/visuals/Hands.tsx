import type { ModelMode } from './types';

interface Props {
  /** Raised fingers, 0–10: the left hand first (5 + 5). */
  value: number;
  mode?: ModelMode;
  onChange?: (value: number) => void;
  label: string;
}

/**
 * Two hands, 5 + 5 (LEARNING §3: fingers linked to the ten-frame). Left hand
 * fingers are blue, right hand orange, matching the frame's two fives.
 */
/** thumb, index, middle, ring, little */
const FINGER_HEIGHT = [52, 86, 92, 84, 70];

export function Hands({ value, mode = 'picture', onChange, label }: Props) {
  const interactive = mode === 'objects' && !!onChange;
  return (
    <svg
      className={`model hands ${interactive ? 'is-interactive' : ''}`}
      viewBox="0 0 400 190"
      width={400}
      height={190}
      role="img"
      aria-label={label}
    >
      {[0, 1].map((h) => (
        <g key={h} transform={`translate(${h === 0 ? 10 : 210} 0)`}>
          <rect className="hand__palm" x={22} y={95} width={136} height={88} rx={34} />
          {[0, 1, 2, 3, 4].map((f) => {
            // f = 0 is the thumb: counting starts at the thumb on each hand.
            // Palms face us, so both thumbs point to the middle.
            const order = h === 0 ? 4 - f : f;
            const index = h * 5 + f;
            const up = index < value;
            const isThumb = f === 0;
            const x = 26 + order * 27;
            const height = FINGER_HEIGHT[f]!;
            const top = up ? 104 - height : 86;
            const tap = interactive ? () => onChange(index < value ? index : index + 1) : undefined;
            return (
              <g key={f} onClick={tap} className="hand__finger-hit">
                <rect x={x - 3} y={0} width={30} height={110} fill="transparent" />
                <rect
                  className={`hand__finger ${up ? `is-up hand__finger--${h === 0 ? 'a' : 'b'}` : ''}`}
                  x={x}
                  y={isThumb && up ? top + 30 : top}
                  width={24}
                  height={up ? height : 22}
                  rx={12}
                />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
