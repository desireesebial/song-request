import { getAdminClient, checkAuth, cors } from './_lib.js'

export default async function handler(req, res) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (!checkAuth(req)) return res.status(401).json({ error: 'Unauthorized' })

  const db = getAdminClient()

  try {
    if (req.method === 'GET') {
      const { search = '', language = '', category = '', streamer = '', page = '1', limit = '100' } = req.query
      const offset = (parseInt(page) - 1) * parseInt(limit)

      // Sanitize search: strip PostgREST filter-syntax chars to prevent filter injection
      const safeSearch = search.replace(/[,()]/g, '').slice(0, 100)
      let query = db.from('songs').select('*').order('created_at', { ascending: false })
      if (safeSearch) query = query.or(`title.ilike.%${safeSearch}%,artist.ilike.%${safeSearch}%`)
      if (language) query = query.eq('language', language)
      if (category) query = query.eq('category', category)
      if (streamer) query = query.eq('user_id', streamer)

      const { data: songs, error } = await query.range(offset, offset + parseInt(limit) - 1)
      if (error) throw error

      const userIds = [...new Set((songs || []).map(s => s.user_id).filter(Boolean))]
      let profileMap = {}
      if (userIds.length) {
        const { data: profiles } = await db.from('profiles').select('id, username, display_name').in('id', userIds)
        profileMap = Object.fromEntries((profiles || []).map(p => [p.id, p]))
      }

      const result = (songs || []).map(s => ({ ...s, streamer: profileMap[s.user_id] || null }))
      let countQuery = db.from('songs').select('*', { count: 'exact', head: true })
      if (safeSearch) countQuery = countQuery.or(`title.ilike.%${safeSearch}%,artist.ilike.%${safeSearch}%`)
      if (language) countQuery = countQuery.eq('language', language)
      if (category) countQuery = countQuery.eq('category', category)
      if (streamer) countQuery = countQuery.eq('user_id', streamer)
      const { count } = await countQuery
      res.json({ songs: result, total: count ?? result.length })

    } else if (req.method === 'DELETE') {
      const { id } = req.query
      if (!id) return res.status(400).json({ error: 'Missing id' })
      // Remove from queue first
      await db.from('queue').delete().eq('song_id', id)
      const { error } = await db.from('songs').delete().eq('id', id)
      if (error) throw error
      res.json({ success: true })

    } else if (req.method === 'PATCH') {
      const { id } = req.query
      if (!id) return res.status(400).json({ error: 'Missing id' })
      const { is_active } = req.body || {}
      const { error } = await db.from('songs').update({ is_active }).eq('id', id)
      if (error) throw error
      res.json({ success: true })

    } else {
      res.status(405).json({ error: 'Method not allowed' })
    }
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
