import { GENERATORS } from '../../core/generators';
import type { GameModule } from '../types';
import { measureGame } from '../measure';

/**
 * La Cocina (DESIGN §4.3, G3–G5): cooking needs measuring. Read the jug and
 * the balance, change kilos into grams and litres into millilitres, and
 * work out how much more fills the bottle or the bag. Original design.
 */
export const cocina: GameModule = {
  id: 'cocina',
  title: 'cocina.title',
  strategies: ['read-scale', 'convert-units', 'fill-up'],
  levels: [
    { id: 'jug', skill: 'G3', params: GENERATORS.G3.levels[0] },
    { id: 'jugFine', skill: 'G3', params: GENERATORS.G3.levels[1] },
    { id: 'jugBig', skill: 'G3', params: GENERATORS.G3.levels[2] },
    { id: 'weights', skill: 'G3', params: GENERATORS.G3.levels[3] },
    { id: 'weightsKg', skill: 'G3', params: GENERATORS.G3.levels[4] },
    { id: 'metres', skill: 'G4', params: GENERATORS.G4.levels[0] },
    { id: 'whole', skill: 'G4', params: GENERATORS.G4.levels[1] },
    { id: 'halves', skill: 'G4', params: GENERATORS.G4.levels[2] },
    { id: 'mixedLength', skill: 'G4', params: GENERATORS.G4.levels[3] },
    { id: 'mixed', skill: 'G4', params: GENERATORS.G4.levels[4] },
    { id: 'back', skill: 'G4', params: GENERATORS.G4.levels[5] },
    { id: 'fillMetre', skill: 'G5', params: GENERATORS.G5.levels[0] },
    { id: 'fillKilo', skill: 'G5', params: GENERATORS.G5.levels[1] },
    { id: 'fillAll', skill: 'G5', params: GENERATORS.G5.levels[2] },
    { id: 'fillTwo', skill: 'G5', params: GENERATORS.G5.levels[3] },
  ],
  Component: measureGame('cocina'),
};
