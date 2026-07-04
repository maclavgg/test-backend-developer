import type { FastifyReply, FastifyRequest } from 'fastify';
import { describe, expect, it } from 'vitest';

import { createIdentityPreHandler } from '../../../../../src/shared/infrastructure/http/preHandlers/identityPreHandler.js';
import { MissingUserIdentityError, UnknownUserError } from '../../../../../src/shared/domain/identity/errors.js';
import { User } from '../../../../../src/shared/domain/identity/User.js';
import { InMemoryUserRepository } from '../../../../../src/shared/infrastructure/identity/InMemoryUserRepository.js';

function fakeRequest(headers: Record<string, string | undefined>): FastifyRequest {
  return { headers } as unknown as FastifyRequest;
}

const noopReply = {} as FastifyReply;

describe('identityPreHandler', () => {
  it('accepts a valid seeded user id and decorates the request', async () => {
    const userRepository = new InMemoryUserRepository([User.create({ id: 'u1', name: 'Ada Lovelace' })]);
    const preHandler = createIdentityPreHandler(userRepository);
    const request = fakeRequest({ 'x-user-id': 'u1' });

    await preHandler(request, noopReply);

    expect(request.userId).toBe('u1');
  });

  it('rejects a request missing the X-User-Id header', async () => {
    const userRepository = new InMemoryUserRepository();
    const preHandler = createIdentityPreHandler(userRepository);
    const request = fakeRequest({});

    const act = () => preHandler(request, noopReply);

    await expect(act()).rejects.toThrow(MissingUserIdentityError);
  });

  it('rejects an unknown user id', async () => {
    const userRepository = new InMemoryUserRepository([User.create({ id: 'u1', name: 'Ada Lovelace' })]);
    const preHandler = createIdentityPreHandler(userRepository);
    const request = fakeRequest({ 'x-user-id': 'ghost' });

    const act = () => preHandler(request, noopReply);

    await expect(act()).rejects.toThrow(UnknownUserError);
  });
});
