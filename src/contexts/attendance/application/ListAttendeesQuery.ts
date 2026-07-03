import type { Query } from '../../../shared/cqrs/types.js';

export class ListAttendeesQuery implements Query {
  constructor(public readonly eventId: string) {}
}
