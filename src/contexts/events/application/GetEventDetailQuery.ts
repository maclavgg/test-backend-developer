import type { Query } from '../../../shared/cqrs/types.js';

export class GetEventDetailQuery implements Query {
  constructor(public readonly eventId: string) {}
}
