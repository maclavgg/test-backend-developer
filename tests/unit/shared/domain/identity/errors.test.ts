import { describe, expect, it } from 'vitest';

import { MissingUserIdentityError, UnknownUserError } from '../../../../../src/shared/domain/identity/errors.js';

describe('MissingUserIdentityError', () => {
  it('carries the MISSING_USER_IDENTITY code', () => {
    const error = new MissingUserIdentityError();

    expect(error.code).toBe('MISSING_USER_IDENTITY');
  });
});

describe('UnknownUserError', () => {
  it('carries the UNKNOWN_USER code and mentions the unknown id', () => {
    const error = new UnknownUserError('ghost');

    expect(error.code).toBe('UNKNOWN_USER');
    expect(error.message).toContain('ghost');
  });
});
