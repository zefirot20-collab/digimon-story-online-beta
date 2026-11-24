ALTER TABLE world_presence DROP CONSTRAINT IF EXISTS world_presence_region_index_check;
ALTER TABLE world_presence ADD CONSTRAINT world_presence_region_index_check CHECK (region_index BETWEEN 0 AND 9);

ALTER TABLE world_chat_messages DROP CONSTRAINT IF EXISTS world_chat_messages_region_index_check;
ALTER TABLE world_chat_messages ADD CONSTRAINT world_chat_messages_region_index_check CHECK (region_index BETWEEN 0 AND 9);
