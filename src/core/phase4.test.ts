import { describe, expect, it } from 'vitest';
import type { Attempt } from './attempts';
import {
  BOSS,
  chestContents,
  chestId,
  companionGrowth,
  dailyQuests,
  dayActivity,
  familyProgress,
  FAMILY_BUILDS,
  homeItemScale,
  homeworkSticker,
  itemById,
  playedDays,
  questProgress,
  SHOP,
  STICKERS,
  weekTarget,
  ISLAND_IDS,
} from './collection';
import { REWARD_RULES } from './rewards';

const att = (at: string, extra: Partial<Attempt> = {}): Attempt => ({
  v: 1,
  id: at,
  profileId: 'p',
  at,
  skill: 'A8',
  problemKey: '8+5',
  source: 'adventure',
  response: 13,
  correct: true,
  latencyMs: 1000,
  support: 'numbers',
  peeked: false,
  hints: 0,
  flaggedHard: false,
  countingGap: 0,
  ...extra,
});
const local = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).toISOString();

describe('content', () => {
  it('has unique ids and a rare boss sticker per island', () => {
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(STICKERS.length);
    expect(new Set(SHOP.map((s) => s.id)).size).toBe(SHOP.length);
    expect(STICKERS.filter((s) => s.id.endsWith('-boss') && s.rare)).toHaveLength(
      ISLAND_IDS.length,
    );
    expect(SHOP.every((i) => i.price > 0)).toBe(true);
    expect(SHOP.filter((i) => i.slot === 'house' || i.slot === 'garden').every((i) => i.at)).toBe(
      true,
    );
    expect(BOSS.pieces).toBeGreaterThan(0);
  });
});

describe('home scene sizes', () => {
  const item = (id: string) => itemById(id)!;
  it('gives every house and garden thing a size', () => {
    expect(SHOP.filter((i) => i.slot === 'house' || i.slot === 'garden').every((i) => i.size)).toBe(
      true,
    );
  });

  it('draws a bed bigger than a picture or a teddy, and a tree bigger than a flower', () => {
    const at = { y: 70 };
    expect(homeItemScale(item('bed'), at)).toBeGreaterThan(homeItemScale(item('painting'), at));
    expect(homeItemScale(item('painting'), at)).toBeGreaterThan(homeItemScale(item('teddy'), at));
    expect(homeItemScale(item('tree'), at)).toBeGreaterThan(
      2 * homeItemScale(item('sunflower'), at),
    );
  });

  it('makes garden things smaller further back, but not house things', () => {
    expect(homeItemScale(item('tree'), { y: 30 })).toBeLessThan(
      homeItemScale(item('tree'), { y: 90 }),
    );
    expect(homeItemScale(item('bed'), { y: 30 })).toBe(homeItemScale(item('bed'), { y: 90 }));
  });
});

describe('daily quests', () => {
  it('are three different kinds, the same all day, different per kid and day', () => {
    const a = dailyQuests('kid1', '2026-12-07', ['rana', 'puente']);
    expect(a).toHaveLength(3);
    expect(new Set(a.map((q) => q.kind)).size).toBe(3);
    expect(dailyQuests('kid1', '2026-12-07', ['rana', 'puente'])).toEqual(a);
    const others = ['2026-12-08', '2026-12-09', '2026-12-10'].map((d) =>
      JSON.stringify(dailyQuests('kid1', d, ['rana'])),
    );
    expect(new Set([JSON.stringify(a), ...others]).size).toBeGreaterThan(1);
  });
  it('never ask for a game when no game is open', () => {
    for (let d = 1; d <= 20; d++) {
      expect(dailyQuests('k', `2026-12-${d}`, []).some((q) => q.kind === 'game')).toBe(false);
    }
  });
  it('count today only, without placement, capped at the target', () => {
    const day = '2026-12-07';
    const attempts = [
      att(local(2026, 12, 7)),
      att(local(2026, 12, 7), { correct: false }),
      att(local(2026, 12, 7), { support: 'picture' }),
      att(local(2026, 12, 7), { source: 'explore', game: 'hard' }),
      att(local(2026, 12, 7), { source: 'placement' }),
      att(local(2026, 12, 6)),
      ...Array.from({ length: 6 }, () => att(local(2026, 12, 7), { game: 'rana' })),
    ];
    const ledger = [
      { reason: 'round', at: local(2026, 12, 7) },
      { reason: 'round', at: local(2026, 12, 6) },
      { reason: 'correct', at: local(2026, 12, 7) },
    ];
    const today = dayActivity(attempts, ledger, day);
    expect(questProgress({ kind: 'correct', target: 15 }, today)).toBe(9);
    expect(questProgress({ kind: 'noHelp', target: 5 }, today)).toBe(5);
    expect(questProgress({ kind: 'hard', target: 5 }, today)).toBe(1);
    expect(questProgress({ kind: 'rounds', target: 2 }, today)).toBe(1);
    expect(questProgress({ kind: 'game', target: 5, game: 'rana' }, today)).toBe(5);
  });
});

describe('chests', () => {
  it('are seeded: same kid and chest, same contents', () => {
    const owned = new Set<string>();
    const a = chestContents('k', chestId('day', '2026-12-07'), owned, ['fingers', 'bay']);
    expect(chestContents('k', chestId('day', '2026-12-07'), owned, ['fingers', 'bay'])).toEqual(a);
    const [min, max] = REWARD_RULES.chests.day;
    expect(a.gems).toBeGreaterThanOrEqual(min);
    expect(a.gems).toBeLessThanOrEqual(max);
    expect(a.sticker).toMatch(/^(fingers|bay)-/);
  });
  it('give a new common sticker from open islands, or gems when none are left', () => {
    const fingers = STICKERS.filter((s) => s.set === 'fingers' && !s.rare).map((s) => s.id);
    const c = chestContents('k', 'week:2026-12-07', new Set(fingers.slice(1)), ['fingers']);
    expect(c.sticker).toBe(fingers[0]);
    const none = chestContents('k', 'week:2026-12-07', new Set(fingers), ['fingers']);
    expect(none.sticker).toBeNull();
    expect(none.gems).toBeGreaterThanOrEqual(
      REWARD_RULES.chests.week[0] + REWARD_RULES.chests.noSticker,
    );
  });
  it('homework gives a rare homework sticker until the set is full', () => {
    const id = homeworkSticker('hw1', new Set());
    expect(id).toMatch(/^homework-/);
    const all = new Set(STICKERS.filter((s) => s.set === 'homework').map((s) => s.id));
    expect(homeworkSticker('hw1', all)).toBeNull();
  });
});

describe('weekly target', () => {
  it('has 5 or 7 slots, fills with any day played, and breaks nothing on a missed day', () => {
    const wed = new Date(2026, 11, 9); // Wednesday 9 Dec 2026
    const played = new Set(['2026-12-07', '2026-12-09', '2026-12-13', '2026-12-01']);
    const w = weekTarget(played, 'weekdays', wed);
    expect(w.week).toBe('2026-12-07');
    expect(w.slots).toBe(5);
    expect(w.filled).toBe(3);
    expect(w.days.filter((d) => d.playDay)).toHaveLength(5);
    expect(weekTarget(played, 'everyday', wed).slots).toBe(7);
    const full = new Set(w.days.map((d) => d.day));
    expect(weekTarget(full, 'weekdays', wed)).toMatchObject({ filled: 5, complete: true });
  });
  it('counts local days, without placement', () => {
    const days = playedDays([
      att(local(2026, 12, 7, 23)),
      att(local(2026, 12, 8, 0)),
      att(local(2026, 12, 9), { source: 'placement' }),
    ]);
    expect([...days].sort()).toEqual(['2026-12-07', '2026-12-08']);
  });
});

describe('growth and family', () => {
  it('the companion grows at 7, 21 and 50 days', () => {
    expect(companionGrowth(0)).toEqual({ stage: 0, days: 0, next: 7 });
    expect(companionGrowth(7).stage).toBe(1);
    expect(companionGrowth(21).stage).toBe(2);
    expect(companionGrowth(60)).toMatchObject({ stage: 3, next: null });
  });
  it('family XP fills one build after another', () => {
    const per = REWARD_RULES.family.xpPerPiece;
    expect(familyProgress(0)).toMatchObject({ build: 0, pieces: 0, done: 0 });
    expect(familyProgress(per * 3 + 10)).toMatchObject({ build: 0, pieces: 3 });
    const first = FAMILY_BUILDS[0]!.pieces;
    expect(familyProgress(per * (first + 1))).toMatchObject({ build: 1, pieces: 1, done: 1 });
    expect(familyProgress(per * 1000)).toMatchObject({ allDone: true, done: FAMILY_BUILDS.length });
  });
});
