import type { Problem } from '../../core/types';
import { ShapeFigure } from '../../visuals';
import { stepSentence } from '../shared/narration';
import { geoOverlay, isShapePrompt } from './model';

/** The replay of a geometry problem: the figure with each step drawn on. */
export function geoReplay(
  problem: Pick<Problem, 'prompt' | 'strategy'>,
  ts: Parameters<typeof stepSentence>[1],
  fmt: (n: number) => string,
) {
  const p = problem.prompt;
  if (!isShapePrompt(p)) return [];
  return problem.strategy.steps.map((s, i) => {
    const sentence = stepSentence(s, ts, fmt);
    return {
      sentence,
      visual: (
        <ShapeFigure figure={p.figure} overlay={geoOverlay(problem, i + 1)} label={sentence} />
      ),
    };
  });
}
