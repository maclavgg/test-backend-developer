export const eventIdParamsSchema = {
  type: 'object',
  required: ['eventId'],
  properties: {
    eventId: { type: 'string', minLength: 1 },
  },
} as const;

// Rejected with 400 by Fastify BEFORE the identity pre-handler runs if the
// header is missing entirely; the pre-handler still re-checks (design §4.2/4.3
// defense in depth for callers that bypass schema validation).
export const identityHeadersSchema = {
  type: 'object',
  required: ['x-user-id'],
  properties: {
    'x-user-id': { type: 'string', minLength: 1 },
  },
} as const;

// Enum rejects an invalid status with 400 before it ever reaches the domain
// (design §4.2); the domain still validates on its own for non-HTTP callers.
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
