import { create } from 'zustand';
import {
  getDeviceSettings,
  listProfiles,
  requestPersistentStorage,
  saveDeviceSettings,
  type DeviceSettings,
  type Profile,
} from '../storage';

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

  load(): Promise<void>;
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

  async load() {
    const [profiles, device, persisted] = await Promise.all([
      listProfiles(),
      getDeviceSettings(),
      requestPersistentStorage(),
    ]);
    set({ profiles, device, persisted, ready: true });
  },
  async refreshProfiles() {
    set({ profiles: await listProfiles() });
  },
  async updateDevice(patch) {
    set({ device: await saveDeviceSettings(patch) });
  },
  enterProfile: (id) => set({ activeProfileId: id }),
  leaveProfile: () => set({ activeProfileId: null }),
  unlockParent: () => set({ parentUnlocked: true }),
  lockParent: () => set({ parentUnlocked: false }),
}));

export const useActiveProfile = () =>
  useApp((s) => s.profiles.find((p) => p.id === s.activeProfileId) ?? null);
