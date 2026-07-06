import { afterEach, describe, expect, it, vi } from 'vitest';

import { ListAttendeesQuery } from '../../../../src/contexts/attendance/application/ListAttendeesQuery.js';
import { ListAttendeesQueryHandler } from '../../../../src/contexts/attendance/application/ListAttendeesQueryHandler.js';
import { SetAttendanceCommand } from '../../../../src/contexts/attendance/application/SetAttendanceCommand.js';
import { SetAttendanceCommandHandler } from '../../../../src/contexts/attendance/application/SetAttendanceCommandHandler.js';
import { Attendance } from '../../../../src/contexts/attendance/domain/Attendance.js';
import { AttendanceStatus } from '../../../../src/contexts/attendance/domain/AttendanceStatus.js';
import type { EventExistenceChecker } from '../../../../src/contexts/attendance/domain/EventExistenceChecker.js';
import { InMemoryAttendanceRepository } from '../../../../src/contexts/attendance/infrastructure/InMemoryAttendanceRepository.js';
import { EventId } from '../../../../src/shared/domain/events/EventId.js';
import { EventNotFoundError } from '../../../../src/shared/domain/events/errors.js';
import { User } from '../../../../src/shared/domain/identity/User.js';
import { UserId } from '../../../../src/shared/domain/identity/UserId.js';
import { InMemoryUserRepository } from '../../../../src/shared/infrastructure/identity/InMemoryUserRepository.js';

// Fake for the attendance-owned port: proves the handler only depends on
// EventExistenceChecker, never on the events context's EventRepository.
function fakeEventExistenceChecker(knownEventIds: string[]): EventExistenceChecker {
  return {
    exists: async (id) => knownEventIds.includes(id.toString()),
  };
}

function buildHandlers(users: User[] = [User.create({ id: 'u1', name: 'Ada Lovelace' }), User.create({ id: 'u2', name: 'Grace Hopper' })]) {
  const eventExistenceChecker = fakeEventExistenceChecker(['evt-1']);
  const attendanceRepository = new InMemoryAttendanceRepository();
  const userRepository = new InMemoryUserRepository(users);
  const warnSpy = vi.fn((_message: string) => undefined);
  const setHandler = new SetAttendanceCommandHandler(eventExistenceChecker, attendanceRepository, userRepository);
  const listHandler = new ListAttendeesQueryHandler(eventExistenceChecker, attendanceRepository, userRepository, warnSpy);

  return { eventExistenceChecker, setHandler, listHandler, attendanceRepository, userRepository, warnSpy };
}

describe('ListAttendeesQueryHandler', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists only confirmed users', async () => {
    const { setHandler, listHandler } = buildHandlers();
    await setHandler.execute(new SetAttendanceCommand('u1', 'evt-1', 'confirmed'));
    await setHandler.execute(new SetAttendanceCommand('u2', 'evt-1', 'declined'));

    const result = await listHandler.execute(new ListAttendeesQuery('evt-1'));

    expect(result).toEqual([{ userId: 'u1', name: 'Ada Lovelace' }]);
  });

  it('returns an empty list when there are no confirmed users', async () => {
    const { listHandler } = buildHandlers();

    const result = await listHandler.execute(new ListAttendeesQuery('evt-1'));

    expect(result).toEqual([]);
  });

  it('returns confirmed attendees ordered by user id regardless of confirmation order', async () => {
    const users = [
      User.create({ id: 'u1', name: 'Ada Lovelace' }),
      User.create({ id: 'u2', name: 'Alan Turing' }),
      User.create({ id: 'u3', name: 'Grace Hopper' }),
    ];
    const { setHandler, listHandler } = buildHandlers(users);
    await setHandler.execute(new SetAttendanceCommand('u3', 'evt-1', 'confirmed'));
    await setHandler.execute(new SetAttendanceCommand('u1', 'evt-1', 'confirmed'));
    await setHandler.execute(new SetAttendanceCommand('u2', 'evt-1', 'confirmed'));

    const result = await listHandler.execute(new ListAttendeesQuery('evt-1'));

    expect(result.map((attendee) => attendee.userId)).toEqual(['u1', 'u2', 'u3']);
  });

  it('throws EventNotFoundError when the event is unknown', async () => {
    const { listHandler } = buildHandlers();

    const act = () => listHandler.execute(new ListAttendeesQuery('evt-unknown'));

    await expect(act()).rejects.toThrow(EventNotFoundError);
  });

  it('excludes a confirmed attendee whose user record is missing and logs a warning', async () => {
    // Only u1 is seeded as a known user; "ghost" has a confirmed attendance
    // row but no matching user record (e.g. deleted from the identity store
    // after confirming), so it must be excluded rather than shown with an
    // empty name.
    const { attendanceRepository, listHandler, warnSpy } = buildHandlers([User.create({ id: 'u1', name: 'Ada Lovelace' })]);
    await attendanceRepository.upsert(
      Attendance.of(UserId.create('u1'), EventId.create('evt-1'), AttendanceStatus.fromString('confirmed')),
    );
    await attendanceRepository.upsert(
      Attendance.of(UserId.create('ghost'), EventId.create('evt-1'), AttendanceStatus.fromString('confirmed')),
    );

    const result = await listHandler.execute(new ListAttendeesQuery('evt-1'));

    expect(result).toEqual([{ userId: 'u1', name: 'Ada Lovelace' }]);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('ghost'));
  });
});
