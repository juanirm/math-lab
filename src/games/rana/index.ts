import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { RanaGame } from './RanaGame';

export const rana: GameModule = {
  id: 'rana',
  title: 'rana.title',
  strategies: ['count-up', 'make-ten', 'tens-jumps', 'compensation'],
  levels: [
    { id: 'near', skill: 'A11', params: GENERATORS.A11.levels[0] },
    { id: 'far', skill: 'A11', params: GENERATORS.A11.levels[2] },
    { id: 'add', skill: 'A8', params: GENERATORS.A8.levels[1] },
    { id: 'count10', skill: 'B2', params: GENERATORS.B2.levels[1] },
    { id: 'tens', skill: 'B4', params: GENERATORS.B4.levels[2] },
    { id: 'decAdd', skill: 'B5', params: GENERATORS.B5.levels[1] },
    { id: 'round', skill: 'B7', params: GENERATORS.B7.levels[1] },
  ],
  Component: RanaGame,
};
