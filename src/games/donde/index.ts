import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { DondeGame } from './DondeGame';

export const donde: GameModule = {
  id: 'donde',
  title: 'donde.title',
  strategies: ['locate'],
  levels: [
    { id: 'fives', skill: 'B3', params: GENERATORS.B3.levels[0] },
    { id: 'any', skill: 'B3', params: GENERATORS.B3.levels[1] },
    { id: 'close', skill: 'B3', params: GENERATORS.B3.levels[2] },
  ],
  Component: DondeGame,
};
