import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { TiendaGame } from './TiendaGame';

export const tienda: GameModule = {
  id: 'tienda',
  title: 'tienda.title',
  strategies: ['place-value', 'split-tens', 'jump-tens', 'column-add', 'column-sub-borrow'],
  levels: [
    { id: 'tens', skill: 'B1', params: GENERATORS.B1.levels[1] },
    { id: 'trade', skill: 'B1', params: { forms: ['trade'] } },
    { id: 'sum', skill: 'B6', params: GENERATORS.B6.levels[1] },
    { id: 'take', skill: 'B6', params: GENERATORS.B6.levels[3] },
    { id: 'big', skill: 'B8', params: GENERATORS.B8.levels[2] },
    { id: 'colAdd', skill: 'B9', params: GENERATORS.B9.levels[1] },
    { id: 'colSub', skill: 'B9', params: GENERATORS.B9.levels[3] },
  ],
  Component: TiendaGame,
};
