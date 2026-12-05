import { createContext } from 'react';
import type { Mood } from '../../features/companion/Companion';

export interface HudState {
  gems: number;
  comboMeter: number;
  comboPulse: number;
  companion: { name: string; mood: Mood; say: string | null } | null;
}

/** Provided by the play session; the game bar shows it without knowing about rewards. */
export const HudContext = createContext<HudState | null>(null);
