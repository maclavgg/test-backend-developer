import type { EventId } from '../../../shared/domain/events/EventId.js';

// Port owned by the attendance context (hexagonal boundary): attendance must
// never import the events context's EventRepository directly. The
// composition root supplies a tiny adapter delegating to the real events
// repository, since it is the only place allowed to know both contexts.
export interface EventExistenceChecker {
  exists(id: EventId): Promise<boolean>;
}
