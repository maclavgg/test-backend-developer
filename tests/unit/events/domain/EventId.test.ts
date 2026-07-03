import { describe, expect, it } from 'vitest';

import { EventId } from '../../../../src/contexts/events/domain/EventId.js';

describe('EventId', () => {
  it('creates an id from a non-empty string', () => {
    const eventId = EventId.create('evt-1');

    expect(eventId.toString()).toBe('evt-1');
  });

  it('trims surrounding whitespace', () => {
    const eventId = EventId.create('  evt-1  ');

    expect(eventId.toString()).toBe('evt-1');
  });

  it('rejects an empty id', () => {
    const act = () => EventId.create('   ');

    expect(act).toThrow('Event id must not be empty');
  });

  it('considers two ids with the same value equal', () => {
    const a = EventId.create('evt-1');
    const b = EventId.create('evt-1');

    expect(a.equals(b)).toBe(true);
  });
});
