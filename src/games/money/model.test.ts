import { describe, expect, it } from 'vitest';
import { D2, D3, D4 } from '../../core/generators';
import { createRng } from '../../core/rng';
import { changeUp, countMoney, payBiggest } from '../../core/strategies';
import type { Problem } from '../../core/types';
import { isMoneyPrompt, moneyBeats, moneyScene, stepPieces, walletFor } from './model';

const purse = {
  prompt: { kind: 'money', items: [200, 1000, 100, 200] },
  strategy: countMoney([200, 1000, 100, 200]),
} as const satisfies Pick<Problem, 'prompt' | 'strategy'>;

describe('the money help, one step per tap', () => {
  it('counting: the purse biggest first, one more piece lit per step', () => {
    expect(moneyBeats(purse)).toBe(4);
    expect(moneyScene(purse, 0)).toEqual({ kind: 'row', pieces: [1000, 200, 200, 100], lit: 0 });
    expect(moneyScene(purse, 2)).toMatchObject({ lit: 2 });
  });
  it('paying: the way to pay appears one piece per step', () => {
    const pay = {
      prompt: { kind: 'pay', price: 3700 },
      strategy: payBiggest(3700, [100, 200, 500, 1000, 2000]),
    } as const;
    expect(stepPieces(pay)).toEqual([2000, 1000, 500, 200]);
    expect(moneyScene(pay, 0)).toMatchObject({ pieces: [] });
    expect(moneyScene(pay, 2)).toMatchObject({ pieces: [2000, 1000] });
  });
  it('change: the line from the price to the money paid, one jump per step', () => {
    const ch = {
      prompt: { kind: 'change', price: 340, paid: 500 },
      strategy: changeUp(340, 500),
    } as const;
    expect(moneyBeats(ch)).toBe(3); // two jumps and the total
    expect(moneyScene(ch, 0)).toEqual({ kind: 'line', stops: [340, 400, 500], shown: 0 });
    expect(moneyScene(ch, 3)).toMatchObject({ shown: 2 });
  });
  it('only money prompts are money', () => {
    expect(isMoneyPrompt({ kind: 'pay', price: 100 })).toBe(true);
    expect(isMoneyPrompt({ kind: 'times', a: 2, b: 3 })).toBe(false);
  });
});

describe('the purse', () => {
  it('paying: the level pieces up to the price, and the next one up', () => {
    const pay = {
      prompt: { kind: 'pay', price: 700 },
      strategy: payBiggest(700, [100, 200, 500]),
    } as const;
    expect(walletFor(pay, [100, 200, 500, 1000, 2000])).toEqual([100, 200, 500, 1000]);
  });
  it('every price of every level can be paid exactly from its purse', () => {
    for (const [gen, levels] of [
      [D2, D2.levels],
      [D3, D3.levels.filter((l) => l.form === 'pay')],
    ] as const)
      levels.forEach((params, li) => {
        const rng = createRng(`purse-${gen.id}-${li}`);
        for (let i = 0; i < 300; i++) {
          const p = (gen.generate as (r: typeof rng, x: typeof params) => Problem)(rng, params);
          const wallet = walletFor(p, (params as { pieces: number[] }).pieces);
          expect(payBiggest(p.answer, wallet).result, p.key).toBe(p.answer);
        }
      });
  });
  it('change: pieces below the money paid, fine enough for the change', () => {
    const ch = {
      prompt: { kind: 'change', price: 345, paid: 500 },
      strategy: changeUp(345, 500),
    } as const;
    const w = walletFor(ch);
    expect(w).toContain(5);
    expect(w).not.toContain(500);
    expect(w).not.toContain(2);
    const rng = createRng('change');
    for (const params of D4.levels)
      for (let i = 0; i < 300; i++) {
        const p = D4.generate(rng, params);
        expect(payBiggest(p.answer, walletFor(p)).result, p.key).toBe(p.answer);
      }
  });
});
