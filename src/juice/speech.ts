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
  const score = (v: Pick<SpeechSynthesisVoice, 'lang' | 'name'>) => {
    const l = norm(v.lang);
    let s = l === want ? 100 : l.split('-')[0] === lang ? 50 : 0;
    if (s && /google/i.test(v.name)) s += 10;
    // es-ES over Latin American voices when only the language matches
    if (lang === 'es' && l === 'es-es') s += 5;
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

/** Speaks text; resolves when done (or at once if speech is off or unavailable). */
export function speak(text: string, locale: string): Promise<void> {
  const s = synth();
  if (!enabled || !s || typeof SpeechSynthesisUtterance === 'undefined') return Promise.resolve();
  s.cancel();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = locale === 'en' ? 'en-GB' : locale;
    const list = voices();
    const i = pickVoice(u.lang, list);
    if (i >= 0) u.voice = list[i]!;
    u.rate = 0.92; // a little slower for kids
    const done = () => resolve();
    u.onend = done;
    u.onerror = done;
    // Some engines never fire onend; don't block the game on them.
    window.setTimeout(done, 1500 + text.length * 90);
    s.speak(u);
  });
}

export function cancelSpeech(): void {
  synth()?.cancel();
}
