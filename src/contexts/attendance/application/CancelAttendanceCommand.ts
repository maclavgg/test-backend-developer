import type { Command } from '../../../shared/cqrs/types.js';

export class CancelAttendanceCommand implements Command {
  constructor(
    public readonly userId: string,
    public readonly eventId: string,
  ) {}
}
