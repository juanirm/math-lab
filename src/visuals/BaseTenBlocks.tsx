import { useTranslation } from 'react-i18next';
import type { Place } from '../core/types';

/** Place initials as written in Spanish schools; English uses Th, H, T, O. */
export const PLACE_SHORT: Record<string, readonly string[]> = {
  es: ['U', 'D', 'C', 'UM'],
  en: ['O', 'T', 'H', 'Th'],
};
export const placeShort = (lang: string, place: number) =>
  (PLACE_SHORT[lang.slice(0, 2)] ?? PLACE_SHORT.es!)[place]!;

interface Props {
  /** Blocks per place, units first: [units, tens, hundreds, thousands]. May be 10 or more before a trade. */
  counts: readonly number[];
  /** Blocks per place drawn dashed: taken away (subtraction). */
  removed?: readonly number[];
  /** Show this many places at least (an empty place still gets its column). */
  places?: number;
  /** A place that glows (the column being worked). */
  highlight?: Place | null;
  label: string;
  /** Smaller drawing (phones, two trays side by side). */
  small?: boolean;
}

const UNIT = 16;

/**
 * Base-ten blocks (DESIGN §4.2): units as small cubes in rows of 5, tens as
 * rods of 10, hundreds as flats of 10 × 10, thousands as big cubes. Each place
 * has its own colour *and* shape, and its own labelled column, so a kid never
 * has to count 47 loose things.
 */
export function BaseTenBlocks({
  counts,
  removed = [],
  places,
  highlight = null,
  label,
  small,
}: Props) {
  const { i18n } = useTranslation();
  const n = Math.max(places ?? 0, counts.length, removed.length, 1);
  const cols = Array.from({ length: n }, (_, i) => n - 1 - i) as Place[];
  const scale = small ? 0.7 : 1;
  return (
    <div className="blocks" role="img" aria-label={label}>
      {cols.map((place) => (
        <div
          key={place}
          className={`blocks__col blocks__col--p${place} ${highlight === place ? 'is-now' : ''}`}
        >
          <PlaceBlocks
            place={place}
            count={counts[place] ?? 0}
            removed={removed[place] ?? 0}
            scale={scale}
          />
          <span className="blocks__label">{placeShort(i18n.language, place)}</span>
        </div>
      ))}
    </div>
  );
}

function PlaceBlocks({
  place,
  count,
  removed,
  scale,
}: {
  place: Place;
  count: number;
  removed: number;
  scale: number;
}) {
  const total = count + removed;
  const u = UNIT * scale;
  const items = Array.from({ length: total }, (_, i) => i >= count);
  if (place === 0) {
    // Units: rows of five, 5-structured; the second five is the other shape.
    const gap = 3 * scale;
    const per = 5;
    const rows = Math.max(1, Math.ceil(total / per));
    const w = per * (u + gap) + gap;
    const h = rows * (u + gap) + gap;
    return (
      <svg
        className="model blocks__svg"
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        aria-hidden="true"
      >
        {items.map((gone, i) => (
          <rect
            key={i}
            className={`block block--unit ${Math.floor(i / 5) % 2 ? 'is-alt' : ''} ${gone ? 'is-gone' : ''} ${i >= 10 ? 'is-extra' : ''}`}
            x={gap + (i % per) * (u + gap)}
            y={gap + Math.floor(i / per) * (u + gap)}
            width={u}
            height={u}
            rx={3}
          />
        ))}
      </svg>
    );
  }
  if (place === 1) {
    // Tens: rods of ten segments, up to 10 in a row.
    const gap = 5 * scale;
    const per = 10;
    const len = u * 10;
    const rows = Math.max(1, Math.ceil(total / per));
    const inRow = Math.max(1, Math.min(per, total));
    const w = inRow * (u + gap) + gap;
    const h = rows * (len + gap) + gap;
    return (
      <svg
        className="model blocks__svg"
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        aria-hidden="true"
      >
        {items.map((gone, i) => {
          const x = gap + (i % per) * (u + gap);
          const y = gap + Math.floor(i / per) * (len + gap);
          return (
            <g
              key={i}
              className={`block block--ten ${gone ? 'is-gone' : ''} ${i >= 10 ? 'is-extra' : ''}`}
            >
              <rect x={x} y={y} width={u} height={len} rx={3} />
              {Array.from({ length: 9 }, (_, k) => (
                <line key={k} x1={x} x2={x + u} y1={y + (k + 1) * u} y2={y + (k + 1) * u} />
              ))}
            </g>
          );
        })}
      </svg>
    );
  }
  // Hundreds (flats) and thousands (cubes): three per row.
  const side = place === 2 ? u * 5 : u * 3.6;
  const depth = place === 3 ? side * 0.3 : 0;
  const gap = 6 * scale;
  const per = 3;
  const rows = Math.max(1, Math.ceil(total / per));
  const inRow = Math.max(1, Math.min(per, total));
  const w = inRow * (side + depth + gap) + gap;
  const h = rows * (side + depth + gap) + gap;
  return (
    <svg
      className="model blocks__svg"
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
    >
      {items.map((gone, i) => {
        const x = gap + (i % per) * (side + depth + gap);
        const y = gap + depth + Math.floor(i / per) * (side + depth + gap);
        const step = side / 10;
        return (
          <g
            key={i}
            className={`block ${place === 2 ? 'block--hundred' : 'block--thousand'} ${gone ? 'is-gone' : ''}`}
          >
            {depth > 0 && (
              <>
                <path
                  d={`M ${x} ${y} l ${depth} ${-depth} h ${side} l ${-depth} ${depth} z`}
                  className="block__top"
                />
                <path
                  d={`M ${x + side} ${y} l ${depth} ${-depth} v ${side} l ${-depth} ${depth} z`}
                  className="block__side"
                />
              </>
            )}
            <rect x={x} y={y} width={side} height={side} rx={2} />
            {Array.from({ length: 9 }, (_, k) => (
              <g key={k}>
                <line x1={x + (k + 1) * step} x2={x + (k + 1) * step} y1={y} y2={y + side} />
                <line x1={x} x2={x + side} y1={y + (k + 1) * step} y2={y + (k + 1) * step} />
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/** 347 → [7, 4, 3] (units first), padded to `places`. */
export function countsOf(n: number, places = String(n).length): number[] {
  return Array.from({ length: places }, (_, p) => Math.floor(n / 10 ** p) % 10);
}
