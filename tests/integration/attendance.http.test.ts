import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it } from 'vitest';

import { buildApp } from '../../src/composition-root.js';

// Integration tests hit the real sqlite adapter through the composition root:
// dbPath=':memory:' with a non-'test' nodeEnv forces sqlite without touching disk.
function buildTestApp(): FastifyInstance {
  return buildApp({ nodeEnv: 'production', dbPath: ':memory:', logger: false });
}

describe('PUT /events/:eventId/attendance', () => {
  let app: FastifyInstance;

  beforeEach(() => {
    app = buildTestApp();
  });

  it('creates a new attendance on the first confirmation', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: { status: 'confirmed' },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({ status: 'confirmed' });
  });

  it('is idempotent when the same PUT is repeated', async () => {
    await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: { status: 'confirmed' },
    });

    const response = await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: { status: 'confirmed' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'confirmed' });
  });

  it('updates the state when switching from confirmed to declined', async () => {
    await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: { status: 'confirmed' },
    });

    const response = await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: { status: 'declined' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'declined' });

    const attendees = await app.inject({ method: 'GET', url: '/events/evt-1/attendees' });
    expect(attendees.json().map((attendee: { userId: string }) => attendee.userId)).not.toContain('u1');
  });

  it('returns 404 when the event is unknown', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/events/evt-unknown/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: { status: 'confirmed' },
    });

    expect(response.statusCode).toBe(404);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 404, type: '/problems/event-not-found' });
  });

  it('returns 400 when the body is invalid', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: { status: 'maybe' },
    });

    expect(response.statusCode).toBe(400);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 400 });
  });

  it('rejects a request with no identity', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      payload: { status: 'confirmed' },
    });

    expect(response.statusCode).toBe(400);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 400, type: '/problems/missing-user-identity' });

    const attendees = await app.inject({ method: 'GET', url: '/events/evt-1/attendees' });
    expect(attendees.json()).toEqual([]);
  });

  it('rejects a request with an unknown user id', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'ghost' },
      payload: { status: 'confirmed' },
    });

    expect(response.statusCode).toBe(403);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 403, type: '/problems/unknown-user' });
  });
});

describe('DELETE /events/:eventId/attendance', () => {
  let app: FastifyInstance;

  beforeEach(() => {
    app = buildTestApp();
  });

  it('removes an existing attendance', async () => {
    await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: { status: 'confirmed' },
    });

    const response = await app.inject({
      method: 'DELETE',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
    });

    expect(response.statusCode).toBe(204);

    const attendees = await app.inject({ method: 'GET', url: '/events/evt-1/attendees' });
    expect(attendees.json()).toEqual([]);
  });

  it('is idempotent when deleting a non-existent attendance', async () => {
    const response = await app.inject({
      method: 'DELETE',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
    });

    expect(response.statusCode).toBe(204);
  });

  it('returns 404 when the event is unknown', async () => {
    const response = await app.inject({
      method: 'DELETE',
      url: '/events/evt-unknown/attendance',
      headers: { 'x-user-id': 'u1' },
    });

    expect(response.statusCode).toBe(404);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 404, type: '/problems/event-not-found' });
  });

  it('rejects a request with an unknown user id', async () => {
    const response = await app.inject({
      method: 'DELETE',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'ghost' },
    });

    expect(response.statusCode).toBe(403);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 403, type: '/problems/unknown-user' });
  });
});
