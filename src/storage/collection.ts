import {
  chestContents,
  isWearSlot,
  itemById,
  questEntryId,
  type ChestContents,
  type IslandId,
  type WearSlot,
} from '../core/collection';
import { canAfford, REWARD_RULES, type RewardEntry } from '../core/rewards';
import { getDb } from './db';
import { spendableGems } from './homework';

/**
 * What a kid owns (GAMIFICATION §3): stickers, shop items, what the companion
 * wears, chests opened and bosses beaten. Store `cache`, key
 * `<profileId>:collection`; deleted with the profile and kept in backups.
 * Gems move only through the ledger, with stable ids so nothing pays twice.
 */
export interface Collection {
  v: 1;
  key: `${string}:collection`;
  profileId: string;
  updatedAt: string;
  /** Sticker id → when it was stuck in the album. */
  stickers: Record<string, string>;
  /** Shop items bought. */
  items: string[];
  worn: Partial<Record<WearSlot, string>>;
  /** House and garden items the kid put away. */
  hidden: string[];
  /** Where the kid moved house and garden items, in % of the scene; else their default spot. */
  placed: Record<string, { x: number; y: number }>;
  /** Chest ids opened (`day:…`, `week:…`, `boss:…`). */
  chests: string[];
  /** Islands whose troll was beaten at least once. */
  bosses: string[];
  /** Growth stage last celebrated, so each one is celebrated once. */
  seenStage: number;
}

const key = (profileId: string) => `${profileId}:collection` as const;
const now = () => new Date().toISOString();

const empty = (profileId: string): Collection => ({
  v: 1,
  key: key(profileId),
  profileId,
  updatedAt: now(),
  stickers: {},
  items: [],
  worn: {},
  hidden: [],
  placed: {},
  chests: [],
  bosses: [],
  seenStage: 0,
});

export async function getCollection(profileId: string): Promise<Collection> {
  const stored = (await (await getDb()).get('cache', key(profileId))) as Collection | undefined;
  return stored ? { ...empty(profileId), ...stored } : empty(profileId);
}

async function update(
  profileId: string,
  change: (c: Collection) => Collection,
): Promise<Collection> {
  const db = await getDb();
  const tx = db.transaction('cache', 'readwrite');
  const stored = (await tx.store.get(key(profileId))) as Collection | undefined;
  const next = {
    ...change(stored ? { ...empty(profileId), ...stored } : empty(profileId)),
    updatedAt: now(),
  };
  await tx.store.put(next);
  await tx.done;
  return next;
}

const entry = (
  profileId: string,
  id: string,
  kind: 'gems' | 'xp',
  amount: number,
  reason: RewardEntry['reason'],
): RewardEntry => ({ v: 1, id, profileId, at: now(), kind, amount, reason });

// ---------- chests and stickers ----------

/**
 * Opens a chest once: gems go to the ledger, the sticker to the album.
 * Returns null if it was already opened.
 */
export async function openChest(
  profileId: string,
  chestId: string,
  openIslands: readonly IslandId[],
): Promise<ChestContents | null> {
  const db = await getDb();
  const tx = db.transaction(['cache', 'rewards'], 'readwrite');
  const cache = tx.objectStore('cache');
  const stored = (await cache.get(key(profileId))) as Collection | undefined;
  const c = stored ? { ...empty(profileId), ...stored } : empty(profileId);
  if (c.chests.includes(chestId)) {
    await tx.done;
    return null;
  }
  const contents = chestContents(profileId, chestId, new Set(Object.keys(c.stickers)), openIslands);
  const at = now();
  await cache.put({
    ...c,
    updatedAt: at,
    chests: [...c.chests, chestId],
    stickers: contents.sticker ? { ...c.stickers, [contents.sticker]: at } : c.stickers,
  });
  await tx
    .objectStore('rewards')
    .put(entry(profileId, `chest:${profileId}:${chestId}`, 'gems', contents.gems, 'chest'));
  await tx.done;
  return contents;
}

/** Sticks a sticker in the album (bosses, homework). False if it was there. */
export async function grantSticker(profileId: string, stickerId: string): Promise<boolean> {
  let added = false;
  await update(profileId, (c) => {
    if (c.stickers[stickerId]) return c;
    added = true;
    return { ...c, stickers: { ...c.stickers, [stickerId]: now() } };
  });
  return added;
}

/** A troll beaten: its rare sticker. True the first time. */
export async function beatBoss(profileId: string, island: IslandId): Promise<boolean> {
  let first = false;
  await update(profileId, (c) => {
    if (c.bosses.includes(island)) return c;
    first = true;
    return {
      ...c,
      bosses: [...c.bosses, island],
      stickers: { ...c.stickers, [`${island}-boss`]: now() },
    };
  });
  return first;
}

export async function setSeenStage(profileId: string, stage: number): Promise<void> {
  await update(profileId, (c) => ({ ...c, seenStage: Math.max(c.seenStage, stage) }));
}

// ---------- quests ----------

/** Pays one finished daily quest, once. True if it was paid now. */
export async function claimQuest(profileId: string, day: string, index: number): Promise<boolean> {
  const db = await getDb();
  const id = questEntryId(profileId, day, index);
  const tx = db.transaction('rewards', 'readwrite');
  if (await tx.store.get(`${id}:gems`)) {
    await tx.done;
    return false;
  }
  await tx.store.put(entry(profileId, `${id}:gems`, 'gems', REWARD_RULES.gems.quest, 'quest'));
  await tx.store.put(entry(profileId, `${id}:xp`, 'xp', REWARD_RULES.xp.quest, 'quest'));
  await tx.done;
  return true;
}

/** Indexes of the day's quests already claimed. */
export function claimedQuests(
  ledger: readonly Pick<RewardEntry, 'id'>[],
  profileId: string,
  day: string,
): Set<number> {
  const prefix = questEntryId(profileId, day, 0).slice(0, -1);
  return new Set(
    ledger
      .filter((e) => e.id.startsWith(prefix) && e.id.endsWith(':gems'))
      .map((e) => Number(e.id.slice(prefix.length).split(':')[0])),
  );
}

// ---------- shop ----------

export type BuyResult = 'ok' | 'owned' | 'poor' | 'unknown';

/**
 * The kid buys something with their own gems: the only way, with real
 * rewards, that gems go down (GAMIFICATION §1). Worn items are put on, home
 * items are placed.
 */
export async function buyItem(profileId: string, itemId: string): Promise<BuyResult> {
  const item = itemById(itemId);
  if (!item) return 'unknown';
  const c = await getCollection(profileId);
  if (c.items.includes(itemId)) return 'owned';
  if (!canAfford(await spendableGems(profileId), item.price)) return 'poor';
  const db = await getDb();
  const tx = db.transaction(['cache', 'rewards'], 'readwrite');
  const rewards = tx.objectStore('rewards');
  const id = `shop:${profileId}:${itemId}`;
  if (await rewards.get(id)) {
    await tx.done;
    return 'owned';
  }
  await rewards.put(entry(profileId, id, 'gems', -item.price, 'shop'));
  await tx.objectStore('cache').put({
    ...c,
    updatedAt: now(),
    items: [...c.items, itemId],
    worn: isWearSlot(item.slot) ? { ...c.worn, [item.slot]: itemId } : c.worn,
  });
  await tx.done;
  return 'ok';
}

/** Puts on (or takes off, with null) what the companion wears in a slot. */
export async function setWorn(
  profileId: string,
  slot: WearSlot,
  itemId: string | null,
): Promise<Collection> {
  return update(profileId, (c) => {
    const worn = { ...c.worn };
    if (itemId && c.items.includes(itemId)) worn[slot] = itemId;
    else delete worn[slot];
    return { ...c, worn };
  });
}

/** Shows or puts away a house or garden item. */
export async function toggleShown(profileId: string, itemId: string): Promise<Collection> {
  return update(profileId, (c) => ({
    ...c,
    hidden: c.hidden.includes(itemId)
      ? c.hidden.filter((i) => i !== itemId)
      : [...c.hidden, itemId],
  }));
}

/** Moves a house or garden item; kept inside the scene. */
export async function placeItem(
  profileId: string,
  itemId: string,
  at: { x: number; y: number },
): Promise<Collection> {
  const clamp = (n: number) => Math.round(Math.min(94, Math.max(6, n)) * 10) / 10;
  return update(profileId, (c) => ({
    ...c,
    placed: { ...c.placed, [itemId]: { x: clamp(at.x), y: clamp(at.y) } },
  }));
}

// ---------- family ----------

/** All kids' XP together, for the family goal. Never split per kid. */
export async function familyXp(): Promise<number> {
  const all = (await (await getDb()).getAll('rewards')) as RewardEntry[];
  return all.reduce((n, e) => (e.kind === 'xp' ? n + e.amount : n), 0);
}
