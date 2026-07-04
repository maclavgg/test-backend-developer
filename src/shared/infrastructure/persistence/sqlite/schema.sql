CREATE TABLE IF NOT EXISTS events (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  event_date  TEXT NOT NULL,          -- ISO 8601 UTC; sorts lexicographically
  location    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id   TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS attendances (
  user_id  TEXT NOT NULL,
  event_id TEXT NOT NULL,
  status   TEXT NOT NULL CHECK (status IN ('confirmed','declined')),
  PRIMARY KEY (user_id, event_id),
  FOREIGN KEY (event_id) REFERENCES events(id),
  FOREIGN KEY (user_id)  REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_attendances_event ON attendances (event_id);
