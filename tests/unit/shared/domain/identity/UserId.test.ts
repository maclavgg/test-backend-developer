import { describe, expect, it } from 'vitest';

import { MissingUserIdentityError } from '../../../../../src/shared/domain/identity/errors.js';
import { UserId } from '../../../../../src/shared/domain/identity/UserId.js';

describe('UserId', () => {
  it('creates an id from a non-empty string', () => {
    const userId = UserId.create('u1');

    expect(userId.toString()).toBe('u1');
  });

  it('trims surrounding whitespace', () => {
    const userId = UserId.create('  u1  ');

    expect(userId.toString()).toBe('u1');
  });

  it('rejects a whitespace-only id as a missing identity', () => {
    const act = () => UserId.create('   ');

    expect(act).toThrow(MissingUserIdentityError);
  });

  it('considers two ids with the same value equal', () => {
    const a = UserId.create('u1');
    const b = UserId.create('u1');

    expect(a.equals(b)).toBe(true);
  });
});
