import type { Problem } from '../../core/types';
import { Clock, DigitalClock, NumberLine } from '../../visuals';
import type { ClockFormat } from '../shared/useFormat';
import { timeScene } from './model';

interface Props {
  problem: Pick<Problem, 'prompt' | 'answer'>;
  beat: number;
  label: string;
  clock: ClockFormat;
  /** Smaller, next to the clock the kid is setting. */
  small?: boolean;
}

/** The help picture of a Track E problem after `beat` steps. */
export function TimePicture({ problem, beat, label, clock, small = false }: Props) {
  const scene = timeScene(problem, beat);
  if (!scene) return null;
  if (scene.kind === 'clock')
    return (
      <div className={`timepic ${small ? 'timepic--small' : ''}`}>
        <Clock
          time={scene.time}
          highlight={scene.highlight}
          fives={scene.fives}
          fivesRing
          hands={scene.hands}
          label={label}
        />
        <div className="timepic__readout">
          {scene.done && <DigitalClock text={clock.digital(scene.time)} />}
        </div>
      </div>
    );
  // An open line, not to scale, like the change: the stops are evenly spaced.
  const { stops, shown, hideEnd } = scene;
  const last = stops.length - 1;
  const jumps = stops.slice(1, shown + 1).map((to, i) => ({
    from: i,
    to: i + 1,
    label: `+${clock.duration(to - stops[i]!)}`,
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
      format={(i) => (i === last && hideEnd ? '?' : clock.digital(stops[i] ?? 0))}
    />
  );
}
