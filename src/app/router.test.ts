import { describe, expect, it } from 'vitest';
import { matchRoute } from './router';

describe('matchRoute', () => {
  it('matches static and param segments', () => {
    expect(matchRoute('/', '/')).toEqual({});
    expect(matchRoute('/play/:id', '/play/a%20b')).toEqual({ id: 'a b' });
    expect(matchRoute('/parent/profile/:id', '/parent/profile/new')).toEqual({ id: 'new' });
  });
  it('rejects different shapes', () => {
    expect(matchRoute('/play/:id', '/play')).toBeNull();
    expect(matchRoute('/play/:id', '/parent/x')).toBeNull();
  });
});
