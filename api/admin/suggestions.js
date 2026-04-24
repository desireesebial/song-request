import { getAdminClient, checkAuth, cors } from './_lib.js'

export default async function handler(req, res) {
  cors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (!checkAuth(req)) return res.status(401).json({ error: 'Unauthorized' })

  const db = getAdminClient()

  try {
    if (req.method === 'GET') {
      const { status = '', page = '1', limit = '100' } = req.query
      const offset = (parseInt(page) - 1) * parseInt(limit)

      let query = db.from('suggestions').select('*').order('created_at', { ascending: false })
      if (status) query = query.eq('status', status)

      const { data: items, error } = await query.range(offset, offset + parseInt(limit) - 1)
      if (error) throw error

      const userIds = [...new Set((items || []).map(s => s.user_id).filter(Boolean))]
      let profileMap = {}
      if (userIds.length) {
        const { data: profiles } = await db.from('profiles').select('id, username').in('id', userIds)
        profileMap = Object.fromEntries((profiles || []).map(p => [p.id, p]))
      }

      const result = (items || []).map(s => ({ ...s, streamer: profileMap[s.user_id] || null }))
      let countQuery = db.from('suggestions').select('*', { count: 'exact', head: true })
      if (status) countQuery = countQuery.eq('status', status)
      const { count } = await countQuery
      res.json({ suggestions: result, total: count ?? result.length })

    } else if (req.method === 'DELETE') {
      const { id } = req.query
      if (!id) return res.status(400).json({ error: 'Missing id' })
      const { error } = await db.from('suggestions').delete().eq('id', id)
      if (error) throw error
      res.json({ success: true })

    } else {
      res.status(405).json({ error: 'Method not allowed' })
    }
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
