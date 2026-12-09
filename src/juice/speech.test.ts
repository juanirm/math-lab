import { describe, expect, it } from 'vitest';
import { pickVoice, speakable } from './speech';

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
  it('does not cancel or resume when idle, picks the es-ES voice and reports errors', async () => {
    const { speak, speechStatus } = await import('./speech');
    const spoken: SpeechSynthesisUtterance[] = [];
    const calls: string[] = [];
    const voices = [{ name: 'Google español', lang: 'es-ES', localService: false }];
    const fake = {
      speaking: false,
      pending: false,
      paused: false,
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
    expect(calls).toEqual(['speak']);
    expect(spoken[0]!.lang).toBe('es-ES');
    expect(spoken[0]!.voice).toBe(voices[0]);
    expect(speechStatus('es-ES')).toMatchObject({
      voices: 1,
      voice: 'Google español (es-ES, online)',
      lastError: 'synthesis-failed',
    });
  });

  it('resumes only when paused, never restarts the sentence being read, and stops a replay', async () => {
    const { speak } = await import('./speech');
    const calls: string[] = [];
    let last: SpeechSynthesisUtterance | null = null;
    const fake = {
      speaking: false,
      pending: false,
      paused: true,
      getVoices: () => [{ name: 'es', lang: 'es-ES', localService: true }],
      cancel: () => {
        calls.push('cancel');
        fake.speaking = false;
      },
      resume: () => {
        calls.push('resume');
        fake.paused = false;
      },
      speak: (u: SpeechSynthesisUtterance) => {
        calls.push(`speak:${u.text}`);
        last = u;
        fake.speaking = true;
        u.onstart?.({} as SpeechSynthesisEvent);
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

    const first = speak('¿Cuántos hay?', 'es-ES');
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
    expect(calls).toEqual(['resume', 'speak:¿Cuántos hay?']);

    // Asked again while it is still being read: no restart.
    await speak('¿Cuántos hay?', 'es-ES');
    expect(calls).toEqual(['resume', 'speak:¿Cuántos hay?']);

    // The engine starts it a second time by itself: stopped, and the promise ends.
    last!.onstart?.({} as SpeechSynthesisEvent);
    await first;
    expect(calls.at(-1)).toBe('cancel');
  });
});

describe('speakable text', () => {
  it('turns "number: number" into a pause, so it is not read as a time or a ratio', () => {
    expect(speakable('Saltos de 5: 5, 10, 15')).toBe('Saltos de 5. 5, 10, 15');
    expect(speakable('La aguja larga está en el 3: 5, 10, 15 minutos')).toBe(
      'La aguja larga está en el 3. 5, 10, 15 minutos',
    );
  });
  it('leaves words before a colon and written times alone', () => {
    expect(speakable('Unidades: 3 y 4 son 7.')).toBe('Unidades: 3 y 4 son 7.');
    expect(speakable('Son las 3:15')).toBe('Son las 3:15');
  });
});
