import { openDB, type IDBPDatabase, type IDBPTransaction } from 'idb';
import { migrateRecord } from './migrations';
import { DB_NAME, DB_VERSION, STORES, STORE_NAMES } from './schema';

export type Db = IDBPDatabase;

/** The stores version 1 created; later stores have their own upgrade block. */
const V1_STORES = STORE_NAMES.filter((n) => n !== 'redemptions');

let dbPromise: Promise<Db> | null = null;

/**
 * Structural upgrades, one block per DB_VERSION. Never edit a released block;
 * add a new `if (oldVersion < N)` block instead.
 */
function upgrade(
  db: Db,
  oldVersion: number,
  tx: IDBPTransaction<unknown, string[], 'versionchange'>,
): void {
  if (oldVersion < 1) {
    for (const name of V1_STORES) {
      const def = STORES[name];
      const store = db.createObjectStore(name, { keyPath: def.keyPath });
      if (def.byProfile) store.createIndex('profileId', 'profileId');
    }
  }
  if (oldVersion < 2) {
    // Per kid and skill, for mastery (Phase 1).
    tx.objectStore('attempts').createIndex('profileSkill', ['profileId', 'skill']);
  }
  if (oldVersion < 3) {
    // Real-world reward requests (Phase 3).
    const store = db.createObjectStore('redemptions', { keyPath: 'id' });
    store.createIndex('profileId', 'profileId');
  }
}

/** Opens the database and upgrades any old records. Safe to call repeatedly. */
export function getDb(name: string = DB_NAME): Promise<Db> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await openDB(name, DB_VERSION, {
        upgrade: (database, oldVersion, _newVersion, tx) => upgrade(database, oldVersion, tx),
        blocking: () => {
          // A newer tab wants to upgrade: let it.
          db.close();
          dbPromise = null;
        },
      });
      await migrateAllRecords(db);
      return db;
    })();
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

/** Closes the connection; the next getDb() reopens it (and re-runs record migrations). */
export async function closeDb(): Promise<void> {
  const pending = dbPromise;
  dbPromise = null;
  if (pending) (await pending).close();
}

/** Test helper: close and delete the database. */
export async function resetDbForTests(): Promise<void> {
  await closeDb();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

async function migrateAllRecords(db: Db): Promise<void> {
  for (const name of STORE_NAMES) {
    const tx = db.transaction(name, 'readwrite');
    let cursor = await tx.store.openCursor();
    while (cursor) {
      const upgraded = migrateRecord(name, cursor.value as Record<string, unknown>);
      if (upgraded) await cursor.update(upgraded);
      cursor = await cursor.continue();
    }
    await tx.done;
  }
}

/** Asks the browser not to evict our data (ARCHITECTURE §6). */
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
