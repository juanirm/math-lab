import { RECORD_VERSION, type StoreName } from './schema';

/**
 * Record migrations. Each entry upgrades one store's records from version
 * `from` to `from + 1`. They run at startup (db.ts) and on import (backup.ts).
 *
 * To change a record shape:
 * 1. bump RECORD_VERSION[store] in schema.ts,
 * 2. add a migration here from the previous version,
 * 3. add a test in migrations.test.ts with an old record.
 */
export interface RecordMigration {
  store: StoreName;
  from: number;
  migrate(record: Record<string, unknown>): Record<string, unknown>;
}

export const MIGRATIONS: RecordMigration[] = [
  // Records written before versioning existed (no `v`) are treated as v0.
  ...(Object.keys(RECORD_VERSION) as StoreName[]).map((store): RecordMigration => ({
    store,
    from: 0,
    migrate: (r) => ({ ...r, v: 1 }),
  })),
];

export class MigrationError extends Error {}

export function recordVersion(record: Record<string, unknown>): number {
  return typeof record.v === 'number' ? record.v : 0;
}

/** Upgrades a record to the current version of its store. Returns null if already current. */
export function migrateRecord(
  store: StoreName,
  record: Record<string, unknown>,
  migrations: RecordMigration[] = MIGRATIONS,
  target: number = RECORD_VERSION[store],
): Record<string, unknown> | null {
  let current = record;
  let version = recordVersion(record);
  if (version > target) {
    throw new MigrationError(
      `Record in "${store}" has version ${version}, newer than this app (${target}).`,
    );
  }
  if (version === target) return null;
  while (version < target) {
    const step = migrations.find((m) => m.store === store && m.from === version);
    if (!step) throw new MigrationError(`No migration for "${store}" from v${version}.`);
    current = step.migrate(current);
    version += 1;
    if (recordVersion(current) !== version) {
      throw new MigrationError(`Migration for "${store}" from v${version - 1} did not set v.`);
    }
  }
  return current;
}
