ALTER TABLE world_presence DROP CONSTRAINT IF EXISTS world_presence_region_index_check;
ALTER TABLE world_presence ADD CONSTRAINT world_presence_region_index_check CHECK (region_index BETWEEN 0 AND 7);

CREATE TABLE IF NOT EXISTS world_chat_messages (
  id BIGSERIAL PRIMARY KEY,
  tamer_id UUID NOT NULL REFERENCES tamers(id) ON DELETE CASCADE,
  region_index SMALLINT NOT NULL CHECK (region_index BETWEEN 0 AND 5),
  message VARCHAR(180) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS world_chat_region_id_idx ON world_chat_messages (region_index, id DESC);
