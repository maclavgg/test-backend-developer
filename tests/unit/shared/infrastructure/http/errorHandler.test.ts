import { describe, expect, it } from 'vitest';

import { InvalidAttendanceStatusError } from '../../../../../src/contexts/attendance/domain/errors.js';
import { EventNotFoundError } from '../../../../../src/contexts/events/domain/errors.js';
import { mapErrorToProblem } from '../../../../../src/shared/infrastructure/http/errorHandler.js';
import { MissingUserIdentityError, UnknownUserError } from '../../../../../src/shared/domain/identity/errors.js';

describe('mapErrorToProblem', () => {
  it('maps a domain error to a problem+json body', () => {
    const problem = mapErrorToProblem(new EventNotFoundError('evt-1'), '/events/evt-1');

    expect(problem).toEqual({
      type: '/problems/event-not-found',
      title: 'Event not found',
      status: 404,
      detail: 'Event evt-1 was not found',
      instance: '/events/evt-1',
    });
  });

  it('maps InvalidAttendanceStatusError to a 400 problem', () => {
    const problem = mapErrorToProblem(new InvalidAttendanceStatusError('maybe'), '/events/evt-1/attendance');

    expect(problem.status).toBe(400);
    expect(problem.type).toBe('/problems/invalid-attendance-status');
  });

  it('maps MissingUserIdentityError to a 400 problem', () => {
    const problem = mapErrorToProblem(new MissingUserIdentityError(), '/events/evt-1/attendance');

    expect(problem.status).toBe(400);
    expect(problem.type).toBe('/problems/missing-user-identity');
  });

  it('maps UnknownUserError to a 403 problem', () => {
    const problem = mapErrorToProblem(new UnknownUserError('ghost'), '/events/evt-1/attendance');

    expect(problem.status).toBe(403);
    expect(problem.type).toBe('/problems/unknown-user');
  });

  it('maps a Fastify validation error to a 400 problem', () => {
    const validationError = Object.assign(new Error('body must have required property status'), {
      code: 'FST_ERR_VALIDATION',
    });

    const problem = mapErrorToProblem(validationError, '/events/evt-1/attendance');

    expect(problem.status).toBe(400);
    expect(problem.type).toBe('/problems/validation-error');
  });

  it('maps an unrecognized error to a 500 problem', () => {
    const problem = mapErrorToProblem(new Error('boom'), '/events');

    expect(problem.status).toBe(500);
    expect(problem.type).toBe('/problems/internal-error');
  });
});
