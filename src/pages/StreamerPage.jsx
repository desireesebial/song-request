import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  Play, SkipForward, Trash2, Youtube, GripVertical, ChevronUp, ChevronDown,
  Mic2, LogOut, LayoutDashboard, Zap, Star, AlertTriangle, Check, X,
} from 'lucide-react'
import { parsePriority, bitsLabel, BITS, POINTS } from '../lib/bitsUtils'
import Modal from '../components/shared/Modal'

const SONG_COLS = '*, songs(title,artist,source,youtube_url)'

async function fetchQueue(userId) {
  const { data } = await supabase.from('queue').select(SONG_COLS)
    .in('status', ['pending', 'playing']).eq('user_id', userId).order('position')
  return data || []
}

function getYouTubeEmbedId(url) {
  if (!url) return null
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/)
  return m ? m[1] : null
}

function PriorityBadge({ parsed }) {
  if (parsed.type === 'bits') return (
    <span className="flex items-center gap-0.5 flex-shrink-0"
      style={{ background: BITS.bg, color: BITS.text, border: `1px solid ${BITS.border}`, borderRadius: 99, fontSize: 10, fontWeight: 700, padding: '1px 6px' }}>
      <Zap size={9} /> {bitsLabel(parsed.bits)}
    </span>
  )
  if (parsed.type === 'points') return (
    <span className="flex items-center gap-0.5 flex-shrink-0"
      style={{ background: POINTS.bg, color: POINTS.text, border: `1px solid ${POINTS.border}`, borderRadius: 99, fontSize: 10, fontWeight: 700, padding: '1px 6px' }}>
      <Star size={9} /> Points
    </span>
  )
  return null
}

function SortableRow({ item, index, total, onPlayNow, onSkip, onRemove, onMoveUp, onMoveDown, accentColor }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  const [confirmRemove, setConfirmRemove] = useState(false)
  const song = item.songs
  const parsed = parsePriority(item.note)
  const { note: displayNote } = parsed
  const pStyle = parsed.type === 'bits' ? BITS : parsed.type === 'points' ? POINTS : null

  return (
    <div ref={setNodeRef}
      className="flex items-center gap-2 p-2.5 rounded-xl group transition-all"
      style={{
        transform: CSS.Transform.toString(transform), transition,
        opacity: isDragging ? 0.5 : 1,
        background: isDragging ? 'var(--bg-elevated)' : pStyle ? pStyle.bg : 'var(--bg-subtle)',
        border: isDragging ? `1px solid ${accentColor}35` : pStyle ? `1px solid ${pStyle.border}` : '1px solid var(--border)',
        boxShadow: isDragging ? 'var(--shadow-md)' : pStyle ? pStyle.glow : 'none',
      }}>
      <div {...attributes} {...listeners} className="drag-handle flex-shrink-0 rounded-lg p-0.5" style={{ color: 'var(--text-4)' }}>
        <GripVertical size={13} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="truncate" style={{ color: 'var(--text-1)', fontWeight: 600, fontSize: 13 }}>{song?.title}</span>
          <PriorityBadge parsed={parsed} />
        </div>
        <p className="truncate" style={{ color: 'var(--text-3)', fontSize: 12 }}>{song?.artist}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span style={{ color: 'var(--text-4)', fontSize: 11 }}>👤 {item.requester_name}</span>
          {displayNote && <span className="truncate" style={{ color: 'var(--text-4)', fontSize: 11 }}>· "{displayNote}"</span>}
        </div>
      </div>

      <div className="flex items-center gap-0.5 flex-shrink-0">
        <div className="flex flex-col gap-0.5 mr-0.5">
          <button onClick={() => onMoveUp(index)} disabled={index === 0} title="Move Up"
            className="w-5 h-5 rounded flex items-center justify-center transition-all hover:scale-110 disabled:opacity-20"
            style={{ background: 'var(--bg-elevated)', color: 'var(--text-3)', border: '1px solid var(--border)' }}>
            <ChevronUp size={10} />
          </button>
          <button onClick={() => onMoveDown(index)} disabled={index === total - 1} title="Move Down"
            className="w-5 h-5 rounded flex items-center justify-center transition-all hover:scale-110 disabled:opacity-20"
            style={{ background: 'var(--bg-elevated)', color: 'var(--text-3)', border: '1px solid var(--border)' }}>
            <ChevronDown size={10} />
          </button>
        </div>
        <button onClick={() => onPlayNow(item)} title="Play Now"
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-all hover:scale-110"
          style={{ background: 'rgba(34,197,94,0.12)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.18)' }}>
          <Play size={11} />
        </button>
        <button onClick={() => onSkip(item.id)} title="Skip"
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-all hover:scale-110"
          style={{ background: 'rgba(251,191,36,0.12)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.18)' }}>
          <SkipForward size={11} />
        </button>
        {confirmRemove ? (
          <div className="flex items-center gap-1">
            <button onClick={() => onRemove(item.id)}
              className="px-2 py-1 rounded-lg text-xs font-bold transition-all hover:scale-105"
              style={{ background: 'rgba(248,113,113,0.2)', color: '#f87171', border: '1px solid rgba(248,113,113,0.3)', fontSize: 11 }}>
              Remove
            </button>
            <button onClick={() => setConfirmRemove(false)}
              className="w-6 h-6 rounded-lg flex items-center justify-center"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-4)' }}>
              <X size={10} />
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirmRemove(true)} title="Remove"
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all hover:scale-110"
            style={{ background: 'rgba(248,113,113,0.12)', color: '#f87171', border: '1px solid rgba(248,113,113,0.18)' }}>
            <Trash2 size={11} />
          </button>
        )}
      </div>
    </div>
  )
}

export default function StreamerPage() {
  const navigate = useNavigate()
  const [userId, setUserId] = useState(null)
  const [settings, setSettings] = useState({ accepting_requests: true, accent_color: '#a78bfa', auto_open_youtube: true })
  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(true)
  const [clearConfirm, setClearConfirm] = useState(false)
  const iframeRef = useRef(null)

  const accent = settings.accent_color

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', accent)
    document.documentElement.style.setProperty('--accent-dark', accent + 'cc')
  }, [accent])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setUserId(session.user.id)
      else navigate('/login', { replace: true })
    })
  }, [navigate])

  useEffect(() => {
    if (!userId) return
    const load = async () => {
      const [settingsRes, q] = await Promise.all([
        supabase.from('settings').select('*').eq('user_id', userId).single(),
        fetchQueue(userId),
      ])
      if (settingsRes.data) setSettings(settingsRes.data)
      setQueue(q)
      setLoading(false)
    }
    load()
  }, [userId])

  useEffect(() => {
    if (!userId) return
    const ch = supabase.channel('streamer-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings', filter: `user_id=eq.${userId}` }, (p) => {
        if (p.new) setSettings(s => ({ ...s, ...p.new }))
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queue', filter: `user_id=eq.${userId}` }, async () => {
        setQueue(await fetchQueue(userId))
      })
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [userId])

  const nowPlaying = queue.find(q => q.status === 'playing') || null
  const pending = queue.filter(q => q.status === 'pending')

  const embedId = getYouTubeEmbedId(nowPlaying?.songs?.youtube_url)

  const toggleRequests = useCallback(async () => {
    const next = !settings.accepting_requests
    setSettings(s => ({ ...s, accepting_requests: next }))
    await supabase.from('settings').update({ accepting_requests: next }).eq('user_id', userId)
  }, [settings.accepting_requests, userId])

  const advanceQueue = useCallback(async () => {
    const next = pending[0]
    if (next) await supabase.from('queue').update({ status: 'playing' }).eq('id', next.id)
  }, [pending])

  const handlePlayNow = useCallback(async (item) => {
    if (nowPlaying && nowPlaying.id !== item.id)
      await supabase.from('queue').update({ status: 'pending' }).eq('id', nowPlaying.id)
    await supabase.from('queue').update({ status: 'playing' }).eq('id', item.id)
  }, [nowPlaying])

  const handleSkip = useCallback(async (id) => {
    await supabase.from('queue').update({ status: 'skipped' }).eq('id', id)
    if (nowPlaying?.id === id) await advanceQueue()
  }, [nowPlaying, advanceQueue])

  const handleDone = useCallback(async (id) => {
    await supabase.from('queue').update({ status: 'done' }).eq('id', id)
    await advanceQueue()
  }, [advanceQueue])

  const handleRemove = useCallback(async (id) => {
    await supabase.from('queue').delete().eq('id', id)
  }, [])

  const handleClearAll = useCallback(async () => {
    await supabase.from('queue').delete().in('status', ['pending', 'playing']).eq('user_id', userId)
  }, [userId])

  const handleReorder = useCallback(async (reordered) => {
    setQueue(prev => [...prev.filter(q => q.status === 'playing'), ...reordered])
    await Promise.all(reordered.map((item, i) =>
      supabase.from('queue').update({ position: i + 1 }).eq('id', item.id)
    ))
  }, [])

  const handleMoveUp = useCallback(async (index) => {
    if (index === 0) return
    const r = [...pending];
    [r[index - 1], r[index]] = [r[index], r[index - 1]]
    await handleReorder(r)
  }, [pending, handleReorder])

  const handleMoveDown = useCallback(async (index) => {
    if (index === pending.length - 1) return
    const r = [...pending];
    [r[index], r[index + 1]] = [r[index + 1], r[index]]
    await handleReorder(r)
  }, [pending, handleReorder])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    const oi = pending.findIndex(q => q.id === active.id)
    const ni = pending.findIndex(q => q.id === over.id)
    handleReorder(arrayMove(pending, oi, ni))
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-base)' }}>
      <div className="flex flex-col items-center gap-2.5">
        <div className="w-8 h-8 rounded-full border-2 animate-spin"
          style={{ borderColor: `${accent} transparent transparent transparent` }} />
        <p style={{ color: 'var(--text-3)', fontSize: 13 }}>Loading…</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-base)' }}>
      {/* Header */}
      <div className="sticky top-0 z-20 flex-shrink-0"
        style={{ background: 'var(--bg-nav)', borderBottom: '1px solid var(--border)', backdropFilter: 'blur(20px)' }}>
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: `linear-gradient(90deg, ${accent}08, transparent 40%)` }} />
        <div className="relative px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: `linear-gradient(135deg, ${accent}25, ${accent}10)`, border: `1px solid ${accent}30` }}>
              <Mic2 size={14} style={{ color: accent }} />
            </div>
            <span style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 14 }}>Streamer View</span>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/dashboard"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:opacity-80"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-2)', fontSize: 12 }}>
              <LayoutDashboard size={12} /> Dashboard
            </Link>
            <button onClick={handleLogout}
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:opacity-70"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-3)' }}>
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden" style={{ height: 'calc(100vh - 53px)' }}>

        {/* Left: YouTube embed */}
        <div className="flex-1 flex flex-col" style={{ background: '#000', minWidth: 0 }}>
          {embedId ? (
            <iframe
              ref={iframeRef}
              key={embedId}
              src={`https://www.youtube.com/embed/${embedId}?autoplay=1&rel=0`}
              title="Now Playing"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-4"
              style={{ background: 'var(--bg-card)' }}>
              <div className="w-20 h-20 rounded-3xl flex items-center justify-center"
                style={{ background: `${accent}15`, border: `2px solid ${accent}30` }}>
                <Youtube size={36} style={{ color: accent, opacity: 0.5 }} />
              </div>
              <div className="text-center">
                <p style={{ color: 'var(--text-3)', fontWeight: 600, fontSize: 15 }}>
                  {nowPlaying ? 'No YouTube link for this song' : 'Nothing playing'}
                </p>
                <p style={{ color: 'var(--text-4)', fontSize: 13, marginTop: 4 }}>
                  {nowPlaying ? `"${nowPlaying.songs?.title}" — add a YouTube URL in the Songs tab` : 'Click Play Now on a queue item to start'}
                </p>
              </div>
            </div>
          )}

          {/* Now Playing bar at bottom of video */}
          {nowPlaying && (
            <div className="flex-shrink-0 flex items-center gap-3 px-4 py-2.5"
              style={{ background: 'var(--bg-nav)', borderTop: '1px solid var(--border)' }}>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full dot-pulse" style={{ background: accent }} />
                <span style={{ color: accent, fontWeight: 700, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Now Playing</span>
              </div>
              <div className="flex-1 min-w-0">
                <span className="font-semibold truncate block" style={{ color: 'var(--text-1)', fontSize: 14 }}>
                  {nowPlaying.songs?.title}
                </span>
                <span style={{ color: 'var(--text-3)', fontSize: 12 }}>
                  {nowPlaying.songs?.artist}
                  {nowPlaying.requester_name && <span style={{ color: 'var(--text-4)' }}> · by {nowPlaying.requester_name}</span>}
                </span>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button onClick={() => handleDone(nowPlaying.id)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:scale-[1.02]"
                  style={{ background: 'rgba(34,197,94,0.12)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.25)', fontSize: 12 }}>
                  <Check size={12} /> Done
                </button>
                <button onClick={() => handleSkip(nowPlaying.id)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:scale-[1.02]"
                  style={{ background: 'rgba(251,191,36,0.10)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.22)', fontSize: 12 }}>
                  <SkipForward size={12} /> Skip
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Controls panel */}
        <div className="flex-shrink-0 flex flex-col overflow-hidden"
          style={{ width: 340, borderLeft: '1px solid var(--border)', background: 'var(--bg-base)' }}>

          {/* Open / Close requests toggle */}
          <div className="flex-shrink-0 p-3" style={{ borderBottom: '1px solid var(--border)' }}>
            <button onClick={toggleRequests}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl font-bold transition-all hover:scale-[1.01]"
              style={{
                background: settings.accepting_requests ? 'rgba(74,222,128,0.10)' : 'rgba(248,113,113,0.10)',
                border: `1.5px solid ${settings.accepting_requests ? 'rgba(74,222,128,0.35)' : 'rgba(248,113,113,0.35)'}`,
                color: settings.accepting_requests ? '#4ade80' : '#f87171',
                boxShadow: settings.accepting_requests ? '0 2px 12px rgba(74,222,128,0.12)' : '0 2px 12px rgba(248,113,113,0.10)',
              }}>
              <div className="flex items-center gap-2.5">
                <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${settings.accepting_requests ? 'dot-pulse' : ''}`}
                  style={{ background: settings.accepting_requests ? '#4ade80' : '#f87171' }} />
                <div className="text-left">
                  <p style={{ fontWeight: 800, fontSize: 14 }}>
                    Requests {settings.accepting_requests ? 'Open' : 'Closed'}
                  </p>
                  <p style={{ fontWeight: 400, fontSize: 11, opacity: 0.75, marginTop: 1 }}>
                    {settings.accepting_requests ? 'Viewers can submit requests' : 'Request form is hidden'}
                  </p>
                </div>
              </div>
              <div className="flex-shrink-0 px-3 py-1 rounded-lg text-xs font-bold"
                style={{
                  background: settings.accepting_requests ? 'rgba(74,222,128,0.15)' : 'rgba(248,113,113,0.15)',
                  fontSize: 11,
                }}>
                {settings.accepting_requests ? 'Close' : 'Open'}
              </div>
            </button>
          </div>

          {/* Queue header */}
          <div className="flex-shrink-0 flex items-center justify-between px-4 py-2.5"
            style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="flex items-center gap-2">
              <span style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 14 }}>Queue</span>
              <span className="px-2 py-0.5 rounded-full"
                style={{ background: `${accent}18`, color: accent, fontWeight: 700, fontSize: 12 }}>
                {pending.length}
              </span>
            </div>
            {pending.length > 0 && (
              <button onClick={() => setClearConfirm(true)}
                className="text-xs px-2.5 py-1.5 rounded-lg transition-all hover:opacity-80"
                style={{ color: '#f87171', background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.18)', fontWeight: 600, fontSize: 11 }}>
                Clear All
              </button>
            )}
          </div>

          {/* Queue list */}
          <div className="flex-1 overflow-y-auto p-2">
            {pending.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 py-12">
                <span style={{ fontSize: 28 }}>🎶</span>
                <p style={{ color: 'var(--text-4)', fontSize: 13 }}>Queue is empty</p>
              </div>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={pending.map(q => q.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-1">
                    {pending.map((item, index) => (
                      <SortableRow
                        key={item.id}
                        item={item}
                        index={index}
                        total={pending.length}
                        onPlayNow={handlePlayNow}
                        onSkip={handleSkip}
                        onRemove={handleRemove}
                        onMoveUp={handleMoveUp}
                        onMoveDown={handleMoveDown}
                        accentColor={accent}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </div>
      </div>

      {/* Clear All modal */}
      <Modal open={clearConfirm} onClose={() => setClearConfirm(false)} title="Clear Queue?" size="sm">
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 p-3 rounded-xl"
            style={{ background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.18)' }}>
            <AlertTriangle size={14} className="text-red-400 mt-0.5 flex-shrink-0" />
            <p style={{ color: '#f87171', fontSize: 13 }}>
              Remove all <strong>{pending.length}</strong> pending requests? This can't be undone.
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setClearConfirm(false)} className="btn-ghost flex-1">Cancel</button>
            <button onClick={() => { handleClearAll(); setClearConfirm(false) }}
              className="flex-1 py-2 rounded-xl text-sm font-700 text-white"
              style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', fontWeight: 700, fontSize: 13 }}>
              Clear All
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
