import type { Problem } from '../../core/types';
import { ArrayGrid, Plates } from '../../visuals';
import { timesScene } from './model';

interface Props {
  problem: Pick<Problem, 'prompt' | 'strategy'>;
  beat: number;
  label: string;
  format?: (n: number) => string;
  /** Objects level: a tap moves the picture on one beat. */
  onTap?: () => void;
  tapLabel?: string;
}

/** The picture of a Track C problem at one beat (arrays or plates). */
export function TimesPicture({ problem, beat, label, format, onTap, tapLabel }: Props) {
  const scene = timesScene(problem, beat);
  if (!scene || (scene.kind === 'array' && (scene.rows === 0 || scene.cols === 0))) return null;
  if (scene.kind === 'plates')
    return (
      <Plates
        plates={scene.plates}
        each={scene.each}
        pile={scene.pile}
        label={label}
        {...(onTap ? { onDeal: onTap } : {})}
        {...(tapLabel ? { dealLabel: tapLabel } : {})}
      />
    );
  const { kind: _kind, ...grid } = scene;
  return (
    <ArrayGrid
      {...grid}
      label={label}
      {...(format ? { format } : {})}
      {...(onTap ? { onRowTap: () => onTap() } : {})}
    />
  );
}
