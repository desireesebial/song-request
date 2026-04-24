import { getAdminClient, checkAuth, cors } from './_lib.js'

export default async function handler(req, res) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (!checkAuth(req)) return res.status(401).json({ error: 'Unauthorized' })

  const db = getAdminClient()

  try {
    if (req.method === 'GET') {
      const { search = '', page = '1', limit = '50' } = req.query
      const offset = (parseInt(page) - 1) * parseInt(limit)

      const safeSearch = search.replace(/[,()]/g, '').slice(0, 100)
      let query = db.from('profiles').select('*').order('created_at', { ascending: false })
      if (safeSearch) query = query.or(`username.ilike.%${safeSearch}%,display_name.ilike.%${safeSearch}%`)
      const { data: profiles, error } = await query.range(offset, offset + parseInt(limit) - 1)
      if (error) throw error

      const ids = (profiles || []).map(p => p.id)
      if (!ids.length) return res.json({ users: [], total: 0 })

      const [songData, activeSongData, queueData, settingsData] = await Promise.all([
        db.from('songs').select('user_id').in('user_id', ids),
        db.from('songs').select('user_id').in('user_id', ids).eq('is_active', true),
        db.from('queue').select('user_id').in('user_id', ids).eq('status', 'pending'),
        db.from('settings').select('user_id, accepting_requests, streamer_name').in('user_id', ids),
      ])

      const songCounts = {}
      const activeCounts = {}
      const queueCounts = {}
      const settingsMap = {}

      for (const s of songData.data || []) songCounts[s.user_id] = (songCounts[s.user_id] || 0) + 1
      for (const s of activeSongData.data || []) activeCounts[s.user_id] = (activeCounts[s.user_id] || 0) + 1
      for (const q of queueData.data || []) queueCounts[q.user_id] = (queueCounts[q.user_id] || 0) + 1
      for (const s of settingsData.data || []) settingsMap[s.user_id] = s

      const users = profiles.map(p => ({
        ...p,
        song_count: songCounts[p.id] || 0,
        active_song_count: activeCounts[p.id] || 0,
        pending_queue: queueCounts[p.id] || 0,
        accepting_requests: settingsMap[p.id]?.accepting_requests ?? null,
        streamer_name: settingsMap[p.id]?.streamer_name || null,
      }))

      let countQuery = db.from('profiles').select('*', { count: 'exact', head: true })
      if (safeSearch) countQuery = countQuery.or(`username.ilike.%${safeSearch}%,display_name.ilike.%${safeSearch}%`)
      const { count } = await countQuery
      res.json({ users, total: count ?? users.length })

    } else if (req.method === 'DELETE') {
      const { id } = req.query
      if (!id) return res.status(400).json({ error: 'Missing id' })

      // Delete all user data in order (foreign key constraints)
      await db.from('queue').delete().eq('user_id', id)
      await db.from('suggestions').delete().eq('user_id', id)
      await db.from('songs').delete().eq('user_id', id)
      await db.from('song_lists').delete().eq('user_id', id)
      await db.from('settings').delete().eq('user_id', id)
      await db.from('profiles').delete().eq('id', id)
      // Delete auth user (requires service role)
      await db.auth.admin.deleteUser(id)

      res.json({ success: true })
    } else {
      res.status(405).json({ error: 'Method not allowed' })
    }
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
