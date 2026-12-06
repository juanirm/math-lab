import { beforeEach, describe, expect, it } from 'vitest';
import { balance, REWARD_RULES } from '../core/rewards';
import {
  beatBoss,
  buyItem,
  claimedQuests,
  claimQuest,
  familyXp,
  getCollection,
  grantSticker,
  openChest,
  placeItem,
  setWorn,
  toggleShown,
} from './collection';
import { resetDbForTests } from './db';
import { addRewards, listRewards } from './progress';
import { createProfile, deleteProfile, newId } from './repos';

beforeEach(resetDbForTests);

const kid = () =>
  createProfile({ nickname: 'Kid', avatar: 'fox', locale: 'es-ES' }).then((p) => p.id);
const give = (profileId: string, kind: 'gems' | 'xp', amount: number) =>
  addRewards([
    { v: 1, id: newId(), profileId, at: new Date().toISOString(), kind, amount, reason: 'correct' },
  ]);

describe('collection storage', () => {
  it('opens a chest once: gems to the ledger, a sticker to the album', async () => {
    const id = await kid();
    const c = await openChest(id, 'day:2026-12-07', ['fingers']);
    expect(c?.sticker).toMatch(/^fingers-/);
    expect(await openChest(id, 'day:2026-12-07', ['fingers'])).toBeNull();
    expect(balance(await listRewards(id), 'gems')).toBe(c!.gems);
    const col = await getCollection(id);
    expect(col.chests).toEqual(['day:2026-12-07']);
    expect(Object.keys(col.stickers)).toEqual([c!.sticker]);
  });

  it('pays a quest once and knows which were claimed', async () => {
    const id = await kid();
    expect(await claimQuest(id, '2026-12-07', 1)).toBe(true);
    expect(await claimQuest(id, '2026-12-07', 1)).toBe(false);
    const ledger = await listRewards(id);
    expect(balance(ledger, 'gems')).toBe(REWARD_RULES.gems.quest);
    expect(balance(ledger, 'xp')).toBe(REWARD_RULES.xp.quest);
    expect([...claimedQuests(ledger, id, '2026-12-07')]).toEqual([1]);
    expect(claimedQuests(ledger, id, '2026-12-08').size).toBe(0);
  });

  it('buys only with enough gems, once, and wears what it bought', async () => {
    const id = await kid();
    expect(await buyItem(id, 'bow')).toBe('poor');
    await give(id, 'gems', 30);
    expect(await buyItem(id, 'bow')).toBe('ok');
    expect(await buyItem(id, 'bow')).toBe('owned');
    expect(await buyItem(id, 'nope')).toBe('unknown');
    expect(balance(await listRewards(id), 'gems')).toBe(5);
    let col = await getCollection(id);
    expect(col.items).toEqual(['bow']);
    expect(col.worn.head).toBe('bow');
    col = await setWorn(id, 'head', null);
    expect(col.worn.head).toBeUndefined();
    col = await setWorn(id, 'head', 'crown'); // not owned: ignored
    expect(col.worn.head).toBeUndefined();
    col = await toggleShown(id, 'tree');
    expect(col.hidden).toEqual(['tree']);
    expect((await toggleShown(id, 'tree')).hidden).toEqual([]);
    expect((await placeItem(id, 'tree', { x: 30.04, y: 120 })).placed.tree).toEqual({
      x: 30,
      y: 94,
    });
  });

  it('bosses and homework stickers are added once', async () => {
    const id = await kid();
    expect(await beatBoss(id, 'bay')).toBe(true);
    expect(await beatBoss(id, 'bay')).toBe(false);
    expect(await grantSticker(id, 'homework-owl')).toBe(true);
    expect(await grantSticker(id, 'homework-owl')).toBe(false);
    const col = await getCollection(id);
    expect(Object.keys(col.stickers).sort()).toEqual(['bay-boss', 'homework-owl']);
  });

  it('adds up family XP and deletes the collection with the profile', async () => {
    const a = await kid();
    const b = await kid();
    await give(a, 'xp', 100);
    await give(b, 'xp', 50);
    await give(b, 'gems', 999);
    expect(await familyXp()).toBe(150);
    await grantSticker(a, 'homework-owl');
    await deleteProfile(a);
    expect((await getCollection(a)).stickers).toEqual({});
  });
});
