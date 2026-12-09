import { getDb } from './db';
import {
  DEFAULT_KID_SETTINGS,
  type DeviceSettings,
  type KidSettings,
  type ParentSettings,
  type Profile,
} from './schema';

const now = () => new Date().toISOString();

export function newId(): string {
  return crypto.randomUUID();
}

// ---------- profiles ----------

export async function listProfiles(): Promise<Profile[]> {
  const db = await getDb();
  const all = (await db.getAll('profiles')) as Profile[];
  return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function getProfile(id: string): Promise<Profile | undefined> {
  const db = await getDb();
  return (await db.get('profiles', id)) as Profile | undefined;
}

export type NewProfile = Omit<Profile, 'v' | 'id' | 'createdAt' | 'updatedAt'>;

export async function createProfile(input: NewProfile): Promise<Profile> {
  const db = await getDb();
  const t = now();
  const profile: Profile = { ...input, v: 1, id: newId(), createdAt: t, updatedAt: t };
  const kid: KidSettings = {
    v: 1,
    key: `kid:${profile.id}`,
    profileId: profile.id,
    updatedAt: t,
    ...DEFAULT_KID_SETTINGS,
  };
  const tx = db.transaction(['profiles', 'settings'], 'readwrite');
  await Promise.all([
    tx.objectStore('profiles').put(profile),
    tx.objectStore('settings').put(kid),
    tx.done,
  ]);
  return profile;
}

export async function updateProfile(profile: Profile): Promise<Profile> {
  const db = await getDb();
  const next = { ...profile, updatedAt: now() };
  await db.put('profiles', next);
  return next;
}

/** Deletes a profile and every record that belongs to it. */
export async function deleteProfile(id: string): Promise<void> {
  const db = await getDb();
  const scoped = ['assignments', 'attempts', 'rewards', 'quests', 'redemptions'] as const;
  const tx = db.transaction(['profiles', 'settings', 'cache', ...scoped], 'readwrite');
  await tx.objectStore('profiles').delete(id);
  await tx.objectStore('settings').delete(`kid:${id}`);
  await tx.objectStore('settings').delete(`family:snapshot:${id}`);
  await tx.objectStore('cache').delete(IDBKeyRange.bound(`${id}:`, `${id}:\uffff`));
  for (const name of scoped) {
    const index = tx.objectStore(name).index('profileId');
    let cursor = await index.openCursor(IDBKeyRange.only(id));
    while (cursor) {
      await cursor.delete();
      cursor = await cursor.continue();
    }
  }
  await tx.done;
}

// ---------- settings ----------

export const DEFAULT_DEVICE_SETTINGS: Omit<DeviceSettings, 'updatedAt'> = {
  v: 1,
  key: 'device',
  locale: 'es-ES',
  theme: 'system',
  reduceMotion: 'system',
  sound: true,
  speech: true,
};

export async function getDeviceSettings(): Promise<DeviceSettings> {
  const db = await getDb();
  const stored = (await db.get('settings', 'device')) as DeviceSettings | undefined;
  return stored ?? { ...DEFAULT_DEVICE_SETTINGS, updatedAt: now() };
}

export async function saveDeviceSettings(
  patch: Partial<Omit<DeviceSettings, 'v' | 'key'>>,
): Promise<DeviceSettings> {
  const db = await getDb();
  const next: DeviceSettings = { ...(await getDeviceSettings()), ...patch, updatedAt: now() };
  await db.put('settings', next);
  return next;
}

export async function getParentSettings(): Promise<ParentSettings> {
  const db = await getDb();
  const stored = (await db.get('settings', 'parent')) as ParentSettings | undefined;
  return stored ?? { v: 1, key: 'parent', updatedAt: now() };
}

export async function saveParentSettings(
  patch: Partial<Omit<ParentSettings, 'v' | 'key'>>,
): Promise<ParentSettings> {
  const db = await getDb();
  const next: ParentSettings = { ...(await getParentSettings()), ...patch, updatedAt: now() };
  await db.put('settings', next);
  return next;
}

export async function getKidSettings(profileId: string): Promise<KidSettings> {
  const db = await getDb();
  const stored = (await db.get('settings', `kid:${profileId}`)) as Partial<KidSettings> | undefined;
  // Defaults first, so fields added after a record was written read as their default.
  return {
    v: 1,
    key: `kid:${profileId}`,
    profileId,
    updatedAt: now(),
    ...DEFAULT_KID_SETTINGS,
    ...stored,
  } as KidSettings;
}

export async function saveKidSettings(
  profileId: string,
  patch: Partial<
    Pick<
      KidSettings,
      | 'dailyMinutes'
      | 'playDays'
      | 'helpDelay'
      | 'helpPercentile'
      | 'answerMode'
      | 'subtractionMethod'
    >
  > & { birth?: KidSettings['birth'] | null },
): Promise<KidSettings> {
  const db = await getDb();
  const { birth, ...rest } = patch;
  const next: KidSettings = { ...(await getKidSettings(profileId)), ...rest, updatedAt: now() };
  // null clears the birth month (the parent chose "not set").
  if (birth === null) delete next.birth;
  else if (birth) next.birth = birth;
  await db.put('settings', next);
  return next;
}
