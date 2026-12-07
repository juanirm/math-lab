import type { ReactNode } from 'react';

/**
 * Track G pictures: a ruler with a pencil on it, a measuring jug, a balance
 * with weights, and unit blocks. Like the clock and the coins, they keep
 * their own colours in the dark theme: a real ruler is light in a dark room.
 */

const CM = 40;
const PAD = 24;
const cmX = (n: number) => PAD + n * CM;

interface RulerProps {
  /** The ruler's length in cm. */
  size: number;
  from: number;
  to: number;
  /** The marks the help is pointing at. */
  lit?: { start?: boolean; end?: boolean };
  /** The bracket over the pencil, with its length written on it. */
  span?: string | null;
  label: string;
}

/** A school ruler in cm, with half-centimetre marks, and a pencil lying on it. */
export function Ruler({ size, from, to, lit = {}, span = null, label }: RulerProps) {
  const w = cmX(size) + PAD;
  const tip = Math.min(18, ((to - from) * CM) / 3);
  const x0 = cmX(from);
  const x1 = cmX(to);
  const guide = (x: number, on: boolean | undefined) =>
    on ? <line className="ruler__guide" x1={x} y1={30} x2={x} y2={100} /> : null;
  return (
    <svg className="model ruler" viewBox={`0 0 ${w} 150`} role="img" aria-label={label}>
      {span && (
        <g className="ruler__span">
          <path d={`M ${x0} 22 V 14 H ${x1} V 22`} />
          <text x={(x0 + x1) / 2} y={10}>
            {span}
          </text>
        </g>
      )}
      {/* The pencil: eraser, body, wood and lead. */}
      <g className="ruler__pencil">
        <rect
          className="ruler__eraser"
          x={x0}
          y={30}
          width={Math.min(10, tip)}
          height={22}
          rx={3}
        />
        <rect
          className="ruler__body"
          x={x0 + Math.min(10, tip)}
          y={30}
          width={Math.max(0, x1 - x0 - tip - Math.min(10, tip))}
          height={22}
        />
        <path className="ruler__wood" d={`M ${x1 - tip} 30 L ${x1} 41 L ${x1 - tip} 52 Z`} />
        <path
          className="ruler__lead"
          d={`M ${x1 - tip / 3} 37.3 L ${x1} 41 L ${x1 - tip / 3} 44.7 Z`}
        />
      </g>
      <rect className="ruler__wood-edge" x={4} y={60} width={w - 8} height={80} rx={6} />
      {Array.from({ length: size * 2 + 1 }, (_, i) => {
        const x = PAD + (i * CM) / 2;
        const whole = i % 2 === 0;
        return <line key={i} className="ruler__tick" x1={x} y1={60} x2={x} y2={whole ? 84 : 72} />;
      })}
      {Array.from({ length: size + 1 }, (_, n) => {
        const on = (lit.start && n === from) || (lit.end && n === to);
        return (
          <g key={n} className={on ? 'ruler__num is-lit' : 'ruler__num'}>
            {on && <circle cx={cmX(n)} cy={104} r={15} />}
            <text x={cmX(n)} y={110}>
              {n}
            </text>
          </g>
        );
      })}
      <text className="ruler__unit" x={w - 14} y={132}>
        cm
      </text>
      {guide(x0, lit.start)}
      {guide(x1, lit.end)}
    </svg>
  );
}

interface JugProps {
  ml: number;
  step: number;
  label: number;
  max: number;
  /** How numbers on the jug are written (1.000). */
  format: (n: number) => string;
  unit: string;
  /** The numbered mark the help starts from. */
  litLabel?: number | null;
  /** The marks counted so far, written next to them. */
  counted?: number[];
  aria: string;
}

const JUG_TOP = 50;
const JUG_BOTTOM = 390;

/** A measuring jug: a mark every `step` ml, a number every `label` ml, the water at `ml`. */
export function Jug({
  ml,
  step,
  label,
  max,
  format,
  unit,
  litLabel = null,
  counted = [],
  aria,
}: JugProps) {
  const y = (v: number) => JUG_BOTTOM - ((JUG_BOTTOM - JUG_TOP) * v) / max;
  const marks = Array.from({ length: max / step }, (_, i) => (i + 1) * step);
  return (
    <svg className="model jug" viewBox="0 0 300 404" role="img" aria-label={aria}>
      <path className="jug__handle" d="M 70 90 C 16 90 16 260 70 260" />
      <path
        className="jug__glass"
        d={`M 70 ${JUG_TOP - 10} L 230 ${JUG_TOP - 10} L 222 ${JUG_BOTTOM} L 78 ${JUG_BOTTOM} Z`}
      />
      <rect className="jug__water" x={77} y={y(ml)} width={146} height={JUG_BOTTOM - y(ml)} />
      <line className="jug__surface" x1={76} y1={y(ml)} x2={224} y2={y(ml)} />
      {marks.map((v) => {
        const numbered = v % label === 0;
        const on = v === litLabel;
        const c = counted.includes(v);
        return (
          <g key={v} className={`jug__mark ${on ? 'is-lit' : ''} ${c ? 'is-counted' : ''}`}>
            <line x1={numbered ? 160 : 180} y1={y(v)} x2={220} y2={y(v)} />
            {numbered && (
              <text className="jug__num" x={154} y={y(v) + 6}>
                {format(v)}
              </text>
            )}
            {c && !numbered && (
              <text className="jug__count" x={232} y={y(v) + 6}>
                {format(v)}
              </text>
            )}
          </g>
        );
      })}
      <text className="jug__unit" x={150} y={JUG_TOP - 20}>
        {unit}
      </text>
    </svg>
  );
}

/** A weight for the scale: taller and wider the heavier it is. */
function weightSize(g: number) {
  const s = Math.max(0.62, Math.min(1, 0.62 + Math.log10(g / 10) * 0.19));
  return { w: 64 * s, h: 52 * s };
}

interface BalanceProps {
  /** The weights on the right pan, in grams, in the order shown. */
  items: number[];
  /** What is weighed, on the left pan. */
  thing: string;
  /** How a weight is labelled (1 kg, 500 g). */
  format: (g: number) => string;
  aria: string;
}

const PAN_Y = 190;
const RIGHT = 350;

/**
 * A balance in equilibrium: the thing on the left, the weights on the right,
 * three to a row, the next row standing on the first.
 */
export function Balance({ items, thing, format, aria }: BalanceProps) {
  const rows: number[][] = [];
  items.forEach((g, i) => (i % 3 === 0 ? rows.push([g]) : rows.at(-1)!.push(g)));
  const placed: { g: number; x: number; y: number; w: number; h: number }[] = [];
  let bottom = PAN_Y;
  rows.forEach((row) => {
    const sizes = row.map(weightSize);
    const width = sizes.reduce((a, s) => a + s.w + 6, -6);
    let x = RIGHT - width / 2;
    sizes.forEach((sz, k) => {
      placed.push({ g: row[k]!, x, y: bottom - sz.h, ...sz });
      x += sz.w + 6;
    });
    bottom -= Math.max(...sizes.map((sz) => sz.h)) + 2;
  });
  return (
    <svg className="model balance" viewBox="0 0 470 270" role="img" aria-label={aria}>
      <path
        className="balance__stand"
        d="M 235 70 L 235 240 M 175 252 L 295 252 L 278 238 L 192 238 Z"
      />
      <line className="balance__beam" x1={60} y1={70} x2={410} y2={70} />
      <circle className="balance__pivot" cx={235} cy={70} r={9} />
      <path className="balance__pointer" d="M 235 70 L 235 36" />
      {[120, RIGHT].map((cx) => (
        <g key={cx} className="balance__pan">
          <line x1={cx - 70} y1={PAN_Y} x2={cx - 8} y2={70} />
          <line x1={cx + 70} y1={PAN_Y} x2={cx + 8} y2={70} />
          <path d={`M ${cx - 95} ${PAN_Y} Q ${cx} ${PAN_Y + 26} ${cx + 95} ${PAN_Y} Z`} />
        </g>
      ))}
      <text className="balance__thing" x={120} y={PAN_Y - 6}>
        {thing}
      </text>
      {placed.map(({ g, x, y, w, h }, i) => (
        <g key={i} className="balance__weight">
          <path d={`M ${x + w * 0.15} ${y} H ${x + w * 0.85} L ${x + w} ${y + h} H ${x} Z`} />
          <text x={x + w / 2} y={y + h * 0.68}>
            {format(g)}
          </text>
        </g>
      ))}
    </svg>
  );
}

interface WeightRowProps {
  /** Weights biggest first. */
  items: number[];
  /** How many are counted so far. */
  lit: number;
  /** The running total under each counted weight. */
  totals: string[];
  format: (g: number) => string;
  label: string;
}

/** The weights in a row, biggest first, with the running total (the help of G3). */
export function WeightRow({ items, lit, totals, format, label }: WeightRowProps) {
  return (
    <div className="weightrow" role="img" aria-label={label}>
      {items.map((g, i) => (
        <div key={i} className={`weightrow__item ${i < lit ? 'is-lit' : ''}`}>
          <span className="weightrow__weight">{format(g)}</span>
          <span className="weightrow__total">{i < lit ? totals[i] : ''}</span>
        </div>
      ))}
    </div>
  );
}

export interface UnitBlock {
  /** The big writing (1 m, ½ kg). */
  top: string;
  /** The small writing under it, once the help says it (100 cm). */
  bottom?: string;
  /** Width, from 0 to 1 of a whole big unit. */
  size: number;
  lit?: boolean;
  /** Part of a split unit that is not counted. */
  ghost?: boolean;
}

/** Blocks for changing units: one per big unit, the small rest after them. */
export function UnitBlocks({
  blocks,
  kind,
  label,
}: {
  blocks: UnitBlock[];
  kind: 'length' | 'mass' | 'capacity';
  label: string;
}) {
  return (
    <div className={`unitblocks unitblocks--${kind}`} role="img" aria-label={label}>
      {blocks.map((b, i) => (
        <div
          key={i}
          className={`unitblocks__block ${b.lit ? 'is-lit' : ''} ${b.ghost ? 'is-ghost' : ''}`}
          style={{ flexGrow: b.size, flexBasis: 0 }}
        >
          <span className="unitblocks__top">{b.top}</span>
          {b.bottom && <span className="unitblocks__bottom">{b.bottom}</span>}
        </div>
      ))}
    </div>
  );
}

/** A card comparing a unit with something known (the help of G2). */
export function UnitCard({
  unit,
  icon,
  text,
  lit,
}: {
  unit: string;
  icon: string;
  text: ReactNode;
  lit: boolean;
}) {
  return (
    <div className={`unitcard ${lit ? 'is-lit' : ''}`}>
      <span className="unitcard__unit">{unit}</span>
      <span className="unitcard__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="unitcard__text">{text}</span>
    </div>
  );
}
