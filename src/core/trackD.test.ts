import { describe, expect, it } from 'vitest';
import { answerRange, check, choiceSets } from './check';
import { D1, D2, D3, D4, GENERATORS } from './generators';
import { PLACEMENT_SKILLS } from './placement';
import { skillReport } from './report';
import { createRng } from './rng';
import { SKILLS, skillsOfTrack, topoOrder } from './skills';
import { changeStops, changeUp, countMoney, payBiggest, verifyTrace } from './strategies';
import { EURO_PIECES, isNote, type Problem } from './types';

const problem = (over: Partial<Problem> & Pick<Problem, 'prompt' | 'answer'>): Problem => ({
  key: 'k',
  skill: 'D1',
  strategy: { strategy: 'simple', steps: [], result: over.answer },
  countingGap: 0,
  ...over,
});

describe('Track D skills', () => {
  it('D1–D4 are Track D; change rests on counting up (A11) and on cents', () => {
    expect(skillsOfTrack('D')).toEqual(['D1', 'D2', 'D3', 'D4']);
    const order = topoOrder();
    expect(order.indexOf('D1')).toBeGreaterThan(order.indexOf('B1'));
    expect(order.indexOf('D4')).toBeGreaterThan(order.indexOf('A11'));
    expect(order.indexOf('D4')).toBeGreaterThan(order.indexOf('D3'));
    expect(SKILLS.D4.prereqs).toContain('D3');
  });
  it('the euro has 12 pieces, notes from 5 €', () => {
    expect(EURO_PIECES).toHaveLength(12);
    expect(isNote(500)).toBe(true);
    expect(isNote(200)).toBe(false);
  });
  it('placement does not test money: its sea starts at the first island', () => {
    expect(PLACEMENT_SKILLS.some((s) => s.startsWith('D'))).toBe(false);
  });
});

describe('counting money (D1, D3)', () => {
  it('biggest first, with a running total: 2 €, 10 €, 1 €, 2 € → 10, 12, 14, 15', () => {
    const t = countMoney([200, 1000, 100, 200]);
    expect(t.steps.map((s) => (s.t === 'take' ? [s.value, s.total] : null))).toEqual([
      [1000, 1000],
      [200, 1200],
      [200, 1400],
      [100, 1500],
    ]);
    expect(t.result).toBe(1500);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('a running total that slips is caught', () => {
    expect(
      verifyTrace({
        strategy: 'count-money',
        steps: [
          { t: 'take', value: 50, total: 50 },
          { t: 'take', value: 20, total: 80 },
        ],
        result: 80,
      }),
    ).toContain('the running total is wrong');
  });
  it('small coins before big ones is caught', () => {
    expect(
      verifyTrace({
        strategy: 'count-money',
        steps: [
          { t: 'take', value: 20, total: 20 },
          { t: 'take', value: 50, total: 70 },
        ],
        result: 70,
      }),
    ).toContain('not biggest first');
  });
});

describe('paying exactly (D2, D3)', () => {
  it('37 € is 20 + 10 + 5 + 2: the biggest that fits, each time', () => {
    const t = payBiggest(3700, [100, 200, 500, 1000, 2000]);
    expect(t.steps.map((s) => (s.t === 'take' ? s.value : 0))).toEqual([2000, 1000, 500, 200]);
    expect(t.result).toBe(3700);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('with the 1-2-5 pieces it is the fewest pieces for every price to 100 €', () => {
    const pieces = [100, 200, 500, 1000, 2000, 5000];
    // Fewest pieces by dynamic programming, to compare.
    const best = [0];
    for (let c = 1; c <= 100; c++)
      best[c] = Math.min(...pieces.filter((p) => p / 100 <= c).map((p) => best[c - p / 100]! + 1));
    for (let euros = 1; euros <= 100; euros++)
      expect(payBiggest(euros * 100, pieces).steps, `${euros} €`).toHaveLength(best[euros]!);
  });
  it('cents: 3,70 € is 2 € + 1 € + 50 + 20', () => {
    const t = payBiggest(370, [10, 20, 50, 100, 200, 500]);
    expect(t.steps.map((s) => (s.t === 'take' ? s.value : 0))).toEqual([200, 100, 50, 20]);
  });
});

describe('the change, counting up (D4)', () => {
  it('3,40 € paid with 5 €: 4 → 5, so 0,60 + 1 = 1,60 €', () => {
    expect(changeStops(340, 500)).toEqual([340, 400, 500]);
    const t = changeUp(340, 500);
    expect(t.steps.at(-1)).toEqual({ t: 'total', parts: [60, 100], result: 160 });
    expect(t.result).toBe(160);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('13,45 € paid with 20 €: 13,50 → 14 → 15 → 20', () => {
    expect(changeStops(1345, 2000)).toEqual([1345, 1350, 1400, 1500, 2000]);
    expect(changeUp(1345, 2000).result).toBe(655);
  });
  it('7 € paid with 10 €: one jump', () => {
    const t = changeUp(700, 1000);
    expect(t.steps).toEqual([{ t: 'gap', from: 700, to: 1000, gap: 300 }]);
    expect(verifyTrace(t)).toEqual([]);
  });
  it('every price to 50 € in 5 cents, paid with 50 €, chains and adds up', () => {
    for (let price = 5; price < 5000; price += 5) {
      const t = changeUp(price, 5000);
      expect(t.result).toBe(5000 - price);
      expect(verifyTrace(t), String(price)).toEqual([]);
    }
  });
  it('jumps that do not chain are caught', () => {
    expect(
      verifyTrace({
        strategy: 'change-up',
        steps: [
          { t: 'gap', from: 340, to: 350, gap: 10 },
          { t: 'gap', from: 360, to: 500, gap: 140 },
          { t: 'total', parts: [10, 140], result: 150 },
        ],
        result: 150,
      }),
    ).toContain('jumps do not chain');
  });
});

describe('Track D generators', () => {
  const gens = [D1, D2, D3, D4] as const;
  it('every level keeps its constraints and a true trace over 500 seeds', () => {
    for (const gen of gens)
      gen.levels.forEach((params, li) => {
        const rng = createRng(`d-${gen.id}-${li}`);
        for (let i = 0; i < 500; i++) {
          const p = (gen.generate as (r: typeof rng, x: typeof params) => Problem)(rng, params);
          expect(
            (gen.constraints as (x: Problem, y: typeof params) => string[])(p, params),
            `${gen.id}[${li}] ${p.key}`,
          ).toEqual([]);
          expect(verifyTrace(p.strategy), p.key).toEqual([]);
          expect(p.strategy.result, p.key).toBe(p.answer);
        }
      });
  });
  it('a purse is never shown already sorted (finding the big ones is the skill)', () => {
    const rng = createRng('sorted');
    for (let i = 0; i < 300; i++) {
      const p = D1.generate(rng, D1.levels[1]!);
      const items = (p.prompt as { items: number[] }).items;
      if (items.length > 2) expect(items.join()).not.toBe([...items].sort((a, b) => b - a).join());
    }
  });
  it('registered with the other generators', () => {
    expect(GENERATORS.D4).toBe(D4);
  });
});

describe('money slips and choices', () => {
  const purse = problem({
    prompt: { kind: 'money', items: [1000, 200, 50] },
    answer: 1250,
    skill: 'D3',
  });
  it('a coin left out is a missed coin', () => {
    expect(check(purse, 1050)).toEqual({ correct: false, misconception: 'missed-coin' });
    expect(check(purse, 1200)).toEqual({ correct: false, misconception: 'missed-coin' });
  });
  it('paying one piece too many is a missed coin', () => {
    const pay = problem({ prompt: { kind: 'pay', price: 370 }, answer: 370, skill: 'D3' });
    expect(check(pay, 420).misconception).toBe('missed-coin');
    expect(check(pay, 370).correct).toBe(true);
  });
  it('change: 5 € − 3,40 € as 2,60 € is a euro off; adding is the wrong operation', () => {
    const ch = problem({
      prompt: { kind: 'change', price: 340, paid: 500 },
      answer: 160,
      skill: 'D4',
    });
    expect(check(ch, 260).misconception).toBe('euro-off');
    expect(check(ch, 840).misconception).toBe('wrong-operation');
    expect(check(ch, 340).misconception).toBe('echoed-number');
  });
  it('choices are real amounts, with the tempting slips first', () => {
    const order = <T>(xs: readonly T[]) => [...xs];
    const { many, few } = choiceSets(purse, order, answerRange(purse));
    expect(many).toHaveLength(8);
    expect(few).toContain(1250);
    expect(few).toContain(250); // the 10 € note left out
    expect(many.every((c) => c > 0)).toBe(true);
    expect(new Set(many).size).toBe(many.length);
  });
  it('the report shows the money slips', () => {
    const at = '2026-12-07T10:00:00.000Z';
    const attempts = [1, 2].map(() => ({
      id: 'x',
      profileId: 'p',
      at,
      skill: 'D4' as const,
      problemKey: 'c:340/500',
      game: 'vuelta',
      response: 260,
      correct: false,
      misconception: 'euro-off' as const,
      latencyMs: 9000,
      support: 'numbers' as const,
      offered: 'numbers' as const,
      peeked: false,
      hints: 0,
      flaggedHard: false,
      countingGap: 16,
    }));
    const r = skillReport('D4', attempts as never, 0, new Date(at));
    expect(r.slip).toEqual({ kind: 'euro-off', count: 2 });
  });
});
