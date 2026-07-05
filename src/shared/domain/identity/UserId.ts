import { MissingUserIdentityError } from './errors.js';

// A whitespace-only id is treated as equivalent to a missing identity: there
// is no dedicated "invalid user id" DomainError (design §1.3 lists only
// status/identity errors), and an empty id can never denote a real,
// distinguishable user, so reusing MISSING_USER_IDENTITY keeps the HTTP
// contract (400) consistent instead of leaking a bare Error as a 500.
export class UserId {
  private constructor(private readonly value: string) {}

  static create(raw: string): UserId {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      throw new MissingUserIdentityError();
    }
    return new UserId(trimmed);
  }

  toString(): string {
    return this.value;
  }

  equals(other: UserId): boolean {
    return this.value === other.value;
  }
}
