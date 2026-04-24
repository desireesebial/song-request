import { createClient } from '@supabase/supabase-js'

export function getAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars')
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

export function checkAuth(req) {
  const secret = process.env.ADMIN_SECRET
  if (!secret) return false
  const auth = req.headers['authorization'] || ''
  return auth === `Bearer ${secret}`
}

export function cors(res) {
  // Restrict to your deployed origin — set ALLOWED_ORIGIN in Vercel env vars
  // e.g. https://your-app.vercel.app  (no trailing slash)
  const origin = process.env.ALLOWED_ORIGIN || null
  res.setHeader('Access-Control-Allow-Origin', origin || '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, PATCH, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type')
  if (origin) res.setHeader('Vary', 'Origin')
}
