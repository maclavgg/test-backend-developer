import { describe, expect, it } from 'vitest';

import { EventTitle } from '../../../../src/contexts/events/domain/EventTitle.js';

describe('EventTitle', () => {
  it('creates a title from a non-empty string', () => {
    const title = EventTitle.create('Tech conference');

    expect(title.toString()).toBe('Tech conference');
  });

  it('rejects an empty title', () => {
    const act = () => EventTitle.create('   ');

    expect(act).toThrow('Event title must be between 1 and 200 characters');
  });

  it('rejects a title longer than 200 characters', () => {
    const act = () => EventTitle.create('a'.repeat(201));

    expect(act).toThrow('Event title must be between 1 and 200 characters');
  });
});
