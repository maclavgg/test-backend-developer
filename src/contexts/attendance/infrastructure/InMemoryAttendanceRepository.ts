import type { EventId } from '../../../shared/domain/events/EventId.js';
import type { Attendance } from '../domain/Attendance.js';
import type { AttendanceRepository, UpsertResult } from '../domain/AttendanceRepository.js';
import type { UserId } from '../../../shared/domain/identity/UserId.js';

function key(userId: UserId, eventId: EventId): string {
  return `${userId.toString()}::${eventId.toString()}`;
}

export class InMemoryAttendanceRepository implements AttendanceRepository {
  private readonly attendances = new Map<string, Attendance>();

  async upsert(attendance: Attendance): Promise<UpsertResult> {
    const attendanceKey = key(attendance.getUserId(), attendance.getEventId());
    const created = !this.attendances.has(attendanceKey);
    this.attendances.set(attendanceKey, attendance);
    return { attendance, created };
  }

  async remove(userId: UserId, eventId: EventId): Promise<void> {
    this.attendances.delete(key(userId, eventId));
  }

  // Ordered by user id so the attendee listing is deterministic across runs
  // and matches the sqlite adapter's sort (SqliteAttendanceRepository).
  async findConfirmedByEvent(eventId: EventId): Promise<Attendance[]> {
    return Array.from(this.attendances.values())
      .filter((attendance) => attendance.getEventId().equals(eventId) && attendance.getStatus().isConfirmed())
      .sort((a, b) => {
        const left = a.getUserId().toString();
        const right = b.getUserId().toString();
        return left < right ? -1 : left > right ? 1 : 0;
      });
  }

  async find(userId: UserId, eventId: EventId): Promise<Attendance | null> {
    return this.attendances.get(key(userId, eventId)) ?? null;
  }
}
