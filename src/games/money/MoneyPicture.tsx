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
  const first = stops[0]!;
  const last = stops.at(-1)!;
  const jumps = stops.slice(1, shown + 1).map((to, i) => ({
    from: stops[i]!,
    to,
    label: `+${money(to - stops[i]!)}`,
  }));
  return (
    <NumberLine
      min={first - (last - first) * 0.08}
      max={last + (last - first) * 0.08}
      marks={stops.slice(0, shown + 1).concat(shown < stops.length - 1 ? [last] : [])}
      emphasize={last}
      jumps={jumps}
      label={label}
      format={money}
    />
  );
}
