import { InvalidEventDataError } from '../../../shared/domain/events/errors.js';

export class Location {
  private constructor(private readonly value: string) {}

  static create(raw: string): Location {
    const trimmed = raw.trim();
    if (trimmed.length === 0 || trimmed.length > 200) {
      throw new InvalidEventDataError('Location must be between 1 and 200 characters');
    }
    return new Location(trimmed);
  }

  toString(): string {
    return this.value;
  }
}
