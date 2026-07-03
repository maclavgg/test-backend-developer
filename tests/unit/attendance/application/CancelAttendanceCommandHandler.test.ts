import { describe, expect, it } from 'vitest';

import { CancelAttendanceCommand } from '../../../../src/contexts/attendance/application/CancelAttendanceCommand.js';
import { CancelAttendanceCommandHandler } from '../../../../src/contexts/attendance/application/CancelAttendanceCommandHandler.js';
import { SetAttendanceCommand } from '../../../../src/contexts/attendance/application/SetAttendanceCommand.js';
import { SetAttendanceCommandHandler } from '../../../../src/contexts/attendance/application/SetAttendanceCommandHandler.js';
import { InMemoryAttendanceRepository } from '../../../../src/contexts/attendance/infrastructure/InMemoryAttendanceRepository.js';
import { UserId } from '../../../../src/contexts/attendance/domain/UserId.js';
import { EventId } from '../../../../src/contexts/events/domain/EventId.js';
import { Event } from '../../../../src/contexts/events/domain/Event.js';
import { EventNotFoundError } from '../../../../src/contexts/events/domain/errors.js';
import { InMemoryEventRepository } from '../../../../src/contexts/events/infrastructure/InMemoryEventRepository.js';
import { User } from '../../../../src/shared/identity/domain/User.js';
import { InMemoryUserRepository } from '../../../../src/shared/identity/infrastructure/InMemoryUserRepository.js';

function buildHandlers() {
  const event = Event.create({
    id: 'evt-1',
    title: 'Tech conference',
    description: '',
    date: '2026-08-01T10:00:00.000Z',
    location: 'Main hall',
  });
  const eventRepository = new InMemoryEventRepository([event]);
  const attendanceRepository = new InMemoryAttendanceRepository();
  const userRepository = new InMemoryUserRepository([User.create({ id: 'u1', name: 'Ada Lovelace' })]);
  const setHandler = new SetAttendanceCommandHandler(eventRepository, attendanceRepository, userRepository);
  const cancelHandler = new CancelAttendanceCommandHandler(eventRepository, attendanceRepository);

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
});
