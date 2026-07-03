import { describe, expect, it } from 'vitest';

import { ListAttendeesQuery } from '../../../../src/contexts/attendance/application/ListAttendeesQuery.js';
import { ListAttendeesQueryHandler } from '../../../../src/contexts/attendance/application/ListAttendeesQueryHandler.js';
import { SetAttendanceCommand } from '../../../../src/contexts/attendance/application/SetAttendanceCommand.js';
import { SetAttendanceCommandHandler } from '../../../../src/contexts/attendance/application/SetAttendanceCommandHandler.js';
import { InMemoryAttendanceRepository } from '../../../../src/contexts/attendance/infrastructure/InMemoryAttendanceRepository.js';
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
  const userRepository = new InMemoryUserRepository([
    User.create({ id: 'u1', name: 'Ada Lovelace' }),
    User.create({ id: 'u2', name: 'Grace Hopper' }),
  ]);
  const setHandler = new SetAttendanceCommandHandler(eventRepository, attendanceRepository, userRepository);
  const listHandler = new ListAttendeesQueryHandler(eventRepository, attendanceRepository, userRepository);

  return { setHandler, listHandler };
}

describe('ListAttendeesQueryHandler', () => {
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

  it('throws EventNotFoundError when the event is unknown', async () => {
    const { listHandler } = buildHandlers();

    const act = () => listHandler.execute(new ListAttendeesQuery('evt-unknown'));

    await expect(act()).rejects.toThrow(EventNotFoundError);
  });
});
