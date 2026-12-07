import { GENERATORS } from '../../core/generators';
import { shapeGame } from '../geo';
import type { GameModule } from '../types';

/**
 * El Lápiz Mágico (DESIGN §4.3, F1–F3): a pencil that draws by itself. The
 * kid names what it drew: kinds of line, where two lines go, and angles,
 * checked with the corner of a sheet of paper. Original design.
 */
export const lapiz: GameModule = {
  id: 'lapiz',
  title: 'lapiz.title',
  strategies: ['look-line', 'lines-meet', 'paper-corner'],
  levels: [
    { id: 'kinds', skill: 'F1', params: GENERATORS.F1.levels[0] },
    { id: 'kindsAll', skill: 'F1', params: GENERATORS.F1.levels[1] },
    { id: 'ends', skill: 'F1', params: GENERATORS.F1.levels[2] },
    { id: 'endsFind', skill: 'F1', params: GENERATORS.F1.levels[3] },
    { id: 'pair', skill: 'F2', params: GENERATORS.F2.levels[0] },
    { id: 'perp', skill: 'F2', params: GENERATORS.F2.levels[1] },
    { id: 'turned', skill: 'F2', params: GENERATORS.F2.levels[2] },
    { id: 'pairFind', skill: 'F2', params: GENERATORS.F2.levels[3] },
    { id: 'angles', skill: 'F3', params: GENERATORS.F3.levels[0] },
    { id: 'anglesTurned', skill: 'F3', params: GENERATORS.F3.levels[1] },
    { id: 'flat', skill: 'F3', params: GENERATORS.F3.levels[2] },
    { id: 'anglesFind', skill: 'F3', params: GENERATORS.F3.levels[3] },
  ],
  Component: shapeGame('lapiz'),
};
