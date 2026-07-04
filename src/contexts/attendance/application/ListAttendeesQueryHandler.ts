import type { QueryHandler } from '../../../shared/domain/bus/types.js';
import type { UserRepository } from '../../../shared/domain/identity/UserRepository.js';
import { EventId } from '../../events/domain/EventId.js';
import type { EventRepository } from '../../events/domain/EventRepository.js';
import { EventNotFoundError } from '../../events/domain/errors.js';
import type { AttendanceRepository } from '../domain/AttendanceRepository.js';
import type { ListAttendeesQuery } from './ListAttendeesQuery.js';

export interface AttendeeDTO {
  userId: string;
  name: string;
}

export class ListAttendeesQueryHandler implements QueryHandler<ListAttendeesQuery, AttendeeDTO[]> {
  constructor(
    private readonly eventRepository: EventRepository,
    private readonly attendanceRepository: AttendanceRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async execute(query: ListAttendeesQuery): Promise<AttendeeDTO[]> {
    const eventId = EventId.create(query.eventId);
    const eventExists = await this.eventRepository.exists(eventId);
    if (!eventExists) {
      throw new EventNotFoundError(query.eventId);
    }

    const confirmedAttendances = await this.attendanceRepository.findConfirmedByEvent(eventId);

    return Promise.all(
      confirmedAttendances.map(async (attendance) => {
        const user = await this.userRepository.findById(attendance.getUserId());
        return { userId: attendance.getUserId().toString(), name: user?.getName() ?? '' };
      }),
    );
  }
}
