import type { Event } from './Event.js';
import type { EventId } from '../../../shared/domain/events/EventId.js';

export interface EventRepository {
  findAll(): Promise<Event[]>;
  findById(id: EventId): Promise<Event | null>;
  exists(id: EventId): Promise<boolean>;
}
