-- Separate from all historical simulations. One row per entity.
CREATE TABLE IF NOT EXISTS growth_records (
  kind TEXT NOT NULL,
  position INTEGER NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY (kind, position)
);
CREATE UNIQUE INDEX IF NOT EXISTS growth_identity ON growth_records(json_extract(payload,'$.key')) WHERE kind='account';
