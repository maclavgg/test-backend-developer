import type { Command } from '../../../shared/cqrs/types.js';

export class SetAttendanceCommand implements Command {
  constructor(
    public readonly userId: string,
    public readonly eventId: string,
    public readonly status: string,
  ) {}
}
