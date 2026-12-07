import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { timeGame } from '../clock';

/**
 * La Torre del Reloj (DESIGN §4.3, E1–E3): a clock tower. Read the time on
 * its clock, or turn the knob to set it: o'clock and half past, the
 * quarters, then every five minutes and the digital clock. Original design.
 */
export const torre: GameModule = {
  id: 'torre',
  title: 'torre.title',
  strategies: ['read-clock'],
  levels: [
    { id: 'oclock', skill: 'E1', params: GENERATORS.E1.levels[0] },
    { id: 'half', skill: 'E1', params: GENERATORS.E1.levels[1] },
    { id: 'setHalf', skill: 'E1', params: GENERATORS.E1.levels[2] },
    { id: 'quarters', skill: 'E2', params: GENERATORS.E2.levels[0] },
    { id: 'quartersAll', skill: 'E2', params: GENERATORS.E2.levels[1] },
    { id: 'setQuarters', skill: 'E2', params: GENERATORS.E2.levels[2] },
    { id: 'fives', skill: 'E3', params: GENERATORS.E3.levels[0] },
    { id: 'digital', skill: 'E3', params: GENERATORS.E3.levels[1] },
    { id: 'setDigital', skill: 'E3', params: GENERATORS.E3.levels[2] },
    { id: 'setFives', skill: 'E3', params: GENERATORS.E3.levels[3] },
  ],
  Component: timeGame('torre'),
};
