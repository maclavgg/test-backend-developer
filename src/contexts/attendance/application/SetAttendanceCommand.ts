import type { Command } from '../../../shared/domain/bus/types.js';

export class SetAttendanceCommand implements Command {
  constructor(
    public readonly userId: string,
    public readonly eventId: string,
    public readonly status: string,
  ) {}
}
