import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { PuenteGame } from './PuenteGame';

export const puente: GameModule = {
  id: 'puente',
  title: 'puente.title',
  strategies: ['make-ten', 'back-through-ten'],
  levels: [
    { id: 'add89', skill: 'A8', params: GENERATORS.A8.levels[0] },
    { id: 'add', skill: 'A8', params: GENERATORS.A8.levels[2] },
    { id: 'sub', skill: 'A9', params: GENERATORS.A9.levels[1] },
    { id: 'decAdd', skill: 'B5', params: GENERATORS.B5.levels[1] },
    { id: 'decSub', skill: 'B5', params: GENERATORS.B5.levels[3] },
  ],
  Component: PuenteGame,
};
