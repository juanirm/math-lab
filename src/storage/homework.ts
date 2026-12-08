import type { Assignment, BlockResult, HomeworkResult } from '../core/homework';
import { seedForKid } from '../core/homework';
import { balance, canAfford, type RewardEntry } from '../core/rewards';
import { getDb } from './db';
import { listRewards } from './progress';
import { newId } from './repos';

/**
 * Homework, results and real-world rewards (DESIGN §3.4–3.5, GAMIFICATION §3).
 * Records live in the `assignments`, `results`, `parentRewards` and
 * `redemptions` stores.
 */

export interface HomeworkProgress {
  /** Next block and the item inside it. */
  block: number;
  item: number;
  results: BlockResult[];
  /** The block in progress, so a pause mid-block keeps its answers. */
  current?: Omit<BlockResult, 'blockId'>;
  startedAt?: string;
  finishedAt?: string;
}

/** Store `assignments`: a kid's own copy, with the kid's seed and progress. */
export interface KidAssignment {
  v: 1;
  /** `<assignmentId>:<profileId>`: assigning twice (or opening the link twice) is idempotent. */
  id: string;
  kind: 'kid';
  profileId: string;
  assignment: Assignment;
  assignedAt: string;
  progress: HomeworkProgress;
  /** Came from the family config; withdrawn with it if not started (FAMILY-SYNC §5.3). */
  family?: true;
}

/** Store `assignments`: one the parent built, kept to share again. */
export interface SentAssignment {
  v: 1;
  id: string;
  kind: 'sent';
  assignment: Assignment;
  savedAt: string;
}

type AssignmentRecord = KidAssignment | SentAssignment;

const kidKey = (assignmentId: string, profileId: string) => `${assignmentId}:${profileId}`;

/**
 * Gives an assignment to a kid. The seed is mixed with the kid's id, so
 * siblings get different numbers. Returns the existing copy if it is there.
 */
export async function assignToKid(a: Assignment, profileId: string): Promise<KidAssignment> {
  const db = await getDb();
  const id = kidKey(a.id, profileId);
  const existing = (await db.get('assignments', id)) as KidAssignment | undefined;
  if (existing) return existing;
  const record: KidAssignment = {
    v: 1,
    id,
    kind: 'kid',
    profileId,
    assignment: { ...a, seed: seedForKid(a.seed, profileId) },
    assignedAt: new Date().toISOString(),
    progress: { block: 0, item: 0, results: [] },
  };
  await db.put('assignments', record);
  return record;
}

export async function listKidAssignments(profileId?: string): Promise<KidAssignment[]> {
  const db = await getDb();
  const all = (
    profileId
      ? await db.getAllFromIndex('assignments', 'profileId', profileId)
      : await db.getAll('assignments')
  ) as AssignmentRecord[];
  return all
    .filter((r): r is KidAssignment => r.kind === 'kid')
    .sort((a, b) => b.assignedAt.localeCompare(a.assignedAt));
}

export async function getKidAssignment(id: string): Promise<KidAssignment | undefined> {
  const r = (await (await getDb()).get('assignments', id)) as AssignmentRecord | undefined;
  return r?.kind === 'kid' ? r : undefined;
}

export async function saveKidAssignment(r: KidAssignment): Promise<void> {
  await (await getDb()).put('assignments', r);
}

export async function deleteKidAssignment(id: string): Promise<void> {
  await (await getDb()).delete('assignments', id);
}

export async function saveSentAssignment(a: Assignment): Promise<void> {
  const record: SentAssignment = {
    v: 1,
    id: a.id,
    kind: 'sent',
    assignment: a,
    savedAt: new Date().toISOString(),
  };
  await (await getDb()).put('assignments', record);
}

export async function listSentAssignments(): Promise<SentAssignment[]> {
  const all = (await (await getDb()).getAll('assignments')) as AssignmentRecord[];
  return all
    .filter((r): r is SentAssignment => r.kind === 'sent')
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export async function deleteSentAssignment(id: string): Promise<void> {
  await (await getDb()).delete('assignments', id);
}

// ---------- results ----------

export async function saveResult(r: HomeworkResult): Promise<void> {
  await (await getDb()).put('results', r);
}

export async function listResults(): Promise<HomeworkResult[]> {
  const all = (await (await getDb()).getAll('results')) as HomeworkResult[];
  return all.sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
}

export async function getResult(id: string): Promise<HomeworkResult | undefined> {
  return (await (await getDb()).get('results', id)) as HomeworkResult | undefined;
}

export async function deleteResult(id: string): Promise<void> {
  await (await getDb()).delete('results', id);
}

// ---------- real-world rewards ----------

/** Store `parentRewards`: "30 min extra de tablet", with a gem price. */
export interface ParentReward {
  v: 1;
  id: string;
  title: string;
  emoji: string;
  price: number;
  createdAt: string;
}

/** Store `redemptions`: a kid asked for a reward; the parent decides. */
export interface Redemption {
  v: 1;
  id: string;
  profileId: string;
  rewardId: string;
  title: string;
  emoji: string;
  price: number;
  at: string;
  status: 'pending' | 'approved' | 'declined';
  decidedAt?: string;
}

export async function listParentRewards(): Promise<ParentReward[]> {
  const all = (await (await getDb()).getAll('parentRewards')) as ParentReward[];
  return all.sort((a, b) => a.price - b.price || a.title.localeCompare(b.title));
}

export async function saveParentReward(
  input: Pick<ParentReward, 'title' | 'emoji' | 'price'> & { id?: string },
): Promise<ParentReward> {
  const record: ParentReward = {
    v: 1,
    id: input.id ?? newId(),
    title: input.title.trim(),
    emoji: input.emoji,
    price: Math.max(1, Math.round(input.price)),
    createdAt: new Date().toISOString(),
  };
  await (await getDb()).put('parentRewards', record);
  return record;
}

export async function deleteParentReward(id: string): Promise<void> {
  await (await getDb()).delete('parentRewards', id);
}

export async function listRedemptions(profileId?: string): Promise<Redemption[]> {
  const db = await getDb();
  const all = (
    profileId
      ? await db.getAllFromIndex('redemptions', 'profileId', profileId)
      : await db.getAll('redemptions')
  ) as Redemption[];
  return all.sort((a, b) => b.at.localeCompare(a.at));
}

/** Gems a kid can spend: the balance minus requests still waiting for the parent. */
export async function spendableGems(profileId: string): Promise<number> {
  const [rewards, requests] = await Promise.all([
    listRewards(profileId),
    listRedemptions(profileId),
  ]);
  const held = requests.filter((r) => r.status === 'pending').reduce((n, r) => n + r.price, 0);
  return balance(rewards, 'gems') - held;
}

/** The kid asks for a reward. Null when there aren't enough gems. */
export async function requestReward(
  profileId: string,
  reward: ParentReward,
): Promise<Redemption | null> {
  if (!canAfford(await spendableGems(profileId), reward.price)) return null;
  const r: Redemption = {
    v: 1,
    id: newId(),
    profileId,
    rewardId: reward.id,
    title: reward.title,
    emoji: reward.emoji,
    price: reward.price,
    at: new Date().toISOString(),
    status: 'pending',
  };
  await (await getDb()).put('redemptions', r);
  return r;
}

/**
 * The parent approves (gems are spent: a negative ledger entry) or declines
 * (nothing is spent). Approving twice spends once.
 */
export async function decideRedemption(id: string, approve: boolean): Promise<Redemption | null> {
  const db = await getDb();
  const r = (await db.get('redemptions', id)) as Redemption | undefined;
  if (!r || r.status !== 'pending') return r ?? null;
  const at = new Date().toISOString();
  const next: Redemption = { ...r, status: approve ? 'approved' : 'declined', decidedAt: at };
  const tx = db.transaction(['redemptions', 'rewards'], 'readwrite');
  await tx.objectStore('redemptions').put(next);
  if (approve) {
    const entry: RewardEntry = {
      v: 1,
      id: `redeem:${r.id}`,
      profileId: r.profileId,
      at,
      kind: 'gems',
      amount: -r.price,
      reason: 'redeemed',
    };
    await tx.objectStore('rewards').put(entry);
  }
  await tx.done;
  return next;
}
