import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { timesGame } from '../times';

/**
 * El Reparto (DESIGN §4.3, C7): share a pile fairly onto plates, then find
 * the missing factor (6 × ? = 24), then the Spanish *casita*. Exact
 * divisions only. Original design.
 */
export const reparto: GameModule = {
  id: 'reparto',
  title: 'reparto.title',
  strategies: ['missing-factor'],
  levels: [
    { id: 'share', skill: 'C7', params: GENERATORS.C7.levels[0] },
    { id: 'factor', skill: 'C7', params: GENERATORS.C7.levels[1] },
    { id: 'factorAll', skill: 'C7', params: GENERATORS.C7.levels[2] },
    { id: 'casita', skill: 'C7', params: GENERATORS.C7.levels[3] },
  ],
  Component: timesGame('reparto'),
};
