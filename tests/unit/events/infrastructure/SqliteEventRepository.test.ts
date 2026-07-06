import { beforeEach, describe, expect, it } from 'vitest';

import { EventId } from '../../../../src/shared/domain/events/EventId.js';
import { SqliteEventRepository } from '../../../../src/contexts/events/infrastructure/SqliteEventRepository.js';
import { createConnection } from '../../../../src/shared/infrastructure/persistence/sqlite/connection.js';

describe('SqliteEventRepository', () => {
  let repository: SqliteEventRepository;

  beforeEach(() => {
    const db = createConnection(':memory:');
    db.prepare(
      'INSERT INTO events (id, title, description, event_date, location) VALUES (?, ?, ?, ?, ?)',
    ).run('evt-1', 'Tech conference', 'A conference about tech', '2026-08-01T10:00:00.000Z', 'Main hall');
    repository = new SqliteEventRepository(db);
  });

  it('returns all seeded events', async () => {
    const events = await repository.findAll();

    expect(events).toHaveLength(1);
    expect(events[0]?.toPrimitives().id).toBe('evt-1');
  });

  it('returns events ordered by date, then id when dates are equal', async () => {
    const db = createConnection(':memory:');
    const insertEvent = db.prepare(
      'INSERT INTO events (id, title, description, event_date, location) VALUES (?, ?, ?, ?, ?)',
    );
    insertEvent.run('evt-b', 'Later event', '', '2026-09-01T10:00:00.000Z', 'Hall B');
    insertEvent.run('evt-a', 'Earliest event', '', '2026-08-01T10:00:00.000Z', 'Hall A');
    insertEvent.run('evt-z', 'Tie on date, z', '', '2026-08-01T10:00:00.000Z', 'Hall Z');
    insertEvent.run('evt-y', 'Tie on date, y', '', '2026-08-01T10:00:00.000Z', 'Hall Y');
    repository = new SqliteEventRepository(db);

    const events = await repository.findAll();

    expect(events.map((event) => event.toPrimitives().id)).toEqual(['evt-a', 'evt-y', 'evt-z', 'evt-b']);
  });

  it('returns an event by id', async () => {
    const event = await repository.findById(EventId.create('evt-1'));

    expect(event?.toPrimitives()).toEqual({
      id: 'evt-1',
      title: 'Tech conference',
      description: 'A conference about tech',
      date: '2026-08-01T10:00:00.000Z',
      location: 'Main hall',
    });
  });

  it('returns null when the event does not exist', async () => {
    const event = await repository.findById(EventId.create('evt-unknown'));

    expect(event).toBeNull();
  });

  it('reports existence of a seeded event', async () => {
    const exists = await repository.exists(EventId.create('evt-1'));

    expect(exists).toBe(true);
  });

  it('reports non-existence of an unknown event', async () => {
    const exists = await repository.exists(EventId.create('evt-unknown'));

    expect(exists).toBe(false);
  });
});
