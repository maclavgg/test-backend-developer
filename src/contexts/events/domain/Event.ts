import { EventDate } from './EventDate.js';
import { EventDescription } from './EventDescription.js';
import { EventId } from '../../../shared/domain/events/EventId.js';
import { EventTitle } from './EventTitle.js';
import { Location } from './Location.js';

export interface EventPrimitives {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
}

export interface EventProps {
  id: string;
  title: string;
  description: string;
  date: Date | string;
  location: string;
}

// Aggregate root: constructed only through create(), which delegates to each
// value object's fail-fast factory, so an Event instance is always valid.
export class Event {
  private constructor(
    private readonly id: EventId,
    private readonly title: EventTitle,
    private readonly description: EventDescription,
    private readonly date: EventDate,
    private readonly location: Location,
  ) {}

  static create(props: EventProps): Event {
    return new Event(
      EventId.create(props.id),
      EventTitle.create(props.title),
      EventDescription.create(props.description),
      EventDate.create(props.date),
      Location.create(props.location),
    );
  }

  getId(): EventId {
    return this.id;
  }

  toPrimitives(): EventPrimitives {
    return {
      id: this.id.toString(),
      title: this.title.toString(),
      description: this.description.toString(),
      date: this.date.toISOString(),
      location: this.location.toString(),
    };
  }
}
