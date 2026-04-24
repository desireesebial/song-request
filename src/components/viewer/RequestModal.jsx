import { useState, useEffect } from 'react'
import { Music, Zap, Star } from 'lucide-react'
import Modal from '../shared/Modal'
import { withBitsNote, withPointsNote, bitsLabel, BITS, POINTS } from '../../lib/bitsUtils'

const LS_KEY = 'sr_viewer'

export function getViewerData() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || { name: '', requests: [] } }
  catch { return { name: '', requests: [] } }
}
export function saveViewerData(data) { localStorage.setItem(LS_KEY, JSON.stringify(data)) }

const PRIORITY_OPTS = [
  {
    id: 'normal',
    label: 'Normal',
    hint: 'Standard queue position',
    icon: null,
    colors: null,
  },
  {
    id: 'points',
    label: 'Channel Points',
    hint: '2nd priority — redeem reward in chat',
    icon: Star,
    colors: POINTS,
  },
  {
    id: 'bits',
    label: 'Bits',
    hint: '1st priority — cheer while submitting',
    icon: Zap,
    colors: BITS,
  },
]

export default function RequestModal({ song, onClose, onSubmit, accentColor }) {
  const [name, setName]           = useState('')
  const [note, setNote]           = useState('')
  const [priority, setPriority]   = useState('normal')
  const [bitsAmount, setBitsAmount] = useState('')
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')

  useEffect(() => {
    if (!song) return
    const saved = getViewerData()
    if (saved.name) setName(saved.name)
    setNote(''); setError(''); setPriority('normal'); setBitsAmount('')
  }, [song])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) { setError('Please enter your name!'); return }

    let finalNote = note.trim() || null
    if (priority === 'bits') {
      const bits = parseInt(bitsAmount) || 0
      finalNote = withBitsNote(bits, note.trim())
    } else if (priority === 'points') {
      finalNote = withPointsNote(note.trim())
    }

    setLoading(true); setError('')
    try {
      await onSubmit({ songId: song.id, name: name.trim(), note: finalNote, priority })
      saveViewerData({ ...getViewerData(), name: name.trim() })
      onClose()
    } catch (err) { setError(err.message || 'Something went wrong. Try again.') }
    setLoading(false)
  }

  const sel = PRIORITY_OPTS.find(o => o.id === priority)

  return (
    <Modal open={!!song} onClose={onClose} title="Request a Song">
      {song && (
        <div className="space-y-4">
          {/* Song preview */}
          <div
            className="flex items-center gap-3 p-3 rounded-xl"
            style={{
              background: `linear-gradient(135deg, ${accentColor}10, ${accentColor}05)`,
              border: `1.5px solid ${accentColor}28`,
            }}
          >
            <div
              className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: `${accentColor}18`, border: `1px solid ${accentColor}30` }}
            >
              <Music size={18} style={{ color: accentColor }} />
            </div>
            <div className="min-w-0">
              <p style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 15, lineHeight: 1.3 }}>{song.title}</p>
              <p style={{ color: 'var(--text-3)', fontSize: 13, marginTop: 1 }}>{song.artist}</p>
              {song.source && <p style={{ color: 'var(--text-4)', fontSize: 12, fontStyle: 'italic' }}>from {song.source}</p>}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Name field */}
            <div>
              <label className="block mb-1.5" style={{ color: 'var(--text-2)', fontWeight: 600, fontSize: 13 }}>
                Your name <span style={{ color: '#f87171' }}>*</span>
              </label>
              <input
                className="input-field"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="How should the streamer call you?"
                maxLength={40}
                autoFocus
              />
            </div>

            {/* Note field */}
            <div>
              <label className="block mb-1.5" style={{ color: 'var(--text-2)', fontWeight: 600, fontSize: 13 }}>
                Leave a note{' '}
                <span style={{ color: 'var(--text-4)', fontWeight: 400, fontSize: 12 }}>(optional)</span>
              </label>
              <input
                className="input-field"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder='"for my oshi!" · "happy birthday!" · "first time!"'
                maxLength={80}
              />
            </div>

            {/* Priority selector */}
            <div>
              <p className="mb-1.5" style={{ color: 'var(--text-2)', fontWeight: 600, fontSize: 13 }}>
                Request type
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {PRIORITY_OPTS.map((opt) => {
                  const active = priority === opt.id
                  const c = opt.colors
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPriority(opt.id)}
                      className="flex flex-col items-center gap-1 p-2.5 rounded-xl text-center transition-all"
                      style={{
                        background: active ? (c ? c.bg : `${accentColor}12`) : 'var(--bg-subtle)',
                        border: `1.5px solid ${active ? (c ? c.border : accentColor + '45') : 'var(--border)'}`,
                        boxShadow: active ? (c ? c.glow : 'none') : 'none',
                      }}
                    >
                      {opt.icon ? (
                        <opt.icon
                          size={15}
                          style={{ color: active ? (c?.text || accentColor) : 'var(--text-4)' }}
                        />
                      ) : (
                        <span style={{ fontSize: 14 }}>📋</span>
                      )}
                      <span
                        style={{
                          color: active ? (c?.text || accentColor) : 'var(--text-3)',
                          fontWeight: active ? 700 : 500,
                          fontSize: 11,
                          lineHeight: 1.2,
                        }}
                      >
                        {opt.label}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Contextual hint */}
              {priority !== 'normal' && (
                <div
                  className="mt-2 p-2.5 rounded-xl slide-up"
                  style={{
                    background: sel.colors.bg,
                    border: `1px solid ${sel.colors.border}`,
                    fontSize: 12,
                    color: sel.colors.text,
                  }}
                >
                  {priority === 'bits' && (
                    <>
                      <p className="font-700 mb-0.5">How many bits are you sending?</p>
                      <input
                        className="input-field mt-1.5"
                        type="number"
                        min={1}
                        max={1000000}
                        value={bitsAmount}
                        onChange={(e) => setBitsAmount(e.target.value)}
                        placeholder="e.g. 100"
                        style={{ borderColor: BITS.border, fontSize: 13 }}
                      />
                      <p className="mt-1.5" style={{ color: 'var(--text-4)', fontSize: 11 }}>
                        💡 Cheer in Twitch chat while submitting so the streamer can verify.
                      </p>
                    </>
                  )}
                  {priority === 'points' && (
                    <>
                      <p className="font-700">Redeem the song-request Channel Point reward in Twitch chat.</p>
                      <p className="mt-1" style={{ color: 'var(--text-4)', fontSize: 11 }}>
                        💡 Your request will be placed in 2nd-priority ahead of normal requests.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            {error && (
              <p
                className="p-2.5 rounded-xl"
                style={{ color: '#f87171', background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.18)', fontSize: 13 }}
              >
                ⚠️ {error}
              </p>
            )}

            <div className="flex gap-2.5 pt-0.5">
              <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancel</button>
              <button
                type="submit"
                disabled={loading}
                className="btn-accent flex-1"
                style={{
                  background: priority === 'bits'
                    ? `linear-gradient(135deg, ${BITS.text}, #d97706)`
                    : priority === 'points'
                    ? `linear-gradient(135deg, ${POINTS.text}, #6d28d9)`
                    : `linear-gradient(135deg, ${accentColor}, ${accentColor}bb)`,
                }}
              >
                {loading
                  ? <span className="flex items-center gap-2">
                      <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31.4" strokeDashoffset="10" />
                      </svg>
                      Sending…
                    </span>
                  : priority === 'bits' ? '⚡ Send with Bits'
                  : priority === 'points' ? '🎯 Send with Points'
                  : '🎵 Send Request'
                }
              </button>
            </div>
          </form>
        </div>
      )}
    </Modal>
  )
}
