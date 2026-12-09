/**
 * Spoken prompts and strategy narration (Web Speech API). On the Android
 * tablet Chrome uses Google's es-ES voice (DESIGN §7). Speaking is optional:
 * everything spoken is also on screen.
 */

let enabled = true;
export function setSpeechEnabled(on: boolean): void {
  enabled = on;
  if (!on) cancelSpeech();
}

const synth = () => (typeof window !== 'undefined' ? window.speechSynthesis : undefined);

let voicesCache: SpeechSynthesisVoice[] = [];
function voices(): SpeechSynthesisVoice[] {
  const s = synth();
  if (!s) return [];
  const now = s.getVoices();
  if (now.length) voicesCache = now;
  return voicesCache;
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.addEventListener?.('voiceschanged', () => voices());
}

/** Best voice for a locale: exact match, Google first (Android), then any of the language. */
export function pickVoice(
  locale: string,
  list: readonly Pick<SpeechSynthesisVoice, 'lang' | 'name' | 'localService'>[] = voices(),
): number {
  const norm = (l: string) => l.replace('_', '-').toLowerCase();
  const want = norm(locale);
  const lang = want.split('-')[0]!;
  const score = (v: Pick<SpeechSynthesisVoice, 'lang' | 'name' | 'localService'>) => {
    const l = norm(v.lang);
    let s = l === want ? 100 : l.split('-')[0] === lang ? 50 : 0;
    if (!s) return 0;
    // On-device voices are the reliable ones. Desktop Chrome's "Google …"
    // voices are online and often fail silently; on Android they are local.
    if (v.localService) s += 20;
    if (/google/i.test(v.name)) s += 5;
    // es-ES over Latin American voices when only the language matches
    if (lang === 'es' && l === 'es-es') s += 3;
    return s;
  };
  let best = -1;
  let bestScore = 0;
  list.forEach((v, i) => {
    const s = score(v);
    if (s > bestScore) {
      best = i;
      bestScore = s;
    }
  });
  return best;
}

export interface SpeechStatus {
  supported: boolean;
  enabled: boolean;
  voices: number;
  /** The voice that will be used for this locale, if any. */
  voice: string | null;
  /** Last error reported by the engine (e.g. "not-allowed", "synthesis-failed"). */
  lastError: string | null;
  /** Did the last utterance actually start? */
  started: boolean;
}

let started = false;

let lastError: string | null = null;
/** Chrome can garbage-collect an utterance mid-speech; keep a reference until it ends. */
let current: SpeechSynthesisUtterance | null = null;

/** What this device can do, for the parent area's "test voice" button. */
export function speechStatus(locale: string): SpeechStatus {
  const s = synth();
  const list = voices();
  const i = pickVoice(locale === 'en' ? 'en-GB' : locale, list);
  return {
    supported: !!s && typeof SpeechSynthesisUtterance !== 'undefined',
    enabled,
    voices: list.length,
    voice:
      i >= 0
        ? `${list[i]!.name} (${list[i]!.lang}${list[i]!.localService ? '' : ', online'})`
        : null,
    lastError,
    started,
  };
}

/** Voices load asynchronously in Chrome; wait for them briefly the first time. */
function voicesReady(ms = 1000): Promise<void> {
  const s = synth();
  if (!s || voices().length) return Promise.resolve();
  return new Promise((resolve) => {
    const t = window.setTimeout(resolve, ms);
    s.addEventListener?.(
      'voiceschanged',
      () => {
        window.clearTimeout(t);
        resolve();
      },
      { once: true },
    );
  });
}

/**
 * Text as the voice should read it. "Saltos de 5: 5, 10, 15" has a number, a
 * colon and a number: Spanish voices read that as a ratio ("cinco por cinco")
 * or a time ("quince de la mañana"). A full stop keeps the pause and drops the
 * clock. Times written on purpose ("3:15", no space) are left alone.
 */
export function speakable(text: string): string {
  return text.replace(/(\d)\s*:\s+(?=\d)/g, '$1. ');
}

/** Speaks text; resolves when done (or at once if speech is off or unavailable). */
export async function speak(text: string, locale: string): Promise<void> {
  const s = synth();
  if (!enabled || !s || typeof SpeechSynthesisUtterance === 'undefined') return;
  await voicesReady();
  const said = speakable(text);
  // The same sentence asked for again while it is still being read: let it
  // finish instead of starting it over (a restart sounds like a loop).
  if (current && current.text === said && (s.speaking || s.pending)) return;
  // Chrome drops an utterance spoken right after cancel(); only cancel when
  // something is playing, and give the engine a moment before speaking.
  if (s.speaking || s.pending) {
    s.cancel();
    await new Promise((r) => window.setTimeout(r, 80));
  }
  // Android Chrome can stay paused after the tab was in the background. Only
  // then: Firefox on Android reads the last sentence again on resume().
  if (s.paused) s.resume();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(said);
    u.lang = locale === 'en' ? 'en-GB' : locale;
    const list = voices();
    const i = pickVoice(u.lang, list);
    if (i >= 0) u.voice = list[i]!;
    u.rate = 0.92; // a little slower for kids
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      if (current === u) current = null;
      resolve();
    };
    started = false;
    let starts = 0;
    u.onstart = () => {
      lastError = null;
      started = true;
      // An engine that starts the same utterance again is replaying it on its
      // own (seen on Firefox for Android): stop it rather than loop.
      if (++starts > 1) {
        s.cancel();
        done();
      }
    };
    u.onend = done;
    u.onerror = (e) => {
      // "interrupted"/"canceled" are ours (a newer sentence); anything else is worth showing.
      if (e.error !== 'interrupted' && e.error !== 'canceled') lastError = e.error;
      done();
    };
    // Some engines never fire onend; don't block the game on them.
    window.setTimeout(done, 1500 + text.length * 90);
    current = u;
    s.speak(u);
  });
}

export function cancelSpeech(): void {
  synth()?.cancel();
}
