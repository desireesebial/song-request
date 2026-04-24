import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { openYouTube } from '../lib/youtube'
import { useTheme } from '../hooks/useTheme'
import { Music2, List, Settings, LogOut, Layers, Mic2, Zap, Star, X, User, Lightbulb, Save, Check, ArrowRight, ChevronRight, Map, MonitorPlay, Copy, Link } from 'lucide-react'
import { Joyride, ACTIONS, EVENTS, STATUS } from 'react-joyride'
import NowPlaying from '../components/dashboard/NowPlaying'
import YouTubePanel from '../components/dashboard/YouTubePanel'
import QueueSection from '../components/dashboard/QueueSection'
import SongListTab from '../components/dashboard/SongListTab'
import SettingsTab from '../components/dashboard/SettingsTab'
import StatsSection from '../components/dashboard/StatsSection'
import OverlayConfig from '../components/dashboard/OverlayConfig'
import ProfileTab from '../components/dashboard/ProfileTab'
import SuggestionsTab from '../components/dashboard/SuggestionsTab'
import Modal from '../components/shared/Modal'
import { TwitchEventSub, getTwitchUserId } from '../lib/twitch'
import { bitsLabel, BITS, POINTS } from '../lib/bitsUtils'

const DEFAULT_SETTINGS = {
  streamer_name: 'Streamer', stream_title: 'Song Requests', accent_color: '#a78bfa',
  accepting_requests: true, max_requests_per_viewer: 3, auto_open_youtube: true,
}
const TABS = [
  { id: 'queue',       label: 'Queue',       icon: List },
  { id: 'songs',       label: 'Songs',       icon: Music2 },
  { id: 'suggestions', label: 'Suggestions', icon: Lightbulb },
  { id: 'overlay',     label: 'Overlay',     icon: Layers },
  { id: 'settings',    label: 'Settings',    icon: Settings },
  { id: 'profile',     label: 'Profile',     icon: User },
]
const SONG_COLS = '*, songs(title,artist,source,language,category,youtube_url)'

async function fetchQueue(userId) {
  const { data } = await supabase.from('queue').select(SONG_COLS)
    .in('status', ['pending','playing']).eq('user_id', userId).order('position')
  return data || []
}
async function fetchAllQueue(userId) {
  const { data } = await supabase.from('queue').select('*, songs(title,artist)')
    .eq('user_id', userId).order('created_at')
  return data || []
}
async function fetchSongs(userId) {
  const { data } = await supabase.from('songs').select('*').eq('user_id', userId).order('title')
  return data || []
}
async function fetchSuggestions(userId) {
  const { data } = await supabase.from('suggestions').select('*')
    .eq('user_id', userId).order('created_at', { ascending: false })
  return data || []
}
async function fetchSongLists(userId) {
  const { data } = await supabase.from('song_lists').select('*')
    .eq('user_id', userId).order('position').order('created_at')
  return data || []
}

/* ─── Event toast ─────────────────────────────────────────────── */
function EventToast({ event, onDismiss }) {
  const isBits = event.eventType === 'bits'
  const colors = isBits ? BITS : POINTS
  const Icon   = isBits ? Zap : Star

  useEffect(() => {
    const t = setTimeout(onDismiss, 10000)
    return () => clearTimeout(t)
  }, [onDismiss])

  return (
    <div className="bounce-in flex items-start gap-3 p-3 rounded-2xl"
      style={{ background: colors.bg, border: `1px solid ${colors.border}`, boxShadow: colors.glow, maxWidth: 340 }}>
      <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: `${colors.text}22` }}>
        <Icon size={15} style={{ color: colors.text }} />
      </div>
      <div className="flex-1 min-w-0">
        {isBits ? (
          <>
            <p style={{ color: colors.text, fontWeight: 700, fontSize: 13 }}>
              {event.is_anonymous ? 'Anonymous' : event.user_name} cheered {bitsLabel(event.bits_used)}!
            </p>
            {event.chat_message && (
              <p className="truncate mt-0.5" style={{ color: 'var(--text-2)', fontSize: 12 }}>"{event.chat_message}"</p>
            )}
            <p style={{ color: 'var(--text-4)', fontSize: 11, marginTop: 3 }}>Bits requests are 1st priority in queue</p>
          </>
        ) : (
          <>
            <p style={{ color: colors.text, fontWeight: 700, fontSize: 13 }}>
              {event.user_name} redeemed <em>{event.reward?.title}</em>!
            </p>
            {event.user_input && (
              <p className="truncate mt-0.5" style={{ color: 'var(--text-2)', fontSize: 12 }}>"{event.user_input}"</p>
            )}
            <p style={{ color: 'var(--text-4)', fontSize: 11, marginTop: 3 }}>Channel-point requests are 2nd priority</p>
          </>
        )}
      </div>
      <button onClick={onDismiss}
        className="flex-shrink-0 w-5 h-5 rounded-md flex items-center justify-center"
        style={{ background: `${colors.text}18`, color: colors.text }}>
        <X size={10} />
      </button>
    </div>
  )
}

/* ─── First-time setup modal ──────────────────────────────────── */
const ACCENT_PRESETS = [
  { label: 'Violet',  value: '#a78bfa' },
  { label: 'Pink',    value: '#ec4899' },
  { label: 'Cyan',    value: '#22d3ee' },
  { label: 'Emerald', value: '#34d399' },
  { label: 'Amber',   value: '#fbbf24' },
  { label: 'Rose',    value: '#fb7185' },
  { label: 'Blue',    value: '#60a5fa' },
  { label: 'Orange',  value: '#fb923c' },
]

function SetupModal({ userId, onComplete }) {
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [savedData, setSavedData] = useState(null)
  const { theme, toggle: toggleTheme } = useTheme()
  const [pickedAccent, setPickedAccent] = useState('#a78bfa')

  const slugify = (v) => v.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 32)

  const handleSave = async (e) => {
    e.preventDefault()
    const slug = slugify(username)
    if (!slug || slug.length < 3) { setError('Username must be at least 3 characters (letters, numbers, underscores).'); return }
    setSaving(true); setError('')
    const { error: err } = await supabase.from('profiles').insert({
      id: userId, username: slug, display_name: displayName.trim() || null,
    })
    if (!err) {
      await supabase.from('settings').upsert(
        { user_id: userId, accent_color: pickedAccent },
        { onConflict: 'user_id' }
      )
    }
    setSaving(false)
    if (err) {
      if (err.message.includes('unique') || err.message.includes('duplicate'))
        setError('That username is already taken. Try another one.')
      else setError(err.message)
      return
    }
    const data = { username: slug, display_name: displayName.trim() || null, avatar_url: null, accent_color: pickedAccent }
    setSavedData(data)
    setDone(true)
  }

  // Tour offer screen shown after successful save
  if (done && savedData) {
    return (
      <div className="text-center space-y-5 py-2">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl mx-auto"
          style={{ background: `${savedData.accent_color}18`, border: `2px solid ${savedData.accent_color}40` }}>
          <span style={{ fontSize: 28 }}>🎤</span>
        </div>
        <div>
          <h3 style={{ color: 'var(--text-1)', fontWeight: 900, fontSize: 20, marginBottom: 6 }}>You're all set!</h3>
          <p style={{ color: 'var(--text-3)', fontSize: 14, lineHeight: 1.6 }}>
            Your page is live at{' '}
            <span className="font-mono font-bold" style={{ color: savedData.accent_color }}>
              {window.location.host}/{savedData.username}
            </span>
          </p>
        </div>
        <div className="p-4 rounded-2xl text-left"
          style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2 mb-2">
            <Map size={15} style={{ color: savedData.accent_color }} />
            <span style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 14 }}>Quick tour available</span>
          </div>
          <p style={{ color: 'var(--text-3)', fontSize: 13, lineHeight: 1.6 }}>
            We can walk you through the dashboard — Queue, Songs, Overlay, Settings, and more. Takes about 2 minutes.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <button
            onClick={() => onComplete({ ...savedData, startTour: true })}
            className="btn-accent w-full flex items-center justify-center gap-2"
            style={{ background: `linear-gradient(135deg, ${savedData.accent_color}, ${savedData.accent_color}cc)`, fontSize: 15, padding: '12px 24px' }}>
            <Map size={16} /> Show me around
          </button>
          <button
            onClick={() => onComplete({ ...savedData, startTour: false })}
            className="btn-ghost w-full"
            style={{ fontSize: 14 }}>
            Skip — I'll explore on my own
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="text-center pb-1">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-3"
          style={{ background: `${pickedAccent}15`, border: `1px solid ${pickedAccent}30` }}>
          <Mic2 size={24} style={{ color: pickedAccent }} />
        </div>
        <p style={{ color: 'var(--text-3)', fontSize: 14 }}>
          Choose a unique username. Viewers will visit{' '}
          <span className="font-mono" style={{ color: pickedAccent }}>{window.location.host}/<strong>your-username</strong></span>
        </p>
      </div>

      {/* Username */}
      <div>
        <label className="block mb-1.5" style={{ color: 'var(--text-3)', fontWeight: 700, letterSpacing: '0.05em', fontSize: 11, textTransform: 'uppercase' }}>
          Username <span style={{ color: '#f87171' }}>*</span>
        </label>
        <input className="input-field"
          value={username}
          onChange={e => setUsername(slugify(e.target.value))}
          placeholder="e.g. karaoke_miko"
          maxLength={32} autoFocus required />
        <p style={{ color: 'var(--text-4)', fontSize: 11, marginTop: 4 }}>
          Lowercase letters, numbers, underscores only. Min 3 characters.
        </p>
      </div>

      {/* Display name */}
      <div>
        <label className="block mb-1.5" style={{ color: 'var(--text-3)', fontWeight: 700, letterSpacing: '0.05em', fontSize: 11, textTransform: 'uppercase' }}>
          Display name <span style={{ color: 'var(--text-4)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span>
        </label>
        <input className="input-field"
          value={displayName}
          onChange={e => setDisplayName(e.target.value)}
          placeholder="e.g. KaraokeMiko"
          maxLength={50} />
      </div>

      {/* Theme toggle */}
      <div>
        <label className="block mb-2" style={{ color: 'var(--text-3)', fontWeight: 700, letterSpacing: '0.05em', fontSize: 11, textTransform: 'uppercase' }}>
          Appearance
        </label>
        <div className="flex gap-2">
          {[['dark', '🌙', 'Dark'], ['light', '☀️', 'Light']].map(([t, icon, label]) => (
            <button key={t} type="button" onClick={() => theme !== t && toggleTheme()}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold transition-all"
              style={{
                fontSize: 14,
                border: `1.5px solid ${theme === t ? pickedAccent : 'var(--border)'}`,
                background: theme === t ? `${pickedAccent}15` : 'var(--bg-subtle)',
                color: theme === t ? pickedAccent : 'var(--text-3)',
              }}>
              <span>{icon}</span> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Accent color */}
      <div>
        <label className="block mb-2" style={{ color: 'var(--text-3)', fontWeight: 700, letterSpacing: '0.05em', fontSize: 11, textTransform: 'uppercase' }}>
          Accent color
        </label>
        <div className="flex flex-wrap gap-2">
          {ACCENT_PRESETS.map(({ label, value }) => (
            <button key={value} type="button" onClick={() => setPickedAccent(value)}
              title={label}
              className="w-8 h-8 rounded-xl transition-all hover:scale-110 flex items-center justify-center"
              style={{
                background: value,
                border: pickedAccent === value ? `3px solid var(--bg-base)` : '3px solid transparent',
                outline: pickedAccent === value ? `2px solid ${value}` : 'none',
                boxShadow: pickedAccent === value ? `0 0 0 2px ${value}` : 'none',
              }}>
              {pickedAccent === value && <Check size={14} color="#fff" strokeWidth={3} />}
            </button>
          ))}
          {/* Custom color picker */}
          <label className="w-8 h-8 rounded-xl cursor-pointer relative overflow-hidden hover:scale-110 transition-all flex items-center justify-center"
            title="Custom color"
            style={{
              background: 'var(--bg-elevated)',
              border: `1.5px solid var(--border)`,
            }}>
            <span style={{ fontSize: 16 }}>🎨</span>
            <input type="color" className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              value={pickedAccent} onChange={e => setPickedAccent(e.target.value)} />
          </label>
        </div>
        <div className="flex items-center gap-2 mt-2">
          <div className="w-5 h-5 rounded-lg" style={{ background: pickedAccent }} />
          <span style={{ color: 'var(--text-4)', fontSize: 12, fontFamily: 'monospace' }}>{pickedAccent}</span>
        </div>
      </div>

      {error && (
        <p className="p-3 rounded-xl" style={{ color: '#f87171', background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.2)', fontSize: 13 }}>
          ⚠️ {error}
        </p>
      )}

      <button type="submit" disabled={saving} className="btn-accent w-full"
        style={{ background: `linear-gradient(135deg, ${pickedAccent}, ${pickedAccent}cc)`, fontSize: 15, padding: '12px 24px' }}>
        {saving ? 'Setting up…' : '🎤 Set Up My Page'}
      </button>
    </form>
  )
}

function ViewerLinkCard({ username, accentColor }) {
  const [copied, setCopied] = useState(false)
  if (!username) return null
  const url = `${window.location.origin}/${username}`

  const handleCopy = () => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="rounded-2xl p-3" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
      <div className="flex items-center gap-1.5 mb-2">
        <Link size={12} style={{ color: accentColor }} />
        <span style={{ color: 'var(--text-3)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          Viewer Request Link
        </span>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0 px-2.5 py-2 rounded-xl"
          style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
          <span className="block truncate font-mono" style={{ color: 'var(--text-2)', fontSize: 12 }}>{url}</span>
        </div>
        <button onClick={handleCopy}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold transition-all hover:scale-[1.03] flex-shrink-0"
          style={{
            background: copied ? 'rgba(74,222,128,0.1)' : `${accentColor}15`,
            border: `1px solid ${copied ? 'rgba(74,222,128,0.35)' : `${accentColor}35`}`,
            color: copied ? '#4ade80' : accentColor,
            fontSize: 12,
          }}>
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <p style={{ color: 'var(--text-4)', fontSize: 11, marginTop: 6 }}>
        Share this in chat so viewers can submit requests
      </p>
    </div>
  )
}

function LS_TWITCH() {
  try { return JSON.parse(localStorage.getItem('sr_twitch')) || {} } catch { return {} }
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { theme, toggle: toggleTheme } = useTheme()

  const [userId,    setUserId]    = useState(null)
  const [profile,   setProfile]   = useState(null)
  const [setupOpen, setSetupOpen] = useState(false)
  const [tourRun,   setTourRun]   = useState(false)
  const [tourStep,  setTourStep]  = useState(0)
  const [toasts,    setToasts]    = useState([])

  const showToast = useCallback((message, type = 'error') => {
    const id = Date.now()
    setToasts(t => [...t, { id, message, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000)
  }, [])

  const [settings,    setSettings]    = useState(DEFAULT_SETTINGS)
  const [queue,       setQueue]       = useState([])
  const [allQueue,    setAllQueue]    = useState([])
  const [songs,       setSongs]       = useState([])
  const [suggestions, setSuggestions] = useState([])
  const [songLists,   setSongLists]   = useState([])
  const [tab,         setTab]         = useState('queue')
  const [loading,     setLoading]     = useState(true)
  const [bitsToasts,  setBitsToasts]  = useState([])
  const [twitchStatus, setTwitchStatus] = useState('idle')
  const twitchRef = useRef(null)

  const accent = settings.accent_color

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', accent)
    document.documentElement.style.setProperty('--accent-dark', accent + 'cc')
  }, [accent])

  // Get current user
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setUserId(session.user.id)
    })
  }, [])

  // Load all data once userId is known
  useEffect(() => {
    if (!userId) return

    const loadAll = async () => {
      const [profileRes, settingsRes, q, allQ, so, sugg, lists] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).single(),
        supabase.from('settings').select('*').eq('user_id', userId).single(),
        fetchQueue(userId), fetchAllQueue(userId), fetchSongs(userId), fetchSuggestions(userId),
        fetchSongLists(userId),
      ])

      // Profile
      if (!profileRes.data) {
        setSetupOpen(true)
      } else {
        setProfile(profileRes.data)
      }

      // Settings — create defaults if none
      if (settingsRes.data) {
        setSettings(settingsRes.data)
      } else {
        const { data: newSettings } = await supabase.from('settings').insert({
          user_id: userId,
          streamer_name: 'Streamer', stream_title: 'Song Requests', accent_color: '#a78bfa',
          accepting_requests: true, max_requests_per_viewer: 3, auto_open_youtube: true,
        }).select().single()
        if (newSettings) setSettings(newSettings)
      }

      setQueue(q); setAllQueue(allQ); setSongs(so); setSuggestions(sugg); setSongLists(lists)
      setLoading(false)
    }

    loadAll()
  }, [userId])

  // Realtime
  useEffect(() => {
    if (!userId) return
    const ch = supabase.channel('dashboard-rt')
      .on('postgres_changes', { event:'*', schema:'public', table:'settings', filter:`user_id=eq.${userId}` }, (p) => {
        if (p.new) setSettings(s => ({ ...s, ...p.new }))
      })
      .on('postgres_changes', { event:'*', schema:'public', table:'queue', filter:`user_id=eq.${userId}` }, async () => {
        const [q, allQ] = await Promise.all([fetchQueue(userId), fetchAllQueue(userId)])
        setQueue(q); setAllQueue(allQ)
      })
      .on('postgres_changes', { event:'*', schema:'public', table:'songs', filter:`user_id=eq.${userId}` }, async () => {
        setSongs(await fetchSongs(userId))
      })
      .on('postgres_changes', { event:'*', schema:'public', table:'suggestions', filter:`user_id=eq.${userId}` }, async () => {
        setSuggestions(await fetchSuggestions(userId))
      })
      .on('postgres_changes', { event:'*', schema:'public', table:'song_lists', filter:`user_id=eq.${userId}` }, async () => {
        setSongLists(await fetchSongLists(userId))
      })
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [userId])

  // Twitch EventSub
  useEffect(() => {
    const tw = LS_TWITCH()
    if (!tw.access_token || !tw.channel_id || !tw.client_id) return
    const client = new TwitchEventSub({
      accessToken: tw.access_token, clientId: tw.client_id, channelId: tw.channel_id,
      onCheer: (event) => setBitsToasts(t => [...t, { id: Date.now(), eventType: 'bits', ...event }]),
      onRedemption: (event) => {
        const rewardFilter = tw.reward_name?.trim().toLowerCase()
        if (rewardFilter && event.reward?.title?.toLowerCase() !== rewardFilter) return
        setBitsToasts(t => [...t, { id: Date.now(), eventType: 'points', ...event }])
      },
      onStatusChange: setTwitchStatus,
    })
    client.connect()
    twitchRef.current = client
    return () => client.disconnect()
  }, [])

  const nowPlaying = queue.find(q => q.status === 'playing') || null
  const pending    = queue.filter(q => q.status === 'pending')

  const advanceQueue = useCallback(async () => {
    const next = pending[0]
    if (next) await supabase.from('queue').update({ status: 'playing' }).eq('id', next.id)
  }, [pending])

  const handleDone    = useCallback(async (id) => {
    const { error } = await supabase.from('queue').update({ status: 'done' }).eq('id', id)
    if (error) { showToast('Could not mark song as done. Try again.'); return }
    await advanceQueue()
  }, [advanceQueue, showToast])

  const handleSkip    = useCallback(async (id) => {
    const { error } = await supabase.from('queue').update({ status: 'skipped' }).eq('id', id)
    if (error) { showToast('Could not skip song. Try again.'); return }
    if (nowPlaying?.id === id) await advanceQueue()
  }, [nowPlaying, advanceQueue, showToast])

  const handlePlayNow = useCallback(async (item) => {
    if (nowPlaying && nowPlaying.id !== item.id)
      await supabase.from('queue').update({ status: 'pending' }).eq('id', nowPlaying.id)
    const { error } = await supabase.from('queue').update({ status: 'playing' }).eq('id', item.id)
    if (error) { showToast('Could not play song. Try again.'); return }
    if (settings.auto_open_youtube && item.songs?.youtube_url) openYouTube(item.songs.youtube_url)
  }, [nowPlaying, settings.auto_open_youtube, showToast])

  const handleRemove     = useCallback(async (id) => {
    const { error } = await supabase.from('queue').delete().eq('id', id)
    if (error) showToast('Could not remove from queue. Try again.')
  }, [showToast])

  const handleClearQueue = useCallback(async () => {
    const { error } = await supabase.from('queue').delete().eq('status', 'pending').eq('user_id', userId)
    if (error) { showToast('Could not clear queue. Try again.'); return }
    if (nowPlaying) await supabase.from('queue').update({ status: 'skipped' }).eq('id', nowPlaying.id)
  }, [nowPlaying, userId, showToast])

  const handleReorder = useCallback(async (reordered) => {
    setQueue(prev => [...prev.filter(q => q.status === 'playing'), ...reordered])
    await Promise.all(reordered.map((item, i) =>
      supabase.from('queue').update({ position: i + 1 }).eq('id', item.id)
    ))
  }, [])

  const handleMoveUp = useCallback(async (index) => {
    if (index === 0) return
    const reordered = [...pending]
    ;[reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]]
    await handleReorder(reordered)
  }, [pending, handleReorder])

  const handleMoveDown = useCallback(async (index) => {
    if (index === pending.length - 1) return
    const reordered = [...pending]
    ;[reordered[index], reordered[index + 1]] = [reordered[index + 1], reordered[index]]
    await handleReorder(reordered)
  }, [pending, handleReorder])

  const handleAddSong = useCallback(async (data, catalogListId) => {
    const rows = Array.isArray(data) ? data : [data]
    await supabase.from('songs').insert(rows.map(s => ({
      title: s.title, artist: s.artist, language: s.language, category: s.category,
      source: s.source || null, youtube_url: s.youtube_url || null, is_active: true,
      user_id: userId,
      // catalog imports use catalogListId; single-song form uses s.list_id
      list_id: Array.isArray(data) ? (catalogListId || null) : (s.list_id || null),
    })))
  }, [userId])

  const handleEditSong = useCallback(async (id, data) => {
    await supabase.from('songs').update({
      title: data.title, artist: data.artist, language: data.language,
      category: data.category, source: data.source || null, youtube_url: data.youtube_url || null,
      list_id: data.list_id || null,
    }).eq('id', id)
  }, [])

  const handleToggleActive = useCallback(async (id, active) => {
    await supabase.from('songs').update({ is_active: active }).eq('id', id)
  }, [])

  const handleDeleteSong = useCallback(async (id) => {
    await supabase.from('songs').delete().eq('id', id)
  }, [])

  const handleAssignToList = useCallback(async (songId, listId) => {
    await supabase.from('songs').update({ list_id: listId }).eq('id', songId)
  }, [])

  const handleAddList = useCallback(async () => {
    const pos = songLists.length
    await supabase.from('song_lists').insert({
      user_id: userId, name: `List ${pos + 1}`, is_visible: true, position: pos,
    })
  }, [userId, songLists.length])

  const handleSaveList = useCallback(async (id, data) => {
    await supabase.from('song_lists').update({ name: data.name, is_visible: data.is_visible }).eq('id', id)
  }, [])

  const handleDeleteList = useCallback(async (id) => {
    await supabase.from('song_lists').delete().eq('id', id)
  }, [])

  const handleSaveSettings = useCallback(async (form) => {
    const { data } = await supabase.from('settings').upsert(
      { ...form, user_id: userId },
      { onConflict: 'user_id' }
    ).select().single()
    if (data) setSettings(s => ({ ...s, ...data }))
    else setSettings(s => ({ ...s, ...form }))
  }, [userId])

  // Suggestions
  const handleApproveSuggestion = useCallback(async (suggestionId, songData) => {
    await handleAddSong(songData)
    await supabase.from('suggestions').update({ status: 'approved' }).eq('id', suggestionId)
  }, [handleAddSong])

  const handleRejectSuggestion = useCallback(async (suggestionId) => {
    await supabase.from('suggestions').delete().eq('id', suggestionId)
  }, [])

  const handleLogout = async () => { await supabase.auth.signOut(); navigate('/login') }

  const pendingSuggestions = suggestions.filter(s => s.status === 'pending').length

  /* ─── Guided tour ──────────────────────────────────────────── */
  const TOUR_STEPS = [
    {
      target: 'body',
      placement: 'center',
      disableBeacon: true,
      title: '👋 Welcome to your dashboard!',
      content: "Let's take a quick look around so you know where everything is. You can always restart the tour from the Profile tab.",
    },
    {
      target: '[data-tour="accept-toggle"]',
      placement: 'bottom',
      disableBeacon: true,
      title: '🟢 Open / Close requests',
      content: 'Toggle this to open or close song requests for your viewers. Green = accepting, red = paused.',
    },
    {
      target: '[data-tour="viewer-link"]',
      placement: 'bottom',
      disableBeacon: true,
      title: '🔗 Your viewer page',
      content: 'Share this link in your stream chat. Viewers visit this page to browse songs and submit requests — no account needed.',
    },
    {
      target: '[data-tour="tab-queue"]',
      placement: 'bottom',
      disableBeacon: true,
      title: '🎶 Queue tab',
      content: 'Live requests appear here in real-time. You can play, skip, reorder, or remove songs from the queue.',
    },
    {
      target: '[data-tour="now-playing"]',
      placement: 'right',
      disableBeacon: true,
      title: '▶ Now Playing',
      content: 'When you start a song, it shows here. Mark it Done when finished or Skip to move on. YouTube links open automatically if enabled.',
    },
    {
      target: '[data-tour="tab-songs"]',
      placement: 'bottom',
      disableBeacon: true,
      title: '🎵 Songs tab',
      content: 'Your full song library. Add songs manually, import from the built-in catalog, or organize them into named lists.',
    },
    {
      target: '[data-tour="tab-suggestions"]',
      placement: 'bottom',
      disableBeacon: true,
      title: '💡 Suggestions tab',
      content: "Viewers can suggest songs they'd like added to your library. Approve to add them directly, or reject to dismiss.",
    },
    {
      target: '[data-tour="tab-overlay"]',
      placement: 'bottom',
      disableBeacon: true,
      title: '🖥️ Overlay tab',
      content: 'Generate a browser-source URL for OBS. Shows your live queue, now-playing, or done songs right on stream.',
    },
    {
      target: '[data-tour="tab-settings"]',
      placement: 'bottom',
      disableBeacon: true,
      title: '⚙️ Settings tab',
      content: 'Set your streamer name, stream title, accent color, max requests per viewer, and more.',
    },
    {
      target: '[data-tour="tab-profile"]',
      placement: 'bottom',
      disableBeacon: true,
      title: '👤 Profile tab',
      content: 'Update your username, display name, and avatar. You can also restart this tour from here anytime.',
    },
  ]

  function TourTooltip({ step, index, size, isLastStep, backProps, primaryProps, skipProps, tooltipProps }) {
    return (
      <div {...tooltipProps} style={{
        background: 'var(--bg-card)',
        border: `1.5px solid ${accent}40`,
        borderRadius: 20,
        boxShadow: `0 8px 40px rgba(0,0,0,0.35), 0 0 0 1px ${accent}20`,
        maxWidth: 320,
        padding: '20px 22px',
        fontFamily: 'inherit',
      }}>
        {step.title && (
          <p style={{ color: 'var(--text-1)', fontWeight: 800, fontSize: 15, marginBottom: 8 }}>{step.title}</p>
        )}
        <p style={{ color: 'var(--text-3)', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{step.content}</p>
        <div className="flex items-center justify-between mt-4 gap-2">
          <button {...skipProps}
            style={{ color: 'var(--text-4)', fontSize: 12, background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0' }}>
            End tour
          </button>
          <div className="flex items-center gap-2">
            <span style={{ color: 'var(--text-4)', fontSize: 12 }}>{index + 1} / {size}</span>
            {index > 0 && (
              <button {...backProps}
                style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-2)', borderRadius: 10, padding: '6px 14px', fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                Back
              </button>
            )}
            <button {...primaryProps}
              style={{ background: `linear-gradient(135deg, ${accent}, ${accent}cc)`, border: 'none', color: '#fff', borderRadius: 10, padding: '6px 16px', fontSize: 13, cursor: 'pointer', fontWeight: 700, boxShadow: `0 3px 12px ${accent}40` }}>
              {isLastStep ? 'Finish 🎉' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-base)' }}>
      <div className="flex flex-col items-center gap-2.5">
        <div className="w-8 h-8 rounded-full border-2 animate-spin"
          style={{ borderColor: `${accent} transparent transparent transparent` }} />
        <p style={{ color: 'var(--text-3)', fontSize: 13 }}>Loading dashboard…</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
      {/* Error / success toasts */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center pointer-events-none">
          {toasts.map(t => (
            <div key={t.id} className="bounce-in px-4 py-3 rounded-2xl flex items-center gap-2.5 pointer-events-auto"
              style={{
                background: t.type === 'success' ? 'rgba(34,197,94,0.12)' : 'rgba(248,113,113,0.12)',
                border: `1px solid ${t.type === 'success' ? 'rgba(34,197,94,0.3)' : 'rgba(248,113,113,0.3)'}`,
                color: t.type === 'success' ? '#4ade80' : '#f87171',
                backdropFilter: 'blur(12px)',
                boxShadow: '0 4px 24px rgba(0,0,0,0.25)',
                fontSize: 14, fontWeight: 600, maxWidth: 360,
              }}>
              <span>{t.type === 'success' ? '✓' : '⚠️'}</span>
              {t.message}
            </div>
          ))}
        </div>
      )}

      {/* Guided tour */}
      <Joyride
        steps={TOUR_STEPS}
        run={tourRun}
        stepIndex={tourStep}
        continuous
        showSkipButton
        disableOverlayClose
        spotlightClicks={false}
        tooltipComponent={TourTooltip}
        floaterProps={{ disableAnimation: true }}
        styles={{ options: { zIndex: 9999, arrowColor: 'var(--bg-card)' } }}
        callback={({ action, index, status, type }) => {
          if ([STATUS.FINISHED, STATUS.SKIPPED].includes(status)) {
            setTourRun(false); setTourStep(0)
          } else if (type === EVENTS.STEP_AFTER || type === EVENTS.TARGET_NOT_FOUND) {
            setTourStep(action === ACTIONS.PREV ? index - 1 : index + 1)
          }
        }}
      />
      {/* Header */}
      <div className="sticky top-0 z-20"
        style={{ background: 'var(--bg-nav)', borderBottom: '1px solid var(--border)', backdropFilter: 'blur(20px)' }}>
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: `linear-gradient(90deg, ${accent}08, transparent 40%)` }} />
        <div className="relative max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.display_name || profile.username}
                className="w-8 h-8 rounded-xl object-cover flex-shrink-0"
                style={{ border: `1px solid ${accent}30` }} />
            ) : (
              <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ background: `linear-gradient(135deg, ${accent}25, ${accent}10)`, border: `1px solid ${accent}30` }}>
                <Mic2 size={14} style={{ color: accent }} />
              </div>
            )}
            <div>
              <span style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 14 }}>
                {profile?.display_name || profile?.username || settings.streamer_name}
              </span>
              <span className="ml-1.5 hidden sm:inline" style={{ color: 'var(--text-4)', fontSize: 12 }}>Dashboard</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {twitchStatus === 'connected' && (
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg"
                style={{ background: 'rgba(145,71,255,0.1)', border: '1px solid rgba(145,71,255,0.2)' }}>
                <span className="w-1.5 h-1.5 rounded-full dot-pulse" style={{ background: '#9147ff' }} />
                <span style={{ color: '#bf94ff', fontSize: 11, fontWeight: 600 }}>Bits</span>
              </div>
            )}

            {profile?.username && (
              <a data-tour="viewer-link" href={`/${profile.username}`} target="_blank" rel="noreferrer"
                className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg text-xs transition-all hover:opacity-80"
                style={{ background: `${accent}10`, border: `1px solid ${accent}25`, color: accent, fontWeight: 600, fontSize: 11 }}>
                /{profile.username}
              </a>
            )}

            <a href="/streamer"
              className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg text-xs transition-all hover:opacity-80"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-2)', fontWeight: 600, fontSize: 11 }}>
              <MonitorPlay size={11} /> Streamer View
            </a>

            <button data-tour="accept-toggle"
              onClick={() => handleSaveSettings({ ...settings, accepting_requests: !settings.accepting_requests })}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-600 transition-all hover:scale-[1.02]"
              style={{
                fontWeight: 600, fontSize: 12,
                background: settings.accepting_requests ? 'rgba(74,222,128,0.08)' : 'rgba(248,113,113,0.08)',
                border: `1px solid ${settings.accepting_requests ? 'rgba(74,222,128,0.28)' : 'rgba(248,113,113,0.28)'}`,
                color: settings.accepting_requests ? '#4ade80' : '#f87171',
              }}>
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${settings.accepting_requests ? 'dot-pulse' : ''}`}
                style={{ background: settings.accepting_requests ? '#4ade80' : '#f87171' }} />
              {settings.accepting_requests ? 'Open' : 'Closed'}
            </button>

            <button onClick={toggleTheme}
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:scale-110"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', fontSize: 14 }}>
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>

            <button onClick={handleLogout}
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:opacity-70"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-3)' }}>
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Bits toast area */}
      {bitsToasts.length > 0 && (
        <div className="fixed top-16 right-4 z-50 space-y-2">
          {bitsToasts.map(toast => (
            <EventToast key={toast.id} event={toast}
              onDismiss={() => setBitsToasts(t => t.filter(x => x.id !== toast.id))} />
          ))}
        </div>
      )}

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left column */}
          <div className="lg:col-span-1 space-y-3">
            <ViewerLinkCard username={profile?.username} accentColor={accent} />
            <div data-tour="now-playing">
              <NowPlaying item={nowPlaying} onDone={handleDone} onSkip={handleSkip} accentColor={accent} />
            </div>
            <YouTubePanel queue={pending} />
            <StatsSection songs={songs} queueAll={allQueue} accentColor={accent} />
          </div>

          {/* Right column */}
          <div className="lg:col-span-2">
            {/* Tab nav */}
            <div className="flex gap-1 p-1 rounded-xl mb-4 overflow-x-auto"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              {TABS.map(({ id, label, icon: Icon }) => (
                <button key={id} data-tour={`tab-${id}`} onClick={() => setTab(id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm transition-all relative flex-shrink-0 min-w-0"
                  style={tab === id
                    ? { background: `linear-gradient(135deg, ${accent}, ${accent}cc)`, color: '#fff', fontWeight: 600, boxShadow: `0 2px 10px ${accent}30`, fontSize: 13 }
                    : { color: 'var(--text-3)', fontWeight: 500, fontSize: 13 }}>
                  <Icon size={13} />
                  <span className="hidden sm:inline truncate">{label}</span>
                  {/* Badge for pending suggestions */}
                  {id === 'suggestions' && pendingSuggestions > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-white"
                      style={{ background: '#ef4444', fontSize: 9, fontWeight: 800 }}>
                      {pendingSuggestions > 9 ? '9+' : pendingSuggestions}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="fade-up">
              {tab === 'queue' && (
                <QueueSection queue={pending} onPlayNow={handlePlayNow} onSkip={handleSkip}
                  onRemove={handleRemove} onReorder={handleReorder}
                  onMoveUp={handleMoveUp} onMoveDown={handleMoveDown}
                  onClearAll={handleClearQueue} accentColor={accent} />
              )}
              {tab === 'songs' && (
                <SongListTab
                  songs={songs} lists={songLists} accentColor={accent}
                  onAdd={handleAddSong} onEdit={handleEditSong}
                  onToggleActive={handleToggleActive} onDelete={handleDeleteSong}
                  onAssignToList={handleAssignToList}
                  onAddList={handleAddList} onSaveList={handleSaveList} onDeleteList={handleDeleteList}
                />
              )}
              {tab === 'suggestions' && (
                <SuggestionsTab
                  suggestions={suggestions}
                  onApprove={handleApproveSuggestion}
                  onReject={handleRejectSuggestion}
                  accentColor={accent}
                />
              )}
              {tab === 'overlay' && (
                <OverlayConfig accentColor={accent} username={profile?.username} />
              )}
              {tab === 'settings' && (
                <SettingsTab settings={settings} onSave={handleSaveSettings}
                  theme={theme} onToggleTheme={toggleTheme} />
              )}
              {tab === 'profile' && (
                <ProfileTab
                  profile={profile}
                  userId={userId}
                  accentColor={accent}
                  onProfileSaved={(updated) => setProfile(p => ({ ...p, ...updated }))}
                  onStartTour={() => { setTourStep(0); setTourRun(true) }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* First-time setup modal */}
      <Modal open={setupOpen} onClose={() => setSetupOpen(false)} title="Set Up Your Streamer Page" size="sm">
        <SetupModal
          userId={userId}
          onComplete={(profileData) => {
            setProfile({ id: userId, ...profileData })
            if (profileData.accent_color) setSettings(s => ({ ...s, accent_color: profileData.accent_color }))
            setSetupOpen(false)
            if (profileData.startTour) { setTourStep(0); setTourRun(true) }
          }}
        />
      </Modal>
    </div>
  )
}
