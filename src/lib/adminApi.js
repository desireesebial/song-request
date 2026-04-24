const BASE = '/api/admin'

function headers(token) {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
}

async function request(token, path, method = 'GET', query = {}, body = null) {
  const params = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== '' && v != null))
  const url = `${BASE}${path}${params.toString() ? '?' + params : ''}`
  const opts = { method, headers: headers(token) }
  if (body != null) opts.body = JSON.stringify(body)
  const res = await fetch(url, opts)
  const json = await res.json()
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`)
  return json
}

async function del(token, path, id) {
  return request(token, path, 'DELETE', { id })
}

export const adminApi = {
  verifyToken: (token) => request(token, '/stats'),
  stats: (token) => request(token, '/stats'),
  users: (token, query = {}) => request(token, '/users', 'GET', query),
  deleteUser: (token, id) => del(token, '/users', id),
  songs: (token, query = {}) => request(token, '/songs', 'GET', query),
  deleteSong: (token, id) => del(token, '/songs', id),
  toggleSong: (token, id, is_active) => request(token, '/songs', 'PATCH', { id }, { is_active }),
  queue: (token, query = {}) => request(token, '/queue', 'GET', query),
  deleteQueueItem: (token, id) => del(token, '/queue', id),
  suggestions: (token, query = {}) => request(token, '/suggestions', 'GET', query),
  deleteSuggestion: (token, id) => del(token, '/suggestions', id),
  recommendations: (token, days = 30) => request(token, '/recommendations', 'GET', { days }),
}
