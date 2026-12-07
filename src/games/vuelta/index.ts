import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { moneyGame } from '../money';

/**
 * La Vuelta (DESIGN §4.3, D4): the kid minds the till and gives the change,
 * counting up from the price to the money paid (3,40 € → 4 € → 5 €).
 * Original design.
 */
export const vuelta: GameModule = {
  id: 'vuelta',
  title: 'vuelta.title',
  strategies: ['change-up'],
  levels: [
    { id: 'euros', skill: 'D4', params: GENERATORS.D4.levels[0] },
    { id: 'cents', skill: 'D4', params: GENERATORS.D4.levels[1] },
    { id: 'notes', skill: 'D4', params: GENERATORS.D4.levels[2] },
    { id: 'big', skill: 'D4', params: GENERATORS.D4.levels[3] },
  ],
  Component: moneyGame('vuelta'),
};
