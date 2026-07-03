import { DomainError } from '../../../shared/domain/DomainError.js';

export class InvalidAttendanceStatusError extends DomainError {
  readonly code = 'INVALID_ATTENDANCE_STATUS';

  constructor(raw: string) {
    super(`Invalid attendance status: ${raw}`);
  }
}
