import { describe, expect, it } from 'vitest';
import i18n from '../../i18n';
import { GENERATORS } from '../../core/generators';
import { unitCode } from '../../core/measure';
import { createRng } from '../../core/rng';
import {
  convertUnits,
  countWeights,
  fillUp,
  readJug,
  rulerCount,
  unitSense,
} from '../../core/strategies';
import type { Expression, Problem, StrategyTrace } from '../../core/types';
import { traceSentences } from '../shared/narration';
import { formatter, measureFormatter } from '../shared/useFormat';
import {
  choiceFormat,
  convertBlocks,
  isMeasurePrompt,
  measureHelpBeat,
  measureQuestion,
  measureScene,
  stepUnit,
  type MeasurePrompt,
} from './model';

const tg = i18n.getFixedT('es', 'games');
const ts = i18n.getFixedT('es', 'strategies');
const m = measureFormatter(formatter('es'), (u) => tg(`measure.unit.${u}`));
const NB = ' ';
const sp = (s: string) => s.replace(/(\d) (cm|m|km|g|kg|ml|l)(?=[\s,.:?]|$)/g, `$1${NB}$2`);

const make = (prompt: Expression, strategy: StrategyTrace): Problem => ({
  key: 'k',
  skill: 'G1',
  prompt,
  answer: strategy.result,
  strategy,
  countingGap: 1,
});
const say = (p: Problem) =>
  traceSentences(p.strategy, ts, formatter('es'), undefined, {
    m,
    unit: stepUnit(p.prompt as MeasurePrompt),
  });

describe('amounts with units', () => {
  it('Spanish writes 1.500 g, 2 m 35 cm and the litre as l', () => {
    expect(m.amount(1500, 'g')).toBe(`1.500${NB}g`);
    expect(m.mixed('length', 2, 35)).toBe(sp('2 m 35 cm'));
    expect(m.amount(1, 'L')).toBe(`1${NB}l`);
  });
  it('a unit choice keeps the number and changes the unit', () => {
    const p = GENERATORS.G2.generate(createRng('u'), GENERATORS.G2.levels[0]!).prompt;
    if (p.kind !== 'unit') throw new Error('unit');
    const f = choiceFormat(p, m);
    expect(f(unitCode('m'))).toBe(`${p.value}${NB}m`);
    expect(f(unitCode('km'))).toBe(`${p.value}${NB}km`);
  });
  it('to the big unit the answer is in the big unit', () => {
    const p: MeasurePrompt = { kind: 'convert', quantity: 'mass', to: 'big', big: 0, small: 3000 };
    expect(choiceFormat(p, m)(3)).toBe(`3${NB}kg`);
  });
});

describe('questions', () => {
  it('the thing, the amount and the target are said in words', () => {
    const unit: MeasurePrompt = {
      kind: 'unit',
      thing: 'bath',
      quantity: 'capacity',
      value: 150,
      options: [5, 6],
    };
    expect(measureQuestion(unit, tg, ts, m)).toBe('¿Cuánto cabe en una bañera?');
    const half = {
      kind: 'convert',
      quantity: 'mass',
      to: 'small',
      big: 1,
      small: 0,
      part: 2,
    } as const;
    expect(measureQuestion(half, tg, ts, m)).toBe('¿Cuántos gramos son medio kilo?');
    const mixed = { kind: 'convert', quantity: 'length', to: 'small', big: 2, small: 35 } as const;
    expect(measureQuestion(mixed, tg, ts, m)).toBe(sp('¿Cuántos centímetros son 2 m 35 cm?'));
    const fill = { kind: 'fill', quantity: 'capacity', have: 650, target: 1000 } as const;
    expect(measureQuestion(fill, tg, ts, m)).toBe(
      sp('En la botella hay 650 ml. ¿Cuánto falta para 1 l?'),
    );
  });
});

describe('the help, step by step', () => {
  it('the ruler: start, end, then the length over the pencil', () => {
    const p = make({ kind: 'ruler', from: 2, to: 9, size: 15 }, rulerCount(2, 9));
    expect(say(p)).toEqual([
      'El lápiz empieza en el 2',
      'Acaba en el 9',
      sp('Del 2 al 9 hay 7 cm'),
    ]);
    const s1 = measureScene(p, 1);
    expect(s1?.kind === 'ruler' && s1.lit).toEqual({ start: true, end: false });
    const s3 = measureScene(p, 3);
    expect(s3?.kind === 'ruler' && s3.span).toBe(true);
    // The card shows everything but the length.
    expect(measureHelpBeat(p)).toBe(2);
  });
  it('the unit: each unit against something known, then the thing', () => {
    const p = make(
      { kind: 'unit', thing: 'pencil', quantity: 'length', value: 15, options: [0, 1, 2] },
      unitSense('pencil'),
    );
    const lines = say(p);
    expect(lines[0]).toBe(sp('1 cm es más o menos el ancho de un dedo'));
    expect(lines.at(-1)).toBe(sp('Un lápiz mide unos 15 cm'));
  });
  it('the jug: the number below the water, then the marks', () => {
    const p = make(
      { kind: 'jug', ml: 700, step: 100, label: 500, max: 1000 },
      readJug(700, 100, 500),
    );
    expect(say(p)).toEqual([
      sp('El número más cerca por debajo del agua es 500 ml'),
      sp('Rayas de 100 ml: 600 ml, 700 ml'),
    ]);
    const s = measureScene(p, 1);
    expect(s?.kind === 'jug' && [s.litLabel, s.counted]).toEqual([500, []]);
  });
  it('the weights, biggest first, with the running total', () => {
    const p = make({ kind: 'weights', items: [200, 1000, 500] }, countWeights([200, 1000, 500]));
    expect(say(p)[1]).toBe(sp('Con 500 g, van 1.500 g'));
    const s = measureScene(p, 2);
    expect(s?.kind === 'weights' && [s.sorted, s.lit]).toEqual([[1000, 500, 200], 2]);
  });
  it('changing units: the big ones, then the rest; halves; back to metres', () => {
    const mixed = make(
      { kind: 'convert', quantity: 'length', to: 'small', big: 2, small: 35 },
      convertUnits('length', 'small', 2, 35),
    );
    expect(say(mixed)).toEqual([
      sp('1 m son 100 cm, así que 2 m son 200 cm'),
      sp('200 cm y 35 cm hacen 235 cm'),
    ]);
    const quarter = make(
      { kind: 'convert', quantity: 'capacity', to: 'small', big: 1, small: 0, part: 4 },
      convertUnits('capacity', 'small', 1, 0, 4),
    );
    expect(say(quarter)).toEqual([
      sp('La mitad de 1.000 ml es 500 ml'),
      sp('La mitad de 500 ml es 250 ml'),
    ]);
    const back = make(
      { kind: 'convert', quantity: 'length', to: 'big', big: 0, small: 300 },
      convertUnits('length', 'big', 0, 300),
    );
    expect(say(back)).toEqual([sp('100 cm son 1 m, así que 300 cm son 3 m')]);
  });
  it('the blocks show the big units, then what each is worth; a back problem only at the end', () => {
    const p = { kind: 'convert', quantity: 'length', to: 'small', big: 2, small: 35 } as const;
    expect(convertBlocks(p, 0, m).map((b) => [b.top, b.bottom ?? ''])).toEqual([
      [`1${NB}m`, ''],
      [`1${NB}m`, ''],
      [`35${NB}cm`, ''],
    ]);
    expect(convertBlocks(p, 1, m)[0]!.bottom).toBe(`100${NB}cm`);
    const back = { kind: 'convert', quantity: 'length', to: 'big', big: 0, small: 300 } as const;
    // Before the step, one bar: how many metres it makes is the question.
    expect(convertBlocks(back, 0, m)).toHaveLength(1);
    expect(convertBlocks(back, 1, m)).toHaveLength(3);
    const quarter = {
      kind: 'convert',
      quantity: 'mass',
      to: 'small',
      big: 1,
      small: 0,
      part: 4,
    } as const;
    expect(convertBlocks(quarter, 0, m)).toHaveLength(4);
    expect(convertBlocks(quarter, 1, m)).toHaveLength(2);
    expect(convertBlocks(quarter, 2, m)[0]!.bottom).toBe(`250${NB}g`);
  });
  it('filling up: up to the next hundred, then the litre', () => {
    const p = make(
      { kind: 'fill', quantity: 'capacity', have: 650, target: 1000 },
      fillUp(650, 1000, 'capacity'),
    );
    expect(say(p)).toEqual([
      sp('De 650 ml a 700 ml faltan 50 ml'),
      sp('De 700 ml a 1.000 ml faltan 300 ml'),
      sp('50 ml + 300 ml hacen 350 ml'),
    ]);
    const s = measureScene(p, 1);
    expect(s?.kind === 'line' && s.stops).toEqual([650, 700, 1000]);
  });
  it('every Track G problem is a measuring prompt with a picture at every step', () => {
    for (const gen of [GENERATORS.G1, GENERATORS.G2, GENERATORS.G3, GENERATORS.G4, GENERATORS.G5])
      for (const params of gen.levels as never[])
        for (let s = 0; s < 50; s++) {
          const p = gen.generate(createRng(`pic${s}`), params);
          expect(isMeasurePrompt(p.prompt)).toBe(true);
          for (let b = 0; b <= p.strategy.steps.length; b++)
            expect(measureScene(p, b), `${p.key} beat ${b}`).not.toBeNull();
          expect(say(p).every((line) => line.length > 0 && !line.includes('{{'))).toBe(true);
        }
  });
});
