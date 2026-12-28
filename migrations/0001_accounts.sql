CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL
);

CREATE TABLE sessions (
  hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE login_links (
  hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);

CREATE TABLE sends (
  kind TEXT NOT NULL,
  key TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE INDEX sends_by_key ON sends (kind, key, at);

-- Kept after an account is deleted; holds no e-mail.
CREATE TABLE signups (
  account_id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  returned_at TEXT
);
