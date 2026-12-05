/**
 * Daily time and play days (GAMIFICATION §6). Time is never shown as a
 * countdown; at the limit the current problem finishes and the companion
 * says goodbye. The parent PIN can add time.
 */
export type PlayDays = 'weekdays' | 'everyday';

export function isPlayDay(date: Date, playDays: PlayDays): boolean {
  if (playDays === 'everyday') return true;
  const d = date.getDay();
  return d !== 0 && d !== 6;
}

/** Local calendar day as YYYY-MM-DD (the tablet's own day, not UTC). */
export function dayKey(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

export function remainingMs(usedMs: number, dailyMinutes: number, extraMs = 0): number {
  return Math.max(0, dailyMinutes * 60_000 + extraMs - usedMs);
}

export interface PlayGate {
  canPlay: boolean;
  reason: 'ok' | 'rest-day' | 'time-up';
}

export function playGate(
  date: Date,
  playDays: PlayDays,
  usedMs: number,
  dailyMinutes: number,
  extraMs = 0,
): PlayGate {
  // Extra time from the parent also opens a rest day.
  if (!isPlayDay(date, playDays) && extraMs <= 0) return { canPlay: false, reason: 'rest-day' };
  if (remainingMs(usedMs, dailyMinutes, extraMs) <= 0) return { canPlay: false, reason: 'time-up' };
  return { canPlay: true, reason: 'ok' };
}
