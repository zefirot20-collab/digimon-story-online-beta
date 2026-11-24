CREATE TABLE IF NOT EXISTS tamers (
  id UUID PRIMARY KEY,
  username TEXT NOT NULL,
  username_key TEXT NOT NULL UNIQUE,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  save_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tamer_sessions (
  token_hash TEXT PRIMARY KEY,
  tamer_id UUID NOT NULL REFERENCES tamers(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS tamer_sessions_expiry_idx ON tamer_sessions (expires_at);

CREATE TABLE IF NOT EXISTS world_presence (
  tamer_id UUID PRIMARY KEY REFERENCES tamers(id) ON DELETE CASCADE,
  region_index SMALLINT NOT NULL CHECK (region_index BETWEEN 0 AND 7),
  x REAL NOT NULL,
  y REAL NOT NULL,
  look_id TEXT NOT NULL DEFAULT '',
  partner_sprite_id TEXT NOT NULL DEFAULT '',
  direction TEXT NOT NULL DEFAULT 'down',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE world_presence ADD COLUMN IF NOT EXISTS partner_sprite_id TEXT NOT NULL DEFAULT '';
ALTER TABLE world_presence DROP CONSTRAINT IF EXISTS world_presence_region_index_check;
ALTER TABLE world_presence ADD CONSTRAINT world_presence_region_index_check CHECK (region_index BETWEEN 0 AND 7);

CREATE INDEX IF NOT EXISTS world_presence_region_updated_idx ON world_presence (region_index, updated_at DESC);
