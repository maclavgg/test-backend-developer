import type { UserId } from './UserId.js';
import type { User } from './User.js';

// Read-only: we never create/update/delete users here, only query identity
// against the seeded set (amendment: named UserRepository, not UserDirectory).
export interface UserRepository {
  exists(id: UserId): Promise<boolean>;
  findById(id: UserId): Promise<User | null>;
  // Batch lookup: callers that need several users (e.g. enriching an
  // attendee list) must use this instead of one findById per id.
  findByIds(ids: UserId[]): Promise<User[]>;
}
