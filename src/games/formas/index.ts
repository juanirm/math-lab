import { GENERATORS } from '../../core/generators';
import { shapeGame } from '../geo';
import type { GameModule } from '../types';

/**
 * La Ciudad de las Formas (DESIGN §4.3, F4–F6): a town built of shapes. The
 * kid tells polygons from other figures, names them by their sides, then
 * sorts triangles (by sides and by angles) and quadrilaterals (by parallel
 * sides, right angles and equal sides). Original design.
 */
export const formas: GameModule = {
  id: 'formas',
  title: 'formas.title',
  strategies: ['count-sides', 'triangle-check', 'quad-check'],
  levels: [
    { id: 'isPolygon', skill: 'F4', params: GENERATORS.F4.levels[0] },
    { id: 'names', skill: 'F4', params: GENERATORS.F4.levels[1] },
    { id: 'namesAll', skill: 'F4', params: GENERATORS.F4.levels[2] },
    { id: 'namesFind', skill: 'F4', params: GENERATORS.F4.levels[3] },
    { id: 'vertices', skill: 'F4', params: GENERATORS.F4.levels[4] },
    { id: 'triSides', skill: 'F5', params: GENERATORS.F5.levels[0] },
    { id: 'triCm', skill: 'F5', params: GENERATORS.F5.levels[1] },
    { id: 'triAngles', skill: 'F5', params: GENERATORS.F5.levels[2] },
    { id: 'triFind', skill: 'F5', params: GENERATORS.F5.levels[3] },
    { id: 'quadFamily', skill: 'F6', params: GENERATORS.F6.levels[0] },
    { id: 'parallelograms', skill: 'F6', params: GENERATORS.F6.levels[1] },
    { id: 'quads', skill: 'F6', params: GENERATORS.F6.levels[2] },
    { id: 'quadsFind', skill: 'F6', params: GENERATORS.F6.levels[3] },
    { id: 'rightAngles', skill: 'F6', params: GENERATORS.F6.levels[4] },
    { id: 'parallelSides', skill: 'F6', params: GENERATORS.F6.levels[5] },
  ],
  Component: shapeGame('formas'),
};
