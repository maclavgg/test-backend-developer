import { InvalidAttendanceStatusError } from './errors.js';

const VALID_STATUSES = ['confirmed', 'declined'] as const;
type StatusValue = (typeof VALID_STATUSES)[number];

export class AttendanceStatus {
  private constructor(private readonly value: StatusValue) {}

  static fromString(raw: string): AttendanceStatus {
    if (!(VALID_STATUSES as readonly string[]).includes(raw)) {
      throw new InvalidAttendanceStatusError(raw);
    }
    return new AttendanceStatus(raw as StatusValue);
  }

  isConfirmed(): boolean {
    return this.value === 'confirmed';
  }

  isDeclined(): boolean {
    return this.value === 'declined';
  }

  toString(): string {
    return this.value;
  }
}
