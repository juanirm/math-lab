import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { RanaGame } from './RanaGame';

export const rana: GameModule = {
  id: 'rana',
  title: 'rana.title',
  strategies: ['count-up', 'make-ten'],
  levels: [
    { id: 'near', skill: 'A11', params: GENERATORS.A11.levels[0] },
    { id: 'far', skill: 'A11', params: GENERATORS.A11.levels[2] },
    { id: 'add', skill: 'A8', params: GENERATORS.A8.levels[1] },
  ],
  Component: RanaGame,
};
