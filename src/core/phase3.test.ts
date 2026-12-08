import { describe, expect, it } from 'vitest';
import type { Attempt } from './attempts';
import {
  blockProblems,
  encode,
  missedProblems,
  resultTotals,
  seedForKid,
  totalItems,
  type Assignment,
  type ExerciseBlock,
  type HomeworkResult,
} from './homework';
import { decodeAssignment, decodeResult, parseAssignment } from '../codec/homework';
import { applyEvent, NEW_COMBO } from './rewards';
import { kidReport, lastDays, skillReport, weekStart } from './report';

const ex = (id: string, skill: ExerciseBlock['skill'], count: number): ExerciseBlock => ({
  id,
  kind: 'exercise',
  skill,
  count,
  support: 'adaptive',
  hints: true,
});

const assignment: Assignment = {
  v: 1,
  id: 'hw1',
  title: 'Semana 1: amigos del 10',
  message: '¡Tú puedes!',
  due: '2026-12-11',
  seed: 'abc',
  reward: 20,
  createdAt: '2026-12-06T10:00:00Z',
  blocks: [
    ex('b1', 'A4', 10),
    ex('b2', 'A8', 10),
    {
      id: 'b3',
      kind: 'game',
      game: 'puente',
      level: 'add',
      skill: 'A8',
      rounds: 5,
      support: 'picture',
      hints: false,
    },
  ],
};

describe('homework links', () => {
  it('round-trips an assignment and stays short', () => {
    const code = encode(assignment);
    expect(decodeAssignment(code)).toEqual(assignment);
    expect(code.length).toBeLessThan(600);
    expect(code).toMatch(/^[A-Za-z0-9+\-$]+\.[0-9a-z]{4}$/);
  });

  it('rejects a damaged or edited link', () => {
    const code = encode(assignment);
    expect(decodeAssignment(code.slice(0, -1) + (code.endsWith('a') ? 'b' : 'a'))).toBeNull();
    expect(decodeAssignment(code.slice(5))).toBeNull();
    expect(decodeAssignment('nonsense')).toBeNull();
    expect(decodeAssignment(encode({ ...assignment, title: 'x'.repeat(500) }))).toBeNull();
  });

  it('validates blocks', () => {
    expect(!!parseAssignment({ ...assignment, blocks: [] })).toBe(false);
    expect(
      !!parseAssignment({ ...assignment, blocks: [{ ...ex('b', 'A4', 10), skill: 'Z9' }] }),
    ).toBe(false);
    expect(!!parseAssignment({ ...assignment, blocks: [{ ...ex('b', 'A4', 0) }] })).toBe(false);
    expect(!!parseAssignment({ ...assignment, due: 'tomorrow' })).toBe(false);
    expect(!!parseAssignment(assignment)).toBe(true);
  });
});

describe('homework problems', () => {
  it('are reproducible from the seed and differ per kid', () => {
    const b = assignment.blocks[0] as ExerciseBlock;
    const once = blockProblems('abc', b).map((p) => p.key);
    expect(blockProblems('abc', b).map((p) => p.key)).toEqual(once);
    expect(once).toHaveLength(10);
    const kidA = blockProblems(seedForKid('abc', 'kid-a'), b).map((p) => p.key);
    const kidB = blockProblems(seedForKid('abc', 'kid-b'), b).map((p) => p.key);
    expect(kidA).not.toEqual(kidB);
    expect(totalItems(assignment.blocks)).toBe(25);
  });

  it('lists the missed problems from the answers alone', () => {
    const b1 = assignment.blocks[0] as ExerciseBlock;
    const problems = blockProblems('kidseed', b1);
    const answers = problems.map((p, i) => (i === 2 ? p.answer + 1 : i === 5 ? null : p.answer));
    const result: HomeworkResult = {
      v: 1,
      id: 'hw1:kidseed',
      assignmentId: 'hw1',
      title: assignment.title,
      kid: 'Cometa',
      seed: 'kidseed',
      blocks: assignment.blocks,
      results: [
        { blockId: 'b1', correct: 8, total: 10, ms: 60_000, helped: 2, answers },
        { blockId: 'b3', correct: 4, total: 5, ms: 90_000, helped: 0 },
      ],
      startedAt: '2026-12-06T10:00:00Z',
      finishedAt: '2026-12-06T10:05:00Z',
    };
    const missed = missedProblems(result);
    expect(missed.map((m) => m.problem.key)).toEqual([problems[2]!.key, problems[5]!.key]);
    expect(missed[1]!.given).toBeNull();
    expect(resultTotals(result)).toEqual({ correct: 12, total: 15, ms: 150_000, helped: 2 });
    // and the result travels by link too
    expect(decodeResult(encode(result))).toEqual(result);
    expect(decodeResult(encode({ ...result, results: [{ blockId: 1 }] }))).toBeNull();
  });
});

describe('homework rewards', () => {
  it('pays the homework bonus plus the parent extra', () => {
    const out = applyEvent({ type: 'HomeworkCompleted', bonus: 20 }, NEW_COMBO);
    expect(out.rewards).toEqual([
      { kind: 'gems', amount: 30, reason: 'homework' },
      { kind: 'xp', amount: 50, reason: 'homework' },
    ]);
  });
});

describe('parent report', () => {
  const at = (day: number, hour = 10) => new Date(2026, 10, day, hour).toISOString();
  const attempt = (day: number, latencyMs: number, extra: Partial<Attempt> = {}): Attempt => ({
    v: 1,
    id: `${day}-${latencyMs}`,
    profileId: 'p',
    at: at(day),
    skill: 'A8',
    problemKey: '8+5',
    source: 'adventure',
    response: 13,
    correct: true,
    latencyMs,
    support: 'numbers',
    peeked: false,
    hints: 0,
    flaggedHard: false,
    countingGap: 3,
    ...extra,
  });

  it('weeks start on Monday and days are listed oldest first', () => {
    expect(weekStart(new Date(2026, 11, 6))).toBe('2026-11-30'); // a Sunday
    expect(weekStart(new Date(2026, 11, 7))).toBe('2026-12-07'); // a Monday
    expect(lastDays(new Date(2026, 11, 2), 3)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02']);
  });

  it('shows the median time per week, flags and the "hard" count', () => {
    const list = [
      attempt(2, 9000),
      attempt(3, 7000),
      attempt(10, 5000),
      attempt(11, 4000, { flaggedHard: true }),
      attempt(11, 20_000, { support: 'picture' }), // not independent: left out of the trend
    ];
    const r = skillReport('A8', list, 1, new Date(2026, 10, 12), 3);
    expect(r.trend.map((w) => w.week)).toEqual(['2026-10-26', '2026-11-02', '2026-11-09']);
    expect(r.trend.map((w) => w.medianMs)).toEqual([null, 8000, 4500]);
    expect(r.flaggedHard).toBe(1);
    expect(r.independence).toBeCloseTo(4 / 5);
    expect(r.best).toBe(1);
  });

  it('lists practised skills in ladder order', () => {
    const list = [attempt(2, 3000), attempt(2, 3000, { skill: 'A4', id: 'x' })];
    expect(kidReport(list, { A8: 2 }, new Date(2026, 10, 12)).map((s) => s.skill)).toEqual([
      'A4',
      'A8',
    ]);
  });
});

describe('report: Track B slips', () => {
  it('names the most frequent place-value slip once it happens twice', () => {
    const base = {
      v: 1 as const,
      profileId: 'k',
      skill: 'B9' as const,
      problemKey: '365+278:col',
      source: 'adventure' as const,
      response: 533,
      correct: false,
      latencyMs: 9000,
      support: 'numbers' as const,
      peeked: false,
      hints: 0,
      flaggedHard: false,
      countingGap: 2,
    };
    const at = (i: number) => new Date(2026, 11, 1, 10, i).toISOString();
    const one = [{ ...base, id: 'a', at: at(1), misconception: 'lost-carry' as const }];
    const now = new Date(2026, 11, 2);
    expect(skillReport('B9', one, 0, now).slip).toBeNull();
    const two = [...one, { ...base, id: 'b', at: at(2), misconception: 'lost-carry' as const }];
    expect(skillReport('B9', two, 0, now).slip).toEqual({ kind: 'lost-carry', count: 2 });
  });
  it('names the fact next door in a table (Track C)', () => {
    const base = {
      v: 1 as const,
      profileId: 'k',
      skill: 'C4' as const,
      problemKey: 't:6x7',
      source: 'adventure' as const,
      response: 48,
      correct: false,
      latencyMs: 4000,
      support: 'numbers' as const,
      peeked: false,
      hints: 0,
      flaggedHard: false,
      countingGap: 42,
      misconception: 'neighbour-fact' as const,
    };
    const at = (i: number) => new Date(2026, 11, 1, 10, i).toISOString();
    const two = [
      { ...base, id: 'a', at: at(1) },
      { ...base, id: 'b', at: at(2) },
    ];
    expect(skillReport('C4', two, 0, new Date(2026, 11, 2)).slip).toEqual({
      kind: 'neighbour-fact',
      count: 2,
    });
  });
});
