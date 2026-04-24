import { getAdminClient, checkAuth, cors } from './_lib.js'

// ─── Scoring ──────────────────────────────────────────────────────────────────
//
// YouTube-inspired signals mapped to song requests:
//
//  1. VELOCITY      — what fraction of all-time requests came in the recent
//                     window, normalised against a 180-day baseline.
//                     Songs surging lately score higher (like YouTube's
//                     "watch rate acceleration").
//
//  2. COMPLETION    — done / (done + skipped) across all time.
//                     Mirrors YouTube's "satisfaction" signal: did the
//                     streamer actually play the song or skip it?
//
//  3. CROSS-APPEAL  — log-scaled count of distinct streamers who have had
//                     it requested. Mirrors YouTube's "recommended from
//                     non-subscribers" signal: universally liked content
//                     scores better than niche favourites.
//
//  4. COMPOSITE SCORE
//     score = (recent * 0.55 + alltime * 0.10)
//           × (1 + completion_rate)          ← satisfaction multiplier
//           × (1 + cross_appeal_norm)        ← breadth multiplier
//           × min(√velocity, 3)              ← velocity boost, capped at 3×
//
// Tags (a song can have multiple):
//  trending    — high recent count + velocity ≥ 1.2
//  rising      — velocity ≥ 2.0, at least 3 recent requests (new momentum)
//  gem         — completion ≥ 70 %, all-time count 3–30 (quality over qty)
//  crowd_fave  — all-time count ≥ 15 AND completion ≥ 50 % (proven hit)
//  cross       — requested by 3+ distinct streamers

const BASELINE_DAYS = 180

function scoreAndCategorize(recentItems, allItems, periodDays) {
  // ── Aggregate recent period ───────────────────────────────────────────────
  const recentMap = {}
  for (const item of recentItems || []) {
    if (!item.songs?.title) continue
    const key = `${item.songs.title.toLowerCase().trim()}|||${item.songs.artist.toLowerCase().trim()}`
    if (!recentMap[key]) {
      recentMap[key] = {
        title: item.songs.title,
        artist: item.songs.artist,
        language: item.songs.language || null,
        category: item.songs.category || null,
        youtube_url: item.songs.youtube_url || null,
        recent_count: 0,
        recent_done: 0,
        recent_streamer_ids: new Set(),
      }
    }
    recentMap[key].recent_count++
    if (item.status === 'done') recentMap[key].recent_done++
    if (item.user_id) recentMap[key].recent_streamer_ids.add(item.user_id)
  }

  // ── Aggregate all-time ────────────────────────────────────────────────────
  const allMap = {}
  for (const item of allItems || []) {
    if (!item.songs?.title) continue
    const key = `${item.songs.title.toLowerCase().trim()}|||${item.songs.artist.toLowerCase().trim()}`
    if (!allMap[key]) {
      allMap[key] = { alltime_count: 0, alltime_done: 0, alltime_skipped: 0, alltime_streamer_ids: new Set() }
    }
    allMap[key].alltime_count++
    if (item.status === 'done') allMap[key].alltime_done++
    if (item.status === 'skipped') allMap[key].alltime_skipped++
    if (item.user_id) allMap[key].alltime_streamer_ids.add(item.user_id)
  }

  // ── Score every song that appeared in the recent window ───────────────────
  const songs = []

  for (const [key, r] of Object.entries(recentMap)) {
    const a = allMap[key] ?? {
      alltime_count: r.recent_count,
      alltime_done: r.recent_done,
      alltime_skipped: 0,
      alltime_streamer_ids: r.recent_streamer_ids,
    }

    const recent_count   = r.recent_count
    const alltime_count  = a.alltime_count
    const streamer_count = a.alltime_streamer_ids.size

    // Completion rate: played / (played + skipped), ignore still-pending
    const decided = a.alltime_done + a.alltime_skipped
    const completion_rate = decided > 0 ? a.alltime_done / decided : 0.5 // neutral prior

    // Velocity: recent share of lifetime, normalised to baseline window
    const velocity = alltime_count > 0
      ? (recent_count / alltime_count) * (BASELINE_DAYS / periodDays)
      : 1

    // Cross-appeal: log-scaled, normalises roughly to 0–1 for 1–20 streamers
    const cross_appeal_norm = Math.min(Math.log2(streamer_count + 2) / Math.log2(22), 1)

    // Composite score
    const score = (recent_count * 0.55 + alltime_count * 0.10)
      * (1 + completion_rate)
      * (1 + cross_appeal_norm)
      * Math.min(Math.sqrt(Math.max(velocity, 0.01)), 3)

    // ── Tags ────────────────────────────────────────────────────────────────
    const tags = []
    if (recent_count >= 5 && velocity >= 1.2)                            tags.push('trending')
    if (velocity >= 2.0 && recent_count >= 3 && alltime_count <= 30)     tags.push('rising')
    if (completion_rate >= 0.70 && alltime_count >= 3 && alltime_count <= 30) tags.push('gem')
    if (alltime_count >= 15 && completion_rate >= 0.50)                  tags.push('crowd_fave')
    if (streamer_count >= 3)                                              tags.push('cross')

    songs.push({
      title:           r.title,
      artist:          r.artist,
      language:        r.language,
      category:        r.category,
      youtube_url:     r.youtube_url,
      recent_count,
      alltime_count,
      completion_pct:  Math.round(completion_rate * 100),
      streamer_count,
      velocity:        Math.round(velocity * 10) / 10,
      score:           Math.round(score * 10) / 10,
      tags,
    })
  }

  return songs.sort((a, b) => b.score - a.score)
}

// ─── Handler ──────────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (!checkAuth(req)) return res.status(401).json({ error: 'Unauthorized' })

  const db = getAdminClient()

  try {
    const days  = parseInt(req.query.days || '30')
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

    const [queueRes, allQueueRes, suggestionsRes, profilesRes] = await Promise.all([
      // Recent window — includes skipped so we can measure completion
      db.from('queue')
        .select('song_id, status, user_id, created_at, songs(title, artist, language, category, youtube_url)')
        .gte('created_at', since)
        .limit(5000),
      // All-time — includes skipped for same reason
      db.from('queue')
        .select('song_id, status, user_id, songs(title, artist, language, category, youtube_url)')
        .limit(10000),
      // Pending viewer suggestions
      db.from('suggestions')
        .select('song_title, song_artist, created_at')
        .eq('status', 'pending')
        .limit(2000),
      db.from('profiles').select('id, username, display_name'),
    ])

    const profileMap = Object.fromEntries((profilesRes.data || []).map(p => [p.id, p]))

    // ── Score all songs ──────────────────────────────────────────────────────
    const scored = scoreAndCategorize(queueRes.data, allQueueRes.data, days)

    // ── Derived lists ────────────────────────────────────────────────────────

    // Top 20 by composite score (the "For You" shelf)
    const recommended = scored.slice(0, 20)

    // Rising: high velocity, still growing, not yet mainstream
    const rising = scored
      .filter(s => s.tags.includes('rising'))
      .slice(0, 10)

    // Hidden gems: high completion, modest volume
    const gems = scored
      .filter(s => s.tags.includes('gem'))
      .sort((a, b) => b.completion_pct - a.completion_pct)
      .slice(0, 10)

    // ── Streamer activity ────────────────────────────────────────────────────
    const streamerActivity = {}
    for (const item of (queueRes.data || [])) {
      if (!item.user_id || item.status === 'skipped') continue
      if (!streamerActivity[item.user_id]) {
        const p = profileMap[item.user_id]
        streamerActivity[item.user_id] = {
          user_id: item.user_id,
          username: p?.username || 'unknown',
          display_name: p?.display_name || null,
          request_count: 0,
        }
      }
      streamerActivity[item.user_id].request_count++
    }
    const topStreamers = Object.values(streamerActivity)
      .sort((a, b) => b.request_count - a.request_count)
      .slice(0, 10)

    // ── Most suggested (pending viewer suggestions) ───────────────────────
    const suggestionMap = {}
    for (const s of (suggestionsRes.data || [])) {
      if (!s.song_title) continue
      const key = `${s.song_title.toLowerCase().trim()}|||${(s.song_artist || '').toLowerCase().trim()}`
      if (!suggestionMap[key]) suggestionMap[key] = { title: s.song_title, artist: s.song_artist || null, count: 0, latest: s.created_at }
      suggestionMap[key].count++
      if (s.created_at > suggestionMap[key].latest) suggestionMap[key].latest = s.created_at
    }
    const topSuggested = Object.values(suggestionMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 15)

    // ── Meta ─────────────────────────────────────────────────────────────────
    const periodItems  = (queueRes.data  || []).filter(i => i.status !== 'skipped')
    const alltimeItems = (allQueueRes.data || []).filter(i => i.status !== 'skipped')

    res.json({
      recommended,
      rising,
      gems,
      topSuggested,
      topStreamers,
      meta: {
        totalRequestsPeriod:  periodItems.length,
        totalRequestsAllTime: alltimeItems.length,
        periodDays: days,
        scoredSongs: scored.length,
      },
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
