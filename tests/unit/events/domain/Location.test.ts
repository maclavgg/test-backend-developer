import { describe, expect, it } from 'vitest';

import { Location } from '../../../../src/contexts/events/domain/Location.js';

describe('Location', () => {
  it('creates a location from a non-empty string', () => {
    const location = Location.create('Main hall');

    expect(location.toString()).toBe('Main hall');
  });

  it('rejects an empty location', () => {
    const act = () => Location.create('   ');

    expect(act).toThrow('Location must be between 1 and 200 characters');
  });

  it('rejects a location longer than 200 characters', () => {
    const act = () => Location.create('a'.repeat(201));

    expect(act).toThrow('Location must be between 1 and 200 characters');
  });
});
