import type { Query } from '../../../shared/domain/bus/types.js';

export class GetEventDetailQuery implements Query {
  constructor(public readonly eventId: string) {}
}
