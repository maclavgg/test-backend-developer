import { describe, expect, it } from 'vitest';

import { runSeed, seedEvents, seedIfEmpty, seedUsers } from '../../db/seed.js';
import { createConnection } from '../../src/shared/infrastructure/persistence/sqlite/connection.js';

describe('seed', () => {
  it('seeds an empty database automatically on startup', () => {
    const db = createConnection(':memory:');

    seedIfEmpty(db);

    const eventCount = db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number };
    const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };

    expect(eventCount.count).toBe(seedEvents.length);
    expect(userCount.count).toBe(seedUsers.length);
  });

  it('does not duplicate data when the database is already seeded', () => {
    const db = createConnection(':memory:');
    seedIfEmpty(db);

    seedIfEmpty(db);

    const eventCount = db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number };
    expect(eventCount.count).toBe(seedEvents.length);
  });

  it('populates an empty database when the manual seed script runs', () => {
    const db = createConnection(':memory:');

    runSeed(db);

    const rows = db.prepare('SELECT id FROM events ORDER BY id').all() as { id: string }[];
    expect(rows.map((row) => row.id)).toEqual([...seedEvents.map((event) => event.id)].sort());
  });

  it('produces the same deterministic dataset across two separate environments', () => {
    const dbA = createConnection(':memory:');
    const dbB = createConnection(':memory:');

    runSeed(dbA);
    runSeed(dbB);

    const idsA = (dbA.prepare('SELECT id FROM events ORDER BY id').all() as { id: string }[]).map((row) => row.id);
    const idsB = (dbB.prepare('SELECT id FROM events ORDER BY id').all() as { id: string }[]).map((row) => row.id);

    expect(idsA).toEqual(idsB);
  });
});
