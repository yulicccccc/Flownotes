-- Each commit is an immutable catalog. Multiple commits can share a map body.
CREATE TABLE IF NOT EXISTS graph_commits (
  seq INTEGER PRIMARY KEY,
  stamp INTEGER NOT NULL UNIQUE,
  total INTEGER NOT NULL,
  catalog TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS graph_peak ON graph_commits(total DESC,seq DESC);
CREATE TABLE IF NOT EXISTS graph_parts (
  digest TEXT NOT NULL,
  part INTEGER NOT NULL,
  body TEXT NOT NULL,
  PRIMARY KEY(digest,part)
) WITHOUT ROWID;
