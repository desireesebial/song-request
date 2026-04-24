# Song Request App — Setup Guide

## 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign up / log in.
2. Click **New Project**, choose a name (e.g. `song-requests`), set a strong database password, and pick a region close to you.
3. Wait for the project to finish provisioning (~1–2 minutes).

---

## 2. Run the SQL Schema

In your Supabase dashboard, go to **SQL Editor** → **New query**, paste the SQL below, and click **Run**.

```sql
-- ──────────────────────────────────────────────────────────────
-- TABLES
-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS settings (
  id                    INTEGER PRIMARY KEY DEFAULT 1,
  streamer_name         TEXT    NOT NULL DEFAULT 'Streamer',
  stream_title          TEXT    NOT NULL DEFAULT 'Song Requests Open!',
  accent_color          TEXT    NOT NULL DEFAULT '#a78bfa',
  accepting_requests    BOOLEAN NOT NULL DEFAULT true,
  max_requests_per_viewer INTEGER NOT NULL DEFAULT 3,
  auto_open_youtube     BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

-- Seed one row so the app always finds a settings record
INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS songs (
  id          UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT    NOT NULL,
  artist      TEXT    NOT NULL,
  language    TEXT    NOT NULL DEFAULT 'English',
  category    TEXT    NOT NULL DEFAULT 'Pop',
  source      TEXT,
  youtube_url TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS queue (
  id             UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id        UUID    NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  requester_name TEXT    NOT NULL,
  note           TEXT,
  status         TEXT    NOT NULL DEFAULT 'pending',
    -- allowed values: pending | playing | done | skipped
  position       INTEGER,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS queue_status_idx ON queue(status);
CREATE INDEX IF NOT EXISTS queue_position_idx ON queue(position);

-- ──────────────────────────────────────────────────────────────
-- REALTIME
-- Enable realtime on all three tables
-- ──────────────────────────────────────────────────────────────

ALTER PUBLICATION supabase_realtime ADD TABLE settings;
ALTER PUBLICATION supabase_realtime ADD TABLE songs;
ALTER PUBLICATION supabase_realtime ADD TABLE queue;

-- ──────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY (RLS)
-- ──────────────────────────────────────────────────────────────

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE songs    ENABLE ROW LEVEL SECURITY;
ALTER TABLE queue    ENABLE ROW LEVEL SECURITY;

-- settings: anyone can read; only authenticated (streamer) can write
CREATE POLICY "settings_read_public"
  ON settings FOR SELECT USING (true);

CREATE POLICY "settings_write_auth"
  ON settings FOR UPDATE USING (auth.role() = 'authenticated');

-- songs: anyone can read active songs; only authenticated can write
CREATE POLICY "songs_read_public"
  ON songs FOR SELECT USING (true);

CREATE POLICY "songs_insert_auth"
  ON songs FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "songs_update_auth"
  ON songs FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "songs_delete_auth"
  ON songs FOR DELETE USING (auth.role() = 'authenticated');

-- queue: anyone can read + insert; only authenticated can update/delete
CREATE POLICY "queue_read_public"
  ON queue FOR SELECT USING (true);

CREATE POLICY "queue_insert_public"
  ON queue FOR INSERT WITH CHECK (true);

CREATE POLICY "queue_update_auth"
  ON queue FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "queue_delete_auth"
  ON queue FOR DELETE USING (auth.role() = 'authenticated');
```

---

## 3. Set Up Environment Variables

In the project root, create a `.env` file:

```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

Find these values in your Supabase dashboard under **Project Settings → API**:
- **Project URL** → `VITE_SUPABASE_URL`
- **anon public** key → `VITE_SUPABASE_ANON_KEY`

> ⚠️ Never commit your `.env` file. It's already listed in `.gitignore` by Vite's default template — double-check before pushing.

---

## 4. Create the Streamer Account

Viewers **don't** need an account. You only need one account (yours).

1. In Supabase dashboard → **Authentication → Users → Invite user** (or **Add user**).
2. Enter your email and a strong password.
3. That's it — use these credentials at `/login` to access the dashboard.

> There is intentionally no sign-up form in the app. The `/login` page is for the streamer only.

---

## 5. Run Locally

```bash
cd song-request
npm install
npm run dev
```

- Viewer page: [http://localhost:5173](http://localhost:5173)
- Dashboard: [http://localhost:5173/dashboard](http://localhost:5173/dashboard)
- Login: [http://localhost:5173/login](http://localhost:5173/login)

---

## 6. Deploy

### Vercel (recommended)

```bash
npm install -g vercel
vercel
```

When prompted:
- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`

Then add the two environment variables in **Vercel → Project → Settings → Environment Variables**.

### Netlify

```bash
npm run build
```

Drag and drop the `dist/` folder at [app.netlify.com/drop](https://app.netlify.com/drop), or connect your GitHub repo and set:
- Build command: `npm run build`
- Publish directory: `dist`

Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Site settings → Environment variables**.

**Important:** Both Vercel and Netlify need a redirect rule so React Router works. Create a `public/_redirects` file (Netlify) or `vercel.json` (Vercel):

Netlify — `public/_redirects`:
```
/* /index.html 200
```

Vercel — `vercel.json`:
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

---

## 7. Upgrading an Existing Install

### From v1 (single-tenant) → v2 (multi-tenant)

Run the file `supabase/migration_v2.sql` in the Supabase SQL Editor. It:
- Creates the `profiles` table (username, display name, avatar)
- Adds `user_id` to `settings`, `songs`, `queue`, and `suggestions`
- Creates the `suggestions` table if it doesn't exist yet
- Updates all RLS policies for per-streamer isolation

After running the migration:
1. Log in to your dashboard — a **Set Up Your Page** modal will appear.
2. Choose your username (this becomes your viewer page URL: `yourapp.com/username`).
3. Share `yourapp.com/username` with your viewers instead of the root URL.

> **Note:** Existing song data (added before the migration) has `user_id = null`. You'll need to re-add your songs, or run an UPDATE query to assign them to your user ID after logging in once and noting your UUID from the Supabase dashboard.

### Add source column only (from very early installs)

```sql
ALTER TABLE songs ADD COLUMN IF NOT EXISTS source TEXT;
```

---

## 8. Using the OBS Overlay

1. Go to **Dashboard → Overlay tab**.
2. Configure background (transparent, dark, light, or custom color), columns, row count, font size, and accent color.
3. Click **Copy** to copy the generated URL.
4. In OBS: **Sources → Add → Browser**, paste the URL, set width ~500 and height ~600.
5. The overlay updates in realtime — no page refresh needed.
6. For a chroma-key / transparent background, choose **Transparent** and do *not* add a background color in OBS browser settings.

---

## 9. Sharing the Viewer Page

Each streamer gets their own viewer URL based on their username. After setting up your profile, share:
```
🎤 Song requests: https://your-app.vercel.app/your-username
```

Viewers can browse and filter songs, see the live queue, submit requests, and suggest new songs — no login needed. Your username is set in **Dashboard → Profile tab**.

---

## 8. Adding YouTube Links to Songs

After importing songs from the catalog or adding them manually, you'll want to paste in YouTube links so they appear on both the viewer page and dashboard.

### Method 1 — Edit individual songs
1. Go to **Dashboard → Songs tab**.
2. Find the song and click the **pencil (Edit) icon**.
3. Paste the YouTube URL into the **YouTube URL** field.
4. A thumbnail preview appears when the URL is valid.
5. Click **Save Changes**.

### Method 2 — Manual add form
When manually adding a new song, the form includes a **YouTube URL** field — paste it in right away.

### Accepted URL formats
Both of these work:
```
https://www.youtube.com/watch?v=dQw4w9WgXcQ
https://youtu.be/dQw4w9WgXcQ
```

### Tips
- Songs with a YouTube link show a **green dot** in the song table and a red YouTube icon on viewer cards.
- The **Up Next — YouTube Links** panel on the dashboard shows direct "Open" buttons for the next 5 queued songs with links.
- Enable **Auto-open YouTube on Play Now** in Settings so the link opens automatically when you play a song.
- The YouTube URL field in the edit modal shows a thumbnail preview so you can verify it's the right video before saving.
