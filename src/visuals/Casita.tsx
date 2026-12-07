interface Props {
  dividend: number;
  divisor: number;
  /** The quotient, or null for the box the kid fills. */
  quotient: number | null;
  /** The remainder under the dividend, once the division is done. */
  remainder?: number | null;
  /** What the kid is typing into the quotient box. */
  typing?: string;
  label: string;
  format?: (n: number) => string;
}

/**
 * The Spanish *casita* (LEARNING §7): the dividend on the left, the divisor
 * on the right inside the little house's corner, the quotient under the
 * divisor and the remainder under the dividend. Not the US layout.
 */
export function Casita({
  dividend,
  divisor,
  quotient,
  remainder = null,
  typing = '',
  label,
  format = String,
}: Props) {
  return (
    <div className="casita" role="img" aria-label={label}>
      <span className="casita__dividend">{format(dividend)}</span>
      <span className="casita__divisor">{format(divisor)}</span>
      <span className="casita__remainder">{remainder === null ? '' : format(remainder)}</span>
      <span className={`casita__quotient ${quotient === null ? 'is-empty' : ''}`}>
        {quotient === null ? typing || '?' : format(quotient)}
      </span>
    </div>
  );
}
