import { describe, expect, it } from 'vitest';
import type { Attempt } from './attempts';
import { answersCsv, csvField, csvStyle, skillsCsv } from './exportCsv';
import { skillRows } from './skillTable';
import { crc32, utf8, zipFiles } from './zip';

const es = csvStyle('es-ES');
const en = csvStyle('en');

describe('CSV', () => {
  it('uses ; and a decimal comma in Spanish, , and a point in English', () => {
    expect(csvField(2.5, es)).toBe('2,5');
    expect(csvField(2.5, en)).toBe('2.5');
    expect(csvField('a;b', es)).toBe('"a;b"');
    expect(csvField('a;b', en)).toBe('a;b');
    expect(csvField('say "hi"', en)).toBe('"say ""hi"""');
    expect(csvField('a, "b"', en)).toBe('"a, ""b"""');
  });

  it('never lets a spreadsheet run a cell as a formula', () => {
    for (const f of ['=1+1', '+SUM(A1)', '-2+3', '@cmd']) expect(csvField(f, es)).toBe(`'${f}`);
    expect(csvField(-3, es)).toBe('-3');
  });

  it('writes one line per answer, oldest first, and one per skill', () => {
    const a = (i: number, correct: boolean): Attempt => ({
      v: 1,
      id: `a${i}`,
      profileId: 'p',
      at: new Date(2026, 11, i, 10, 0).toISOString(),
      skill: 'A4',
      problemKey: `${i}+2`,
      source: 'adventure',
      response: 9,
      correct,
      latencyMs: 2340,
      support: 'numbers',
      peeked: false,
      hints: 1,
      flaggedHard: false,
      countingGap: 2,
    });
    const csv = answersCsv(
      [{ nickname: 'Peque', attempts: [a(3, false), a(1, true)] }],
      {
        headers: [
          'Niño',
          'Fecha',
          'Habilidad',
          'Problema',
          'Respuesta',
          '¿Bien?',
          'Segundos',
          'Ayuda',
          'Pistas',
          'Me cuesta',
        ],
        yes: 'sí',
        no: 'no',
        skillName: () => 'Amigos del 10',
        support: () => 'números',
      },
      es,
    );
    const lines = csv.replace('\uFEFF', '').trim().split('\r\n');
    expect(lines).toEqual([
      'Niño;Fecha;Habilidad;Problema;Respuesta;¿Bien?;Segundos;Ayuda;Pistas;Me cuesta',
      'Peque;2026-12-01 10:00;A4 Amigos del 10;1+2;9;sí;2,3;números;1;no',
      'Peque;2026-12-03 10:00;A4 Amigos del 10;3+2;9;no;2,3;números;1;no',
    ]);
    expect(csv.startsWith('\uFEFF')).toBe(true);

    const rows = skillRows([], {});
    const skills = skillsCsv(
      [{ nickname: 'Peque', rows }],
      {
        headers: [
          'Niño',
          'Habilidad',
          'Curso',
          'Estrellas',
          'Respuestas',
          'Acierto %',
          'Estado',
          'Por qué',
        ],
        skillName: (s) => s,
        status: (s) => s,
        concern: (c) => c,
      },
      es,
    );
    expect(skills.trim().split('\r\n')).toHaveLength(rows.length + 1);
  });
});

describe('zip', () => {
  it('computes the standard CRC-32', () => {
    expect(crc32(utf8('123456789'))).toBe(0xcbf43926);
    expect([...utf8('ñ€😀')]).toEqual([0xc3, 0xb1, 0xe2, 0x82, 0xac, 0xf0, 0x9f, 0x98, 0x80]);
  });

  it('stores the files where its central directory says they are', () => {
    const files = [
      { name: 'respuestas.csv', text: 'a;b\r\n1;2\r\n' },
      { name: 'habilidades.csv', text: 'ñ;€\r\n' },
    ];
    const zip = zipFiles(files, new Date(2026, 11, 9, 10, 30));
    const view = new DataView(zip.buffer);
    const end = zip.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(2);
    let dir = view.getUint32(end + 16, true);
    for (const f of files) {
      expect(view.getUint32(dir, true)).toBe(0x02014b50);
      const size = view.getUint32(dir + 24, true);
      const nameLen = view.getUint16(dir + 28, true);
      const offset = view.getUint32(dir + 42, true);
      expect([...zip.subarray(dir + 46, dir + 46 + nameLen)]).toEqual([...utf8(f.name)]);
      expect(view.getUint32(offset, true)).toBe(0x04034b50);
      const start = offset + 30 + view.getUint16(offset + 26, true);
      const data = zip.subarray(start, start + size);
      expect([...data]).toEqual([...utf8(f.text)]);
      expect(crc32(data)).toBe(view.getUint32(dir + 16, true));
      dir += 46 + nameLen;
    }
  });
});
