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
  MISSING_USER_IDENTITY: { status: 400, type: '/problems/missing-user-identity', title: 'Missing user identity' },
  UNKNOWN_USER: { status: 403, type: '/problems/unknown-user', title: 'Unknown user' },
  FST_ERR_VALIDATION: { status: 400, type: '/problems/validation-error', title: 'Request validation failed' },
};

const INTERNAL_ERROR_MAPPING: ProblemMapping = {
  status: 500,
  type: '/problems/internal-error',
  title: 'Internal server error',
};

function hasStringCode(error: unknown): error is { code: string } {
  return typeof error === 'object' && error !== null && typeof (error as { code?: unknown }).code === 'string';
}

// Pure mapping function, tested in isolation; `registerErrorHandler` is the
// thin Fastify wiring around it (no business logic to unit-test there).
export function mapErrorToProblem(error: unknown, instance: string): ProblemDetails {
  const code = hasStringCode(error) ? error.code : undefined;
  const mapping = (code !== undefined ? PROBLEM_BY_CODE[code] : undefined) ?? INTERNAL_ERROR_MAPPING;
  const detail = error instanceof Error ? error.message : 'Unexpected error';

  return { type: mapping.type, title: mapping.title, status: mapping.status, detail, instance };
}

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    const problem = mapErrorToProblem(error, request.url);
    reply.status(problem.status).type('application/problem+json').send(problem);
  });
}
