/**
 * Standalone Express server
 * - Wraps all /api/admin/* handlers (same code as Vercel functions)
 * - Serves the built React app (dist/) in production
 * - Works locally and on any Node.js host (Railway, Render, Fly.io, etc.)
 *
 * Dev:        npm run dev:full   (Vite on :5173 + API on :3001)
 * Production: npm run build && npm start
 */

import 'dotenv/config'
import express from 'express'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

import statsHandler          from './api/admin/stats.js'
import usersHandler          from './api/admin/users.js'
import songsHandler          from './api/admin/songs.js'
import queueHandler          from './api/admin/queue.js'
import suggestionsHandler    from './api/admin/suggestions.js'
import recommendationsHandler from './api/admin/recommendations.js'

const app  = express()
const PORT = process.env.PORT || 3001
const __dirname = dirname(fileURLToPath(import.meta.url))

// Parse JSON bodies (Vercel does this automatically; Express needs it explicit)
app.use(express.json())

// ── Admin API routes ──────────────────────────────────────────────────────────
// Each handler already handles CORS + auth internally (via _lib.js)
app.all('/api/admin/stats',            statsHandler)
app.all('/api/admin/users',            usersHandler)
app.all('/api/admin/songs',            songsHandler)
app.all('/api/admin/queue',            queueHandler)
app.all('/api/admin/suggestions',      suggestionsHandler)
app.all('/api/admin/recommendations',  recommendationsHandler)

// ── Serve built frontend in production ────────────────────────────────────────
if (process.env.NODE_ENV === 'production') {
  const distDir = join(__dirname, 'dist')
  app.use(express.static(distDir))
  // SPA fallback — all non-API routes return index.html
  app.get('*', (req, res) => res.sendFile(join(distDir, 'index.html')))
}

app.listen(PORT, () => {
  console.log(`\n  API server ready`)
  console.log(`  ➜  http://localhost:${PORT}/api/admin/stats\n`)
})
