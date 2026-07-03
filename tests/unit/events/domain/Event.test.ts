import { describe, expect, it } from 'vitest';

import { Event } from '../../../../src/contexts/events/domain/Event.js';

describe('Event', () => {
  it('builds an event from valid primitives', () => {
    const event = Event.create({
      id: 'evt-1',
      title: 'Tech conference',
      description: 'A conference about testing.',
      date: '2026-08-01T10:00:00.000Z',
      location: 'Main hall',
    });

    expect(event.toPrimitives()).toEqual({
      id: 'evt-1',
      title: 'Tech conference',
      description: 'A conference about testing.',
      date: '2026-08-01T10:00:00.000Z',
      location: 'Main hall',
    });
  });

  it('rejects invalid data through its value objects', () => {
    const act = () =>
      Event.create({
        id: 'evt-1',
        title: '',
        description: '',
        date: '2026-08-01T10:00:00.000Z',
        location: 'Main hall',
      });

    expect(act).toThrow('Event title must be between 1 and 200 characters');
  });

  it('exposes its id as an EventId', () => {
    const event = Event.create({
      id: 'evt-1',
      title: 'Tech conference',
      description: '',
      date: '2026-08-01T10:00:00.000Z',
      location: 'Main hall',
    });

    expect(event.getId().toString()).toBe('evt-1');
  });
});
