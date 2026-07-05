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

  async findConfirmedByEvent(eventId: EventId): Promise<Attendance[]> {
    return Array.from(this.attendances.values()).filter(
      (attendance) => attendance.getEventId().equals(eventId) && attendance.getStatus().isConfirmed(),
    );
  }

  async find(userId: UserId, eventId: EventId): Promise<Attendance | null> {
    return this.attendances.get(key(userId, eventId)) ?? null;
  }
}
