import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { timeGame } from '../clock';

/**
 * ¿Cuánto Falta? (DESIGN §4.3, E4): plans for the day on an open time line.
 * How long from one time to another, counting up to the o'clock, the hours,
 * then the minutes; or what time it will be after a while. Original design.
 */
export const falta: GameModule = {
  id: 'falta',
  title: 'falta.title',
  strategies: ['time-up'],
  levels: [
    { id: 'hours', skill: 'E4', params: GENERATORS.E4.levels[0] },
    { id: 'quarters', skill: 'E4', params: GENERATORS.E4.levels[1] },
    { id: 'fives', skill: 'E4', params: GENERATORS.E4.levels[2] },
    { id: 'later', skill: 'E4', params: GENERATORS.E4.levels[3] },
    { id: 'long', skill: 'E4', params: GENERATORS.E4.levels[4] },
  ],
  Component: timeGame('falta'),
};
