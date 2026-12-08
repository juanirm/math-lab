import { describe, expect, it } from 'vitest';
import { check, choiceSets, choicesFor } from '../check';
import { classify } from '../geometry';
import { PAIR, thingOf, unitCode } from '../measure';
import { createRng, deriveSeed } from '../rng';
import { verifyTrace } from '../strategies';
import type { Generator, Problem } from '../types';
import { problemLook, sameLook } from '../sameLook';
import { generateBlock, GENERATORS } from './index';

const SEEDS = 1000;

/** Evaluates a prompt independently of the generator, to check its answer. */
function evaluate(p: Problem): number {
  const e = p.prompt;
  switch (e.kind) {
    case 'count':
      return e.n;
    case 'missing':
      return e.total - e.known;
    case 'binary':
      return e.op === '+' ? e.a + e.b : e.a - e.b;
    case 'half':
      return e.n / 2;
    case 'build':
      return e.counts.reduce((s, c) => s + c.count * 10 ** c.place, 0);
    case 'digit':
      return Number(String(e.n).at(-1 - e.place));
    case 'sequence':
      return e.terms.at(-1)! + (e.terms[1]! - e.terms[0]!);
    case 'locate':
      return e.n;
    case 'column':
      return e.op === '+' ? e.a + e.b : e.a - e.b;
    case 'groups':
      return e.groups * e.size;
    case 'times':
      return e.a * e.b;
    case 'divide':
      return e.a / e.b;
    case 'money':
      return e.items.reduce((a, b) => a + b, 0);
    case 'pay':
      return e.price;
    case 'change':
      return e.paid - e.price;
    case 'clock':
    case 'setClock':
      return e.time;
    case 'duration':
      return e.end - e.start;
    case 'later':
      return e.start + e.minutes;
    case 'shape':
      return classify(e.figure, e.ask);
    case 'ruler':
      return e.to - e.from;
    case 'unit':
      return unitCode(thingOf(e.thing)!.unit);
    case 'jug':
      return e.ml;
    case 'weights':
      return e.items.reduce((a, b) => a + b, 0);
    case 'convert': {
      const f = PAIR[e.quantity].factor;
      if (e.to === 'big') return e.small / f;
      return e.part ? f / e.part : e.big * f + e.small;
    }
    case 'fill':
      return e.target - e.have;
  }
}

describe.each(Object.values(GENERATORS) as Generator<unknown>[])('generator $id', (gen) => {
  const levels = [gen.defaults, ...gen.levels];

  it.each(levels.map((params, i) => [i === 0 ? 'defaults' : `level ${i}`, params] as const))(
    '%s: 1,000 seeds keep constraints, correct answers and consistent traces',
    (_name, params) => {
      for (let s = 0; s < SEEDS; s++) {
        const p = gen.generate(createRng(`seed-${s}`), params);
        const where = `seed-${s} ${p.key}`;
        expect(gen.constraints(p, params), where).toEqual([]);
        expect(p.skill, where).toBe(gen.id);
        expect(p.answer, where).toBe(evaluate(p));
        expect(Number.isInteger(p.answer) && p.answer >= 0, where).toBe(true);
        expect(verifyTrace(p.strategy), where).toEqual([]);
        expect(p.strategy.result, where).toBe(p.answer);
        expect(gen.strategies, where).toContain(
          p.strategy.strategy === 'subitize' ? 'subitize' : p.strategy.strategy,
        );
        expect(check(p, p.answer).correct, where).toBe(true);
        expect(check(p, p.answer + (p.tolerance ?? 0) + 1).correct, where).toBe(false);
      }
    },
  );

  it.each(levels.map((params, i) => [i, params] as const))(
    'level %i: a block has no repeats while distinct looks last',
    (_i, params) => {
      const distinct = new Set<string>();
      for (let s = 0; s < SEEDS; s++)
        distinct.add(problemLook(gen.generate(createRng(`d-${s}`), params)));
      for (let s = 0; s < 50; s++) {
        const count = Math.min(10, distinct.size);
        const looks = generateBlock(gen, `block-${s}`, params, count).map(problemLook);
        expect(new Set(looks).size, `block-${s}`).toBe(count);
      }
      // Longer than the space: no back-to-back repeats.
      const long = generateBlock(gen, 'long', params, distinct.size + 5).map(problemLook);
      if (distinct.size > 1) long.forEach((k, i) => i > 0 && expect(k).not.toBe(long[i - 1]));
    },
  );

  it.each(levels.map((params, i) => [i, params] as const))(
    'level %i: never two problems in a row that look the same to the kid',
    (_i, params) => {
      const looks = new Set<string>();
      for (let s = 0; s < SEEDS; s++)
        looks.add(problemLook(gen.generate(createRng(`l-${s}`), params)));
      if (looks.size < 2) return;
      for (let s = 0; s < 50; s++) {
        const block = generateBlock(gen, `look-${s}`, params, 12);
        block.forEach((p, i) => {
          if (i > 0) expect(sameLook(p, block[i - 1]), `look-${s} #${i} ${p.key}`).toBe(false);
        });
      }
    },
  );

  it('is reproducible: same seed, same block', () => {
    const a = generateBlock(gen, 'same', gen.defaults, 10);
    const b = generateBlock(gen, 'same', gen.defaults, 10);
    expect(a).toEqual(b);
  });
});

describe('what a problem looks like to the kid', () => {
  const base = GENERATORS.A1.generate(createRng('x'), GENERATORS.A1.defaults);
  const count = (n: number, arrangement: 'dots' | 'fingers'): Problem => ({
    ...base,
    key: `count:${n}:${arrangement}`,
    prompt: { kind: 'count', n, arrangement },
    answer: n,
  });
  it('ignores how it is drawn and the order of the numbers', () => {
    expect(sameLook(count(5, 'dots'), count(5, 'fingers'))).toBe(true);
    expect(sameLook(count(5, 'dots'), count(4, 'dots'))).toBe(false);
    const add = (a: number, b: number) => ({
      ...count(1, 'dots'),
      prompt: { kind: 'binary' as const, op: '+' as const, a, b },
      answer: a + b,
    });
    expect(sameLook(add(3, 5), add(5, 3))).toBe(true);
    expect(sameLook(add(2, 6), add(3, 5))).toBe(false);
  });
});

describe('strategies', () => {
  it('8 + 5 makes ten: 8 needs 2, 5 = 2 + 3, 10 + 3', () => {
    const p = GENERATORS.A8.generate(createRng('x'), GENERATORS.A8.defaults);
    expect(verifyTrace(p.strategy)).toEqual([]);
    expect(
      GENERATORS.A8.constraints(
        { ...p, prompt: { kind: 'binary', op: '+', a: 8, b: 2 }, answer: 10 },
        GENERATORS.A8.defaults,
      ),
    ).toContain('crosses ten (sum > 10)');
  });

  it('A8 covers every crossing pair from the easiest level up', () => {
    const keys = new Set<string>();
    for (let s = 0; s < 3000; s++)
      keys.add(GENERATORS.A8.generate(createRng(`c${s}`), GENERATORS.A8.levels[2]!).key);
    // pairs a,b in 1..9 with a+b > 10: 36 ordered pairs (both orders allowed)
    expect(keys.size).toBe(36);
  });

  it('A9 covers every crossing subtraction up to 18 − 9', () => {
    const keys = new Set<string>();
    for (let s = 0; s < 3000; s++)
      keys.add(GENERATORS.A9.generate(createRng(`c${s}`), GENERATORS.A9.defaults).key);
    expect(keys.size).toBe(36);
  });

  it('broken traces are caught', () => {
    expect(
      verifyTrace({
        strategy: 'make-ten',
        steps: [
          { t: 'gap', from: 8, to: 10, gap: 2 },
          { t: 'split', whole: 5, parts: [3, 2] },
          { t: 'add', a: 8, b: 2, result: 10 },
          { t: 'add', a: 10, b: 3, result: 13 },
        ],
        result: 13,
      }),
    ).not.toEqual([]);
  });
});

describe('check and choices', () => {
  const p8plus5: Problem = GENERATORS.A8.generate(createRng('x'), GENERATORS.A8.defaults);
  it('names likely misconceptions', () => {
    const p: Problem = { ...p8plus5, prompt: { kind: 'binary', op: '+', a: 8, b: 5 }, answer: 13 };
    expect(check(p, 12).misconception).toBe('off-by-one');
    expect(check(p, 3).misconception).toBe('wrong-operation');
    expect(check(p, 23).misconception).toBe('off-by-ten');
    expect(check(p, 8).misconception).toBe('echoed-number');
  });
  it('choices include the answer, are distinct and in range', () => {
    for (let s = 0; s < SEEDS; s++) {
      const rng = createRng(deriveSeed('choices', s));
      for (const gen of Object.values(GENERATORS) as Generator<unknown>[]) {
        const p = gen.generate(rng, gen.defaults);
        if (!p.skill.startsWith('A')) continue; // B and C: own ranges, tested per track
        const cs = choicesFor(p, 4, rng.shuffle);
        expect(cs).toContain(p.answer);
        expect(new Set(cs).size).toBe(cs.length);
        expect(cs.length).toBeGreaterThanOrEqual(3);
        cs.forEach((c) => expect(c >= 0 && c <= 20).toBe(true));
        const sets = choiceSets(p, rng.shuffle);
        expect(sets.many).toContain(p.answer);
        expect(sets.few).toContain(p.answer);
        expect(sets.few.every((x) => sets.many.includes(x))).toBe(true);
        expect(sets.many.length).toBeGreaterThanOrEqual(6);
        expect(sets.few.length).toBeLessThanOrEqual(4);
      }
    }
  });
});
