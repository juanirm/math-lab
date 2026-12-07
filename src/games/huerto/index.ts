import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { timesGame } from '../times';

/**
 * Huerto de Filas (DESIGN §4.3, C1, C2, C6): equal groups in baskets, then
 * rows in a vegetable patch, counted by skipping; big patches are split in
 * two. Original design.
 */
export const huerto: GameModule = {
  id: 'huerto',
  title: 'huerto.title',
  strategies: ['skip-count', 'split-array'],
  levels: [
    { id: 'groups', skill: 'C1', params: GENERATORS.C1.levels[0] },
    { id: 'groupsAll', skill: 'C1', params: GENERATORS.C1.levels[2] },
    { id: 'rows', skill: 'C2', params: GENERATORS.C2.levels[0] },
    { id: 'rowsBig', skill: 'C2', params: GENERATORS.C2.levels[2] },
    { id: 'split', skill: 'C6', params: GENERATORS.C6.levels[0] },
    { id: 'splitBig', skill: 'C6', params: GENERATORS.C6.levels[1] },
  ],
  Component: timesGame('huerto'),
};
