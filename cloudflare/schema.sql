-- One small, shared simulation ledger. The revision makes writes conditional.
CREATE TABLE IF NOT EXISTS demo_ledger (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision INTEGER NOT NULL,
  value TEXT NOT NULL CHECK (json_valid(value))
);
