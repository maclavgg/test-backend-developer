import type { FastifyInstance } from 'fastify';
import { describe, expect, it } from 'vitest';

import { seedEvents, seedUsers } from '../../db/seed.js';
import { buildApp, buildAppFromRepositories, type Repositories } from '../../src/composition-root.js';
import { Event } from '../../src/contexts/events/domain/Event.js';
import { InMemoryEventRepository } from '../../src/contexts/events/infrastructure/InMemoryEventRepository.js';
import { InMemoryAttendanceRepository } from '../../src/contexts/attendance/infrastructure/InMemoryAttendanceRepository.js';
import { User } from '../../src/shared/domain/identity/User.js';
import { InMemoryUserRepository } from '../../src/shared/infrastructure/identity/InMemoryUserRepository.js';

// Both adapters are wired around the exact same seed dataset: sqlite gets it
// via seedIfEmpty on startup, in-memory is constructed already seeded here.
// This is the only way to compare them fairly.
function buildSqliteApp(): FastifyInstance {
  return buildApp({ nodeEnv: 'production', dbPath: ':memory:', logger: false });
}

function buildInMemoryApp(): FastifyInstance {
  const repositories: Repositories = {
    events: new InMemoryEventRepository(seedEvents.map((event) => Event.create(event))),
    attendance: new InMemoryAttendanceRepository(),
    users: new InMemoryUserRepository(seedUsers.map((user) => User.create(user))),
  };
  return buildAppFromRepositories(repositories);
}

describe('cross-adapter determinism', () => {
  it('returns an equivalent, identically ordered list of events from both adapters', async () => {
    const sqliteResponse = await buildSqliteApp().inject({ method: 'GET', url: '/events' });
    const inMemoryResponse = await buildInMemoryApp().inject({ method: 'GET', url: '/events' });

    expect(inMemoryResponse.statusCode).toBe(sqliteResponse.statusCode);
    // Both adapters sort by event_date then id, so comparing the raw arrays
    // (no re-sorting here) is what actually proves the order is deterministic
    // and identical across adapters, not just that the same set is returned.
    expect(inMemoryResponse.json()).toEqual(sqliteResponse.json());
  });

  it('returns an equivalent event detail from both adapters', async () => {
    const sqliteResponse = await buildSqliteApp().inject({ method: 'GET', url: '/events/evt-1' });
    const inMemoryResponse = await buildInMemoryApp().inject({ method: 'GET', url: '/events/evt-1' });

    expect(inMemoryResponse.statusCode).toBe(sqliteResponse.statusCode);
    expect(inMemoryResponse.json()).toEqual(sqliteResponse.json());
  });

  it('returns an equivalent 404 problem for an unknown event on both adapters', async () => {
    const sqliteResponse = await buildSqliteApp().inject({ method: 'GET', url: '/events/evt-unknown' });
    const inMemoryResponse = await buildInMemoryApp().inject({ method: 'GET', url: '/events/evt-unknown' });

    expect(inMemoryResponse.statusCode).toBe(sqliteResponse.statusCode);
    expect(inMemoryResponse.json()).toMatchObject({ status: sqliteResponse.json().status, type: sqliteResponse.json().type });
  });

  it('returns an equivalent result when setting attendance on both adapters', async () => {
    const sqliteApp = buildSqliteApp();
    const inMemoryApp = buildInMemoryApp();
    const request = {
      method: 'PUT' as const,
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: { status: 'confirmed' },
    };

    const sqliteResponse = await sqliteApp.inject(request);
    const inMemoryResponse = await inMemoryApp.inject(request);

    expect(inMemoryResponse.statusCode).toBe(sqliteResponse.statusCode);
    expect(inMemoryResponse.json()).toEqual(sqliteResponse.json());
  });
});
