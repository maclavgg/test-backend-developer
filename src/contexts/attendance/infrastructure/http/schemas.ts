export const eventIdParamsSchema = {
  type: 'object',
  required: ['eventId'],
  properties: {
    eventId: { type: 'string', minLength: 1 },
  },
} as const;

// No schema for the X-User-Id header on purpose: the identity pre-handler is
// the single source of truth for that check. A schema-level `required` would
// reject a missing header before the pre-handler runs, masking the intended
// MissingUserIdentityError -> 400 /problems/missing-user-identity mapping
// behind Fastify's generic validation-error response.

// Enum rejects an invalid status with 400 before it ever reaches the domain;
// the domain still validates on its own for non-HTTP callers.
export const setAttendanceBodySchema = {
  type: 'object',
  required: ['status'],
  additionalProperties: false,
  properties: {
    status: { type: 'string', enum: ['confirmed', 'declined'] },
  },
} as const;

export const setAttendanceResponseSchema = {
  200: {
    type: 'object',
    properties: { status: { type: 'string' } },
    required: ['status'],
  },
  201: {
    type: 'object',
    properties: { status: { type: 'string' } },
    required: ['status'],
  },
} as const;

export const attendeesResponseSchema = {
  200: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        userId: { type: 'string' },
        name: { type: 'string' },
      },
      required: ['userId', 'name'],
    },
  },
} as const;
