import { getDb } from './db';
import { migrateRecord } from './migrations';
import { DB_VERSION, RECORD_VERSION, STORES, STORE_NAMES, type StoreName } from './schema';

/**
 * Backup format: every store dumped as an array of records. Import upgrades
 * old records through the same migrations as startup, so a backup made by an
 * older version of the app can always be restored.
 */
export interface Backup {
  app: 'math-lab';
  format: 1;
  exportedAt: string;
  dbVersion: number;
  recordVersions: Record<StoreName, number>;
  stores: Partial<Record<StoreName, Record<string, unknown>[]>>;
}

export class BackupError extends Error {
  constructor(
    message: string,
    /** i18n key in the `parent` namespace for a friendly message */
    readonly reason: 'notJson' | 'notMathLab' | 'tooNew' | 'invalid',
  ) {
    super(message);
  }
}

export async function exportAll(): Promise<Backup> {
  const db = await getDb();
  const stores: Backup['stores'] = {};
  for (const name of STORE_NAMES) {
    stores[name] = (await db.getAll(name)) as Record<string, unknown>[];
  }
  return {
    app: 'math-lab',
    format: 1,
    exportedAt: new Date().toISOString(),
    dbVersion: DB_VERSION,
    recordVersions: { ...RECORD_VERSION },
    stores,
  };
}

/** Parses and validates a backup, upgrading old records. Throws BackupError. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('Not valid JSON', 'notJson');
  }
  if (!isObject(raw) || raw.app !== 'math-lab') {
    throw new BackupError('Not a Math Lab backup', 'notMathLab');
  }
  if (raw.format !== 1 || typeof raw.dbVersion !== 'number' || !isObject(raw.stores)) {
    throw new BackupError('Unknown backup format', raw.format === 1 ? 'invalid' : 'tooNew');
  }
  if (raw.dbVersion > DB_VERSION) {
    throw new BackupError('Backup is from a newer version', 'tooNew');
  }

  const stores: Backup['stores'] = {};
  for (const [name, records] of Object.entries(raw.stores)) {
    if (!(name in STORES)) continue; // stores this version doesn't know are ignored
    const store = name as StoreName;
    if (!Array.isArray(records)) throw new BackupError(`"${store}" is not a list`, 'invalid');
    const keyPath = STORES[store].keyPath;
    stores[store] = records.map((record) => {
      if (!isObject(record) || typeof record[keyPath] !== 'string') {
        throw new BackupError(`A record in "${store}" has no ${keyPath}`, 'invalid');
      }
      try {
        return migrateRecord(store, record) ?? record;
      } catch {
        throw new BackupError(`A record in "${store}" is from a newer version`, 'tooNew');
      }
    });
  }
  return {
    app: 'math-lab',
    format: 1,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    dbVersion: raw.dbVersion,
    recordVersions: { ...RECORD_VERSION },
    stores,
  };
}

/** Replaces ALL data with the backup, in one transaction (all or nothing). */
export async function importAll(backup: Backup): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(STORE_NAMES, 'readwrite');
  for (const name of STORE_NAMES) {
    const store = tx.objectStore(name);
    await store.clear();
    for (const record of backup.stores[name] ?? []) await store.put(record);
  }
  await tx.done;
}

export function backupFileName(date = new Date()): string {
  return `math-lab-backup-${date.toISOString().slice(0, 10)}.json`;
}

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}
