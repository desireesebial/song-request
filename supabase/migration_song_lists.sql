-- ──────────────────────────────────────────────────────────────
-- MIGRATION: Song Lists / Libraries
-- Run this in Supabase SQL Editor
-- ──────────────────────────────────────────────────────────────

-- 1. SONG_LISTS TABLE
CREATE TABLE IF NOT EXISTS song_lists (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  name       TEXT        NOT NULL DEFAULT 'New List',
  is_visible BOOLEAN     NOT NULL DEFAULT true,
  position   INTEGER     NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE song_lists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "song_lists_read_public" ON song_lists FOR SELECT USING (true);
CREATE POLICY "song_lists_insert_own"  ON song_lists FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "song_lists_update_own"  ON song_lists FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "song_lists_delete_own"  ON song_lists FOR DELETE USING (auth.uid() = user_id);

-- 2. Add list_id to songs (nullable — songs with no list appear in "All Songs")
ALTER TABLE songs ADD COLUMN IF NOT EXISTS list_id UUID REFERENCES song_lists(id) ON DELETE SET NULL;

-- 3. Enable realtime for song_lists
ALTER PUBLICATION supabase_realtime ADD TABLE song_lists;
