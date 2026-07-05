import type { CommandHandler } from '../../../shared/domain/bus/types.js';
import { EventId } from '../../../shared/domain/events/EventId.js';
import { EventNotFoundError } from '../../../shared/domain/events/errors.js';
import type { EventExistenceChecker } from '../domain/EventExistenceChecker.js';
import type { AttendanceRepository } from '../domain/AttendanceRepository.js';
import { UserId } from '../../../shared/domain/identity/UserId.js';
import type { CancelAttendanceCommand } from './CancelAttendanceCommand.js';

export class CancelAttendanceCommandHandler implements CommandHandler<CancelAttendanceCommand, void> {
  constructor(
    private readonly eventExistenceChecker: EventExistenceChecker,
    private readonly attendanceRepository: AttendanceRepository,
  ) {}

  async execute(command: CancelAttendanceCommand): Promise<void> {
    const eventId = EventId.create(command.eventId);
    const eventExists = await this.eventExistenceChecker.exists(eventId);
    if (!eventExists) {
      throw new EventNotFoundError(command.eventId);
    }

    const userId = UserId.create(command.userId);
    await this.attendanceRepository.remove(userId, eventId);
  }
}
