-- ──────────────────────────────────────────────────────────────
-- MIGRATION: Security hardening
-- Run this in Supabase SQL Editor
-- ──────────────────────────────────────────────────────────────


-- ── FIX #1: is_visible enforced at the database level ─────────
-- Old policy allowed reading ALL song lists regardless of is_visible.
-- New policy: public can only see visible lists; owners see all.

DROP POLICY IF EXISTS "song_lists_read_public" ON song_lists;

CREATE POLICY "song_lists_read_public" ON song_lists
  FOR SELECT USING (is_visible = true OR auth.uid() = user_id);


-- ── FIX #2: Suggestions — prevent cross-streamer spam ─────────
-- Old policy: INSERT WITH CHECK (user_id IS NOT NULL)
-- Anyone could submit a suggestion with any user_id, spamming
-- a different streamer's inbox.
-- New policy: user_id must exist in profiles (real streamer).

DROP POLICY IF EXISTS "suggestions_insert_public" ON suggestions;

CREATE POLICY "suggestions_insert_public" ON suggestions
  FOR INSERT WITH CHECK (
    user_id IS NOT NULL
    AND EXISTS (SELECT 1 FROM profiles WHERE id = user_id)
  );


-- ── FIX #3: Server-side request limit enforcement ─────────────
-- The max_requests_per_viewer setting was only checked in the
-- browser (localStorage). Any viewer could bypass it by clearing
-- storage or calling the API directly.
-- This trigger enforces the limit at the database level.

CREATE OR REPLACE FUNCTION enforce_request_limit()
RETURNS TRIGGER AS $$
DECLARE
  v_limit INTEGER;
  v_count INTEGER;
BEGIN
  -- Look up the streamer's configured limit (default 3)
  SELECT COALESCE(max_requests_per_viewer, 3)
    INTO v_limit
    FROM settings
   WHERE user_id = NEW.user_id
   LIMIT 1;

  IF v_limit IS NULL THEN
    v_limit := 3;
  END IF;

  -- Count this viewer's active requests for this streamer
  SELECT COUNT(*)
    INTO v_count
    FROM queue
   WHERE user_id       = NEW.user_id
     AND requester_name = NEW.requester_name
     AND status         IN ('pending', 'playing');

  IF v_count >= v_limit THEN
    RAISE EXCEPTION 'Request limit reached: % requests allowed per viewer', v_limit;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_enforce_request_limit ON queue;

CREATE TRIGGER trg_enforce_request_limit
  BEFORE INSERT ON queue
  FOR EACH ROW
  EXECUTE FUNCTION enforce_request_limit();


-- ── FIX #4: Rate-limit viewer suggestions (5 per viewer/day) ──
-- No rate limiting meant a script could spam thousands of
-- suggestions per second via the public insert policy.

CREATE OR REPLACE FUNCTION enforce_suggestion_rate()
RETURNS TRIGGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*)
    INTO v_count
    FROM suggestions
   WHERE user_id        = NEW.user_id
     AND requester_name = NEW.requester_name
     AND created_at     > NOW() - INTERVAL '24 hours';

  IF v_count >= 5 THEN
    RAISE EXCEPTION 'Too many suggestions. Please wait before submitting more.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_enforce_suggestion_rate ON suggestions;

CREATE TRIGGER trg_enforce_suggestion_rate
  BEFORE INSERT ON suggestions
  FOR EACH ROW
  EXECUTE FUNCTION enforce_suggestion_rate();


-- ── FIX #5: Song deduplication ────────────────────────────────
-- Nothing prevented a streamer from adding the same song twice.
-- This unique index uses LOWER() so "Idol" and "idol" are treated
-- as the same song for the same streamer.
-- NOTE: if you have existing duplicates, remove them first with:
--   DELETE FROM songs a USING songs b
--   WHERE a.id > b.id
--     AND a.user_id = b.user_id
--     AND LOWER(a.title)  = LOWER(b.title)
--     AND LOWER(a.artist) = LOWER(b.artist);

CREATE UNIQUE INDEX IF NOT EXISTS songs_user_title_artist_unique
  ON songs (user_id, LOWER(title), LOWER(artist));
