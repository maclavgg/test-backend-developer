import { describe, expect, it } from 'vitest';

import { InvalidAttendanceStatusError } from '../../../../../src/contexts/attendance/domain/errors.js';
import { EventNotFoundError, InvalidEventDataError } from '../../../../../src/shared/domain/events/errors.js';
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

  it('maps InvalidEventDataError to a 400 problem', () => {
    const problem = mapErrorToProblem(new InvalidEventDataError('Event id must not be empty'), '/events/%20');

    expect(problem.status).toBe(400);
    expect(problem.type).toBe('/problems/invalid-event-data');
  });

  it('maps a Fastify body-too-large error to a 413 problem', () => {
    const bodyTooLargeError = Object.assign(new Error('request body is too large'), {
      code: 'FST_ERR_CTP_BODY_TOO_LARGE',
    });

    const problem = mapErrorToProblem(bodyTooLargeError, '/events/evt-1/attendance');

    expect(problem.status).toBe(413);
    expect(problem.type).toBe('/problems/payload-too-large');
  });

  it('maps a Fastify invalid-JSON-body error to a 400 problem', () => {
    const invalidJsonError = Object.assign(new Error('Body is not valid JSON but content-type is set to \'application/json\''), {
      code: 'FST_ERR_CTP_INVALID_JSON_BODY',
      statusCode: 400,
    });

    const problem = mapErrorToProblem(invalidJsonError, '/events/evt-1/attendance');

    expect(problem.status).toBe(400);
    expect(problem.type).toBe('/problems/invalid-json-body');
  });

  it('maps a Fastify empty-JSON-body error to a 400 problem', () => {
    const emptyJsonError = Object.assign(new Error('Body cannot be empty when content-type is set to \'application/json\''), {
      code: 'FST_ERR_CTP_EMPTY_JSON_BODY',
      statusCode: 400,
    });

    const problem = mapErrorToProblem(emptyJsonError, '/events/evt-1/attendance');

    expect(problem.status).toBe(400);
    expect(problem.type).toBe('/problems/empty-json-body');
  });

  it('maps a Fastify invalid-media-type error to a 415 problem', () => {
    const invalidMediaTypeError = Object.assign(new Error('Unsupported Media Type'), {
      code: 'FST_ERR_CTP_INVALID_MEDIA_TYPE',
      statusCode: 415,
    });

    const problem = mapErrorToProblem(invalidMediaTypeError, '/events/evt-1/attendance');

    expect(problem.status).toBe(415);
    expect(problem.type).toBe('/problems/unsupported-media-type');
  });

  it('maps an unmapped FastifyError with a 4xx statusCode to a bad-request problem instead of defaulting to 500', () => {
    const unmappedClientError = Object.assign(new Error('Request body size did not match Content-Length'), {
      code: 'FST_ERR_CTP_INVALID_CONTENT_LENGTH',
      statusCode: 400,
    });

    const problem = mapErrorToProblem(unmappedClientError, '/events/evt-1/attendance');

    expect(problem.status).toBe(400);
    expect(problem.type).toBe('/problems/bad-request');
    expect(problem.detail).toBe('Request body size did not match Content-Length');
  });

  it('maps an unmapped FastifyError with a 5xx statusCode to the generic 500 problem', () => {
    const unmappedServerError = Object.assign(new Error('boom'), {
      code: 'FST_ERR_SOME_INTERNAL_THING',
      statusCode: 500,
    });

    const problem = mapErrorToProblem(unmappedServerError, '/events/evt-1/attendance');

    expect(problem.status).toBe(500);
    expect(problem.type).toBe('/problems/internal-error');
    expect(problem.detail).toBe('An unexpected error occurred');
  });

  it('maps an unrecognized error to a 500 problem with a generic detail', () => {
    const problem = mapErrorToProblem(new Error('boom'), '/events');

    expect(problem.status).toBe(500);
    expect(problem.type).toBe('/problems/internal-error');
    expect(problem.detail).toBe('An unexpected error occurred');
    expect(problem.detail).not.toContain('boom');
  });
});
