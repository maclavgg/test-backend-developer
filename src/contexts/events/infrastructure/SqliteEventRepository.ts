import type Database from 'better-sqlite3';

import { Event } from '../domain/Event.js';
import type { EventId } from '../../../shared/domain/events/EventId.js';
import type { EventRepository } from '../domain/EventRepository.js';

interface EventRow {
  id: string;
  title: string;
  description: string;
  event_date: string;
  location: string;
}

function toEvent(row: EventRow): Event {
  return Event.create({
    id: row.id,
    title: row.title,
    description: row.description,
    date: row.event_date,
    location: row.location,
  });
}

export class SqliteEventRepository implements EventRepository {
  constructor(private readonly db: Database.Database) {}

  async findAll(): Promise<Event[]> {
    const rows = this.db.prepare<[], EventRow>('SELECT id, title, description, event_date, location FROM events').all();
    return rows.map(toEvent);
  }

  async findById(id: EventId): Promise<Event | null> {
    const row = this.db
      .prepare<[string], EventRow>('SELECT id, title, description, event_date, location FROM events WHERE id = ?')
      .get(id.toString());
    return row ? toEvent(row) : null;
  }

  async exists(id: EventId): Promise<boolean> {
    const row = this.db.prepare<[string], { found: number }>('SELECT 1 AS found FROM events WHERE id = ?').get(id.toString());
    return row !== undefined;
  }
}
