import type { QueryHandler } from '../../../shared/domain/bus/types.js';
import type { UserRepository } from '../../../shared/domain/identity/UserRepository.js';
import { EventId } from '../../../shared/domain/events/EventId.js';
import { EventNotFoundError } from '../../../shared/domain/events/errors.js';
import type { EventExistenceChecker } from '../domain/EventExistenceChecker.js';
import type { AttendanceRepository } from '../domain/AttendanceRepository.js';
import type { ListAttendeesQuery } from './ListAttendeesQuery.js';

export interface AttendeeDTO {
  userId: string;
  name: string;
}

// Default no-op keeps the application layer free of a hard dependency on
// console (or any concrete logger): the composition root wires a real
// logger in; callers that don't care (most unit tests) can omit it.
const noopWarn = (_message: string): void => undefined;

export class ListAttendeesQueryHandler implements QueryHandler<ListAttendeesQuery, AttendeeDTO[]> {
  constructor(
    private readonly eventExistenceChecker: EventExistenceChecker,
    private readonly attendanceRepository: AttendanceRepository,
    private readonly userRepository: UserRepository,
    private readonly warn: (message: string) => void = noopWarn,
  ) {}

  async execute(query: ListAttendeesQuery): Promise<AttendeeDTO[]> {
    const eventId = EventId.create(query.eventId);
    const eventExists = await this.eventExistenceChecker.exists(eventId);
    if (!eventExists) {
      throw new EventNotFoundError(query.eventId);
    }

    const confirmedAttendances = await this.attendanceRepository.findConfirmedByEvent(eventId);

    // Single batch lookup (no N+1): one findByIds call instead of one
    // findById per attendee.
    const userIds = confirmedAttendances.map((attendance) => attendance.getUserId());
    const users = await this.userRepository.findByIds(userIds);
    const usersById = new Map(users.map((user) => [user.getId().toString(), user]));

    const attendees: AttendeeDTO[] = [];
    for (const attendance of confirmedAttendances) {
      const userId = attendance.getUserId();
      const user = usersById.get(userId.toString());
      if (!user) {
        // Data integrity gap (confirmed attendance for a user record that no
        // longer exists): exclude rather than silently returning an empty name.
        this.warn(`Excluding attendee ${userId.toString()} from event ${eventId.toString()}: user record not found`);
        continue;
      }
      attendees.push({ userId: userId.toString(), name: user.getName() });
    }

    return attendees;
  }
}
