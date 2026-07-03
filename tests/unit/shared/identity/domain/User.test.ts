import { describe, expect, it } from 'vitest';

import { User } from '../../../../../src/shared/identity/domain/User.js';

describe('User', () => {
  it('builds a user from a valid id and name', () => {
    const user = User.create({ id: 'u1', name: 'Ada Lovelace' });

    expect(user.getId().toString()).toBe('u1');
    expect(user.getName()).toBe('Ada Lovelace');
  });

  it('exposes its data as primitives', () => {
    const user = User.create({ id: 'u1', name: 'Ada Lovelace' });

    expect(user.toPrimitives()).toEqual({ id: 'u1', name: 'Ada Lovelace' });
  });

  it('rejects an empty name', () => {
    const act = () => User.create({ id: 'u1', name: '   ' });

    expect(act).toThrow('User name must not be empty');
  });
});
