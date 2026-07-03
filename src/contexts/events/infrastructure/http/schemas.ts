// Shape validated by Fastify/AJV (types, required); existence and business
// rules stay in domain/application (design §4.2 — the schema never queries
// the database).
export const eventParamsSchema = {
  type: 'object',
  required: ['eventId'],
  properties: {
    eventId: { type: 'string', minLength: 1 },
  },
} as const;

export const eventSummaryResponseSchema = {
  200: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        title: { type: 'string' },
        date: { type: 'string' },
        location: { type: 'string' },
      },
      required: ['id', 'title', 'date', 'location'],
    },
  },
} as const;

export const eventDetailResponseSchema = {
  200: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      title: { type: 'string' },
      description: { type: 'string' },
      date: { type: 'string' },
      location: { type: 'string' },
    },
    required: ['id', 'title', 'description', 'date', 'location'],
  },
} as const;
