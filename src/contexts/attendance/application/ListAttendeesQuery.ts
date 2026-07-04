import type { Query } from '../../../shared/domain/bus/types.js';

export class ListAttendeesQuery implements Query {
  constructor(public readonly eventId: string) {}
}
