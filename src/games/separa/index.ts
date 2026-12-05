import type { GameModule } from '../types';
import { SeparaGame } from './SeparaGame';

export const separa: GameModule = {
  id: 'separa',
  title: 'separa.title',
  strategies: ['bond'],
  levels: [
    { id: 'five', skill: 'A3', params: { wholes: [4, 5], includeZero: false } },
    { id: 'ten', skill: 'A5', params: { wholes: [6, 7, 8, 9], includeZero: false } },
  ],
  Component: SeparaGame,
};
