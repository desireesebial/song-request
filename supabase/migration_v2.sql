-- ──────────────────────────────────────────────────────────────
-- MIGRATION v2 — Multi-tenancy + Per-streamer data isolation
-- Run this in Supabase SQL Editor (after the original schema)
-- ──────────────────────────────────────────────────────────────

-- 1. PROFILES TABLE  (username → user_id lookup for viewer pages)
CREATE TABLE IF NOT EXISTS profiles (
  id           UUID        PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  username     TEXT        UNIQUE NOT NULL,
  display_name TEXT,
  avatar_url   TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_read_public"  ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert_own"   ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own"   ON profiles FOR UPDATE USING (auth.uid() = id);

-- 2. SETTINGS — add user_id + suggestion_prompt
ALTER TABLE settings ADD COLUMN IF NOT EXISTS user_id          UUID REFERENCES auth.users ON DELETE CASCADE;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS suggestion_prompt TEXT;

-- unique per streamer
ALTER TABLE settings DROP CONSTRAINT IF EXISTS settings_user_id_unique;
ALTER TABLE settings ADD  CONSTRAINT settings_user_id_unique UNIQUE (user_id);

-- replace global write policy with per-user
DROP POLICY IF EXISTS "settings_write_auth"  ON settings;
DROP POLICY IF EXISTS "settings_insert_own"  ON settings;
DROP POLICY IF EXISTS "settings_update_own"  ON settings;
CREATE POLICY "settings_insert_own" ON settings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "settings_update_own" ON settings FOR UPDATE USING  (auth.uid() = user_id);

-- 3. SONGS — add user_id
ALTER TABLE songs ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users ON DELETE CASCADE;

DROP POLICY IF EXISTS "songs_insert_auth" ON songs;
DROP POLICY IF EXISTS "songs_update_auth" ON songs;
DROP POLICY IF EXISTS "songs_delete_auth" ON songs;
DROP POLICY IF EXISTS "songs_insert_own"  ON songs;
DROP POLICY IF EXISTS "songs_update_own"  ON songs;
DROP POLICY IF EXISTS "songs_delete_own"  ON songs;
CREATE POLICY "songs_insert_own" ON songs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "songs_update_own" ON songs FOR UPDATE USING  (auth.uid() = user_id);
CREATE POLICY "songs_delete_own" ON songs FOR DELETE USING  (auth.uid() = user_id);

-- 4. QUEUE — add user_id
ALTER TABLE queue ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users ON DELETE CASCADE;

DROP POLICY IF EXISTS "queue_update_auth" ON queue;
DROP POLICY IF EXISTS "queue_delete_auth" ON queue;
DROP POLICY IF EXISTS "queue_update_own"  ON queue;
DROP POLICY IF EXISTS "queue_delete_own"  ON queue;
CREATE POLICY "queue_update_own" ON queue FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "queue_delete_own" ON queue FOR DELETE USING (auth.uid() = user_id);

-- 5. SUGGESTIONS TABLE
CREATE TABLE IF NOT EXISTS suggestions (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID        REFERENCES auth.users ON DELETE CASCADE,
  requester_name TEXT        NOT NULL,
  song_title     TEXT        NOT NULL,
  song_artist    TEXT,
  message        TEXT,
  status         TEXT        NOT NULL DEFAULT 'pending',
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- if suggestions already existed without user_id
ALTER TABLE suggestions ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users ON DELETE CASCADE;

ALTER TABLE suggestions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "suggestions_insert_public" ON suggestions;
DROP POLICY IF EXISTS "suggestions_select_own"    ON suggestions;
DROP POLICY IF EXISTS "suggestions_update_own"    ON suggestions;
DROP POLICY IF EXISTS "suggestions_delete_own"    ON suggestions;
CREATE POLICY "suggestions_insert_public" ON suggestions FOR INSERT WITH CHECK (true);
CREATE POLICY "suggestions_select_own"    ON suggestions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "suggestions_update_own"    ON suggestions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "suggestions_delete_own"    ON suggestions FOR DELETE USING (auth.uid() = user_id);

-- 6. REALTIME for new tables
ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE suggestions;
