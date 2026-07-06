import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it } from 'vitest';

import { seedEvents } from '../../db/seed.js';
import { buildApp } from '../../src/composition-root.js';

// Integration tests hit the real sqlite adapter through the composition root:
// dbPath=':memory:' with a non-'test' nodeEnv forces sqlite without touching disk.
function buildTestApp(): FastifyInstance {
  return buildApp({ nodeEnv: 'production', dbPath: ':memory:', logger: false });
}

describe('GET /events', () => {
  let app: FastifyInstance;

  beforeEach(() => {
    app = buildTestApp();
  });

  it('returns seeded events', async () => {
    const response = await app.inject({ method: 'GET', url: '/events' });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { id: string }[];
    expect(body.map((event) => event.id).sort()).toEqual([...seedEvents.map((event) => event.id)].sort());
  });

  it('returns seeded events ordered by date', async () => {
    const response = await app.inject({ method: 'GET', url: '/events' });

    const body = response.json() as { id: string }[];
    const expectedOrder = [...seedEvents].sort((a, b) => (a.date < b.date ? -1 : 1)).map((event) => event.id);
    expect(body.map((event) => event.id)).toEqual(expectedOrder);
  });
});

describe('GET /events/:eventId', () => {
  let app: FastifyInstance;

  beforeEach(() => {
    app = buildTestApp();
  });

  it('returns event detail', async () => {
    const response = await app.inject({ method: 'GET', url: '/events/evt-1' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: 'evt-1',
      title: 'Tech Conference 2026',
      description: 'Annual conference about software architecture and testing.',
      date: '2026-09-15T09:00:00.000Z',
      location: 'Convention Center, Hall A',
    });
  });

  it('returns 404 when the event is unknown', async () => {
    const response = await app.inject({ method: 'GET', url: '/events/evt-unknown' });

    expect(response.statusCode).toBe(404);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 404, type: '/problems/event-not-found' });
  });
});
