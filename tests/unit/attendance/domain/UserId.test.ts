import { describe, expect, it } from 'vitest';

import { UserId } from '../../../../src/contexts/attendance/domain/UserId.js';

describe('UserId', () => {
  it('creates an id from a non-empty string', () => {
    const userId = UserId.create('u1');

    expect(userId.toString()).toBe('u1');
  });

  it('trims surrounding whitespace', () => {
    const userId = UserId.create('  u1  ');

    expect(userId.toString()).toBe('u1');
  });

  it('rejects an empty id', () => {
    const act = () => UserId.create('   ');

    expect(act).toThrow('User id must not be empty');
  });

  it('considers two ids with the same value equal', () => {
    const a = UserId.create('u1');
    const b = UserId.create('u1');

    expect(a.equals(b)).toBe(true);
  });
});
