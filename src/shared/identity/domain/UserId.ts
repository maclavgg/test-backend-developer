// No dedicated DomainError exists for this invariant (design §1.3 lists
// only status/identity errors): an empty user id is a purely defensive
// guard, never expected to surface through HTTP since the identity
// pre-handler already validates X-User-Id before it reaches the domain.
export class UserId {
  private constructor(private readonly value: string) {}

  static create(raw: string): UserId {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      throw new Error('User id must not be empty');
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
