import { describe, expect, it } from 'vitest';

import { EventDescription } from '../../../../src/contexts/events/domain/EventDescription.js';

describe('EventDescription', () => {
  it('allows an empty description', () => {
    const description = EventDescription.create('');

    expect(description.toString()).toBe('');
  });

  it('creates a description within the length limit', () => {
    const description = EventDescription.create('A conference about testing.');

    expect(description.toString()).toBe('A conference about testing.');
  });

  it('rejects a description longer than 2000 characters', () => {
    const act = () => EventDescription.create('a'.repeat(2001));

    expect(act).toThrow('Event description must not exceed 2000 characters');
  });
});
