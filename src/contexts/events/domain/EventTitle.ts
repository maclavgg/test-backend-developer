import { InvalidEventDataError } from '../../../shared/domain/events/errors.js';

export class EventTitle {
  private constructor(private readonly value: string) {}

  static create(raw: string): EventTitle {
    const trimmed = raw.trim();
    if (trimmed.length === 0 || trimmed.length > 200) {
      throw new InvalidEventDataError('Event title must be between 1 and 200 characters');
    }
    return new EventTitle(trimmed);
  }

  toString(): string {
    return this.value;
  }
}
