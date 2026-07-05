import type Database from 'better-sqlite3';

import { User } from '../../domain/identity/User.js';
import type { UserId } from '../../domain/identity/UserId.js';
import type { UserRepository } from '../../domain/identity/UserRepository.js';

interface UserRow {
  id: string;
  name: string;
}

function toUser(row: UserRow): User {
  return User.create({ id: row.id, name: row.name });
}

export class SqliteUserRepository implements UserRepository {
  constructor(private readonly db: Database.Database) {}

  async exists(id: UserId): Promise<boolean> {
    const row = this.db.prepare<[string], { found: number }>('SELECT 1 AS found FROM users WHERE id = ?').get(id.toString());
    return row !== undefined;
  }

  async findById(id: UserId): Promise<User | null> {
    const row = this.db.prepare<[string], UserRow>('SELECT id, name FROM users WHERE id = ?').get(id.toString());
    return row ? toUser(row) : null;
  }

  // Single WHERE id IN (...) query instead of one round-trip per id.
  async findByIds(ids: UserId[]): Promise<User[]> {
    if (ids.length === 0) {
      return [];
    }
    const placeholders = ids.map(() => '?').join(', ');
    const rows = this.db
      .prepare<string[], UserRow>(`SELECT id, name FROM users WHERE id IN (${placeholders})`)
      .all(...ids.map((id) => id.toString()));
    return rows.map(toUser);
  }
}
