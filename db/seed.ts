import type Database from 'better-sqlite3';

import { createConnection } from '../src/shared/infrastructure/persistence/sqlite/connection.js';

export interface SeedEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
}

export interface SeedUser {
  id: string;
  name: string;
}

// Deterministic dataset (design §5.5): fixed ids so dev, demo and tests see
// the exact same events/users on every run, across in-memory and sqlite.
export const seedEvents: readonly SeedEvent[] = [
  {
    id: 'evt-1',
    title: 'Tech Conference 2026',
    description: 'Annual conference about software architecture and testing.',
    date: '2026-09-15T09:00:00.000Z',
    location: 'Convention Center, Hall A',
  },
  {
    id: 'evt-2',
    title: 'Summer Music Festival',
    description: 'Open-air festival with local and international bands.',
    date: '2026-07-20T18:00:00.000Z',
    location: 'Riverside Park',
  },
  {
    id: 'evt-3',
    title: 'Local Artisans Fair',
    description: 'Craft and food fair supporting local artisans.',
    date: '2026-10-05T10:00:00.000Z',
    location: 'Town Square',
  },
];

export const seedUsers: readonly SeedUser[] = [
  { id: 'u1', name: 'Ada Lovelace' },
  { id: 'u2', name: 'Alan Turing' },
  { id: 'u3', name: 'Grace Hopper' },
];

// `INSERT OR IGNORE` relies on the PRIMARY KEY, so re-running never
// duplicates rows: safe to call from `npm run seed` at any time.
export function runSeed(db: Database.Database): void {
  const insertEvent = db.prepare(
    'INSERT OR IGNORE INTO events (id, title, description, event_date, location) VALUES (?, ?, ?, ?, ?)',
  );
  for (const event of seedEvents) {
    insertEvent.run(event.id, event.title, event.description, event.date, event.location);
  }

  const insertUser = db.prepare('INSERT OR IGNORE INTO users (id, name) VALUES (?, ?)');
  for (const user of seedUsers) {
    insertUser.run(user.id, user.name);
  }
}

// Only seeds when the database is empty (design §5.5): avoids clobbering
// operator-modified data on every application restart.
export function seedIfEmpty(db: Database.Database): void {
  const row = db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number };
  if (row.count === 0) {
    runSeed(db);
  }
}

const isMainModule = process.argv[1] !== undefined && import.meta.url === `file://${process.argv[1]}`;

if (isMainModule) {
  const dbPath = process.env.DB_PATH ?? 'db/app.db';
  const db = createConnection(dbPath);
  runSeed(db);
  console.log(`Seeded ${seedEvents.length} events and ${seedUsers.length} users into ${dbPath}`);
}
