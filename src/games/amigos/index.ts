import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { AmigosGame } from './AmigosGame';

export const amigos: GameModule = {
  id: 'amigos',
  title: 'amigos.title',
  strategies: ['bond'],
  levels: [
    { id: 'five', skill: 'A3', params: GENERATORS.A3.levels[0] },
    { id: 'ten', skill: 'A4', params: GENERATORS.A4.levels[0] },
    { id: 'all', skill: 'A5', params: GENERATORS.A5.levels[1] },
  ],
  Component: AmigosGame,
};
