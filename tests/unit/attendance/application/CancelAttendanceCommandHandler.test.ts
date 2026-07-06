import { describe, expect, it } from 'vitest';

import { CancelAttendanceCommand } from '../../../../src/contexts/attendance/application/CancelAttendanceCommand.js';
import { CancelAttendanceCommandHandler } from '../../../../src/contexts/attendance/application/CancelAttendanceCommandHandler.js';
import { SetAttendanceCommand } from '../../../../src/contexts/attendance/application/SetAttendanceCommand.js';
import { SetAttendanceCommandHandler } from '../../../../src/contexts/attendance/application/SetAttendanceCommandHandler.js';
import type { EventExistenceChecker } from '../../../../src/contexts/attendance/domain/EventExistenceChecker.js';
import { InMemoryAttendanceRepository } from '../../../../src/contexts/attendance/infrastructure/InMemoryAttendanceRepository.js';
import { EventId } from '../../../../src/shared/domain/events/EventId.js';
import { EventNotFoundError } from '../../../../src/shared/domain/events/errors.js';
import { UnknownUserError } from '../../../../src/shared/domain/identity/errors.js';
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

function buildHandlers() {
  const eventExistenceChecker = fakeEventExistenceChecker(['evt-1']);
  const attendanceRepository = new InMemoryAttendanceRepository();
  const userRepository = new InMemoryUserRepository([User.create({ id: 'u1', name: 'Ada Lovelace' })]);
  const setHandler = new SetAttendanceCommandHandler(eventExistenceChecker, attendanceRepository, userRepository);
  const cancelHandler = new CancelAttendanceCommandHandler(eventExistenceChecker, attendanceRepository, userRepository);

  return { setHandler, cancelHandler, attendanceRepository };
}

describe('CancelAttendanceCommandHandler', () => {
  it('removes an existing attendance', async () => {
    const { setHandler, cancelHandler, attendanceRepository } = buildHandlers();
    await setHandler.execute(new SetAttendanceCommand('u1', 'evt-1', 'confirmed'));

    await cancelHandler.execute(new CancelAttendanceCommand('u1', 'evt-1'));

    const remaining = await attendanceRepository.find(UserId.create('u1'), EventId.create('evt-1'));
    expect(remaining).toBeNull();
  });

  it('is idempotent when deleting a non-existent attendance', async () => {
    const { cancelHandler } = buildHandlers();

    const act = () => cancelHandler.execute(new CancelAttendanceCommand('u1', 'evt-1'));

    await expect(act()).resolves.toBeUndefined();
  });

  it('throws EventNotFoundError when the event is unknown', async () => {
    const { cancelHandler } = buildHandlers();

    const act = () => cancelHandler.execute(new CancelAttendanceCommand('u1', 'evt-unknown'));

    await expect(act()).rejects.toThrow(EventNotFoundError);
  });

  it('throws UnknownUserError when the user is unknown', async () => {
    const { cancelHandler } = buildHandlers();

    const act = () => cancelHandler.execute(new CancelAttendanceCommand('ghost', 'evt-1'));

    await expect(act()).rejects.toThrow(UnknownUserError);
  });
});
