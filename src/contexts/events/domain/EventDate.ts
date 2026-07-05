import { InvalidEventDataError } from '../../../shared/domain/events/errors.js';

export class EventDate {
  private constructor(private readonly value: Date) {}

  static create(raw: Date | string): EventDate {
    const date = raw instanceof Date ? raw : new Date(raw);
    if (Number.isNaN(date.getTime())) {
      throw new InvalidEventDataError('Event date must be a valid date');
    }
    return new EventDate(date);
  }

  toISOString(): string {
    return this.value.toISOString();
  }
}
