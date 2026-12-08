import { describe, expect, it } from 'vitest';
import { encode, type Assignment } from '../core/homework';
import {
  b64UrlToBytes,
  bytesToB64Url,
  checkLink,
  decodePairing,
  encodePairing,
  normalizeLink,
  parsePayload,
  readEnvelope,
  signedText,
  type FamilyPayload,
  type Pairing,
} from './family';
import { decodeAssignment, parseAssignment, parseResult } from './homework';
import { attempt, record, text } from './validate';

const assignment: Assignment = {
  v: 1,
  id: 'hw1',
  title: 'Semana 1',
  message: '¡Ánimo!',
  seed: 'seed1',
  reward: 10,
  blocks: [
    { id: 'b1', kind: 'exercise', skill: 'A4', count: 10, support: 'adaptive', hints: true },
  ],
  createdAt: '2026-12-08T10:00:00.000Z',
};

const payload: FamilyPayload = {
  v: 1,
  kids: [
    {
      id: 'k1',
      nickname: 'Peque',
      avatar: 'owl',
      picturePassword: { hash: 'a'.repeat(64), salt: 'b'.repeat(32) },
      locale: 'es-ES',
      dailyMinutes: 30,
      playDays: 'weekdays',
      helpDelay: 'auto',
      helpPercentile: 75,
      answerMode: 'choices',
      subtractionMethod: 'borrow',
    },
  ],
  homework: [{ assignment, kids: ['k1'] }],
  rewards: [{ id: 'r1', title: 'Elegir la cena', emoji: '🍕', price: 50 }],
};

const pairing: Pairing = {
  familyId: 'fam_abc',
  keyId: 'k1',
  pub: { x: 'a'.repeat(43), y: 'b'.repeat(43) },
  enc: 'c'.repeat(43),
  url: 'https://dl.dropboxusercontent.com/scl/fi/abc/familia.mlab',
};

describe('strict validator', () => {
  it('builds new objects and rejects unknown fields, __proto__ included', () => {
    expect(attempt(() => record({ a: 1 }, 'x', ['a']))).toEqual({ a: 1 });
    expect(attempt(() => record({ a: 1, b: 2 }, 'x', ['a']))).toBeNull();
    const hostile = JSON.parse('{"a":1,"__proto__":{"admin":true}}') as unknown;
    expect(attempt(() => record(hostile, 'x', ['a']))).toBeNull();
    expect(attempt(() => record([], 'x', []))).toBeNull();
    expect(attempt(() => record(new Date(), 'x', []))).toBeNull();
  });

  it('refuses markup, links, control characters and long text', () => {
    expect(attempt(() => text('Repasa los dobles', 't', 60))).toBe('Repasa los dobles');
    for (const bad of ['<b>hi</b>', 'see https://x.io', 'www.x.io', 'a\u0000b', 'x'.repeat(61)]) {
      expect(attempt(() => text(bad, 't', 60))).toBeNull();
    }
  });

  it('reads a homework link, and drops it when anything is off', () => {
    expect(decodeAssignment(encode(assignment))).toEqual(assignment);
    expect(parseAssignment({ ...assignment, extra: 1 })).toBeNull();
    expect(parseAssignment({ ...assignment, title: '<script>' })).toBeNull();
    expect(parseAssignment({ ...assignment, reward: 1e9 })).toBeNull();
    expect(
      parseAssignment({ ...assignment, blocks: Array(9).fill(assignment.blocks[0]) }),
    ).toBeNull();
    expect(
      parseAssignment({ ...assignment, blocks: [{ ...assignment.blocks[0], game: 'rana' }] }),
    ).toBeNull();
    expect(parseResult({ v: 1 })).toBeNull();
  });

  it('never throws on random or hostile input', () => {
    const junk: unknown[] = [
      null,
      undefined,
      0,
      'x',
      [],
      {},
      { v: 1, kids: 'all' },
      { v: 1, kids: [], homework: [], rewards: [], more: 1 },
      { v: 1, kids: Array(100).fill({}), homework: [], rewards: [] },
      JSON.parse('{"v":1,"kids":[],"homework":[],"rewards":[],"__proto__":{"x":1}}'),
      { v: 1, kids: [{ ...payload.kids[0], dailyMinutes: 999 }], homework: [], rewards: [] },
      { v: 1, kids: [{ ...payload.kids[0], avatar: 'dragon' }], homework: [], rewards: [] },
      {
        v: 1,
        kids: [{ ...payload.kids[0], picturePassword: { hash: 'zz', salt: 'b'.repeat(32) } }],
        homework: [],
        rewards: [],
      },
      {
        v: 1,
        kids: [
          {
            ...payload.kids[0],
            picturePassword: { hash: 'a'.repeat(64), salt: 'b'.repeat(32), pw: '1' },
          },
        ],
        homework: [],
        rewards: [],
      },
      { v: 1, kids: [], homework: [{ assignment, kids: ['nobody'] }], rewards: [] },
      { v: 1, kids: [], homework: [], rewards: [{ id: 'r', title: 'x', emoji: '🎁', price: -5 }] },
    ];
    let deep: unknown = 1;
    for (let i = 0; i < 2000; i++) deep = { kids: deep };
    junk.push(deep);
    for (const j of junk) expect(() => parsePayload(j)).not.toThrow();
    for (const j of junk) expect(parsePayload(j)).toBeNull();
    expect(parsePayload(payload)).toEqual(payload);
  });

  it('reads the avatar and picture password, and files published before them', () => {
    const k = payload.kids[0]!;
    const one = (kid: object) => parsePayload({ ...payload, kids: [kid] })?.kids[0];
    expect(one({ ...k, picturePassword: null })?.picturePassword).toBeNull();
    const { avatar: _a, picturePassword: _p, ...older } = k;
    const read = one(older)!;
    expect('avatar' in read || 'picturePassword' in read).toBe(false);
  });

  it('reads the file envelope and signs its fields in a fixed order', () => {
    const env = {
      app: 'math-lab',
      kind: 'family-config',
      v: 1,
      familyId: 'fam_abc',
      keyId: 'k1',
      rev: 3,
      issuedAt: '2026-12-08T10:00:00.000Z',
      iv: 'AAAAAAAAAAAAAAAA',
      ciphertext: 'abc',
      sig: 'def',
    } as const;
    expect(readEnvelope(env)).toEqual(env);
    expect(() => readEnvelope({ ...env, rev: 0 })).toThrow();
    expect(() => readEnvelope({ ...env, kind: 'other' })).toThrow();
    expect(signedText(env)).toBe(
      '["math-lab","family-config",1,"fam_abc","k1",3,"2026-12-08T10:00:00.000Z","AAAAAAAAAAAAAAAA","abc"]',
    );
  });
});

describe('pairing code', () => {
  it('round-trips, and refuses anything else', () => {
    const code = encodePairing(pairing);
    expect(code.startsWith('mathlab-pair:1:')).toBe(true);
    expect(decodePairing(`  ${code}\n`)).toEqual(pairing);
    expect(decodePairing(code.slice(0, -3))).toBeNull();
    expect(decodePairing('mathlab-pair:1:!!')).toBeNull();
    expect(decodePairing(encodePairing({ ...pairing, url: 'http://x.com/f' }))).toBeNull();
    expect(decodePairing(encodePairing({ ...pairing, enc: 'short' }))).toBeNull();
  });

  it('base64url matches the standard encoding', () => {
    for (const s of ['', 'a', 'ab', 'abc', 'abcd', '¡hola, Peque! 🦊']) {
      const bytes = new TextEncoder().encode(s);
      const std = btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
      expect(bytesToB64Url(bytes)).toBe(std);
      expect([...b64UrlToBytes(std)]).toEqual([...bytes]);
    }
  });
});

describe('links', () => {
  it('allows https links on public hosts only', () => {
    expect(checkLink('https://example.org/f.mlab')).toBe('https://example.org/f.mlab');
    for (const bad of [
      'http://example.org/f',
      'https://user:pw@example.org/f',
      'https://192.168.1.10/f',
      'https://[::1]/f',
      'https://localhost/f',
      'https://nas.local/f',
      'javascript:alert(1)',
      `https://example.org/${'x'.repeat(2000)}`,
      42,
    ]) {
      expect(checkLink(bad)).toBeNull();
    }
  });

  it('turns share links into direct file links', () => {
    expect(normalizeLink('https://www.dropbox.com/scl/fi/abc/familia.mlab?rlkey=k&dl=0')).toEqual({
      url: 'https://dl.dropboxusercontent.com/scl/fi/abc/familia.mlab?rlkey=k',
      host: 'dropbox',
    });
    expect(normalizeLink('https://gist.github.com/ana/0123abcd')).toEqual({
      url: 'https://gist.githubusercontent.com/ana/0123abcd/raw',
      host: 'github',
    });
    expect(normalizeLink('https://github.com/ana/fam/blob/main/familia.mlab')).toEqual({
      url: 'https://raw.githubusercontent.com/ana/fam/main/familia.mlab',
      host: 'github',
    });
    const drive = 'https://drive.google.com/file/d/1AbCdEfGhIjKlMn/view?usp=sharing';
    expect(normalizeLink(drive)).toBeNull(); // no app key in this build
    expect(normalizeLink(drive, 'KEY')).toEqual({
      url: 'https://www.googleapis.com/drive/v3/files/1AbCdEfGhIjKlMn?alt=media&key=KEY',
      host: 'drive',
    });
    expect(normalizeLink('https://files.example.org/a.mlab')?.host).toBe('other');
  });
});
