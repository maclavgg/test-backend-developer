import { describe, expect, it } from 'vitest';

import { buildRepositories } from '../../src/composition-root.js';
import { InMemoryAttendanceRepository } from '../../src/contexts/attendance/infrastructure/InMemoryAttendanceRepository.js';
import { SqliteAttendanceRepository } from '../../src/contexts/attendance/infrastructure/SqliteAttendanceRepository.js';
import { InMemoryEventRepository } from '../../src/contexts/events/infrastructure/InMemoryEventRepository.js';
import { SqliteEventRepository } from '../../src/contexts/events/infrastructure/SqliteEventRepository.js';
import { InMemoryUserRepository } from '../../src/shared/identity/infrastructure/InMemoryUserRepository.js';
import { SqliteUserRepository } from '../../src/shared/identity/infrastructure/SqliteUserRepository.js';

describe('buildRepositories', () => {
  it('builds in-memory repositories for the test environment', () => {
    const repositories = buildRepositories({ nodeEnv: 'test', dbPath: ':memory:' });

    expect(repositories.events).toBeInstanceOf(InMemoryEventRepository);
    expect(repositories.attendance).toBeInstanceOf(InMemoryAttendanceRepository);
    expect(repositories.users).toBeInstanceOf(InMemoryUserRepository);
  });

  it('builds sqlite repositories for the development environment', () => {
    const repositories = buildRepositories({ nodeEnv: 'development', dbPath: ':memory:' });

    expect(repositories.events).toBeInstanceOf(SqliteEventRepository);
    expect(repositories.attendance).toBeInstanceOf(SqliteAttendanceRepository);
    expect(repositories.users).toBeInstanceOf(SqliteUserRepository);
  });

  it('builds sqlite repositories for the production environment', () => {
    const repositories = buildRepositories({ nodeEnv: 'production', dbPath: ':memory:' });

    expect(repositories.events).toBeInstanceOf(SqliteEventRepository);
    expect(repositories.attendance).toBeInstanceOf(SqliteAttendanceRepository);
    expect(repositories.users).toBeInstanceOf(SqliteUserRepository);
  });
});
