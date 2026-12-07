import { Counter } from './Counter';

interface Props {
  /** How many plates (the divisor). */
  plates: number;
  /** Counters on each plate so far. */
  each: number;
  /** Counters still in the pile. */
  pile: number;
  label: string;
  /** Tap the pile: deal one more round (objects level). */
  onDeal?: () => void;
  dealLabel?: string;
}

const R = 12;

/**
 * Sharing (C7): a pile dealt one round at a time, one counter to each plate,
 * until the pile is empty. What is on one plate is the answer.
 */
export function Plates({ plates, each, pile, label, onDeal, dealLabel }: Props) {
  const perRow = 5;
  const plateSize = 110;
  const dots = (n: number, kind: 'a' | 'b', size: number) => {
    const cols = Math.min(perRow, Math.max(1, n));
    const rowsN = Math.ceil(n / perRow);
    const step = R * 2 + 3;
    const w = cols * step;
    const h = rowsN * step;
    return (
      <svg
        viewBox={`0 0 ${Math.max(w, 1)} ${Math.max(h, 1)}`}
        width={Math.min(size, w)}
        height={Math.min(size, h)}
        aria-hidden="true"
      >
        {Array.from({ length: n }, (_, i) => (
          <Counter
            key={i}
            kind={kind}
            cx={(i % perRow) * step + R + 1}
            cy={Math.floor(i / perRow) * step + R + 1}
            r={R}
          />
        ))}
      </svg>
    );
  };
  return (
    <div className="plates" role="img" aria-label={label}>
      <button
        type="button"
        className={`plates__pile ${onDeal && pile > 0 ? 'is-interactive' : ''}`}
        onClick={onDeal}
        disabled={!onDeal || pile === 0}
        aria-label={dealLabel ?? label}
      >
        {pile > 0 ? dots(pile, 'b', 220) : <span className="plates__empty">✓</span>}
      </button>
      <div className="plates__row">
        {Array.from({ length: plates }, (_, i) => (
          <div key={i} className="plates__plate" style={{ width: plateSize, height: plateSize }}>
            {each > 0 && dots(each, 'a', plateSize - 18)}
          </div>
        ))}
      </div>
    </div>
  );
}
