import { readBackupRecord } from '../codec/backup';
import { CodecError } from '../codec/validate';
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
    stores[name] = ((await db.getAll(name)) as Record<string, unknown>[]).filter(
      (r) => !isFamilyRecord(name, r),
    );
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
    stores[store] = records
      .filter((r) => !isFamilyRecord(store, r))
      .map((record, i) => {
        if (!isObject(record) || typeof record[keyPath] !== 'string') {
          throw new BackupError(`A record in "${store}" has no ${keyPath}`, 'invalid');
        }
        let upgraded: Record<string, unknown>;
        try {
          upgraded = migrateRecord(store, record) ?? record;
        } catch {
          throw new BackupError(`A record in "${store}" is from a newer version`, 'tooNew');
        }
        // The strict codec (FAMILY-SYNC §10): plain data in bounds, real nicknames and answers.
        try {
          return readBackupRecord(store, upgraded, `${store}[${i}]`);
        } catch (e) {
          if (e instanceof CodecError) throw new BackupError(`Invalid ${e.path}`, 'invalid');
          throw e;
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
  // This device's own pairing and keys stay as they are.
  const own = ((await tx.objectStore('settings').getAll()) as Record<string, unknown>[]).filter(
    (r) => isFamilyRecord('settings', r),
  );
  for (const name of STORE_NAMES) {
    const store = tx.objectStore(name);
    await store.clear();
    if (name === 'settings') for (const r of own) await store.put(r);
    for (const record of backup.stores[name] ?? []) {
      if (!isFamilyRecord(name, record)) await store.put(record);
    }
  }
  await tx.done;
}

export function backupFileName(date = new Date()): string {
  return `math-lab-backup-${date.toISOString().slice(0, 10)}.json`;
}

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/**
 * The family pairing and keys (FAMILY-SYNC §3) belong to this device: never
 * in a backup file, and never taken from one.
 */
function isFamilyRecord(store: string, r: unknown): boolean {
  return (
    store === 'settings' && isObject(r) && typeof r.key === 'string' && r.key.startsWith('family:')
  );
}
