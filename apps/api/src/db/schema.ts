// All tables. Money columns are INTEGER yen (whole yen, no decimals).
// Ledger rows are only ever added, never edited.

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  full_name     TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS accounts (
  id             INTEGER PRIMARY KEY,
  user_id        INTEGER REFERENCES users(id),
  branch_code    TEXT NOT NULL,
  account_number TEXT NOT NULL,
  balance_yen    INTEGER NOT NULL DEFAULT 0,
  is_system      INTEGER NOT NULL DEFAULT 0,
  UNIQUE (branch_code, account_number),
  CHECK (is_system = 1 OR balance_yen >= 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_user ON accounts(user_id) WHERE user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS transfers (
  id              INTEGER PRIMARY KEY,
  type            TEXT NOT NULL CHECK (type IN ('OPENING_DEPOSIT', 'TRANSFER')),
  from_account_id INTEGER NOT NULL REFERENCES accounts(id),
  to_account_id   INTEGER NOT NULL REFERENCES accounts(id),
  amount_yen      INTEGER NOT NULL CHECK (amount_yen > 0),
  idempotency_key TEXT,
  created_at      TEXT NOT NULL,
  UNIQUE (from_account_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id            INTEGER PRIMARY KEY,
  transfer_id   INTEGER NOT NULL REFERENCES transfers(id),
  account_id    INTEGER NOT NULL REFERENCES accounts(id),
  direction     TEXT NOT NULL CHECK (direction IN ('DEBIT', 'CREDIT')),
  amount_yen    INTEGER NOT NULL CHECK (amount_yen > 0),
  balance_after INTEGER NOT NULL,
  created_at    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ledger_account_time ON ledger_entries(account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_transfer ON ledger_entries(transfer_id);

CREATE TABLE IF NOT EXISTS notifications (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  type        TEXT NOT NULL CHECK (type IN ('MONEY_RECEIVED', 'ACCOUNT_OPENED')),
  message     TEXT NOT NULL,
  amount_yen  INTEGER NOT NULL,
  transfer_id INTEGER REFERENCES transfers(id),
  created_at  TEXT NOT NULL,
  read_at     TEXT
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read_at, created_at DESC);
`;
