import { describe, expect, it } from 'vitest';

import { buildAppFromRepositories, buildRepositories } from '../../src/composition-root.js';
import { InMemoryAttendanceRepository } from '../../src/contexts/attendance/infrastructure/InMemoryAttendanceRepository.js';
import { SqliteAttendanceRepository } from '../../src/contexts/attendance/infrastructure/SqliteAttendanceRepository.js';
import { InMemoryEventRepository } from '../../src/contexts/events/infrastructure/InMemoryEventRepository.js';
import { SqliteEventRepository } from '../../src/contexts/events/infrastructure/SqliteEventRepository.js';
import { InMemoryUserRepository } from '../../src/shared/infrastructure/identity/InMemoryUserRepository.js';
import { SqliteUserRepository } from '../../src/shared/infrastructure/identity/SqliteUserRepository.js';

describe('buildRepositories', () => {
  it('builds in-memory repositories for the test environment', () => {
    const repositories = buildRepositories({ nodeEnv: 'test', dbPath: ':memory:' });

    expect(repositories.events).toBeInstanceOf(InMemoryEventRepository);
    expect(repositories.attendance).toBeInstanceOf(InMemoryAttendanceRepository);
    expect(repositories.users).toBeInstanceOf(InMemoryUserRepository);
    expect(repositories.db).toBeUndefined();
  });

  it('builds sqlite repositories for the development environment', () => {
    const repositories = buildRepositories({ nodeEnv: 'development', dbPath: ':memory:' });

    expect(repositories.events).toBeInstanceOf(SqliteEventRepository);
    expect(repositories.attendance).toBeInstanceOf(SqliteAttendanceRepository);
    expect(repositories.users).toBeInstanceOf(SqliteUserRepository);
    expect(repositories.db).toBeDefined();
  });

  it('builds sqlite repositories for the production environment', () => {
    const repositories = buildRepositories({ nodeEnv: 'production', dbPath: ':memory:' });

    expect(repositories.events).toBeInstanceOf(SqliteEventRepository);
    expect(repositories.attendance).toBeInstanceOf(SqliteAttendanceRepository);
    expect(repositories.users).toBeInstanceOf(SqliteUserRepository);
    expect(repositories.db).toBeDefined();
  });
});

describe('buildAppFromRepositories', () => {
  it('closes the sqlite connection when the app closes', async () => {
    const repositories = buildRepositories({ nodeEnv: 'production', dbPath: ':memory:' });
    const app = buildAppFromRepositories(repositories);

    await app.close();

    expect(() => repositories.db?.prepare('SELECT 1').get()).toThrow();
  });

  it('closes without error when there is no sqlite connection to close', async () => {
    const repositories = buildRepositories({ nodeEnv: 'test', dbPath: ':memory:' });
    const app = buildAppFromRepositories(repositories);

    await expect(app.close()).resolves.toBeUndefined();
  });
});
