import type { FastifyReply, FastifyRequest } from 'fastify';

import { UserId } from '../../../domain/identity/UserId.js';
import { MissingUserIdentityError, UnknownUserError } from '../../../domain/identity/errors.js';
import type { UserRepository } from '../../../domain/identity/UserRepository.js';

// Module augmentation: `req.userId` is decorated by this pre-handler so the
// controller can read an already-validated identity (design §4.3).
declare module 'fastify' {
  interface FastifyRequest {
    userId?: string;
  }
}

export type IdentityPreHandler = (request: FastifyRequest, reply: FastifyReply) => Promise<void>;

// Throws domain errors; the central error handler (4.1) converts them to
// problem+json — this hook does not format responses itself.
export function createIdentityPreHandler(userRepository: UserRepository): IdentityPreHandler {
  return async function identityPreHandler(request: FastifyRequest): Promise<void> {
    const header = request.headers['x-user-id'];
    const raw = Array.isArray(header) ? header[0] : header;

    if (!raw) {
      throw new MissingUserIdentityError();
    }

    const userId = UserId.create(raw);
    const exists = await userRepository.exists(userId);
    if (!exists) {
      throw new UnknownUserError(raw);
    }

    request.userId = userId.toString();
  };
}
