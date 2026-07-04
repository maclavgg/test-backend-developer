import type { QueryHandler } from '../../../shared/domain/bus/types.js';
import type { EventRepository } from '../domain/EventRepository.js';
import type { ListEventsQuery } from './ListEventsQuery.js';

export interface EventSummaryDTO {
  id: string;
  title: string;
  date: string;
  location: string;
}

export class ListEventsQueryHandler implements QueryHandler<ListEventsQuery, EventSummaryDTO[]> {
  constructor(private readonly eventRepository: EventRepository) {}

  async execute(_query: ListEventsQuery): Promise<EventSummaryDTO[]> {
    const events = await this.eventRepository.findAll();

    return events.map((event) => {
      const primitives = event.toPrimitives();
      return {
        id: primitives.id,
        title: primitives.title,
        date: primitives.date,
        location: primitives.location,
      };
    });
  }
}
