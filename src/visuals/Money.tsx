import { isNote } from '../core/types';
/**
 * Euro coins and notes (Track D), drawn simply: coins are round and grow with
 * their value, notes are long and keep one colour per value. The value is
 * always written on the piece, so colour is never the only cue.
 */

/** Coin families: copper (1–5 cents), gold (10–50 cents), two metals (1 €, 2 €). */
function coinFamily(cents: number): 'copper' | 'gold' | 'euro1' | 'euro2' {
  if (cents < 10) return 'copper';
  if (cents < 100) return 'gold';
  return cents === 100 ? 'euro1' : 'euro2';
}

/** Coin radius in px for one coin; small coins stay big enough to tap. */
const COIN_R: Record<number, number> = {
  1: 19,
  2: 21,
  5: 23,
  10: 22,
  20: 24,
  50: 27,
  100: 26,
  200: 29,
};

interface PieceProps {
  cents: number;
  /** Size multiplier (1 = natural). */
  scale?: number;
  /** Shown as already counted (lit) or as a faded suggestion. */
  state?: 'plain' | 'lit' | 'ghost';
}

/** One coin or note as an inline SVG. */
export function MoneyPiece({ cents, scale = 1, state = 'plain' }: PieceProps) {
  const cls = `money money--${state}`;
  if (isNote(cents)) {
    const w = 96 * scale;
    const h = 50 * scale;
    return (
      <svg
        className={`${cls} money--note money--n${cents / 100}`}
        width={w}
        height={h}
        viewBox="0 0 96 50"
        aria-hidden="true"
      >
        <rect className="money__paper" x="1.5" y="1.5" width="93" height="47" rx="6" />
        <rect className="money__band" x="1.5" y="1.5" width="22" height="47" rx="6" />
        <circle className="money__mark" cx="12.5" cy="25" r="6" />
        <text className="money__value" x="60" y="33" textAnchor="middle">
          {cents / 100} €
        </text>
      </svg>
    );
  }
  const r = (COIN_R[cents] ?? 22) * scale;
  const fam = coinFamily(cents);
  const euros = cents >= 100;
  return (
    <svg
      className={`${cls} money--coin money--${fam}`}
      width={r * 2 + 2}
      height={r * 2 + 2}
      viewBox={`${-r - 1} ${-r - 1} ${r * 2 + 2} ${r * 2 + 2}`}
      aria-hidden="true"
    >
      <circle className="money__rim" r={r} />
      <circle className="money__core" r={r * (euros ? 0.66 : 0.82)} />
      <text
        className="money__value"
        y={euros ? r * 0.2 : r * 0.08}
        textAnchor="middle"
        fontSize={r * (euros ? 0.72 : 0.68)}
      >
        {euros ? cents / 100 : cents}
      </text>
      <text
        className="money__unit"
        y={r * (euros ? 0.55 : 0.5)}
        textAnchor="middle"
        fontSize={r * 0.3}
      >
        {euros ? '€' : 'cent'}
      </text>
    </svg>
  );
}

interface RowProps {
  pieces: readonly number[];
  label: string;
  /** How many of the pieces, from the left, are counted (lit). */
  lit?: number;
  /** Pieces after this index are faded suggestions (the help's next steps). */
  ghostFrom?: number;
  /** Tap a piece (e.g. to take it back out of the tray). */
  onTap?: (index: number) => void;
  tapLabel?: (cents: number) => string;
  scale?: number;
}

/** A row of coins and notes that wraps (a purse, a tray, the help's way to count). */
export function MoneyRow({ pieces, label, lit = 0, ghostFrom, onTap, tapLabel, scale }: RowProps) {
  return (
    <div className="moneyrow" role={onTap ? 'group' : 'img'} aria-label={label}>
      {pieces.map((c, i) => {
        const state =
          ghostFrom !== undefined && i >= ghostFrom ? 'ghost' : i < lit ? 'lit' : 'plain';
        const piece = <MoneyPiece cents={c} state={state} {...(scale ? { scale } : {})} />;
        return onTap ? (
          <button
            key={`${i}-${c}`}
            type="button"
            className="moneyrow__btn"
            onClick={() => onTap(i)}
            aria-label={tapLabel?.(c)}
          >
            {piece}
          </button>
        ) : (
          <span key={`${i}-${c}`} className="moneyrow__item">
            {piece}
          </span>
        );
      })}
    </div>
  );
}

interface WalletProps {
  /** The kinds of coins and notes on offer (always enough of each). */
  pieces: readonly number[];
  onPick(cents: number): void;
  label: (cents: number) => string;
  disabled?: boolean;
  scale?: number;
}

/** The purse to pay from: one button per kind of coin or note, biggest first. */
export function Wallet({ pieces, onPick, label, disabled, scale }: WalletProps) {
  const sorted = [...pieces].sort((a, b) => b - a);
  return (
    <div className="wallet" role="group">
      {sorted.map((c) => (
        <button
          key={c}
          type="button"
          className="wallet__btn"
          onClick={() => onPick(c)}
          disabled={disabled}
          aria-label={label(c)}
        >
          <MoneyPiece cents={c} {...(scale ? { scale } : {})} />
        </button>
      ))}
    </div>
  );
}
