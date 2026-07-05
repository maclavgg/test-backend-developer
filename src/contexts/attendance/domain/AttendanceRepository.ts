import type { EventId } from '../../../shared/domain/events/EventId.js';
import type { UserId } from '../../../shared/domain/identity/UserId.js';
import type { Attendance } from './Attendance.js';

export interface UpsertResult {
  attendance: Attendance;
  // true => new row (HTTP 201); false => existing row was replaced (HTTP 200)
  created: boolean;
}

export interface AttendanceRepository {
  upsert(attendance: Attendance): Promise<UpsertResult>;
  // Idempotent: removing a non-existent attendance must not throw.
  remove(userId: UserId, eventId: EventId): Promise<void>;
  findConfirmedByEvent(eventId: EventId): Promise<Attendance[]>;
  find(userId: UserId, eventId: EventId): Promise<Attendance | null>;
}
