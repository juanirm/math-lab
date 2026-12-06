import { beforeEach, describe, expect, it } from 'vitest';
import type { Assignment } from '../core/homework';
import { balance } from '../core/rewards';
import { resetDbForTests } from './db';
import {
  assignToKid,
  decideRedemption,
  listKidAssignments,
  listRedemptions,
  requestReward,
  saveParentReward,
  spendableGems,
} from './homework';
import { addRewards, listRewards } from './progress';
import { createProfile, deleteProfile, newId } from './repos';

beforeEach(resetDbForTests);

const hw: Assignment = {
  v: 1,
  id: 'hw1',
  title: 'Deberes',
  seed: 's',
  reward: 0,
  createdAt: '2026-12-06T10:00:00Z',
  blocks: [{ id: 'b1', kind: 'exercise', skill: 'A4', count: 5, support: 'adaptive', hints: true }],
};

const gems = (profileId: string, amount: number) =>
  addRewards([
    {
      v: 1,
      id: newId(),
      profileId,
      at: new Date().toISOString(),
      kind: 'gems',
      amount,
      reason: 'correct',
    },
  ]);

describe('homework records', () => {
  it('assigning twice keeps one copy, with a seed of its own per kid', async () => {
    const a = await createProfile({ nickname: 'A', avatar: 'fox', locale: 'es-ES' });
    const b = await createProfile({ nickname: 'B', avatar: 'owl', locale: 'es-ES' });
    await assignToKid(hw, a.id);
    await assignToKid(hw, a.id);
    await assignToKid(hw, b.id);
    const [ka] = await listKidAssignments(a.id);
    const [kb] = await listKidAssignments(b.id);
    expect(await listKidAssignments(a.id)).toHaveLength(1);
    expect(ka!.assignment.seed).not.toBe(kb!.assignment.seed);
    await deleteProfile(a.id);
    expect(await listKidAssignments()).toHaveLength(1);
  });
});

describe('real-world rewards', () => {
  it('a request holds the gems; approving spends them once, declining spends nothing', async () => {
    const kid = await createProfile({ nickname: 'A', avatar: 'fox', locale: 'es-ES' });
    const park = await saveParentReward({ title: 'Ir al parque', emoji: '🛝', price: 30 });
    expect(await requestReward(kid.id, park)).toBeNull(); // no gems yet

    await gems(kid.id, 70);
    const r1 = await requestReward(kid.id, park);
    const r2 = await requestReward(kid.id, park);
    expect(r1 && r2).toBeTruthy();
    expect(await spendableGems(kid.id)).toBe(10);
    expect(await requestReward(kid.id, park)).toBeNull(); // 10 left after the two held

    await decideRedemption(r1!.id, true);
    await decideRedemption(r1!.id, true); // twice: spent once
    await decideRedemption(r2!.id, false);
    expect(balance(await listRewards(kid.id), 'gems')).toBe(40);
    expect(await spendableGems(kid.id)).toBe(40);
    expect((await listRedemptions(kid.id)).map((r) => r.status).sort()).toEqual([
      'approved',
      'declined',
    ]);
  });
});
