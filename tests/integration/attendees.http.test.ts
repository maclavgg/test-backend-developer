import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it } from 'vitest';

import { buildApp } from '../../src/composition-root.js';

// Integration tests hit the real sqlite adapter through the composition root
// (design §5.2/§7): dbPath=':memory:' with a non-'test' nodeEnv forces sqlite
// without touching disk.
function buildTestApp(): FastifyInstance {
  return buildApp({ nodeEnv: 'production', dbPath: ':memory:', logger: false });
}

describe('GET /events/:eventId/attendees', () => {
  let app: FastifyInstance;

  beforeEach(() => {
    app = buildTestApp();
  });

  it('lists only confirmed users', async () => {
    await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: { status: 'confirmed' },
    });
    await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u2' },
      payload: { status: 'declined' },
    });

    const response = await app.inject({ method: 'GET', url: '/events/evt-1/attendees' });

    expect(response.statusCode).toBe(200);
    const userIds = response.json().map((attendee: { userId: string }) => attendee.userId);
    expect(userIds).toContain('u1');
    expect(userIds).not.toContain('u2');
  });

  it('returns an empty list when there are no confirmed attendees', async () => {
    const response = await app.inject({ method: 'GET', url: '/events/evt-1/attendees' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });

  it('returns 404 when the event is unknown', async () => {
    const response = await app.inject({ method: 'GET', url: '/events/evt-unknown/attendees' });

    expect(response.statusCode).toBe(404);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 404, type: '/problems/event-not-found' });
  });
});
