import { DomainError } from '../../../shared/domain/DomainError.js';

export class EventNotFoundError extends DomainError {
  readonly code = 'EVENT_NOT_FOUND';

  constructor(eventId: string) {
    super(`Event ${eventId} was not found`);
  }
}

// Defensive: seeded events are always valid, this guards against malformed
// data reaching the domain from an adapter (see design §1.3).
export class InvalidEventDataError extends DomainError {
  readonly code = 'INVALID_EVENT_DATA';
}
