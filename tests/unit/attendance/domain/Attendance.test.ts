import { describe, expect, it } from 'vitest';

import { Attendance } from '../../../../src/contexts/attendance/domain/Attendance.js';
import { AttendanceStatus } from '../../../../src/contexts/attendance/domain/AttendanceStatus.js';
import { UserId } from '../../../../src/contexts/attendance/domain/UserId.js';
import { EventId } from '../../../../src/contexts/events/domain/EventId.js';

describe('Attendance', () => {
  it('builds an attendance identified by the (userId, eventId) pair', () => {
    const userId = UserId.create('u1');
    const eventId = EventId.create('evt-1');
    const status = AttendanceStatus.fromString('confirmed');

    const attendance = Attendance.of(userId, eventId, status);

    expect(attendance.getUserId().equals(userId)).toBe(true);
    expect(attendance.getEventId().equals(eventId)).toBe(true);
    expect(attendance.getStatus().isConfirmed()).toBe(true);
  });

  it('replaces its status when the user changes their mind', () => {
    const userId = UserId.create('u1');
    const eventId = EventId.create('evt-1');
    const confirmed = Attendance.of(userId, eventId, AttendanceStatus.fromString('confirmed'));

    const declined = Attendance.of(userId, eventId, AttendanceStatus.fromString('declined'));

    expect(confirmed.getStatus().isConfirmed()).toBe(true);
    expect(declined.getStatus().isDeclined()).toBe(true);
  });
});
