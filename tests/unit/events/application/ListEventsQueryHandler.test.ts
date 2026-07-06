import { describe, expect, it } from 'vitest';

import { ListEventsQueryHandler } from '../../../../src/contexts/events/application/ListEventsQueryHandler.js';
import { ListEventsQuery } from '../../../../src/contexts/events/application/ListEventsQuery.js';
import { Event } from '../../../../src/contexts/events/domain/Event.js';
import { InMemoryEventRepository } from '../../../../src/contexts/events/infrastructure/InMemoryEventRepository.js';

describe('ListEventsQueryHandler', () => {
  it('returns seeded events', async () => {
    const event = Event.create({
      id: 'evt-1',
      title: 'Tech conference',
      description: 'A conference about testing.',
      date: '2026-08-01T10:00:00.000Z',
      location: 'Main hall',
    });
    const repository = new InMemoryEventRepository([event]);
    const handler = new ListEventsQueryHandler(repository);

    const result = await handler.execute(new ListEventsQuery());

    expect(result).toEqual([
      { id: 'evt-1', title: 'Tech conference', date: '2026-08-01T10:00:00.000Z', location: 'Main hall' },
    ]);
  });

  it('returns an empty list when there are no seeded events', async () => {
    const repository = new InMemoryEventRepository([]);
    const handler = new ListEventsQueryHandler(repository);

    const result = await handler.execute(new ListEventsQuery());

    expect(result).toEqual([]);
  });

  it('returns events ordered by date regardless of construction order', async () => {
    const later = Event.create({
      id: 'evt-later',
      title: 'Later event',
      description: 'Happens second.',
      date: '2026-09-01T10:00:00.000Z',
      location: 'Hall B',
    });
    const earlier = Event.create({
      id: 'evt-earlier',
      title: 'Earlier event',
      description: 'Happens first.',
      date: '2026-08-01T10:00:00.000Z',
      location: 'Hall A',
    });
    const repository = new InMemoryEventRepository([later, earlier]);
    const handler = new ListEventsQueryHandler(repository);

    const result = await handler.execute(new ListEventsQuery());

    expect(result.map((event) => event.id)).toEqual(['evt-earlier', 'evt-later']);
  });
});
