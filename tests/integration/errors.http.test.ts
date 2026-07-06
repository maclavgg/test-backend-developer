import type { FastifyInstance, InjectOptions } from 'fastify';
import { beforeEach, describe, expect, it } from 'vitest';

import { buildApp } from '../../src/composition-root.js';

// Integration tests hit the real sqlite adapter through the composition root:
// dbPath=':memory:' with a non-'test' nodeEnv forces sqlite without touching disk.
function buildTestApp(): FastifyInstance {
  return buildApp({ nodeEnv: 'production', dbPath: ':memory:', logger: false });
}

interface ErrorCase {
  name: string;
  status: number;
  type: string;
  request: InjectOptions;
}

const errorCases: ErrorCase[] = [
  {
    name: 'unknown event on GET detail',
    status: 404,
    type: '/problems/event-not-found',
    request: { method: 'GET', url: '/events/evt-unknown' },
  },
  {
    name: 'unknown event on PUT attendance',
    status: 404,
    type: '/problems/event-not-found',
    request: {
      method: 'PUT',
      url: '/events/evt-unknown/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: { status: 'confirmed' },
    },
  },
  {
    name: 'unknown event on DELETE attendance',
    status: 404,
    type: '/problems/event-not-found',
    request: { method: 'DELETE', url: '/events/evt-unknown/attendance', headers: { 'x-user-id': 'u1' } },
  },
  {
    name: 'unknown event on GET attendees',
    status: 404,
    type: '/problems/event-not-found',
    request: { method: 'GET', url: '/events/evt-unknown/attendees' },
  },
  {
    name: 'invalid body on PUT attendance',
    status: 400,
    type: '/problems/validation-error',
    request: {
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: { status: 'maybe' },
    },
  },
  {
    name: 'missing identity on PUT attendance',
    status: 400,
    type: '/problems/missing-user-identity',
    request: { method: 'PUT', url: '/events/evt-1/attendance', payload: { status: 'confirmed' } },
  },
  {
    name: 'missing identity on DELETE attendance',
    status: 400,
    type: '/problems/missing-user-identity',
    request: { method: 'DELETE', url: '/events/evt-1/attendance' },
  },
  {
    name: 'unknown user on PUT attendance',
    status: 403,
    type: '/problems/unknown-user',
    request: {
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'ghost' },
      payload: { status: 'confirmed' },
    },
  },
  {
    name: 'unknown user on DELETE attendance',
    status: 403,
    type: '/problems/unknown-user',
    request: { method: 'DELETE', url: '/events/evt-1/attendance', headers: { 'x-user-id': 'ghost' } },
  },
  {
    name: 'whitespace-only event id on GET detail',
    status: 400,
    type: '/problems/invalid-event-data',
    request: { method: 'GET', url: '/events/%20' },
  },
  {
    name: 'whitespace-only X-User-Id on PUT attendance',
    status: 400,
    type: '/problems/missing-user-identity',
    request: {
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': ' ' },
      payload: { status: 'confirmed' },
    },
  },
  {
    name: 'whitespace-only X-User-Id on DELETE attendance',
    status: 400,
    type: '/problems/missing-user-identity',
    request: { method: 'DELETE', url: '/events/evt-1/attendance', headers: { 'x-user-id': ' ' } },
  },
];

describe('uniform problem+json error format', () => {
  let app: FastifyInstance;

  beforeEach(() => {
    app = buildTestApp();
  });

  it.each(errorCases)('maps $name to a problem+json body', async ({ status, type, request }) => {
    const response = await app.inject(request);

    expect(response.statusCode).toBe(status);
    expect(response.headers['content-type']).toContain('application/problem+json');

    const body = response.json();
    expect(body).toMatchObject({ type, status });
    expect(body).toHaveProperty('title');
    expect(body).toHaveProperty('detail');
  });
});

describe('unmatched routes', () => {
  let app: FastifyInstance;

  beforeEach(() => {
    app = buildTestApp();
  });

  it('returns a problem+json 404 for an unknown route', async () => {
    const response = await app.inject({ method: 'GET', url: '/nope' });

    expect(response.statusCode).toBe(404);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 404, type: '/problems/not-found' });
  });

  it('returns a problem+json 404 for a known path with the wrong verb', async () => {
    const response = await app.inject({ method: 'POST', url: '/events' });

    expect(response.statusCode).toBe(404);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 404, type: '/problems/not-found' });
  });
});

describe('malformed request bodies', () => {
  let app: FastifyInstance;

  beforeEach(() => {
    app = buildTestApp();
  });

  it('returns a problem+json 400 for a malformed JSON body', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1', 'content-type': 'application/json' },
      payload: '{ invalid',
    });

    expect(response.statusCode).toBe(400);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 400, type: '/problems/invalid-json-body' });
  });

  it('returns a problem+json 400 for an empty body with a JSON content-type', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1', 'content-type': 'application/json' },
      payload: '',
    });

    expect(response.statusCode).toBe(400);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 400, type: '/problems/empty-json-body' });
  });

  it('returns a problem+json 415 for a body sent without a content-type header', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1' },
      payload: JSON.stringify({ status: 'confirmed' }),
    });

    expect(response.statusCode).toBe(415);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 415, type: '/problems/unsupported-media-type' });
  });
});

describe('oversized payloads', () => {
  let app: FastifyInstance;

  beforeEach(() => {
    app = buildTestApp();
  });

  it('returns a problem+json 413 when the body exceeds the size limit', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/events/evt-1/attendance',
      headers: { 'x-user-id': 'u1', 'content-type': 'application/json' },
      payload: JSON.stringify({ status: 'confirmed', padding: 'x'.repeat(2 * 1024 * 1024) }),
    });

    expect(response.statusCode).toBe(413);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({ status: 413, type: '/problems/payload-too-large' });
  });
});
