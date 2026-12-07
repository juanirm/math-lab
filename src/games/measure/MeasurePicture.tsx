import { useTranslation } from 'react-i18next';
import { PAIR } from '../../core/measure';
import type { Problem } from '../../core/types';
import { Balance, Jug, NumberLine, Ruler, UnitBlocks, UnitCard, WeightRow } from '../../visuals';
import type { MeasureFormat } from '../shared/useFormat';
import {
  convertBlocks,
  measureScene,
  UNIT_ICON,
  weighedThing,
  weightText,
  type MeasurePrompt,
} from './model';

interface Props {
  problem: Pick<Problem, 'prompt' | 'strategy'>;
  beat: number;
  label: string;
  m: MeasureFormat;
}

/**
 * The help picture of a Track G problem after `beat` steps. Beat 0 is the
 * problem itself (the ruler, the jug, the balance) where it has a picture.
 */
export function MeasurePicture({ problem, beat, label, m }: Props) {
  const { t } = useTranslation('games');
  const scene = measureScene(problem, beat);
  if (!scene) return null;
  switch (scene.kind) {
    case 'ruler':
      return (
        <Ruler
          size={scene.size}
          from={scene.from}
          to={scene.to}
          lit={scene.lit}
          span={scene.span ? m.amount(scene.to - scene.from, 'cm') : null}
          label={label}
        />
      );
    case 'unit':
      return (
        <div className="unitcards" role="img" aria-label={label}>
          {scene.units.map((u, i) => (
            <UnitCard
              key={u}
              unit={m.amount(1, u)}
              icon={UNIT_ICON[u]}
              text={i < scene.shown ? t(`measure.ref.${u}`) : ''}
              lit={i < scene.shown}
            />
          ))}
        </div>
      );
    case 'jug':
      return (
        <Jug
          ml={scene.ml}
          step={scene.step}
          label={scene.label}
          max={scene.max}
          format={m.num}
          unit={m.unit('ml')}
          litLabel={scene.litLabel}
          counted={scene.counted}
          aria={label}
        />
      );
    case 'weights':
      return scene.lit === 0 ? (
        <Balance
          items={scene.items}
          thing={weighedThing(scene.items)}
          format={(g) => weightText(g, m)}
          aria={label}
        />
      ) : (
        <WeightRow
          items={scene.sorted}
          lit={scene.lit}
          totals={scene.totals.map((g) => m.amount(g, 'g'))}
          format={(g) => weightText(g, m)}
          label={label}
        />
      );
    case 'convert':
      return (
        <UnitBlocks
          blocks={convertBlocks(scene.prompt, scene.beat, m)}
          kind={scene.prompt.quantity}
          label={label}
        />
      );
    case 'line': {
      const { stops, shown } = scene;
      const unit =
        PAIR[(problem.prompt as Extract<MeasurePrompt, { kind: 'fill' }>).quantity].small;
      // An open line, not to scale, like the change.
      const last = stops.length - 1;
      const jumps = stops.slice(1, shown + 1).map((to, i) => ({
        from: i,
        to: i + 1,
        label: `+${m.amount(to - stops[i]!, unit)}`,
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
          format={(i) => m.amount(stops[i] ?? 0, unit)}
        />
      );
    }
  }
}
