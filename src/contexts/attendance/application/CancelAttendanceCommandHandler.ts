import type { CommandHandler } from '../../../shared/domain/bus/types.js';
import { EventId } from '../../../shared/domain/events/EventId.js';
import { EventNotFoundError } from '../../../shared/domain/events/errors.js';
import type { EventExistenceChecker } from '../domain/EventExistenceChecker.js';
import type { AttendanceRepository } from '../domain/AttendanceRepository.js';
import { UnknownUserError } from '../../../shared/domain/identity/errors.js';
import type { UserRepository } from '../../../shared/domain/identity/UserRepository.js';
import { UserId } from '../../../shared/domain/identity/UserId.js';
import type { CancelAttendanceCommand } from './CancelAttendanceCommand.js';

export class CancelAttendanceCommandHandler implements CommandHandler<CancelAttendanceCommand, void> {
  constructor(
    private readonly eventExistenceChecker: EventExistenceChecker,
    private readonly attendanceRepository: AttendanceRepository,
    private readonly userRepository: UserRepository,
  ) {}

  // Validation order matches SetAttendanceCommandHandler: event -> user.
  // Identity was already checked by the HTTP pre-handler, but the use case
  // revalidates it to stay usable/testable on its own, outside of HTTP.
  async execute(command: CancelAttendanceCommand): Promise<void> {
    const eventId = EventId.create(command.eventId);
    const eventExists = await this.eventExistenceChecker.exists(eventId);
    if (!eventExists) {
      throw new EventNotFoundError(command.eventId);
    }

    const userId = UserId.create(command.userId);
    const userExists = await this.userRepository.exists(userId);
    if (!userExists) {
      throw new UnknownUserError(command.userId);
    }

    await this.attendanceRepository.remove(userId, eventId);
  }
}
