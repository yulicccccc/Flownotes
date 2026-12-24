CREATE TABLE IF NOT EXISTS note_inbox (
  id TEXT PRIMARY KEY,
  revision INTEGER NOT NULL,
  tree TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS note_inbox_expiry ON note_inbox(expires);
