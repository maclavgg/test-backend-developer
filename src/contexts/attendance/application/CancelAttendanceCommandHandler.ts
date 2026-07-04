import type { CommandHandler } from '../../../shared/domain/bus/types.js';
import { EventId } from '../../events/domain/EventId.js';
import type { EventRepository } from '../../events/domain/EventRepository.js';
import { EventNotFoundError } from '../../events/domain/errors.js';
import type { AttendanceRepository } from '../domain/AttendanceRepository.js';
import { UserId } from '../../../shared/domain/identity/UserId.js';
import type { CancelAttendanceCommand } from './CancelAttendanceCommand.js';

export class CancelAttendanceCommandHandler implements CommandHandler<CancelAttendanceCommand, void> {
  constructor(
    private readonly eventRepository: EventRepository,
    private readonly attendanceRepository: AttendanceRepository,
  ) {}

  async execute(command: CancelAttendanceCommand): Promise<void> {
    const eventId = EventId.create(command.eventId);
    const eventExists = await this.eventRepository.exists(eventId);
    if (!eventExists) {
      throw new EventNotFoundError(command.eventId);
    }

    const userId = UserId.create(command.userId);
    await this.attendanceRepository.remove(userId, eventId);
  }
}
