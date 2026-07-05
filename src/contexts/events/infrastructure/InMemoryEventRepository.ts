import type { Event } from '../domain/Event.js';
import type { EventId } from '../../../shared/domain/events/EventId.js';
import type { EventRepository } from '../domain/EventRepository.js';

export class InMemoryEventRepository implements EventRepository {
  private readonly events = new Map<string, Event>();

  constructor(seed: Event[] = []) {
    for (const event of seed) {
      this.events.set(event.getId().toString(), event);
    }
  }

  async findAll(): Promise<Event[]> {
    return Array.from(this.events.values());
  }

  async findById(id: EventId): Promise<Event | null> {
    return this.events.get(id.toString()) ?? null;
  }

  async exists(id: EventId): Promise<boolean> {
    return this.events.has(id.toString());
  }
}
