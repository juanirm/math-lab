/**
 * Small synthesized sounds (no audio files to download). There is no "wrong"
 * sound on purpose (GAMIFICATION §6, LEARNING §3).
 */
type Cue = 'pop' | 'correct' | 'combo' | 'gem' | 'star' | 'levelUp' | 'tap';

let enabled = true;
let ctx: AudioContext | null = null;

export function setSoundEnabled(on: boolean): void {
  enabled = on;
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

const NOTES: Record<Cue, [number, number][]> = {
  // [frequency Hz, start offset s]
  tap: [[660, 0]],
  pop: [[880, 0]],
  gem: [[1318, 0]],
  correct: [
    [660, 0],
    [990, 0.09],
  ],
  combo: [
    [660, 0],
    [830, 0.08],
    [990, 0.16],
    [1320, 0.24],
  ],
  star: [
    [784, 0],
    [988, 0.12],
    [1175, 0.24],
    [1568, 0.36],
  ],
  levelUp: [
    [523, 0],
    [659, 0.12],
    [784, 0.24],
    [1047, 0.4],
  ],
};

export function play(cue: Cue): void {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime;
  for (const [freq, at] of NOTES[cue]) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = cue === 'tap' || cue === 'pop' ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    const start = t0 + at;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.18, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + 0.25);
  }
}

/** Light haptics (Android Chrome supports the Vibration API). */
export function buzz(ms = 12): void {
  if (enabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(ms);
}
