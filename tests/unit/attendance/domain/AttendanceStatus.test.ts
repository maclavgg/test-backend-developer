import { describe, expect, it } from 'vitest';

import { AttendanceStatus } from '../../../../src/contexts/attendance/domain/AttendanceStatus.js';
import { InvalidAttendanceStatusError } from '../../../../src/contexts/attendance/domain/errors.js';

describe('AttendanceStatus', () => {
  it('builds a confirmed status', () => {
    const status = AttendanceStatus.fromString('confirmed');

    expect(status.isConfirmed()).toBe(true);
    expect(status.isDeclined()).toBe(false);
    expect(status.toString()).toBe('confirmed');
  });

  it('builds a declined status', () => {
    const status = AttendanceStatus.fromString('declined');

    expect(status.isConfirmed()).toBe(false);
    expect(status.isDeclined()).toBe(true);
    expect(status.toString()).toBe('declined');
  });

  it('rejects a status outside confirmed or declined', () => {
    const act = () => AttendanceStatus.fromString('maybe');

    expect(act).toThrow(InvalidAttendanceStatusError);
  });
});
