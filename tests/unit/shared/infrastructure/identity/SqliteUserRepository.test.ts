import { beforeEach, describe, expect, it } from 'vitest';

import { createConnection } from '../../../../../src/shared/infrastructure/persistence/sqlite/connection.js';
import { UserId } from '../../../../../src/shared/domain/identity/UserId.js';
import { SqliteUserRepository } from '../../../../../src/shared/infrastructure/identity/SqliteUserRepository.js';

describe('SqliteUserRepository', () => {
  let repository: SqliteUserRepository;

  beforeEach(() => {
    const db = createConnection(':memory:');
    db.prepare('INSERT INTO users (id, name) VALUES (?, ?)').run('u1', 'Ada Lovelace');
    db.prepare('INSERT INTO users (id, name) VALUES (?, ?)').run('u2', 'Alan Turing');
    repository = new SqliteUserRepository(db);
  });

  it('reports existence of a seeded user', async () => {
    const exists = await repository.exists(UserId.create('u1'));

    expect(exists).toBe(true);
  });

  it('reports non-existence of an unknown user', async () => {
    const exists = await repository.exists(UserId.create('ghost'));

    expect(exists).toBe(false);
  });

  it('finds a user by id', async () => {
    const user = await repository.findById(UserId.create('u1'));

    expect(user?.toPrimitives()).toEqual({ id: 'u1', name: 'Ada Lovelace' });
  });

  it('returns null when the user does not exist', async () => {
    const user = await repository.findById(UserId.create('ghost'));

    expect(user).toBeNull();
  });

  it('finds several users in a single batch query', async () => {
    const users = await repository.findByIds([UserId.create('u1'), UserId.create('u2')]);

    expect(users.map((user) => user.toPrimitives()).sort((a, b) => a.id.localeCompare(b.id))).toEqual([
      { id: 'u1', name: 'Ada Lovelace' },
      { id: 'u2', name: 'Alan Turing' },
    ]);
  });

  it('omits unknown ids from the batch result', async () => {
    const users = await repository.findByIds([UserId.create('u1'), UserId.create('ghost')]);

    expect(users.map((user) => user.toPrimitives())).toEqual([{ id: 'u1', name: 'Ada Lovelace' }]);
  });

  it('returns an empty array when given no ids', async () => {
    const users = await repository.findByIds([]);

    expect(users).toEqual([]);
  });
});
