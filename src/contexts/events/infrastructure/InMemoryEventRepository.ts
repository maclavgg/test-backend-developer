import type { Event } from '../domain/Event.js';
import type { EventId } from '../../../shared/domain/events/EventId.js';
import type { EventRepository } from '../domain/EventRepository.js';

// Ordered the same way as SqliteEventRepository.findAll() (event_date then
// id) so both adapters return listings in the same deterministic order.
function compareByDateThenId(a: Event, b: Event): number {
  const left = a.toPrimitives();
  const right = b.toPrimitives();
  if (left.date !== right.date) {
    return left.date < right.date ? -1 : 1;
  }
  return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
}

export class InMemoryEventRepository implements EventRepository {
  private readonly events = new Map<string, Event>();

  constructor(seed: Event[] = []) {
    for (const event of seed) {
      this.events.set(event.getId().toString(), event);
    }
  }

  async findAll(): Promise<Event[]> {
    return Array.from(this.events.values()).sort(compareByDateThenId);
  }

  async findById(id: EventId): Promise<Event | null> {
    return this.events.get(id.toString()) ?? null;
  }

  async exists(id: EventId): Promise<boolean> {
    return this.events.has(id.toString());
  }
}
