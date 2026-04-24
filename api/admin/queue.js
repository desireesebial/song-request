import { getAdminClient, checkAuth, cors } from './_lib.js'

export default async function handler(req, res) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (!checkAuth(req)) return res.status(401).json({ error: 'Unauthorized' })

  const db = getAdminClient()

  try {
    if (req.method === 'GET') {
      const { status = '', streamer = '', page = '1', limit = '100' } = req.query
      const offset = (parseInt(page) - 1) * parseInt(limit)

      let query = db.from('queue')
        .select('*, songs(title, artist, youtube_url)')
        .order('created_at', { ascending: false })
      if (status) query = query.eq('status', status)
      if (streamer) query = query.eq('user_id', streamer)

      const { data: items, error } = await query.range(offset, offset + parseInt(limit) - 1)
      if (error) throw error

      const userIds = [...new Set((items || []).map(q => q.user_id).filter(Boolean))]
      let profileMap = {}
      if (userIds.length) {
        const { data: profiles } = await db.from('profiles').select('id, username').in('id', userIds)
        profileMap = Object.fromEntries((profiles || []).map(p => [p.id, p]))
      }

      const result = (items || []).map(q => ({ ...q, streamer: profileMap[q.user_id] || null }))
      let countQuery = db.from('queue').select('*', { count: 'exact', head: true })
      if (status) countQuery = countQuery.eq('status', status)
      if (streamer) countQuery = countQuery.eq('user_id', streamer)
      const { count } = await countQuery
      res.json({ items: result, total: count ?? result.length })

    } else if (req.method === 'DELETE') {
      const { id } = req.query
      if (!id) return res.status(400).json({ error: 'Missing id' })
      const { error } = await db.from('queue').delete().eq('id', id)
      if (error) throw error
      res.json({ success: true })

    } else {
      res.status(405).json({ error: 'Method not allowed' })
    }
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
