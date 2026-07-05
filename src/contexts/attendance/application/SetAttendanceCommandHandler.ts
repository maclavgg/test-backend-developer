import type { CommandHandler } from '../../../shared/domain/bus/types.js';
import { UnknownUserError } from '../../../shared/domain/identity/errors.js';
import type { UserRepository } from '../../../shared/domain/identity/UserRepository.js';
import { EventId } from '../../../shared/domain/events/EventId.js';
import { EventNotFoundError } from '../../../shared/domain/events/errors.js';
import type { EventExistenceChecker } from '../domain/EventExistenceChecker.js';
import { Attendance } from '../domain/Attendance.js';
import { AttendanceStatus } from '../domain/AttendanceStatus.js';
import type { AttendanceRepository } from '../domain/AttendanceRepository.js';
import { UserId } from '../../../shared/domain/identity/UserId.js';
import type { SetAttendanceCommand } from './SetAttendanceCommand.js';

export interface SetAttendanceResult {
  created: boolean;
  status: string;
}

export class SetAttendanceCommandHandler implements CommandHandler<SetAttendanceCommand, SetAttendanceResult> {
  constructor(
    private readonly eventExistenceChecker: EventExistenceChecker,
    private readonly attendanceRepository: AttendanceRepository,
    private readonly userRepository: UserRepository,
  ) {}

  // Validation order (design §3.3): event -> status -> user. Identity was
  // already checked by the HTTP pre-handler, but the use case revalidates it
  // to stay usable/testable on its own, outside of HTTP.
  async execute(command: SetAttendanceCommand): Promise<SetAttendanceResult> {
    const eventId = EventId.create(command.eventId);
    const eventExists = await this.eventExistenceChecker.exists(eventId);
    if (!eventExists) {
      throw new EventNotFoundError(command.eventId);
    }

    const status = AttendanceStatus.fromString(command.status);

    const userId = UserId.create(command.userId);
    const userExists = await this.userRepository.exists(userId);
    if (!userExists) {
      throw new UnknownUserError(command.userId);
    }

    const attendance = Attendance.of(userId, eventId, status);
    const result = await this.attendanceRepository.upsert(attendance);

    return { created: result.created, status: result.attendance.getStatus().toString() };
  }
}
