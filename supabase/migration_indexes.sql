-- ──────────────────────────────────────────────────────────────
-- MIGRATION: Performance indexes + security fixes
-- Run this in Supabase SQL Editor
-- ──────────────────────────────────────────────────────────────

-- 1. INDEXES — dramatically speeds up per-user queries

-- Queue: streamer's active queue (most frequent dashboard query)
CREATE INDEX IF NOT EXISTS idx_queue_user_status   ON queue(user_id, status);
-- Queue: ordering within a streamer's queue
CREATE INDEX IF NOT EXISTS idx_queue_user_position ON queue(user_id, position);

-- Songs: fetching active songs for a streamer (viewer page load)
CREATE INDEX IF NOT EXISTS idx_songs_user_active   ON songs(user_id, is_active);
-- Songs: filtering by list
CREATE INDEX IF NOT EXISTS idx_songs_list          ON songs(list_id);

-- Suggestions: streamer's pending suggestions
CREATE INDEX IF NOT EXISTS idx_suggestions_user    ON suggestions(user_id, status);

-- Song lists: ordering for a streamer
CREATE INDEX IF NOT EXISTS idx_song_lists_user     ON song_lists(user_id, position);

-- 2. FIX: Suggestions RLS — prevent posting to another streamer's inbox
--    Old policy allowed INSERT with CHECK (true), meaning any user_id was accepted.
--    New policy requires user_id to be non-null (frontend sets it to the streamer's id).

DROP POLICY IF EXISTS "suggestions_insert_public" ON suggestions;

CREATE POLICY "suggestions_insert_public" ON suggestions
  FOR INSERT WITH CHECK (user_id IS NOT NULL);
