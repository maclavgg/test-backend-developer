import { describe, expect, it } from 'vitest';

import { SetAttendanceCommand } from '../../../../src/contexts/attendance/application/SetAttendanceCommand.js';
import { SetAttendanceCommandHandler } from '../../../../src/contexts/attendance/application/SetAttendanceCommandHandler.js';
import { InvalidAttendanceStatusError } from '../../../../src/contexts/attendance/domain/errors.js';
import { InMemoryAttendanceRepository } from '../../../../src/contexts/attendance/infrastructure/InMemoryAttendanceRepository.js';
import { Event } from '../../../../src/contexts/events/domain/Event.js';
import { EventNotFoundError } from '../../../../src/contexts/events/domain/errors.js';
import { InMemoryEventRepository } from '../../../../src/contexts/events/infrastructure/InMemoryEventRepository.js';
import { UnknownUserError } from '../../../../src/shared/domain/identity/errors.js';
import { User } from '../../../../src/shared/domain/identity/User.js';
import { InMemoryUserRepository } from '../../../../src/shared/infrastructure/identity/InMemoryUserRepository.js';

function buildHandler() {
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
  const handler = new SetAttendanceCommandHandler(eventRepository, attendanceRepository, userRepository);

  return { handler, attendanceRepository };
}

describe('SetAttendanceCommandHandler', () => {
  it('creates a new attendance on the first confirmation', async () => {
    const { handler } = buildHandler();

    const result = await handler.execute(new SetAttendanceCommand('u1', 'evt-1', 'confirmed'));

    expect(result).toEqual({ created: true, status: 'confirmed' });
  });

  it('is idempotent when the same PUT is repeated', async () => {
    const { handler } = buildHandler();
    await handler.execute(new SetAttendanceCommand('u1', 'evt-1', 'confirmed'));

    const result = await handler.execute(new SetAttendanceCommand('u1', 'evt-1', 'confirmed'));

    expect(result).toEqual({ created: false, status: 'confirmed' });
  });

  it('updates the state when switching from confirmed to declined', async () => {
    const { handler } = buildHandler();
    await handler.execute(new SetAttendanceCommand('u1', 'evt-1', 'confirmed'));

    const result = await handler.execute(new SetAttendanceCommand('u1', 'evt-1', 'declined'));

    expect(result).toEqual({ created: false, status: 'declined' });
  });

  it('throws EventNotFoundError when the event is unknown', async () => {
    const { handler } = buildHandler();

    const act = () => handler.execute(new SetAttendanceCommand('u1', 'evt-unknown', 'confirmed'));

    await expect(act()).rejects.toThrow(EventNotFoundError);
  });

  it('throws InvalidAttendanceStatusError for an invalid status', async () => {
    const { handler } = buildHandler();

    const act = () => handler.execute(new SetAttendanceCommand('u1', 'evt-1', 'maybe'));

    await expect(act()).rejects.toThrow(InvalidAttendanceStatusError);
  });

  it('throws UnknownUserError when the identity is not a seeded user', async () => {
    const { handler } = buildHandler();

    const act = () => handler.execute(new SetAttendanceCommand('ghost', 'evt-1', 'confirmed'));

    await expect(act()).rejects.toThrow(UnknownUserError);
  });
});
