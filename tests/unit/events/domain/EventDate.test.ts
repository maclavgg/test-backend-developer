import { describe, expect, it } from 'vitest';

import { EventDate } from '../../../../src/contexts/events/domain/EventDate.js';

describe('EventDate', () => {
  it('creates a date from a valid ISO string', () => {
    const eventDate = EventDate.create('2026-08-01T10:00:00.000Z');

    expect(eventDate.toISOString()).toBe('2026-08-01T10:00:00.000Z');
  });

  it('creates a date from a Date instance', () => {
    const eventDate = EventDate.create(new Date('2020-01-01T00:00:00.000Z'));

    expect(eventDate.toISOString()).toBe('2020-01-01T00:00:00.000Z');
  });

  it('does not require the date to be in the future', () => {
    const eventDate = EventDate.create('1999-01-01T00:00:00.000Z');

    expect(eventDate.toISOString()).toBe('1999-01-01T00:00:00.000Z');
  });

  it('rejects an unparseable date', () => {
    const act = () => EventDate.create('not-a-date');

    expect(act).toThrow('Event date must be a valid date');
  });
});
