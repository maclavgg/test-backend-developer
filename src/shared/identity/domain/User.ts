// UserId is defined in the attendance context (design §1.2); identity reuses
// it rather than duplicating an id value object, since a user's identity is
// the same concept across both contexts.
import { UserId } from '../../../contexts/attendance/domain/UserId.js';

export interface UserPrimitives {
  id: string;
  name: string;
}

export class User {
  private constructor(
    private readonly id: UserId,
    private readonly name: string,
  ) {}

  static create(props: { id: string; name: string }): User {
    const trimmedName = props.name.trim();
    if (trimmedName.length === 0) {
      throw new Error('User name must not be empty');
    }
    return new User(UserId.create(props.id), trimmedName);
  }

  getId(): UserId {
    return this.id;
  }

  getName(): string {
    return this.name;
  }

  toPrimitives(): UserPrimitives {
    return { id: this.id.toString(), name: this.name };
  }
}
