import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { timesGame } from '../times';

/**
 * Tablas con Truco (DESIGN §4.3, C3–C5): each table is learnt from one
 * already known (×5 is half of ×10, ×9 is ×10 minus one column…), shown as
 * coloured columns in an array. Original design.
 */
export const tablas: GameModule = {
  id: 'tablas',
  title: 'tablas.title',
  strategies: ['times-double', 'times-ten', 'times-five', 'times-plus', 'times-minus'],
  levels: [
    { id: 't2', skill: 'C3', params: GENERATORS.C3.levels[0] },
    { id: 't10', skill: 'C3', params: GENERATORS.C3.levels[1] },
    { id: 't5', skill: 'C3', params: GENERATORS.C3.levels[2] },
    { id: 'easyMix', skill: 'C3', params: GENERATORS.C3.levels[3] },
    { id: 't4', skill: 'C4', params: GENERATORS.C4.levels[0] },
    { id: 't8', skill: 'C4', params: GENERATORS.C4.levels[1] },
    { id: 't3', skill: 'C4', params: GENERATORS.C4.levels[2] },
    { id: 't6', skill: 'C4', params: GENERATORS.C4.levels[3] },
    { id: 'doublesMix', skill: 'C4', params: GENERATORS.C4.levels[4] },
    { id: 't9', skill: 'C5', params: GENERATORS.C5.levels[0] },
    { id: 't7', skill: 'C5', params: GENERATORS.C5.levels[1] },
    { id: 'tricksMix', skill: 'C5', params: GENERATORS.C5.levels[2] },
  ],
  Component: timesGame('tablas'),
};
