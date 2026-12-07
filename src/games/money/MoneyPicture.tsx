import type { Problem } from '../../core/types';
import { MoneyRow, NumberLine, useMoneyScale } from '../../visuals';
import { moneyScene } from './model';

interface Props {
  problem: Pick<Problem, 'prompt' | 'strategy'>;
  beat: number;
  label: string;
  money: (cents: number) => string;
}

/** The help picture of a Track D problem after `beat` steps. */
export function MoneyPicture({ problem, beat, label, money }: Props) {
  const scene = moneyScene(problem, beat);
  const size = useMoneyScale();
  if (!scene) return null;
  if (scene.kind === 'row')
    return scene.pieces.length ? (
      <MoneyRow pieces={scene.pieces} lit={scene.lit} label={label} scale={size.row} />
    ) : (
      <div className="moneyrow" aria-hidden="true" />
    );
  const { stops, shown } = scene;
  // An open line, not to scale: the stops are evenly spaced, so a 10-cent
  // jump next to a 5 € one keeps its labels apart. Positions are indexes.
  const last = stops.length - 1;
  const jumps = stops.slice(1, shown + 1).map((to, i) => ({
    from: i,
    to: i + 1,
    label: `+${money(to - stops[i]!)}`,
  }));
  const marks = [...Array.from({ length: shown + 1 }, (_, i) => i), last];
  return (
    <NumberLine
      min={-0.3}
      max={last + 0.3}
      marks={[...new Set(marks)]}
      emphasize={last}
      jumps={jumps}
      label={label}
      format={(i) => money(stops[i] ?? 0)}
    />
  );
}
