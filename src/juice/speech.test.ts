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
  it('returns -1 when nothing fits (speech is then skipped)', () => {
    expect(pickVoice('es-ES', [v('English', 'en-GB')])).toBe(-1);
    expect(pickVoice('es-ES', [])).toBe(-1);
  });
});
