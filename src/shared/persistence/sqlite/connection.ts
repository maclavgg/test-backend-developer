import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import Database from 'better-sqlite3';

const currentDir = dirname(fileURLToPath(import.meta.url));
const schemaPath = join(currentDir, 'schema.sql');
const schema = readFileSync(schemaPath, 'utf-8');

// `foreign_keys` defaults to OFF in SQLite/better-sqlite3 and must be turned
// on explicitly per connection (design §5.1). Applying the DDL here keeps
// every caller (composition root, tests) on the same up-to-date schema.
export function createConnection(location: string = ':memory:'): Database.Database {
  const db = new Database(location);
  db.pragma('foreign_keys = ON');
  db.exec(schema);
  return db;
}
