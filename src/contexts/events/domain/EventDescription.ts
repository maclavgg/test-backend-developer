import { InvalidEventDataError } from '../../../shared/domain/events/errors.js';

// Deliberately laxer than EventTitle/Location: free text, allowed to be empty.
export class EventDescription {
  private constructor(private readonly value: string) {}

  static create(raw: string): EventDescription {
    if (raw.length > 2000) {
      throw new InvalidEventDataError('Event description must not exceed 2000 characters');
    }
    return new EventDescription(raw);
  }

  toString(): string {
    return this.value;
  }
}
