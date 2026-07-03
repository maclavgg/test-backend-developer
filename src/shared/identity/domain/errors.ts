import { DomainError } from '../../domain/DomainError.js';

export class MissingUserIdentityError extends DomainError {
  readonly code = 'MISSING_USER_IDENTITY';

  constructor() {
    super('X-User-Id header is required');
  }
}

export class UnknownUserError extends DomainError {
  readonly code = 'UNKNOWN_USER';

  constructor(userId: string) {
    super(`User ${userId} is not a known user`);
  }
}
