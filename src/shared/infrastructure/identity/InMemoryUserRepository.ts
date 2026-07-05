import type { UserId } from '../../domain/identity/UserId.js';
import type { User } from '../../domain/identity/User.js';
import type { UserRepository } from '../../domain/identity/UserRepository.js';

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

  async findByIds(ids: UserId[]): Promise<User[]> {
    const found: User[] = [];
    for (const id of ids) {
      const user = this.users.get(id.toString());
      if (user) {
        found.push(user);
      }
    }
    return found;
  }
}
