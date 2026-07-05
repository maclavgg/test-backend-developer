import type { QueryHandler } from '../../../shared/domain/bus/types.js';
import { EventId } from '../../../shared/domain/events/EventId.js';
import type { EventRepository } from '../domain/EventRepository.js';
import type { EventPrimitives } from '../domain/Event.js';
import { EventNotFoundError } from '../../../shared/domain/events/errors.js';
import type { GetEventDetailQuery } from './GetEventDetailQuery.js';

export type EventDetailDTO = EventPrimitives;

export class GetEventDetailQueryHandler implements QueryHandler<GetEventDetailQuery, EventDetailDTO> {
  constructor(private readonly eventRepository: EventRepository) {}

  async execute(query: GetEventDetailQuery): Promise<EventDetailDTO> {
    const eventId = EventId.create(query.eventId);
    const event = await this.eventRepository.findById(eventId);

    if (!event) {
      throw new EventNotFoundError(query.eventId);
    }

    return event.toPrimitives();
  }
}
