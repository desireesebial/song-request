import { useState, useEffect, useCallback } from 'react'
import {
  LayoutDashboard, Users, Music2, List, Lightbulb,
  LogOut, Shield, Trash2, ExternalLink, ChevronLeft,
  ChevronRight, Search, RefreshCw, X, Check, AlertTriangle,
  TrendingUp, Mic2, Clock, Star, Activity, Youtube,
} from 'lucide-react'
import { adminApi } from '../lib/adminApi'

// ─── helpers ──────────────────────────────────────────────────────────────────
const TOKEN_KEY   = 'sq_admin_token'
const TOKEN_TS_KEY = 'sq_admin_token_ts'
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours

function loadStoredToken() {
  const token = sessionStorage.getItem(TOKEN_KEY)
  const ts    = parseInt(sessionStorage.getItem(TOKEN_TS_KEY) || '0', 10)
  if (!token || Date.now() - ts > TOKEN_TTL_MS) {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(TOKEN_TS_KEY)
    return ''
  }
  return token
}

function saveToken(pw) {
  sessionStorage.setItem(TOKEN_KEY, pw)
  sessionStorage.setItem(TOKEN_TS_KEY, String(Date.now()))
}

function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_TS_KEY)
}
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'
const fmtTime = (d) => d ? new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

function priorityLabel(note) {
  if (!note) return null
  if (note.startsWith('[💎')) return { label: 'Bits', color: '#f59e0b' }
  if (note.startsWith('[🎯')) return { label: 'Points', color: '#6366f1' }
  return null
}

// ─── micro components ──────────────────────────────────────────────────────────
function Badge({ children, color = 'var(--text-3)', bg = 'var(--bg-elevated)' }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', padding: '2px 8px',
      borderRadius: 99, fontSize: 11, fontWeight: 600, color, background: bg, whiteSpace: 'nowrap',
    }}>
      {children}
    </span>
  )
}

function Spinner() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48 }}>
      <div style={{
        width: 28, height: 28, border: '2.5px solid var(--border)',
        borderTopColor: '#a78bfa', borderRadius: '50%', animation: 'spin 0.7s linear infinite',
      }} />
    </div>
  )
}

function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'var(--modal-overlay)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    }}>
      <div style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 16, padding: 28, maxWidth: 400, width: '90%',
        boxShadow: 'var(--shadow-lg)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <AlertTriangle size={20} color="#ef4444" />
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--text-1)' }}>Confirm Action</h3>
        </div>
        <p style={{ margin: '0 0 24px', color: 'var(--text-2)', fontSize: 14, lineHeight: 1.6 }}>{message}</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onCancel} style={{
            padding: '8px 18px', borderRadius: 8, border: '1px solid var(--border)',
            background: 'transparent', color: 'var(--text-2)', cursor: 'pointer', fontSize: 14,
          }}>Cancel</button>
          <button onClick={onConfirm} style={{
            padding: '8px 18px', borderRadius: 8, border: 'none',
            background: '#ef4444', color: '#fff', cursor: 'pointer', fontSize: 14, fontWeight: 600,
          }}>Delete</button>
        </div>
      </div>
    </div>
  )
}

function Toast({ message, type = 'success', onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t) }, [onClose])
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 2000,
      background: type === 'success' ? '#22c55e' : '#ef4444',
      color: '#fff', padding: '12px 20px', borderRadius: 12,
      fontSize: 14, fontWeight: 500, boxShadow: 'var(--shadow-md)',
      display: 'flex', alignItems: 'center', gap: 10, animation: 'slideUp 0.2s ease',
    }}>
      {type === 'success' ? <Check size={16} /> : <X size={16} />}
      {message}
    </div>
  )
}

// ─── Auth Gate ─────────────────────────────────────────────────────────────────
function AdminGate({ onAuth }) {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await adminApi.verifyToken(password)
      onAuth(password)
    } catch {
      setError('Invalid admin password. Check your ADMIN_SECRET env var.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-base)',
    }}>
      <div style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 20, padding: '40px 48px', width: '100%', maxWidth: 420,
        boxShadow: 'var(--shadow-lg)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16, background: 'rgba(167,139,250,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
          }}>
            <Shield size={26} color="#a78bfa" />
          </div>
          <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 700, color: 'var(--text-1)' }}>Admin Panel</h1>
          <p style={{ margin: 0, color: 'var(--text-3)', fontSize: 14 }}>Song Request Platform</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', marginBottom: 6, fontSize: 13, fontWeight: 500, color: 'var(--text-2)' }}>
            Admin Password
          </label>
          <input
            type="password"
            className="input-field"
            placeholder="Enter admin secret..."
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoFocus
            style={{ marginBottom: 16 }}
          />
          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 8, padding: '10px 14px', marginBottom: 16,
              color: '#ef4444', fontSize: 13,
            }}>
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading || !password}
            style={{
              width: '100%', padding: '12px', borderRadius: 10, border: 'none',
              background: '#a78bfa', color: '#fff', fontSize: 15, fontWeight: 600,
              cursor: loading || !password ? 'not-allowed' : 'pointer',
              opacity: loading || !password ? 0.6 : 1,
            }}
          >
            {loading ? 'Verifying...' : 'Access Admin Panel'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 20, color: 'var(--text-4)', fontSize: 12 }}>
          Set ADMIN_SECRET in your Vercel environment variables
        </p>
      </div>
    </div>
  )
}

// ─── Sidebar ───────────────────────────────────────────────────────────────────
const NAV = [
  { id: 'overview',        label: 'Overview',        icon: LayoutDashboard },
  { id: 'users',           label: 'Users',           icon: Users },
  { id: 'songs',           label: 'Songs',           icon: Music2 },
  { id: 'queue',           label: 'Queue',           icon: List },
  { id: 'suggestions',     label: 'Suggestions',     icon: Lightbulb },
  { id: 'recommendations', label: 'Insights',        icon: TrendingUp },
]

function Sidebar({ section, setSection, onLogout, counts }) {
  return (
    <aside style={{
      width: 220, minHeight: '100vh', background: 'var(--bg-nav)',
      borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column',
      position: 'fixed', top: 0, left: 0, zIndex: 100,
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 10, background: 'rgba(167,139,250,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <Shield size={17} color="#a78bfa" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-1)' }}>Admin Panel</div>
            <div style={{ fontSize: 11, color: 'var(--text-4)' }}>Song Request</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 10px' }}>
        {NAV.map(({ id, label, icon: Icon }) => {
          const active = section === id
          const count = counts?.[id]
          return (
            <button
              key={id}
              onClick={() => setSection(id)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 12px', borderRadius: 10, border: 'none', cursor: 'pointer',
                marginBottom: 2, textAlign: 'left',
                background: active ? 'rgba(167,139,250,0.15)' : 'transparent',
                color: active ? '#a78bfa' : 'var(--text-2)',
                fontWeight: active ? 600 : 400, fontSize: 14,
                transition: 'all 0.15s',
              }}
            >
              <Icon size={16} />
              <span style={{ flex: 1 }}>{label}</span>
              {count != null && count > 0 && (
                <span style={{
                  fontSize: 11, fontWeight: 600, minWidth: 20, textAlign: 'center',
                  padding: '1px 6px', borderRadius: 99,
                  background: active ? '#a78bfa' : 'var(--bg-elevated)',
                  color: active ? '#fff' : 'var(--text-3)',
                }}>
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Logout */}
      <div style={{ padding: '12px 10px', borderTop: '1px solid var(--border)' }}>
        <button
          onClick={onLogout}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 10,
            padding: '9px 12px', borderRadius: 10, border: 'none', cursor: 'pointer',
            background: 'transparent', color: 'var(--text-3)', fontSize: 14,
          }}
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </aside>
  )
}

// ─── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color = '#a78bfa', sub }) {
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: 14, padding: '20px 22px', flex: 1, minWidth: 150,
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 8 }}>{label}</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-1)', lineHeight: 1 }}>
            {value ?? '—'}
          </div>
          {sub && <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 6 }}>{sub}</div>}
        </div>
        <div style={{
          width: 40, height: 40, borderRadius: 12, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          background: `${color}1a`,
        }}>
          <Icon size={18} color={color} />
        </div>
      </div>
    </div>
  )
}

// ─── Overview ──────────────────────────────────────────────────────────────────
function OverviewSection({ token }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminApi.stats(token).then(setStats).finally(() => setLoading(false))
  }, [token])

  if (loading) return <Spinner />

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 28 }}>
        <StatCard label="Total Streamers" value={stats?.totalUsers} icon={Users} color="#a78bfa"
          sub={`+${stats?.newUsersWeek ?? 0} this week`} />
        <StatCard label="Total Songs" value={stats?.totalSongs} icon={Music2} color="#34d399"
          sub={`${stats?.activeSongs ?? 0} active`} />
        <StatCard label="Active Queue" value={stats?.pendingQueue} icon={List} color="#f59e0b"
          sub={`${stats?.totalQueue ?? 0} all-time`} />
        <StatCard label="Pending Suggestions" value={stats?.pendingSuggestions} icon={Lightbulb} color="#60a5fa" />
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Activity size={16} color="var(--text-3)" />
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--text-1)' }}>Recent Activity</h3>
          <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-4)' }}>Last 10 requests</span>
        </div>
        {!stats?.recentActivity?.length ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-4)', fontSize: 14 }}>No recent activity</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: 'var(--bg-elevated)' }}>
                {['Song', 'Requester', 'Streamer', 'Priority', 'Status', 'Time'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-3)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.recentActivity.map((item, i) => {
                const pri = priorityLabel(item.note)
                return (
                  <tr key={item.id} style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}>
                    <td style={{ padding: '11px 16px', color: 'var(--text-1)', fontWeight: 500 }}>
                      {item.songs?.title || '—'}
                      {item.songs?.artist && <div style={{ color: 'var(--text-3)', fontSize: 12 }}>{item.songs.artist}</div>}
                    </td>
                    <td style={{ padding: '11px 16px', color: 'var(--text-2)' }}>{item.requester_name}</td>
                    <td style={{ padding: '11px 16px', color: 'var(--text-3)' }}>{item.streamer_username || '—'}</td>
                    <td style={{ padding: '11px 16px' }}>
                      {pri ? <Badge color={pri.color} bg={`${pri.color}1a`}>{pri.label}</Badge> : <span style={{ color: 'var(--text-4)' }}>—</span>}
                    </td>
                    <td style={{ padding: '11px 16px' }}>
                      <Badge
                        color={item.status === 'playing' ? '#34d399' : item.status === 'done' ? 'var(--text-3)' : '#a78bfa'}
                        bg={item.status === 'playing' ? '#34d39920' : item.status === 'done' ? 'var(--bg-elevated)' : '#a78bfa20'}
                      >
                        {item.status}
                      </Badge>
                    </td>
                    <td style={{ padding: '11px 16px', color: 'var(--text-4)', whiteSpace: 'nowrap' }}>{fmtTime(item.created_at)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

// ─── Users Section ─────────────────────────────────────────────────────────────
function UsersSection({ token, setTotalCount }) {
  const [data, setData] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [confirm, setConfirm] = useState(null)
  const [toast, setToast] = useState(null)
  const LIMIT = 50

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminApi.users(token, { search, page, limit: LIMIT })
      setData(res.users || [])
      setTotal(res.total || 0)
      setTotalCount?.(res.total || 0)
    } finally {
      setLoading(false)
    }
  }, [token, search, page, setTotalCount])

  useEffect(() => { load() }, [load])

  async function handleDelete(user) {
    try {
      await adminApi.deleteUser(token, user.id)
      setToast({ msg: `Deleted user @${user.username}`, type: 'success' })
      load()
    } catch (e) {
      setToast({ msg: e.message, type: 'error' })
    }
    setConfirm(null)
  }

  return (
    <div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      {confirm && (
        <ConfirmModal
          message={`Permanently delete user @${confirm.username}? This will remove all their songs, queue items, settings, and their account.`}
          onConfirm={() => handleDelete(confirm)}
          onCancel={() => setConfirm(null)}
        />
      )}

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
          <input
            className="input-field"
            placeholder="Search by username or display name..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            style={{ paddingLeft: 34 }}
          />
        </div>
        <button onClick={load} style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
          <RefreshCw size={13} /> Refresh
        </button>
        <span style={{ fontSize: 13, color: 'var(--text-4)', marginLeft: 'auto' }}>{total} total</span>
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
        {loading ? <Spinner /> : !data.length ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-4)', fontSize: 14 }}>No users found</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: 'var(--bg-elevated)' }}>
                {['User', 'Songs', 'Active Songs', 'Queue', 'Status', 'Joined', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-3)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((user, i) => (
                <tr key={user.id} style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {user.avatar_url
                        ? <img src={user.avatar_url} alt="" style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                        : <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 14, color: 'var(--text-3)', fontWeight: 600 }}>
                            {user.username?.[0]?.toUpperCase() || '?'}
                          </div>
                      }
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-1)' }}>@{user.username}</div>
                        {user.display_name && <div style={{ color: 'var(--text-3)', fontSize: 12 }}>{user.display_name}</div>}
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--text-2)' }}>{user.song_count}</td>
                  <td style={{ padding: '12px 16px', color: 'var(--text-2)' }}>{user.active_song_count}</td>
                  <td style={{ padding: '12px 16px', color: 'var(--text-2)' }}>{user.pending_queue}</td>
                  <td style={{ padding: '12px 16px' }}>
                    {user.accepting_requests == null ? <span style={{ color: 'var(--text-4)' }}>—</span>
                      : user.accepting_requests
                        ? <Badge color="#34d399" bg="#34d39920">Open</Badge>
                        : <Badge color="var(--text-3)" bg="var(--bg-elevated)">Closed</Badge>
                    }
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--text-4)', whiteSpace: 'nowrap' }}>{fmtDate(user.created_at)}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <a
                        href={`/${user.username}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid var(--border)', color: 'var(--text-2)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, textDecoration: 'none' }}
                        title="View streamer page"
                      >
                        <ExternalLink size={12} />
                      </a>
                      <button
                        onClick={() => setConfirm(user)}
                        style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', background: 'rgba(239,68,68,0.08)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}
                        title="Delete user"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {total > LIMIT && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 16 }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: page === 1 ? 'not-allowed' : 'pointer', opacity: page === 1 ? 0.4 : 1, display: 'flex', alignItems: 'center' }}>
            <ChevronLeft size={14} />
          </button>
          <span style={{ fontSize: 13, color: 'var(--text-3)' }}>Page {page} of {Math.ceil(total / LIMIT)}</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / LIMIT)}
            style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: page >= Math.ceil(total / LIMIT) ? 'not-allowed' : 'pointer', opacity: page >= Math.ceil(total / LIMIT) ? 0.4 : 1, display: 'flex', alignItems: 'center' }}>
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Songs Section ─────────────────────────────────────────────────────────────
function SongsSection({ token }) {
  const [data, setData] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [language, setLanguage] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  const [confirm, setConfirm] = useState(null)
  const [toast, setToast] = useState(null)
  const LIMIT = 100

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminApi.songs(token, { search, language, category, page, limit: LIMIT })
      setData(res.songs || [])
      setTotal(res.total || 0)
    } finally {
      setLoading(false)
    }
  }, [token, search, language, category, page])

  useEffect(() => { load() }, [load])

  async function handleDelete(song) {
    try {
      await adminApi.deleteSong(token, song.id)
      setToast({ msg: `Deleted "${song.title}"`, type: 'success' })
      load()
    } catch (e) {
      setToast({ msg: e.message, type: 'error' })
    }
    setConfirm(null)
  }

  async function handleToggle(song) {
    try {
      await adminApi.toggleSong(token, song.id, !song.is_active)
      setData(prev => prev.map(s => s.id === song.id ? { ...s, is_active: !s.is_active } : s))
    } catch (e) {
      setToast({ msg: e.message, type: 'error' })
    }
  }

  const LANGS = ['English', 'Japanese', 'Korean', 'Filipino', 'Spanish', 'Other']
  const CATS = ['Pop', 'Anime', 'K-Pop', 'OPM', 'Vocaloid', 'Ballad', 'Game OST', 'Rock', 'R&B', 'Jazz', 'Classical', 'Other']

  return (
    <div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      {confirm && (
        <ConfirmModal
          message={`Delete "${confirm.title}" by ${confirm.artist}? This will also remove it from any queues.`}
          onConfirm={() => handleDelete(confirm)}
          onCancel={() => setConfirm(null)}
        />
      )}

      <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
          <input className="input-field" placeholder="Search title or artist..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }} style={{ paddingLeft: 34 }} />
        </div>
        <select className="input-field" value={language} onChange={e => { setLanguage(e.target.value); setPage(1) }}
          style={{ width: 140, cursor: 'pointer' }}>
          <option value="">All Languages</option>
          {LANGS.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
        <select className="input-field" value={category} onChange={e => { setCategory(e.target.value); setPage(1) }}
          style={{ width: 140, cursor: 'pointer' }}>
          <option value="">All Categories</option>
          {CATS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <button onClick={load} style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
          <RefreshCw size={13} /> Refresh
        </button>
        <span style={{ fontSize: 13, color: 'var(--text-4)' }}>{total} total</span>
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
        {loading ? <Spinner /> : !data.length ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-4)', fontSize: 14 }}>No songs found</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: 'var(--bg-elevated)' }}>
                {['Title', 'Artist', 'Language', 'Category', 'Streamer', 'Active', 'YT', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-3)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((song, i) => (
                <tr key={song.id} style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}>
                  <td style={{ padding: '11px 16px', fontWeight: 500, color: 'var(--text-1)', maxWidth: 200 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{song.title}</div>
                  </td>
                  <td style={{ padding: '11px 16px', color: 'var(--text-2)', maxWidth: 150 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{song.artist}</div>
                  </td>
                  <td style={{ padding: '11px 16px', color: 'var(--text-3)' }}>{song.language || '—'}</td>
                  <td style={{ padding: '11px 16px', color: 'var(--text-3)' }}>{song.category || '—'}</td>
                  <td style={{ padding: '11px 16px', color: 'var(--text-3)' }}>
                    {song.streamer?.username ? `@${song.streamer.username}` : '—'}
                  </td>
                  <td style={{ padding: '11px 16px' }}>
                    <button
                      onClick={() => handleToggle(song)}
                      title={song.is_active ? 'Click to hide' : 'Click to activate'}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                    >
                      {song.is_active
                        ? <Badge color="#34d399" bg="#34d39920">Active</Badge>
                        : <Badge color="var(--text-4)" bg="var(--bg-elevated)">Hidden</Badge>}
                    </button>
                  </td>
                  <td style={{ padding: '11px 16px' }}>
                    {song.youtube_url
                      ? <a href={song.youtube_url} target="_blank" rel="noopener noreferrer" style={{ color: '#ef4444', display: 'flex', alignItems: 'center' }}><Youtube size={14} /></a>
                      : <span style={{ color: 'var(--text-4)' }}>—</span>}
                  </td>
                  <td style={{ padding: '11px 16px' }}>
                    <button onClick={() => setConfirm(song)}
                      style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', background: 'rgba(239,68,68,0.08)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                      <Trash2 size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {total > LIMIT && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 16 }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <ChevronLeft size={14} />
          </button>
          <span style={{ fontSize: 13, color: 'var(--text-3)' }}>Page {page} of {Math.ceil(total / LIMIT)}</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / LIMIT)}
            style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Queue Section ─────────────────────────────────────────────────────────────
function QueueSection({ token }) {
  const [data, setData] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('pending')
  const [page, setPage] = useState(1)
  const [confirm, setConfirm] = useState(null)
  const [toast, setToast] = useState(null)
  const LIMIT = 100

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminApi.queue(token, { status: statusFilter, page, limit: LIMIT })
      setData(res.items || [])
      setTotal(res.total || 0)
    } finally {
      setLoading(false)
    }
  }, [token, statusFilter, page])

  useEffect(() => { load() }, [load])

  async function handleDelete(item) {
    try {
      await adminApi.deleteQueueItem(token, item.id)
      setToast({ msg: 'Queue item removed', type: 'success' })
      load()
    } catch (e) {
      setToast({ msg: e.message, type: 'error' })
    }
    setConfirm(null)
  }

  const STATUSES = [
    { value: '', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'playing', label: 'Playing' },
    { value: 'done', label: 'Done' },
    { value: 'skipped', label: 'Skipped' },
  ]

  return (
    <div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      {confirm && (
        <ConfirmModal
          message={`Remove "${confirm.songs?.title}" from the queue?`}
          onConfirm={() => handleDelete(confirm)}
          onCancel={() => setConfirm(null)}
        />
      )}

      <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: 4 }}>
          {STATUSES.map(s => (
            <button key={s.value} onClick={() => { setStatusFilter(s.value); setPage(1) }}
              style={{
                padding: '6px 14px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 13,
                background: statusFilter === s.value ? '#a78bfa' : 'transparent',
                color: statusFilter === s.value ? '#fff' : 'var(--text-3)',
                fontWeight: statusFilter === s.value ? 600 : 400,
              }}>
              {s.label}
            </button>
          ))}
        </div>
        <button onClick={load} style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
          <RefreshCw size={13} /> Refresh
        </button>
        <span style={{ fontSize: 13, color: 'var(--text-4)', marginLeft: 'auto' }}>{total} total</span>
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
        {loading ? <Spinner /> : !data.length ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-4)', fontSize: 14 }}>No queue items found</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: 'var(--bg-elevated)' }}>
                {['Song', 'Requester', 'Streamer', 'Note', 'Priority', 'Status', 'Requested', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-3)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((item, i) => {
                const pri = priorityLabel(item.note)
                const cleanNote = item.note?.replace(/\[💎\d*\]|\[🎯\]/, '').trim() || null
                return (
                  <tr key={item.id} style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}>
                    <td style={{ padding: '11px 16px', fontWeight: 500, color: 'var(--text-1)' }}>
                      {item.songs?.title || '—'}
                      {item.songs?.artist && <div style={{ color: 'var(--text-3)', fontSize: 12 }}>{item.songs.artist}</div>}
                    </td>
                    <td style={{ padding: '11px 16px', color: 'var(--text-2)' }}>{item.requester_name}</td>
                    <td style={{ padding: '11px 16px', color: 'var(--text-3)' }}>
                      {item.streamer?.username ? `@${item.streamer.username}` : '—'}
                    </td>
                    <td style={{ padding: '11px 16px', color: 'var(--text-3)', maxWidth: 180 }}>
                      {cleanNote ? <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>{cleanNote}</span> : '—'}
                    </td>
                    <td style={{ padding: '11px 16px' }}>
                      {pri ? <Badge color={pri.color} bg={`${pri.color}1a`}>{pri.label}</Badge> : <Badge>Normal</Badge>}
                    </td>
                    <td style={{ padding: '11px 16px' }}>
                      <Badge
                        color={item.status === 'playing' ? '#34d399' : item.status === 'done' ? 'var(--text-3)' : item.status === 'skipped' ? '#f59e0b' : '#a78bfa'}
                        bg={item.status === 'playing' ? '#34d39920' : item.status === 'done' ? 'var(--bg-elevated)' : item.status === 'skipped' ? '#f59e0b20' : '#a78bfa20'}
                      >
                        {item.status}
                      </Badge>
                    </td>
                    <td style={{ padding: '11px 16px', color: 'var(--text-4)', whiteSpace: 'nowrap' }}>{fmtTime(item.created_at)}</td>
                    <td style={{ padding: '11px 16px' }}>
                      {item.songs?.youtube_url && (
                        <a href={item.songs.youtube_url} target="_blank" rel="noopener noreferrer"
                          style={{ marginRight: 6, color: '#ef4444', display: 'inline-flex', alignItems: 'center', padding: '5px 8px', borderRadius: 6, border: '1px solid var(--border)' }}>
                          <Youtube size={12} />
                        </a>
                      )}
                      <button onClick={() => setConfirm(item)}
                        style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', background: 'rgba(239,68,68,0.08)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
                        <Trash2 size={12} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {total > LIMIT && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 16 }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <ChevronLeft size={14} />
          </button>
          <span style={{ fontSize: 13, color: 'var(--text-3)' }}>Page {page} of {Math.ceil(total / LIMIT)}</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / LIMIT)}
            style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Suggestions Section ────────────────────────────────────────────────────────
function SuggestionsSection({ token }) {
  const [data, setData]         = useState([])
  const [total, setTotal]       = useState(0)
  const [loading, setLoading]   = useState(true)
  const [statusFilter, setStatusFilter] = useState('pending')
  const [page, setPage]         = useState(1)
  const [confirm, setConfirm]   = useState(null)
  const [toast, setToast]       = useState(null)
  const LIMIT = 100

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminApi.suggestions(token, { status: statusFilter, page, limit: LIMIT })
      setData(res.suggestions || [])
      setTotal(res.total || 0)
    } finally {
      setLoading(false)
    }
  }, [token, statusFilter, page])

  useEffect(() => { load() }, [load])

  async function handleDelete(item) {
    try {
      await adminApi.deleteSuggestion(token, item.id)
      setToast({ msg: 'Suggestion removed', type: 'success' })
      load()
    } catch (e) {
      setToast({ msg: e.message, type: 'error' })
    }
    setConfirm(null)
  }

  return (
    <div>
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      {confirm && (
        <ConfirmModal
          message={`Delete suggestion "${confirm.song_title}"?`}
          onConfirm={() => handleDelete(confirm)}
          onCancel={() => setConfirm(null)}
        />
      )}

      <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: 4 }}>
          {[{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: '', label: 'All' }].map(s => (
            <button key={s.value} onClick={() => { setStatusFilter(s.value); setPage(1) }}
              style={{
                padding: '6px 14px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 13,
                background: statusFilter === s.value ? '#a78bfa' : 'transparent',
                color: statusFilter === s.value ? '#fff' : 'var(--text-3)',
                fontWeight: statusFilter === s.value ? 600 : 400,
              }}>
              {s.label}
            </button>
          ))}
        </div>
        <button onClick={load} style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
          <RefreshCw size={13} /> Refresh
        </button>
        <span style={{ fontSize: 13, color: 'var(--text-4)', marginLeft: 'auto' }}>{total} total</span>
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
        {loading ? <Spinner /> : !data.length ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-4)', fontSize: 14 }}>No suggestions found</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: 'var(--bg-elevated)' }}>
                {['Song', 'Artist', 'Requester', 'Streamer', 'Message', 'Status', 'Submitted', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600, color: 'var(--text-3)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((item, i) => (
                <tr key={item.id} style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}>
                  <td style={{ padding: '11px 16px', fontWeight: 500, color: 'var(--text-1)', maxWidth: 200 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.song_title}</div>
                  </td>
                  <td style={{ padding: '11px 16px', color: 'var(--text-2)', maxWidth: 150 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.song_artist || '—'}</div>
                  </td>
                  <td style={{ padding: '11px 16px', color: 'var(--text-2)' }}>{item.requester_name}</td>
                  <td style={{ padding: '11px 16px', color: 'var(--text-3)' }}>
                    {item.streamer?.username ? `@${item.streamer.username}` : '—'}
                  </td>
                  <td style={{ padding: '11px 16px', color: 'var(--text-3)', maxWidth: 200 }}>
                    {item.message
                      ? <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>{item.message}</span>
                      : '—'}
                  </td>
                  <td style={{ padding: '11px 16px' }}>
                    <Badge
                      color={item.status === 'approved' ? '#34d399' : '#a78bfa'}
                      bg={item.status === 'approved' ? '#34d39920' : '#a78bfa20'}
                    >
                      {item.status}
                    </Badge>
                  </td>
                  <td style={{ padding: '11px 16px', color: 'var(--text-4)', whiteSpace: 'nowrap' }}>{fmtTime(item.created_at)}</td>
                  <td style={{ padding: '11px 16px' }}>
                    <button onClick={() => setConfirm(item)}
                      style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', background: 'rgba(239,68,68,0.08)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                      <Trash2 size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {total > LIMIT && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 16 }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: page === 1 ? 'not-allowed' : 'pointer', opacity: page === 1 ? 0.4 : 1, display: 'flex', alignItems: 'center' }}>
            <ChevronLeft size={14} />
          </button>
          <span style={{ fontSize: 13, color: 'var(--text-3)' }}>Page {page} of {Math.ceil(total / LIMIT)}</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / LIMIT)}
            style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: page >= Math.ceil(total / LIMIT) ? 'not-allowed' : 'pointer', opacity: page >= Math.ceil(total / LIMIT) ? 0.4 : 1, display: 'flex', alignItems: 'center' }}>
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Recommendations Section ───────────────────────────────────────────────────
const PERIOD_OPTIONS = [
  { label: '7 days',  value: 7 },
  { label: '30 days', value: 30 },
  { label: '90 days', value: 90 },
]

// Signal tags — what each badge means
const TAG_META = {
  trending:   { label: 'Trending',    color: '#f59e0b', bg: '#f59e0b20', title: 'High requests + growing fast this period' },
  rising:     { label: 'Rising',      color: '#fb7185', bg: '#fb718520', title: 'Velocity ≥ 2× its historical rate — new momentum' },
  gem:        { label: 'Hidden Gem',  color: '#34d399', bg: '#34d39920', title: '70%+ completion rate — streamers keep playing it' },
  crowd_fave: { label: 'Crowd Fave',  color: '#a78bfa', bg: '#a78bfa20', title: 'Proven hit: high all-time requests + high completion' },
  cross:      { label: 'Cross-Appeal',color: '#60a5fa', bg: '#60a5fa20', title: 'Requested across 3+ different streamers' },
}

function SignalTags({ tags }) {
  if (!tags?.length) return null
  return (
    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
      {tags.map(t => {
        const m = TAG_META[t]
        if (!m) return null
        return (
          <span key={t} title={m.title} style={{
            fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 99,
            color: m.color, background: m.bg, whiteSpace: 'nowrap', cursor: 'default',
          }}>
            {m.label}
          </span>
        )
      })}
    </div>
  )
}

function CompletionBar({ pct }) {
  const color = pct >= 70 ? '#34d399' : pct >= 40 ? '#f59e0b' : '#f87171'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 48, height: 5, background: 'var(--border)', borderRadius: 99, overflow: 'hidden', flexShrink: 0 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 99 }} />
      </div>
      <span style={{ fontSize: 11, color: 'var(--text-3)', minWidth: 28 }}>{pct}%</span>
    </div>
  )
}

function VelocityPill({ velocity }) {
  if (velocity == null) return <span style={{ color: 'var(--text-4)' }}>—</span>
  const hot = velocity >= 2
  const warm = velocity >= 1.2
  const color = hot ? '#fb7185' : warm ? '#f59e0b' : 'var(--text-4)'
  const arrow = hot ? '↑↑' : warm ? '↑' : '→'
  return (
    <span style={{ fontSize: 12, fontWeight: 600, color }}>
      {arrow} {velocity}×
    </span>
  )
}

function Panel({ title, icon: Icon, color = '#a78bfa', subtitle, children }) {
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', marginBottom: 20 }}>
      <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon size={15} color={color} />
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-1)' }}>{title}</h3>
        {subtitle && <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-4)' }}>{subtitle}</span>}
      </div>
      {children}
    </div>
  )
}

function SongRow({ song, rank, showScore }) {
  return (
    <tr style={{ borderTop: rank > 1 ? '1px solid var(--border)' : 'none' }}>
      <td style={{ padding: '10px 16px', color: 'var(--text-4)', fontSize: 12, width: 32 }}>{rank}</td>
      <td style={{ padding: '10px 16px', maxWidth: 220 }}>
        <div style={{ fontWeight: 600, color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{song.title}</div>
        <div style={{ fontSize: 12, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{song.artist}</div>
      </td>
      <td style={{ padding: '10px 16px' }}>
        <SignalTags tags={song.tags} />
      </td>
      <td style={{ padding: '10px 16px', textAlign: 'right' }}>
        <div style={{ fontWeight: 600, color: 'var(--text-1)', fontSize: 13 }}>{song.recent_count}</div>
        <div style={{ fontSize: 11, color: 'var(--text-4)' }}>{song.alltime_count} all-time</div>
      </td>
      <td style={{ padding: '10px 16px' }}>
        <CompletionBar pct={song.completion_pct} />
      </td>
      <td style={{ padding: '10px 16px' }}>
        <VelocityPill velocity={song.velocity} />
      </td>
      <td style={{ padding: '10px 16px', color: 'var(--text-4)', fontSize: 12, textAlign: 'right' }}>
        {song.streamer_count}
      </td>
      {showScore && (
        <td style={{ padding: '10px 16px', textAlign: 'right' }}>
          <span style={{ fontWeight: 700, color: '#a78bfa', fontSize: 13 }}>{song.score}</span>
        </td>
      )}
      <td style={{ padding: '10px 16px' }}>
        {song.youtube_url
          ? <a href={song.youtube_url} target="_blank" rel="noopener noreferrer"
              style={{ color: '#ef4444', display: 'flex', alignItems: 'center' }}>
              <Youtube size={13} />
            </a>
          : <span style={{ color: 'var(--text-4)' }}>—</span>}
      </td>
    </tr>
  )
}

function SongTable({ rows, showScore = false, emptyMsg = 'No data yet' }) {
  if (!rows?.length) return (
    <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-4)', fontSize: 14 }}>{emptyMsg}</div>
  )
  const headers = ['#', 'Song', 'Signals', 'Requests', 'Completion', 'Velocity', 'Streamers']
  if (showScore) headers.push('Score')
  headers.push('YT')

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ background: 'var(--bg-elevated)' }}>
            {headers.map((h, i) => (
              <th key={h} style={{
                padding: '10px 16px', fontWeight: 600, color: 'var(--text-3)',
                fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em',
                textAlign: i >= 3 && i !== 1 && i !== 2 ? 'right' : 'left',
                whiteSpace: 'nowrap',
              }}>
                {h === 'Completion' ? 'Completion ℹ' : h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((song, i) => <SongRow key={i} song={song} rank={i + 1} showScore={showScore} />)}
        </tbody>
      </table>
    </div>
  )
}

function RecommendationsSection({ token }) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [days, setDays]       = useState(30)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminApi.recommendations(token, days)
      setData(res)
    } finally {
      setLoading(false)
    }
  }, [token, days])

  useEffect(() => { load() }, [load])

  const metaCardStyle = {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 14, padding: '18px 22px', flex: 1, minWidth: 150,
  }

  return (
    <div>
      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: 4 }}>
          {PERIOD_OPTIONS.map(opt => (
            <button key={opt.value} onClick={() => setDays(opt.value)}
              style={{
                padding: '6px 14px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 13,
                background: days === opt.value ? '#a78bfa' : 'transparent',
                color: days === opt.value ? '#fff' : 'var(--text-3)',
                fontWeight: days === opt.value ? 600 : 400,
              }}>
              {opt.label}
            </button>
          ))}
        </div>
        <button onClick={load} style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
          <RefreshCw size={13} /> Refresh
        </button>
        <span style={{ fontSize: 12, color: 'var(--text-4)', marginLeft: 'auto' }}>
          Ranked by composite score · hover signal badges for details
        </span>
      </div>

      {loading ? <Spinner /> : !data ? (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-4)' }}>Failed to load</div>
      ) : (
        <>
          {/* Signal legend */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20, padding: '12px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12 }}>
            <span style={{ fontSize: 12, color: 'var(--text-3)', marginRight: 4, alignSelf: 'center' }}>Signals:</span>
            {Object.entries(TAG_META).map(([key, m]) => (
              <span key={key} title={m.title} style={{
                fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 99,
                color: m.color, background: m.bg, cursor: 'default',
              }}>
                {m.label} — <span style={{ fontWeight: 400, opacity: 0.8 }}>{m.title}</span>
              </span>
            ))}
          </div>

          {/* Stats row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 24 }}>
            <div style={metaCardStyle}>
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 6 }}>Requests (last {days}d)</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-1)' }}>{data.meta?.totalRequestsPeriod?.toLocaleString() ?? '—'}</div>
            </div>
            <div style={metaCardStyle}>
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 6 }}>All-time Requests</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-1)' }}>{data.meta?.totalRequestsAllTime?.toLocaleString() ?? '—'}</div>
            </div>
            <div style={metaCardStyle}>
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 6 }}>Songs Scored</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-1)' }}>{data.meta?.scoredSongs ?? '—'}</div>
            </div>
            <div style={metaCardStyle}>
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 6 }}>Pending Suggestions</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-1)' }}>{data.topSuggested?.length ?? '—'}</div>
            </div>
          </div>

          {/* Top recommendations — composite score */}
          <Panel title="Top Recommendations" icon={TrendingUp} color="#a78bfa"
            subtitle="Weighted by velocity · completion · cross-appeal">
            <SongTable rows={data.recommended} showScore emptyMsg="Not enough request data yet" />
          </Panel>

          {/* Rising fast + Hidden gems side by side */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <Panel title="Rising Fast" icon={Star} color="#fb7185"
              subtitle="Velocity ≥ 2× historical rate">
              <SongTable rows={data.rising} emptyMsg="No songs with rising momentum yet" />
            </Panel>

            <Panel title="Hidden Gems" icon={Activity} color="#34d399"
              subtitle="≥ 70% completion · underdog volume">
              <SongTable rows={data.gems} emptyMsg="No hidden gems yet" />
            </Panel>
          </div>

          {/* Viewer suggestions + active streamers */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <Panel title="Most Requested by Viewers (Suggestions)" icon={Mic2} color="#60a5fa">
              {!data.topSuggested?.length ? (
                <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-4)', fontSize: 14 }}>No pending suggestions</div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-elevated)' }}>
                      {['#', 'Song', 'Artist', 'Count'].map((h, i) => (
                        <th key={h} style={{ padding: '10px 16px', textAlign: i === 3 ? 'right' : 'left', fontWeight: 600, color: 'var(--text-3)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.topSuggested.map((s, i) => (
                      <tr key={i} style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}>
                        <td style={{ padding: '10px 16px', color: 'var(--text-4)', fontSize: 12 }}>{i + 1}</td>
                        <td style={{ padding: '10px 16px', fontWeight: 600, color: 'var(--text-1)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title}</td>
                        <td style={{ padding: '10px 16px', color: 'var(--text-3)', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.artist || '—'}</td>
                        <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 600, color: '#60a5fa' }}>{s.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Panel>

            <Panel title="Most Active Streamers" icon={Clock} color="#34d399">
              {!data.topStreamers?.length ? (
                <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-4)', fontSize: 14 }}>No activity yet</div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-elevated)' }}>
                      {['#', 'Streamer', 'Requests'].map((h, i) => (
                        <th key={h} style={{ padding: '10px 16px', textAlign: i === 2 ? 'right' : 'left', fontWeight: 600, color: 'var(--text-3)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.topStreamers.map((s, i) => (
                      <tr key={i} style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}>
                        <td style={{ padding: '10px 16px', color: 'var(--text-4)', fontSize: 12 }}>{i + 1}</td>
                        <td style={{ padding: '10px 16px' }}>
                          <a href={`/${s.username}`} target="_blank" rel="noopener noreferrer"
                            style={{ color: 'var(--text-1)', textDecoration: 'none', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                            @{s.username}
                            <ExternalLink size={10} color="var(--text-4)" />
                          </a>
                          {s.display_name && <div style={{ fontSize: 12, color: 'var(--text-4)' }}>{s.display_name}</div>}
                        </td>
                        <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 600, color: '#34d399' }}>{s.request_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}

// ─── Main ──────────────────────────────────────────────────────────────────────
const SECTION_TITLES = {
  overview:        'Overview',
  users:           'Users',
  songs:           'Songs',
  queue:           'Queue',
  suggestions:     'Suggestions',
  recommendations: 'Insights & Recommendations',
}

export default function AdminPage() {
  const [token, setToken] = useState(() => loadStoredToken())
  const [authed, setAuthed] = useState(false)
  const [section, setSection] = useState('overview')
  const [counts, setCounts] = useState({})

  // Verify token from sessionStorage on mount
  useEffect(() => {
    if (!token) return
    adminApi.verifyToken(token)
      .then(data => {
        setAuthed(true)
        setCounts({ suggestions: data.pendingSuggestions, queue: data.pendingQueue })
      })
      .catch(() => {
        clearToken()
        setToken('')
      })
  }, []) // eslint-disable-line

  function handleAuth(pw) {
    saveToken(pw)
    setToken(pw)
    setAuthed(true)
  }

  function handleLogout() {
    clearToken()
    setToken('')
    setAuthed(false)
  }

  if (!authed) return <AdminGate onAuth={handleAuth} />

  return (
    <>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slideUp { from { transform: translateY(12px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}</style>

      <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-base)' }}>
        <Sidebar section={section} setSection={setSection} onLogout={handleLogout} counts={counts} />

        {/* Main content */}
        <main style={{ flex: 1, marginLeft: 220, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          {/* Top bar */}
          <header style={{
            position: 'sticky', top: 0, zIndex: 50,
            background: 'var(--bg-nav)', borderBottom: '1px solid var(--border)',
            padding: '0 28px', height: 56,
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-1)' }}>
              {SECTION_TITLES[section]}
            </h1>
            <span style={{ fontSize: 12, color: 'var(--text-4)', padding: '2px 8px', background: 'var(--bg-elevated)', borderRadius: 6, border: '1px solid var(--border)' }}>
              Admin
            </span>
          </header>

          {/* Content */}
          <div style={{ padding: 28, flex: 1 }}>
            {section === 'overview'        && <OverviewSection token={token} />}
            {section === 'users'           && <UsersSection token={token} setTotalCount={n => setCounts(c => ({ ...c, users: n }))} />}
            {section === 'songs'           && <SongsSection token={token} />}
            {section === 'queue'           && <QueueSection token={token} />}
            {section === 'suggestions'     && <SuggestionsSection token={token} />}
            {section === 'recommendations' && <RecommendationsSection token={token} />}
          </div>
        </main>
      </div>
    </>
  )
}
