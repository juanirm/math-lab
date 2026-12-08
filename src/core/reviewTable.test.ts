import { describe, expect, it } from 'vitest';
import type { Attempt } from './attempts';
import { getGenerator } from './generators';
import { kidReport, type SkillReport } from './report';
import { REVIEW_MAX, roundMistakes } from './review';
import { createRng } from './rng';
import { SKILL_IDS, SKILLS } from './skills';
import {
  concernsOf,
  filterRows,
  skillRows,
  sortRows,
  statusCounts,
  type SkillRow,
} from './skillTable';
import type { Problem, SkillId } from './types';

const problems = (skill: SkillId, n: number): Problem[] => {
  const gen = getGenerator(skill)!;
  const rng = createRng('7');
  const out: Problem[] = [];
  for (let i = 0; out.length < n && i < 200; i++) {
    const p = gen.generate(rng, gen.defaults);
    if (!out.some((q) => q.key === p.key)) out.push(p);
  }
  return out;
};

describe('roundMistakes', () => {
  const [a, b, c] = problems('A4', 3) as [Problem, Problem, Problem];

  it('keeps the problems missed at the first try, in order, once each', () => {
    const out = roundMistakes([
      { problem: a, correct: false, response: 3 },
      { problem: a, correct: true, response: a.answer },
      { problem: b, correct: true, response: b.answer },
      { problem: c, correct: false, response: 1 },
      { problem: c, correct: false, response: 2 },
    ]);
    expect(out).toEqual([
      { problem: a, given: 3 },
      { problem: c, given: 1 },
    ]);
  });

  it('a problem right first and wrong later is not a mistake', () => {
    expect(
      roundMistakes([
        { problem: b, correct: true, response: b.answer },
        { problem: b, correct: false, response: 0 },
      ]),
    ).toEqual([]);
  });

  it('stays short', () => {
    const many = problems('A8', REVIEW_MAX + 3).map((p) => ({
      problem: p,
      correct: false,
      response: null,
    }));
    expect(roundMistakes(many)).toHaveLength(REVIEW_MAX);
  });
});

describe('school years', () => {
  it('every skill has a year from 1º to 4º', () => {
    for (const s of SKILL_IDS) expect([1, 2, 3, 4]).toContain(SKILLS[s].course);
  });
});

const att = (skill: SkillId, i: number, extra: Partial<Attempt> = {}): Attempt => ({
  v: 1,
  id: `${skill}-${i}`,
  profileId: 'k',
  at: new Date(Date.UTC(2026, 11, 1, 10, 0, i)).toISOString(),
  skill,
  problemKey: `p${i % 7}`,
  source: 'adventure',
  response: 0,
  correct: true,
  latencyMs: 3000,
  support: 'numbers',
  peeked: false,
  hints: 0,
  flaggedHard: false,
  countingGap: 0,
  ...extra,
});

const now = new Date('2026-12-08T12:00:00Z');
const row = (rows: SkillRow[], s: SkillId) => rows.find((r) => r.skill === s)!;

describe('skillRows', () => {
  const attempts = [
    // A1: mastered.
    ...Array.from({ length: 10 }, (_, i) => att('A1', i)),
    // A2: half wrong → struggling.
    ...Array.from({ length: 10 }, (_, i) => att('A2', 100 + i, { correct: i % 2 === 0 })),
    // A3: fine so far → learning.
    ...Array.from({ length: 6 }, (_, i) => att('A3', 200 + i)),
    // A5: only 3 answers, all wrong: too few to call it hard.
    ...Array.from({ length: 3 }, (_, i) => att('A5', 300 + i, { correct: false })),
  ];
  const best = { A1: 3, A2: 1, A3: 1, A5: 0 } as const;
  const rows = skillRows(kidReport(attempts, best, now), best);

  it('has every skill, prerequisites first', () => {
    expect(rows).toHaveLength(SKILL_IDS.length);
    const pos = new Map(rows.map((r, i) => [r.skill, i]));
    for (const r of rows)
      for (const p of SKILLS[r.skill].prereqs) expect(pos.get(p)!).toBeLessThan(pos.get(r.skill)!);
  });

  it('gives each skill a status', () => {
    expect(row(rows, 'A1').status).toBe('mastered');
    expect(row(rows, 'A2').status).toBe('struggling');
    expect(row(rows, 'A2').concerns).toContain('accuracy');
    expect(row(rows, 'A3').status).toBe('learning');
    expect(row(rows, 'A5').status).toBe('learning');
    expect(row(rows, 'A5').concerns).toEqual([]);
    // A4 builds on A2 and A3, both with a star: ready. A8 needs A4: early.
    expect(row(rows, 'A4').status).toBe('ready');
    expect(row(rows, 'A8').status).toBe('early');
    expect(row(rows, 'A8').missing).toEqual(expect.arrayContaining(['A4', 'A5', 'A7']));
    expect(row(rows, 'F1').status).toBe('ready');
  });

  it('never played has no accuracy', () => {
    expect(row(rows, 'A4').accuracy).toBeNull();
    expect(row(rows, 'A2').accuracy).toBeCloseTo(0.5);
  });

  it('flags nothing on a mastered skill', () => {
    const slow = skillRows(kidReport(attempts, best, now), best, ['A1']);
    expect(row(slow, 'A1').status).toBe('mastered');
    expect(row(slow, 'A1').concerns).toEqual([]);
  });

  it('marks slow skills from the age comparison', () => {
    const withSlow = skillRows(kidReport(attempts, best, now), best, ['A3']);
    expect(row(withSlow, 'A3').status).toBe('struggling');
    expect(row(withSlow, 'A3').concerns).toEqual(['slow']);
  });

  it('counts statuses', () => {
    const n = statusCounts(rows);
    expect(Object.values(n).reduce((a, b) => a + b, 0)).toBe(SKILL_IDS.length);
    expect(n.mastered).toBe(1);
    expect(n.struggling).toBe(1);
  });
});

describe('concernsOf', () => {
  const base: SkillReport = {
    skill: 'A8',
    best: 1,
    attempts: 20,
    accuracy: 0.9,
    independence: 1,
    medianMs: 3000,
    counting: false,
    flaggedHard: 0,
    trend: [],
    lastAt: null,
    slip: null,
  };
  it('names every reason', () => {
    expect(concernsOf(base, new Set())).toEqual([]);
    expect(
      concernsOf(
        {
          ...base,
          accuracy: 0.5,
          counting: true,
          flaggedHard: 2,
          slip: { kind: 'lost-carry', count: 3 },
        },
        new Set(['A8']),
      ),
    ).toEqual(['accuracy', 'counting', 'flagged', 'slip', 'slow']);
  });
});

describe('filter and sort', () => {
  const attempts = [
    ...Array.from({ length: 10 }, (_, i) =>
      att('A1', i, { at: `2026-12-0${(i % 3) + 1}T10:00:0${i}Z` }),
    ),
    ...Array.from({ length: 10 }, (_, i) =>
      att('B1', 50 + i, { correct: i < 3, at: '2026-12-07T10:00:00Z' }),
    ),
  ];
  const best = { A1: 2, B1: 1 } as const;
  const rows = skillRows(kidReport(attempts, best, now), best);

  it('filters by track, year, status and text (no accents)', () => {
    expect(filterRows(rows, { tracks: ['G'] }).map((r) => r.skill)).toEqual([
      'G1',
      'G2',
      'G3',
      'G4',
      'G5',
    ]);
    expect(filterRows(rows, { courses: [1] }).every((r) => r.course === 1)).toBe(true);
    expect(filterRows(rows, { statuses: ['struggling'] }).map((r) => r.skill)).toEqual(['B1']);
    const names: Partial<Record<SkillId, string>> = { G4: 'Cambiar de unidad', E1: 'En punto' };
    const nameOf = (s: SkillId) => names[s] ?? '';
    expect(filterRows(rows, { text: 'UNIDAD' }, nameOf).map((r) => r.skill)).toEqual(['G4']);
    expect(filterRows(rows, { text: 'g4' }, nameOf).map((r) => r.skill)).toEqual(['G4']);
    expect(filterRows(rows, {})).toHaveLength(rows.length);
  });

  it('sorts by status, accuracy and last played', () => {
    expect(sortRows(rows, 'status')[0]!.skill).toBe('B1');
    expect(
      sortRows(rows, 'accuracy')
        .slice(0, 2)
        .map((r) => r.skill),
    ).toEqual(['B1', 'A1']);
    expect(sortRows(rows, 'last')[0]!.skill).toBe('B1');
    expect(sortRows(rows, 'ladder').map((r) => r.skill)).toEqual(rows.map((r) => r.skill));
    const byCourse = sortRows(rows, 'course');
    for (let i = 1; i < byCourse.length; i++)
      expect(byCourse[i]!.course).toBeGreaterThanOrEqual(byCourse[i - 1]!.course);
  });
});
