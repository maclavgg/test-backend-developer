import type { FastifyInstance } from 'fastify';

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
}

interface ProblemMapping {
  status: number;
  type: string;
  title: string;
}

// Mapped by `error.code` (design §4.4), not `instanceof`: keeps the mapping
// table declarative and decoupled from the concrete error class hierarchy.
const PROBLEM_BY_CODE: Record<string, ProblemMapping> = {
  EVENT_NOT_FOUND: { status: 404, type: '/problems/event-not-found', title: 'Event not found' },
  INVALID_ATTENDANCE_STATUS: {
    status: 400,
    type: '/problems/invalid-attendance-status',
    title: 'Invalid attendance status',
  },
  INVALID_EVENT_DATA: { status: 400, type: '/problems/invalid-event-data', title: 'Invalid event data' },
  MISSING_USER_IDENTITY: { status: 400, type: '/problems/missing-user-identity', title: 'Missing user identity' },
  UNKNOWN_USER: { status: 403, type: '/problems/unknown-user', title: 'Unknown user' },
  FST_ERR_VALIDATION: { status: 400, type: '/problems/validation-error', title: 'Request validation failed' },
  FST_ERR_CTP_BODY_TOO_LARGE: { status: 413, type: '/problems/payload-too-large', title: 'Payload too large' },
  FST_ERR_CTP_INVALID_JSON_BODY: { status: 400, type: '/problems/invalid-json-body', title: 'Invalid JSON body' },
  FST_ERR_CTP_EMPTY_JSON_BODY: { status: 400, type: '/problems/empty-json-body', title: 'Empty JSON body' },
  FST_ERR_CTP_INVALID_MEDIA_TYPE: { status: 415, type: '/problems/unsupported-media-type', title: 'Unsupported media type' },
};

const INTERNAL_ERROR_MAPPING: ProblemMapping = {
  status: 500,
  type: '/problems/internal-error',
  title: 'Internal server error',
};

const NOT_FOUND_MAPPING: ProblemMapping = {
  status: 404,
  type: '/problems/not-found',
  title: 'Not found',
};

// Never leaked to the client for unmapped errors: the real message may
// contain internals (stack traces, driver errors, etc). It is still logged
// server-side by `registerErrorHandler`.
const GENERIC_INTERNAL_DETAIL = 'An unexpected error occurred';

function hasStringCode(error: unknown): error is { code: string } {
  return typeof error === 'object' && error !== null && typeof (error as { code?: unknown }).code === 'string';
}

function hasNumberStatusCode(error: unknown): error is { statusCode: number } {
  return typeof error === 'object' && error !== null && typeof (error as { statusCode?: unknown }).statusCode === 'number';
}

// Safety net for FastifyError codes we haven't named explicitly above
// (issue #2): any Fastify-originated error still carries its own 4xx
// statusCode, so we surface that instead of silently falling through to the
// generic 500 branch. Only client errors (4xx) qualify: a FastifyError with a
// 5xx statusCode is a genuine server fault and keeps the default 500 handling
// (mapped detail + server-side log).
function isUnmappedFastifyClientError(error: unknown): error is Error & { code: string; statusCode: number } {
  return hasStringCode(error) && hasNumberStatusCode(error) && error.statusCode >= 400 && error.statusCode < 500;
}

// Pure mapping function, tested in isolation; `registerErrorHandler` is the
// thin Fastify wiring around it (no business logic to unit-test there).
export function mapErrorToProblem(error: unknown, instance: string): ProblemDetails {
  const code = hasStringCode(error) ? error.code : undefined;
  const mapping = code !== undefined ? PROBLEM_BY_CODE[code] : undefined;

  if (mapping !== undefined) {
    const detail = error instanceof Error ? error.message : GENERIC_INTERNAL_DETAIL;
    return { type: mapping.type, title: mapping.title, status: mapping.status, detail, instance };
  }

  if (isUnmappedFastifyClientError(error)) {
    const type = error.statusCode === 415 ? '/problems/unsupported-media-type' : '/problems/bad-request';
    const title = error.statusCode === 415 ? 'Unsupported media type' : 'Bad request';
    return { type, title, status: error.statusCode, detail: error.message, instance };
  }

  return {
    type: INTERNAL_ERROR_MAPPING.type,
    title: INTERNAL_ERROR_MAPPING.title,
    status: INTERNAL_ERROR_MAPPING.status,
    detail: GENERIC_INTERNAL_DETAIL,
    instance,
  };
}

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    const problem = mapErrorToProblem(error, request.url);
    if (problem.status === 500) {
      request.log.error(error);
    }
    reply.status(problem.status).type('application/problem+json').send(problem);
  });

  // Unmatched routes/verbs keep the same uniform problem+json contract
  // instead of Fastify's default plain-text 404.
  app.setNotFoundHandler((request, reply) => {
    const problem: ProblemDetails = {
      type: NOT_FOUND_MAPPING.type,
      title: NOT_FOUND_MAPPING.title,
      status: NOT_FOUND_MAPPING.status,
      detail: `Route ${request.method}:${request.url} not found`,
      instance: request.url,
    };
    reply.status(problem.status).type('application/problem+json').send(problem);
  });
}
