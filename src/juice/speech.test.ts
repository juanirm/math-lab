import { describe, expect, it } from 'vitest';
import { pickVoice } from './speech';

const v = (name: string, lang: string) => ({ name, lang, localService: true });

describe('voice choice', () => {
  it('prefers Google es-ES on Android, then any es-ES, then any Spanish', () => {
    const list = [
      v('Google español de Estados Unidos', 'es-US'),
      v('Spanish', 'es-ES'),
      v('Google español', 'es-ES'),
    ];
    expect(pickVoice('es-ES', list)).toBe(2);
    expect(pickVoice('es-ES', [v('Mexico', 'es-MX'), v('Spain', 'es_ES')])).toBe(1);
    expect(pickVoice('es-ES', [v('Mexico', 'es-MX')])).toBe(0);
  });
  it('prefers an on-device voice over an online one', () => {
    const list = [
      { name: 'Google español', lang: 'es-ES', localService: false },
      { name: 'Microsoft Helena', lang: 'es-ES', localService: true },
    ];
    expect(pickVoice('es-ES', list)).toBe(1);
  });
  it('returns -1 when nothing fits (speech is then skipped)', () => {
    expect(pickVoice('es-ES', [v('English', 'en-GB')])).toBe(-1);
    expect(pickVoice('es-ES', [])).toBe(-1);
  });
});

describe('speak with a fake engine', () => {
  it('does not cancel when idle, resumes, picks the es-ES voice and reports errors', async () => {
    const { speak, speechStatus } = await import('./speech');
    const spoken: SpeechSynthesisUtterance[] = [];
    const calls: string[] = [];
    const voices = [{ name: 'Google español', lang: 'es-ES', localService: false }];
    const fake = {
      speaking: false,
      pending: false,
      getVoices: () => voices,
      cancel: () => calls.push('cancel'),
      resume: () => calls.push('resume'),
      speak: (u: SpeechSynthesisUtterance) => {
        calls.push('speak');
        spoken.push(u);
        queueMicrotask(() =>
          u.onerror?.({ error: 'synthesis-failed' } as SpeechSynthesisErrorEvent),
        );
      },
      addEventListener: () => undefined,
    };
    class FakeUtterance {
      lang = '';
      voice: unknown = null;
      rate = 1;
      onend: (() => void) | null = null;
      onerror: ((e: SpeechSynthesisErrorEvent) => void) | null = null;
      onstart: (() => void) | null = null;
      constructor(public text: string) {}
    }
    Object.assign(window, { speechSynthesis: fake });
    Object.assign(globalThis, { SpeechSynthesisUtterance: FakeUtterance });

    await speak('Ocho y dos hacen diez', 'es-ES');
    expect(calls).toEqual(['resume', 'speak']);
    expect(spoken[0]!.lang).toBe('es-ES');
    expect(spoken[0]!.voice).toBe(voices[0]);
    expect(speechStatus('es-ES')).toMatchObject({
      voices: 1,
      voice: 'Google español (es-ES, online)',
      lastError: 'synthesis-failed',
    });
  });
});
