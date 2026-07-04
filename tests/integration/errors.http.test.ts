import type { FastifyInstance, InjectOptions } from 'fastify';
import { beforeEach, describe, expect, it } from 'vitest';

import { buildApp } from '../../src/composition-root.js';

// Integration tests hit the real sqlite adapter through the composition root
// (design §5.2/§7): dbPath=':memory:' with a non-'test' nodeEnv forces sqlite
// without touching disk.
function buildTestApp(): FastifyInstance {
  return buildApp({ nodeEnv: 'production', dbPath: ':memory:' });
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
    type: '/problems/validation-error',
    request: { method: 'PUT', url: '/events/evt-1/attendance', payload: { status: 'confirmed' } },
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
