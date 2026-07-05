import type { EventId } from '../../../shared/domain/events/EventId.js';
import type { UserId } from '../../../shared/domain/identity/UserId.js';
import type { AttendanceStatus } from './AttendanceStatus.js';

// Entity: identity is the (UserId, EventId) pair, not object reference.
// Changing one's mind means replacing the AttendanceStatus, not mutating it.
export class Attendance {
  private constructor(
    private readonly userId: UserId,
    private readonly eventId: EventId,
    private readonly status: AttendanceStatus,
  ) {}

  static of(userId: UserId, eventId: EventId, status: AttendanceStatus): Attendance {
    return new Attendance(userId, eventId, status);
  }

  getUserId(): UserId {
    return this.userId;
  }

  getEventId(): EventId {
    return this.eventId;
  }

  getStatus(): AttendanceStatus {
    return this.status;
  }
}
