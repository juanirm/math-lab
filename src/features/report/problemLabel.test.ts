import { describe, expect, it } from 'vitest';
import { formatter, moneyFormatter } from '../../games/shared/useFormat';
import { problemLabel } from './problemLabel';

const f = { num: formatter('es-ES'), money: moneyFormatter('es-ES') };
// Intl puts a no-break space before the €.
const eur = (s: string) => s.replace(/ €/g, '\u00a0€');

describe('problem labels in the report', () => {
  it('names geometry problems by their figure, not counts', () => {
    const g = { ...f, geo: (n: string) => `<${n}>` };
    expect(problemLabel('F6', 'quad:rhombus', g)).toBe('<rhombus>');
    expect(problemLabel('F3', 'find:angle:acute', g)).toBe('<acute>');
    expect(problemLabel('F6', 'countRight:2', g)).toBeNull();
  });

  it('writes rulers, unit changes and fills; unit choices and jugs need their picture', () => {
    expect(problemLabel('G1', 'r:2-9', f)).toBe('📏 2 → 9');
    expect(problemLabel('G4', 'cv:length:small:2:35:', f)).toBe('2 m 35 cm → cm');
    expect(problemLabel('G4', 'cv:mass:small:1:0:2', f)).toBe('½ kg → g');
    expect(problemLabel('G4', 'cv:mass:big:0:3000:', f)).toBe('3.000 g → kg');
    expect(problemLabel('G5', 'f:capacity:650/1000', f)).toBe('650 → 1.000 ml');
    expect(problemLabel('G2', 'u:pencil', f)).toBeNull();
    expect(problemLabel('G3', 'j:700/100/1000', f)).toBeNull();
  });

  it('writes sums, differences and missing numbers', () => {
    expect(problemLabel('A5', '8+5', f)).toBe('8 + 5');
    expect(problemLabel('A6', '13-5:up', f)).toBe('13 − 5');
    expect(problemLabel('B8', '1250+375:col', f)).toBe('1.250 + 375');
    expect(problemLabel('A4', '10=7+?', f)).toBe('10 = 7 + ?');
  });

  it('writes tables and division', () => {
    expect(problemLabel('C2', 't:6x7', f)).toBe('6 × 7');
    expect(problemLabel('C1', 'g:3x4', f)).toBe('3 × 4');
    expect(problemLabel('C5', 'd:42/6:share', f)).toBe('42 ÷ 6');
  });

  it('reads a track-B place value as nothing: it needs its picture', () => {
    expect(problemLabel('B1', 'd:345@1', f)).toBeNull();
    expect(problemLabel('A1', 'count:7:dice', f)).toBeNull();
  });

  it('writes money and time', () => {
    expect(problemLabel('D2', 'p:250', f)).toBe(eur('2,50 €'));
    expect(problemLabel('D3', 'c:350/500', f)).toBe(eur('5 € − 3,50 €'));
    expect(problemLabel('E2', 'clk:3:45', f)).toBe('3:45');
    expect(problemLabel('E4', 'd:280-355', f)).toBe('4:40 → 5:55');
    expect(problemLabel('E4', 'l:195+40', f)).toBe('3:15 + 40 min');
  });
});
