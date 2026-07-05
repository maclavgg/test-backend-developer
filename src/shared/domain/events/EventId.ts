import { InvalidEventDataError } from './errors.js';

export class EventId {
  private constructor(private readonly value: string) {}

  static create(raw: string): EventId {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      throw new InvalidEventDataError('Event id must not be empty');
    }
    return new EventId(trimmed);
  }

  toString(): string {
    return this.value;
  }

  equals(other: EventId): boolean {
    return this.value === other.value;
  }
}
