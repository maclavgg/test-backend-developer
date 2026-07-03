import { describe, expect, it } from 'vitest';

import { GetEventDetailQueryHandler } from '../../../../src/contexts/events/application/GetEventDetailQueryHandler.js';
import { GetEventDetailQuery } from '../../../../src/contexts/events/application/GetEventDetailQuery.js';
import { EventNotFoundError } from '../../../../src/contexts/events/domain/errors.js';
import { Event } from '../../../../src/contexts/events/domain/Event.js';
import { InMemoryEventRepository } from '../../../../src/contexts/events/infrastructure/InMemoryEventRepository.js';

describe('GetEventDetailQueryHandler', () => {
  it('returns event detail', async () => {
    const event = Event.create({
      id: 'evt-1',
      title: 'Tech conference',
      description: 'A conference about testing.',
      date: '2026-08-01T10:00:00.000Z',
      location: 'Main hall',
    });
    const repository = new InMemoryEventRepository([event]);
    const handler = new GetEventDetailQueryHandler(repository);

    const result = await handler.execute(new GetEventDetailQuery('evt-1'));

    expect(result).toEqual({
      id: 'evt-1',
      title: 'Tech conference',
      description: 'A conference about testing.',
      date: '2026-08-01T10:00:00.000Z',
      location: 'Main hall',
    });
  });

  it('returns 404 when the event is unknown', async () => {
    const repository = new InMemoryEventRepository([]);
    const handler = new GetEventDetailQueryHandler(repository);

    const act = () => handler.execute(new GetEventDetailQuery('evt-unknown'));

    await expect(act()).rejects.toThrow(EventNotFoundError);
  });
});
