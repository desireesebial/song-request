import { getAdminClient, checkAuth, cors } from './_lib.js'

export default async function handler(req, res) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (!checkAuth(req)) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const db = getAdminClient()

    const [
      profilesRes,
      songsRes,
      activeSongsRes,
      queuePendingRes,
      queueAllRes,
      suggestionsRes,
      recentUsersRes,
    ] = await Promise.all([
      db.from('profiles').select('*', { count: 'exact', head: true }),
      db.from('songs').select('*', { count: 'exact', head: true }),
      db.from('songs').select('*', { count: 'exact', head: true }).eq('is_active', true),
      db.from('queue').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      db.from('queue').select('*', { count: 'exact', head: true }),
      db.from('suggestions').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      db.from('profiles').select('*', { count: 'exact', head: true })
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
    ])

    // Recent activity: last 10 queue items
    const { data: recentQueue } = await db
      .from('queue')
      .select('id, requester_name, note, status, created_at, songs(title, artist), user_id')
      .order('created_at', { ascending: false })
      .limit(10)

    // Map user_id → username
    const userIds = [...new Set((recentQueue || []).map(q => q.user_id).filter(Boolean))]
    let profileMap = {}
    if (userIds.length) {
      const { data: profiles } = await db.from('profiles').select('id, username').in('id', userIds)
      profileMap = Object.fromEntries((profiles || []).map(p => [p.id, p.username]))
    }

    const activity = (recentQueue || []).map(q => ({
      ...q,
      streamer_username: profileMap[q.user_id] || null,
    }))

    res.json({
      totalUsers: profilesRes.count ?? 0,
      totalSongs: songsRes.count ?? 0,
      activeSongs: activeSongsRes.count ?? 0,
      pendingQueue: queuePendingRes.count ?? 0,
      totalQueue: queueAllRes.count ?? 0,
      pendingSuggestions: suggestionsRes.count ?? 0,
      newUsersWeek: recentUsersRes.count ?? 0,
      recentActivity: activity,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
