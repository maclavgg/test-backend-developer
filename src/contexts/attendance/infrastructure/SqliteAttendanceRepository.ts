import type Database from 'better-sqlite3';

import { EventId } from '../../../shared/domain/events/EventId.js';
import { UserId } from '../../../shared/domain/identity/UserId.js';
import { Attendance } from '../domain/Attendance.js';
import { AttendanceStatus } from '../domain/AttendanceStatus.js';
import type { AttendanceRepository, UpsertResult } from '../domain/AttendanceRepository.js';

interface AttendanceRow {
  user_id: string;
  event_id: string;
  status: string;
}

function toAttendance(row: AttendanceRow): Attendance {
  return Attendance.of(UserId.create(row.user_id), EventId.create(row.event_id), AttendanceStatus.fromString(row.status));
}

export class SqliteAttendanceRepository implements AttendanceRepository {
  constructor(private readonly db: Database.Database) {}

  // A SELECT on the PK inside the same transaction as the upsert
  // distinguishes INSERT (created=true, HTTP 201) from UPDATE (created=false,
  // HTTP 200) without a second round-trip or race condition (better-sqlite3
  // serializes writes).
  async upsert(attendance: Attendance): Promise<UpsertResult> {
    const userId = attendance.getUserId().toString();
    const eventId = attendance.getEventId().toString();
    const status = attendance.getStatus().toString();

    const runUpsert = this.db.transaction((userIdValue: string, eventIdValue: string, statusValue: string) => {
      const existing = this.db
        .prepare<[string, string], { found: number }>('SELECT 1 AS found FROM attendances WHERE user_id = ? AND event_id = ?')
        .get(userIdValue, eventIdValue);

      this.db
        .prepare(
          `INSERT INTO attendances (user_id, event_id, status)
           VALUES (@userId, @eventId, @status)
           ON CONFLICT(user_id, event_id) DO UPDATE SET status = excluded.status`,
        )
        .run({ userId: userIdValue, eventId: eventIdValue, status: statusValue });

      return existing === undefined;
    });

    const created = runUpsert(userId, eventId, status);

    return { attendance, created };
  }

  async remove(userId: UserId, eventId: EventId): Promise<void> {
    this.db.prepare('DELETE FROM attendances WHERE user_id = ? AND event_id = ?').run(userId.toString(), eventId.toString());
  }

  // Ordered by user_id so the attendee listing is deterministic across runs
  // and matches the in-memory adapter's sort (InMemoryAttendanceRepository).
  async findConfirmedByEvent(eventId: EventId): Promise<Attendance[]> {
    const rows = this.db
      .prepare<[string, string], AttendanceRow>(
        'SELECT user_id, event_id, status FROM attendances WHERE event_id = ? AND status = ? ORDER BY user_id',
      )
      .all(eventId.toString(), 'confirmed');
    return rows.map(toAttendance);
  }

  async find(userId: UserId, eventId: EventId): Promise<Attendance | null> {
    const row = this.db
      .prepare<[string, string], AttendanceRow>('SELECT user_id, event_id, status FROM attendances WHERE user_id = ? AND event_id = ?')
      .get(userId.toString(), eventId.toString());
    return row ? toAttendance(row) : null;
  }
}
