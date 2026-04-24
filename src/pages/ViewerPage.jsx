import { useEffect, useState, useMemo, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Search, Mic2, SlidersHorizontal, BookOpen } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import SongCard from '../components/viewer/SongCard'
import RequestModal from '../components/viewer/RequestModal'
import QueuePanel from '../components/viewer/QueuePanel'
import SuggestSong from '../components/viewer/SuggestSong'
import { getViewerData, saveViewerData } from '../components/viewer/RequestModal'
import { parsePriority } from '../lib/bitsUtils'

async function getPriorityPosition(priority, streamerId) {
  if (priority === 3) {
    const { data: last } = await supabase.from('queue').select('position')
      .eq('status', 'pending').eq('user_id', streamerId)
      .order('position', { ascending: false }).limit(1).single()
    return { position: (last?.position ?? 0) + 1, shifts: [] }
  }

  const { data: pending } = await supabase.from('queue')
    .select('id, position, note')
    .eq('status', 'pending').eq('user_id', streamerId)
    .order('position')

  if (!pending?.length) return { position: 1, shifts: [] }

  let insertAfterPos = 0
  for (const item of pending) {
    const p = parsePriority(item.note)
    if (priority === 1 && p.type === 'bits')  insertAfterPos = item.position
    if (priority === 2 && p.priority <= 2)    insertAfterPos = item.position
  }

  const shifts = pending.filter(q => q.position > insertAfterPos).map(q => q.id)
  return { position: insertAfterPos + 1, shifts }
}

const DEFAULT_SETTINGS = {
  streamer_name: 'Streamer', stream_title: 'Song Requests',
  accent_color: '#a78bfa', accepting_requests: true, max_requests_per_viewer: 3,
  suggestion_prompt: "Don't see your song? Suggest it here — the streamer might add it to the list!",
}
const ALL = 'All'

function NotFoundView() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-base)' }}>
      <div className="text-center space-y-3">
        <div className="text-5xl">🎤</div>
        <p style={{ color: 'var(--text-1)', fontWeight: 800, fontSize: 20 }}>Streamer not found</p>
        <p style={{ color: 'var(--text-4)', fontSize: 14 }}>Check the URL and try again.</p>
      </div>
    </div>
  )
}

export default function ViewerPage() {
  const { username } = useParams()
  const { toggle, isDark } = useTheme()

  const [streamerId, setStreamerId]         = useState(null)
  const [streamerNotFound, setStreamerNotFound] = useState(false)
  const [settings, setSettings]             = useState(DEFAULT_SETTINGS)
  const [songs, setSongs]                   = useState([])
  const [songLists, setSongLists]           = useState([])
  const [activeListId, setActiveListId]     = useState(null) // null = All
  const [queue, setQueue]                   = useState([])
  const [loading, setLoading]               = useState(true)
  const [filterLang, setFilterLang]         = useState(ALL)
  const [filterCat, setFilterCat]           = useState(ALL)
  const [search, setSearch]                 = useState('')
  const [requestSong, setRequestSong]       = useState(null)
  const [queueOpen, setQueueOpen]           = useState(false)
  const [isMobile, setIsMobile]             = useState(window.innerWidth < 768)
  const [limitReached, setLimitReached]     = useState(false)

  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', h)
    return () => window.removeEventListener('resize', h)
  }, [])

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', settings.accent_color)
    document.documentElement.style.setProperty('--accent-dark', settings.accent_color + 'cc')
  }, [settings.accent_color])

  // 1. Resolve username → streamerId
  useEffect(() => {
    if (!username) { setStreamerNotFound(true); setLoading(false); return }
    supabase.from('profiles')
      .select('id')
      .eq('username', username.toLowerCase())
      .single()
      .then(({ data, error }) => {
        if (error || !data) { setStreamerNotFound(true); setLoading(false) }
        else setStreamerId(data.id)
      })
  }, [username])

  // 2. Load data once streamerId is known
  useEffect(() => {
    if (!streamerId) return
    Promise.all([
      supabase.from('settings').select('*').eq('user_id', streamerId).single(),
      supabase.from('songs').select('*').eq('is_active', true).eq('user_id', streamerId).order('title'),
      supabase.from('queue')
        .select('*, songs(title,artist,source,youtube_url)')
        .eq('status', 'pending').eq('user_id', streamerId).order('position'),
      supabase.from('song_lists').select('*')
        .eq('user_id', streamerId).eq('is_visible', true)
        .order('position').order('created_at'),
    ]).then(([s, so, q, lists]) => {
      if (s.data)     setSettings(s.data)
      if (so.data)    setSongs(so.data)
      if (q.data)     setQueue(q.data)
      if (lists.data) setSongLists(lists.data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [streamerId])

  // 3. Realtime subscriptions
  useEffect(() => {
    if (!streamerId) return
    const ch = supabase.channel(`viewer-rt-${streamerId}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'settings', filter: `user_id=eq.${streamerId}` },
        (p) => { if (p.new) setSettings((s) => ({ ...s, ...p.new })) }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'queue', filter: `user_id=eq.${streamerId}` },
        async () => {
          const { data } = await supabase
            .from('queue').select('*, songs(title,artist,source,youtube_url)')
            .eq('status', 'pending').eq('user_id', streamerId).order('position')
          if (data) setQueue(data)
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'songs', filter: `user_id=eq.${streamerId}` },
        async () => {
          const { data } = await supabase
            .from('songs').select('*').eq('is_active', true).eq('user_id', streamerId).order('title')
          if (data) setSongs(data)
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'song_lists', filter: `user_id=eq.${streamerId}` },
        async () => {
          const { data } = await supabase.from('song_lists').select('*')
            .eq('user_id', streamerId).eq('is_visible', true).order('position').order('created_at')
          if (data) setSongLists(data)
        }
      )
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [streamerId])

  useEffect(() => {
    const viewer = getViewerData()
    const active = viewer.requests.filter((id) => queue.some((q) => q.song_id === id))
    if (active.length !== viewer.requests.length) saveViewerData({ ...viewer, requests: active })
    setLimitReached(active.length >= settings.max_requests_per_viewer)
  }, [queue, settings.max_requests_per_viewer])

  const languages  = useMemo(() => [ALL, ...new Set(songs.map((s) => s.language).filter(Boolean))], [songs])
  const categories = useMemo(() => [ALL, ...new Set(songs.map((s) => s.category).filter(Boolean))], [songs])

  const filtered = useMemo(() => songs.filter((s) => {
    if (activeListId && s.list_id !== activeListId) return false
    if (filterLang !== ALL && s.language !== filterLang) return false
    if (filterCat  !== ALL && s.category !== filterCat)  return false
    if (search) {
      const q = search.toLowerCase()
      return s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q) ||
        (s.source || '').toLowerCase().includes(q)
    }
    return true
  }), [songs, activeListId, filterLang, filterCat, search])

  const queuedIds = useMemo(() => new Set(queue.map((q) => q.song_id)), [queue])

  const handleRequest = useCallback(async ({ songId, name, note, priority: pType }) => {
    const viewer = getViewerData()
    if (viewer.requests.length >= settings.max_requests_per_viewer)
      throw new Error(`You've reached the limit of ${settings.max_requests_per_viewer} requests.`)

    const priorityNum = pType === 'bits' ? 1 : pType === 'points' ? 2 : 3
    const { position, shifts } = await getPriorityPosition(priorityNum, streamerId)

    if (shifts.length) {
      await Promise.all(
        shifts.map((id, i) =>
          supabase.from('queue')
            .update({ position: position + 1 + i })
            .eq('id', id)
        )
      )
    }

    const { error } = await supabase.from('queue').insert({
      song_id: songId, requester_name: name, note: note || null,
      status: 'pending', position,
      user_id: streamerId,
    })
    if (error) throw new Error(error.message)
    saveViewerData({ ...viewer, requests: [...viewer.requests, songId] })
  }, [settings.max_requests_per_viewer, streamerId])

  const accent      = settings.accent_color
  const isAccepting = settings.accepting_requests

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-base)' }}>
      <div className="flex flex-col items-center gap-2.5">
        <div className="w-8 h-8 rounded-full border-2 animate-spin"
          style={{ borderColor: `${accent} transparent transparent transparent` }} />
        <p style={{ color: 'var(--text-3)', fontSize: 13 }}>Loading songs…</p>
      </div>
    </div>
  )

  if (streamerNotFound) return <NotFoundView />

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
      {/* Header */}
      <div className="sticky top-0 z-10" style={{
        background: 'var(--bg-nav)',
        borderBottom: '1px solid var(--border)',
        backdropFilter: 'blur(20px)',
      }}>
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: `radial-gradient(ellipse 60% 100% at 0% 50%, ${accent}10, transparent)` }} />
        <div className="relative max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          {/* Avatar / pfp */}
          <div className="relative flex-shrink-0">
            {settings.avatar_url ? (
              <img src={settings.avatar_url} alt={settings.streamer_name}
                className="w-9 h-9 rounded-xl object-cover"
                style={{ border: `1px solid ${accent}35` }} />
            ) : (
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: `linear-gradient(135deg, ${accent}25, ${accent}10)`, border: `1px solid ${accent}35` }}>
                <Mic2 size={16} style={{ color: accent }} />
              </div>
            )}
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 ${isAccepting ? 'dot-pulse' : ''}`}
              style={{ background: isAccepting ? '#4ade80' : '#f87171', borderColor: 'var(--bg-nav)' }}
            />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <h1 style={{ color: 'var(--text-1)', fontWeight: 800, fontSize: 17, lineHeight: 1.2 }}>
                {settings.display_name || settings.streamer_name}
              </h1>
              <span style={{ color: 'var(--text-4)', fontSize: 13 }}>· {settings.stream_title}</span>
            </div>
            <p style={{ color: isAccepting ? '#4ade80' : '#f87171', fontWeight: 600, fontSize: 12, marginTop: 1 }}>
              {isAccepting ? '● Accepting requests' : '● Requests closed'}
            </p>
          </div>

          {/* Theme toggle */}
          <button onClick={toggle}
            className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:scale-110"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', fontSize: 14 }}>
            {isDark ? '☀️' : '🌙'}
          </button>
        </div>
      </div>

      {/* Main */}
      <div className="max-w-5xl mx-auto px-4 py-5">
        <div className="flex gap-5">
          {/* Left: songs */}
          <div className="flex-1 min-w-0">
            {/* Song list tabs (only shown when streamer has custom lists) */}
            {songLists.length > 0 && (
              <div className="flex items-center gap-1.5 mb-4 overflow-x-auto scroll-strip">
                <button
                  onClick={() => { setActiveListId(null); setFilterLang(ALL); setFilterCat(ALL) }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl flex-shrink-0 transition-all"
                  style={!activeListId
                    ? { background: `linear-gradient(135deg, ${accent}, ${accent}cc)`, color: '#fff', fontWeight: 700, fontSize: 12, boxShadow: `0 2px 10px ${accent}30` }
                    : { background: 'var(--bg-card)', color: 'var(--text-3)', fontWeight: 500, fontSize: 12, border: '1px solid var(--border)' }}>
                  <BookOpen size={12} /> All Songs
                </button>
                {songLists.map(list => (
                  <button key={list.id}
                    onClick={() => { setActiveListId(list.id); setFilterLang(ALL); setFilterCat(ALL) }}
                    className="flex-shrink-0 px-3 py-1.5 rounded-xl transition-all"
                    style={activeListId === list.id
                      ? { background: `${accent}18`, color: accent, fontWeight: 700, fontSize: 12, border: `1.5px solid ${accent}35` }
                      : { background: 'var(--bg-card)', color: 'var(--text-3)', fontWeight: 500, fontSize: 12, border: '1px solid var(--border)' }}>
                    <span className="max-w-28 truncate block">{list.name}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Search */}
            <div className="relative mb-4">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--text-4)' }} />
              <input className="input-field pl-10"
                placeholder="Search songs, artists, or source…"
                value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            {/* Filters */}
            <div className="rounded-xl p-3 mb-4 space-y-2"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="flex items-center gap-1.5 mb-1">
                <SlidersHorizontal size={12} style={{ color: 'var(--text-4)' }} />
                <span style={{ color: 'var(--text-4)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Filter
                </span>
                {(filterLang !== ALL || filterCat !== ALL) && (
                  <button onClick={() => { setFilterLang(ALL); setFilterCat(ALL) }}
                    className="ml-auto" style={{ color: accent, fontSize: 11, fontWeight: 600 }}>
                    Clear
                  </button>
                )}
              </div>
              {/* Language */}
              <div>
                <p style={{ color: 'var(--text-4)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 5 }}>
                  Language
                </p>
                <div className="scroll-strip">
                  {languages.map((lang) => (
                    <button key={lang} onClick={() => setFilterLang(lang)}
                      className="pill flex-shrink-0 transition-all"
                      style={filterLang === lang
                        ? { background: `linear-gradient(135deg, ${accent}, ${accent}cc)`, color: '#fff', borderColor: 'transparent', boxShadow: `0 2px 10px ${accent}30` }
                        : { background: 'var(--bg-subtle)', color: 'var(--text-3)', borderColor: 'var(--border)' }}>
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
              {/* Category */}
              <div>
                <p style={{ color: 'var(--text-4)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 5 }}>
                  Category
                </p>
                <div className="scroll-strip">
                  {categories.map((cat) => (
                    <button key={cat} onClick={() => setFilterCat(cat)}
                      className="pill flex-shrink-0 transition-all"
                      style={filterCat === cat
                        ? { background: `${accent}18`, color: accent, borderColor: `${accent}45` }
                        : { background: 'var(--bg-subtle)', color: 'var(--text-3)', borderColor: 'var(--border)' }}>
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Limit notice */}
            {limitReached && (
              <div className="mb-4 flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl"
                style={{ background: 'rgba(251,191,36,0.07)', border: '1px solid rgba(251,191,36,0.18)' }}>
                <span className="flex-shrink-0">⏳</span>
                <p style={{ color: '#fbbf24', fontSize: 13 }}>
                  You've reached the limit of <strong>{settings.max_requests_per_viewer} requests</strong>. Hang tight!
                </p>
              </div>
            )}

            {/* Song count */}
            <p className="mb-3" style={{ color: 'var(--text-4)', fontSize: 12 }}>
              {filtered.length} {filtered.length === 1 ? 'song' : 'songs'}
              {(filterLang !== ALL || filterCat !== ALL || search) && ' matching'}
            </p>

            {/* Song list */}
            <div className="space-y-1.5 mb-4">
              {filtered.length === 0 && songs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                  <div className="text-4xl">🎵</div>
                  <p style={{ color: 'var(--text-2)', fontWeight: 700, fontSize: 15 }}>No songs available yet</p>
                  <p style={{ color: 'var(--text-4)', fontSize: 13 }}>Check back soon!</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                  <div className="text-4xl">🔍</div>
                  <p style={{ color: 'var(--text-2)', fontWeight: 700, fontSize: 15 }}>No songs match</p>
                  <p style={{ color: 'var(--text-4)', fontSize: 13 }}>Try clearing your filters</p>
                </div>
              ) : (
                filtered.map((song, i) => (
                  <div key={song.id} className="fade-up"
                    style={{ animationDelay: `${Math.min(i * 25, 160)}ms`, animationFillMode: 'both' }}>
                    <SongCard
                      song={song}
                      onRequest={() => setRequestSong(song)}
                      inQueue={queuedIds.has(song.id)}
                      requestsClosed={!isAccepting || limitReached}
                      accentColor={accent}
                    />
                  </div>
                ))
              )}
            </div>

            {/* Suggest a song */}
            <SuggestSong
              prompt={settings.suggestion_prompt}
              accentColor={accent}
              streamerId={streamerId}
            />
          </div>

          {/* Desktop queue sidebar */}
          {!isMobile && (
            <div className="w-64 flex-shrink-0">
              <div className="sticky top-16">
                <QueuePanel queue={queue} accentColor={accent} isOpen={true} onToggle={() => {}} isMobile={false} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile: bottom sheet + fab */}
      {isMobile && (
        <>
          <QueuePanel queue={queue} accentColor={accent} isOpen={queueOpen}
            onToggle={() => setQueueOpen(v => !v)} isMobile={true} />
          <button onClick={() => setQueueOpen(v => !v)}
            className="fixed bottom-6 right-4 z-50 w-12 h-12 rounded-2xl flex items-center justify-center text-lg transition-all hover:scale-110 active:scale-95"
            style={{ background: `linear-gradient(135deg, ${accent}, ${accent}cc)`, boxShadow: `0 6px 24px ${accent}50` }}>
            🎤
            {queue.length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs font-800 text-white"
                style={{ background: '#ef4444', fontWeight: 800, fontSize: 10, boxShadow: '0 2px 6px rgba(239,68,68,0.5)' }}>
                {queue.length > 9 ? '9+' : queue.length}
              </span>
            )}
          </button>
        </>
      )}

      <RequestModal
        song={requestSong}
        onClose={() => setRequestSong(null)}
        onSubmit={handleRequest}
        accentColor={accent}
      />
    </div>
  )
}
