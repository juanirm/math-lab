import { useRef } from 'react';
import { PHONE_PORTRAIT, useMediaQuery } from '../ui/useMediaQuery';

interface Props {
  min: number;
  max: number;
  /** Where the kid's marker is (null = not dropped yet). */
  value: number | null;
  /** The right spot, shown after the answer. */
  target?: number | null;
  /** Labels shown after the answer (landmarks: 50, the tens around the target). */
  landmarks?: readonly number[];
  /** Small unlabelled ticks (help: the tens). */
  ticks?: readonly number[];
  /** Tap or drag on the line. Missing = read-only. */
  onDrop?: (n: number) => void;
  label: string;
  format: (n: number) => string;
}

/**
 * An empty number line (B3): only the ends are labelled. The kid taps (or
 * drags) to drop a marker; it snaps to whole numbers. Big tap area, no timer.
 */
export function DropLine({
  min,
  max,
  value,
  target,
  landmarks = [],
  ticks = [],
  onDrop,
  label,
  format,
}: Props) {
  const phone = useMediaQuery(PHONE_PORTRAIT);
  const width = phone ? 420 : 760;
  const pad = phone ? 26 : 40;
  const y = 110;
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const x = (n: number) => pad + ((n - min) / (max - min)) * (width - 2 * pad);
  const valueAt = (clientX: number) => {
    const box = svg.current!.getBoundingClientRect();
    const sx = ((clientX - box.left) / box.width) * width;
    const v = Math.round(min + ((sx - pad) / (width - 2 * pad)) * (max - min));
    return Math.max(min, Math.min(max, v));
  };
  const interactive = !!onDrop;
  return (
    <svg
      ref={svg}
      className={`model dropline ${interactive ? 'is-interactive' : ''}`}
      viewBox={`0 0 ${width} 170`}
      width={width}
      height={170}
      role="img"
      aria-label={label}
      onPointerDown={
        interactive
          ? (e) => {
              dragging.current = true;
              (e.target as Element).setPointerCapture?.(e.pointerId);
              onDrop!(valueAt(e.clientX));
            }
          : undefined
      }
      onPointerMove={
        interactive ? (e) => dragging.current && onDrop!(valueAt(e.clientX)) : undefined
      }
      onPointerUp={() => (dragging.current = false)}
    >
      <rect x={0} y={20} width={width} height={140} fill="transparent" />
      <line className="dropline__line" x1={pad} x2={width - pad} y1={y} y2={y} />
      {[min, max].map((n) => (
        <g key={n} className="dropline__end">
          <line x1={x(n)} x2={x(n)} y1={y - 18} y2={y + 18} />
          <text x={x(n)} y={y + 48} textAnchor="middle">
            {format(n)}
          </text>
        </g>
      ))}
      {ticks.map((n) => (
        <line key={`t${n}`} className="dropline__tick" x1={x(n)} x2={x(n)} y1={y - 8} y2={y + 8} />
      ))}
      {landmarks
        .filter((n) => n > min && n < max)
        .map((n) => (
          <g key={`l${n}`} className="dropline__mark">
            <line x1={x(n)} x2={x(n)} y1={y - 10} y2={y + 10} />
            <text x={x(n)} y={y + 40} textAnchor="middle">
              {format(n)}
            </text>
          </g>
        ))}
      {target !== undefined && target !== null && (
        <g className="dropline__target">
          <line x1={x(target)} x2={x(target)} y1={y - 44} y2={y + 6} />
          <text x={x(target)} y={y - 52} textAnchor="middle">
            {format(target)}
          </text>
        </g>
      )}
      {value !== null && (
        <g className="dropline__marker" style={{ transform: `translateX(${x(value)}px)` }}>
          <path d={`M 0 ${y - 4} l -14 -26 h 28 z`} />
          <text x={0} y={y - 38} textAnchor="middle">
            {target === undefined || target === null ? '' : format(value)}
          </text>
        </g>
      )}
    </svg>
  );
}
