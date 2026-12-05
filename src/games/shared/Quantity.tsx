import type { Arrangement } from '../../core/types';
import { BeadString, Dots, fivesFill, Hands, TenFrame } from '../../visuals';

/** Draws n in the arrangement the problem asks for. */
export function Quantity({
  n,
  arrangement,
  label,
}: {
  n: number;
  arrangement: Arrangement;
  label: string;
}) {
  switch (arrangement) {
    case 'fingers':
      return <Hands value={n} label={label} />;
    case 'tenFrame':
      return <TenFrame cells={fivesFill(n)} label={label} />;
    case 'beads':
      return <BeadString value={n} total={10} label={label} />;
    default:
      return <Dots n={n} label={label} />;
  }
}
