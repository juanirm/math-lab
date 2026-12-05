import { describe, expect, it } from 'vitest';
import i18n from '../../i18n';
import { backThroughTen, makeTen } from '../../core/strategies';
import { traceSentences } from './narration';

describe('narration (es-ES)', () => {
  const t = i18n.getFixedT('es-ES', 'strategies');
  const fmt = String;
  it('8 + 5 reads as the make-ten strategy, with correct singular/plural', () => {
    expect(traceSentences(makeTen(8, 5), t, fmt)).toEqual([
      'Al 8 le faltan 2 para llegar a 10',
      'El 5 se separa en 2 y 3',
      '8 y 2 hacen 10',
      '10 y 3 hacen 13',
    ]);
    expect(traceSentences(makeTen(9, 2), t, fmt)[0]).toBe('Al 9 le falta 1 para llegar a 10');
  });
  it('5 + 8 starts with the bigger number; 13 − 5 goes back through ten', () => {
    expect(traceSentences(makeTen(5, 8), t, fmt)[0]).toBe('Empezamos por el más grande: 8 más 5');
    expect(traceSentences(backThroughTen(13, 5), t, fmt)).toEqual([
      'Del 13 al 10 hay 3',
      'El 5 se separa en 3 y 2',
      '13 menos 3 son 10',
      '10 menos 2 son 8',
    ]);
  });
});
