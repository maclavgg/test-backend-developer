import { describe, expect, it } from 'vitest';

import { User } from '../../../../../src/shared/domain/identity/User.js';
import { UserId } from '../../../../../src/shared/domain/identity/UserId.js';
import { InMemoryUserRepository } from '../../../../../src/shared/infrastructure/identity/InMemoryUserRepository.js';

function buildRepository(): InMemoryUserRepository {
  return new InMemoryUserRepository([
    User.create({ id: 'u1', name: 'Ada Lovelace' }),
    User.create({ id: 'u2', name: 'Alan Turing' }),
  ]);
}

describe('InMemoryUserRepository', () => {
  it('finds several users by id in a single call', async () => {
    const repository = buildRepository();

    const users = await repository.findByIds([UserId.create('u1'), UserId.create('u2')]);

    expect(users.map((user) => user.toPrimitives()).sort((a, b) => a.id.localeCompare(b.id))).toEqual([
      { id: 'u1', name: 'Ada Lovelace' },
      { id: 'u2', name: 'Alan Turing' },
    ]);
  });

  it('omits unknown ids from the batch result', async () => {
    const repository = buildRepository();

    const users = await repository.findByIds([UserId.create('u1'), UserId.create('ghost')]);

    expect(users.map((user) => user.toPrimitives())).toEqual([{ id: 'u1', name: 'Ada Lovelace' }]);
  });

  it('returns an empty array when given no ids', async () => {
    const repository = buildRepository();

    const users = await repository.findByIds([]);

    expect(users).toEqual([]);
  });
});
