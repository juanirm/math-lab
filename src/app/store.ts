import { create } from 'zustand';
import { companionGrowth, playedDays, type WearSlot } from '../core/collection';
import {
  getCollection,
  getDeviceSettings,
  listAttempts,
  listProfiles,
  requestPersistentStorage,
  saveDeviceSettings,
  type DeviceSettings,
  type Profile,
} from '../storage';

/** How the active kid's companion looks: its growth stage and what it wears. */
export interface CompanionLook {
  profileId: string;
  stage: number;
  days: number;
  worn: Partial<Record<WearSlot, string>>;
  /** Growth stage already celebrated. */
  seenStage: number;
}

interface AppState {
  ready: boolean;
  profiles: Profile[];
  device: DeviceSettings | null;
  /** Whether the browser granted persistent storage (ARCHITECTURE §6). */
  persisted: boolean;
  /** The kid currently playing (after the picker and the picture password). */
  activeProfileId: string | null;
  /** Parent area unlock; kept in memory only, cleared when leaving the area. */
  parentUnlocked: boolean;
  look: CompanionLook | null;

  load(): Promise<void>;
  /** Re-reads the active kid's companion look (after shopping, playing…). */
  loadLook(profileId: string): Promise<CompanionLook>;
  refreshProfiles(): Promise<void>;
  updateDevice(patch: Partial<Omit<DeviceSettings, 'v' | 'key'>>): Promise<void>;
  enterProfile(id: string): void;
  leaveProfile(): void;
  unlockParent(): void;
  lockParent(): void;
}

export const useApp = create<AppState>((set) => ({
  ready: false,
  profiles: [],
  device: null,
  persisted: false,
  activeProfileId: null,
  parentUnlocked: false,
  look: null,

  async load() {
    const [profiles, device, persisted] = await Promise.all([
      listProfiles(),
      getDeviceSettings(),
      requestPersistentStorage(),
    ]);
    set({ profiles, device, persisted, ready: true });
  },
  async loadLook(profileId) {
    const [attempts, collection] = await Promise.all([
      listAttempts(profileId),
      getCollection(profileId),
    ]);
    const growth = companionGrowth(playedDays(attempts).size);
    const look: CompanionLook = {
      profileId,
      stage: growth.stage,
      days: growth.days,
      worn: collection.worn,
      seenStage: collection.seenStage,
    };
    set({ look });
    return look;
  },
  async refreshProfiles() {
    set({ profiles: await listProfiles() });
  },
  async updateDevice(patch) {
    set({ device: await saveDeviceSettings(patch) });
  },
  enterProfile: (id) => set({ activeProfileId: id }),
  leaveProfile: () => set({ activeProfileId: null, look: null }),
  unlockParent: () => set({ parentUnlocked: true }),
  lockParent: () => set({ parentUnlocked: false }),
}));

export const useActiveProfile = () =>
  useApp((s) => s.profiles.find((p) => p.id === s.activeProfileId) ?? null);
