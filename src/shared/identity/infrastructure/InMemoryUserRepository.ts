import type { UserId } from '../../../contexts/attendance/domain/UserId.js';
import type { User } from '../domain/User.js';
import type { UserRepository } from '../domain/UserRepository.js';

export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();

  constructor(seed: User[] = []) {
    for (const user of seed) {
      this.users.set(user.getId().toString(), user);
    }
  }

  async exists(id: UserId): Promise<boolean> {
    return this.users.has(id.toString());
  }

  async findById(id: UserId): Promise<User | null> {
    return this.users.get(id.toString()) ?? null;
  }
}
