import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { measureGame } from '../measure';

/**
 * El Taller (DESIGN §4.3, G1–G2): a carpenter's workshop. Measure pencils
 * with a ruler, from 0 and then from anywhere on it; and choose the unit
 * that fits a thing (15 cm, 15 m or 15 km?). Original design.
 */
export const taller: GameModule = {
  id: 'taller',
  title: 'taller.title',
  strategies: ['ruler-count', 'unit-sense'],
  levels: [
    { id: 'ruler0', skill: 'G1', params: GENERATORS.G1.levels[0] },
    { id: 'ruler', skill: 'G1', params: GENERATORS.G1.levels[1] },
    { id: 'ruler20', skill: 'G1', params: GENERATORS.G1.levels[2] },
    { id: 'unitLength', skill: 'G2', params: GENERATORS.G2.levels[0] },
    { id: 'unitMass', skill: 'G2', params: GENERATORS.G2.levels[1] },
    { id: 'unitCapacity', skill: 'G2', params: GENERATORS.G2.levels[2] },
    { id: 'unitAll', skill: 'G2', params: GENERATORS.G2.levels[3] },
  ],
  Component: measureGame('taller'),
};
