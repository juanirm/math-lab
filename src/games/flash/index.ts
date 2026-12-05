import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { FlashGame } from './FlashGame';

export const flash: GameModule = {
  id: 'flash',
  title: 'flash.title',
  strategies: ['subitize', 'five-and'],
  levels: [
    { id: 'small', skill: 'A1', params: GENERATORS.A1.levels[1] },
    { id: 'five', skill: 'A2', params: GENERATORS.A2.levels[1] },
    { id: 'mixed', skill: 'A2', params: GENERATORS.A2.levels[2] },
  ],
  Component: FlashGame,
};
