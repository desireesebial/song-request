import { useState } from 'react'
import { ChevronDown, ChevronUp, Send, Lightbulb } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { getViewerData, saveViewerData } from './RequestModal'

const DEFAULT_PROMPT = "Don't see your song in the list? Suggest it here — the streamer might add it and play it during the stream!"

export default function SuggestSong({ prompt, accentColor, streamerId }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const handleToggle = () => {
    if (!open) {
      const saved = getViewerData()
      if (saved.name) setName(saved.name)
      setSuccess(false); setError('')
    }
    setOpen(v => !v)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim())  { setError('Please enter your name.'); return }
    if (!title.trim()) { setError('Please enter the song title.'); return }
    setLoading(true); setError('')
    try {
      const { error: err } = await supabase.from('suggestions').insert({
        requester_name: name.trim(),
        song_title:     title.trim(),
        song_artist:    artist.trim() || null,
        message:        message.trim() || null,
        status:         'pending',
        user_id:        streamerId,
      })
      if (err) throw new Error(err.message)
      saveViewerData({ ...getViewerData(), name: name.trim() })
      setSuccess(true)
      setTitle(''); setArtist(''); setMessage('')
      setTimeout(() => setOpen(false), 3500)
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again.')
    }
    setLoading(false)
  }

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
    >
      {/* Header toggle */}
      <button
        onClick={handleToggle}
        className="w-full flex items-center justify-between px-4 py-3.5 text-left transition-all"
        style={{ background: open ? 'var(--bg-elevated)' : 'transparent' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: `${accentColor}14`, border: `1px solid ${accentColor}28` }}
          >
            <Lightbulb size={14} style={{ color: accentColor }} />
          </div>
          <div>
            <p style={{ color: 'var(--text-1)', fontWeight: 600, fontSize: 14 }}>
              Song not in the list?
            </p>
            <p style={{ color: 'var(--text-4)', fontSize: 12, marginTop: 1 }}>
              Suggest it to the streamer
            </p>
          </div>
        </div>
        {open
          ? <ChevronUp  size={15} style={{ color: 'var(--text-3)', flexShrink: 0 }} />
          : <ChevronDown size={15} style={{ color: 'var(--text-3)', flexShrink: 0 }} />}
      </button>

      {/* Body */}
      {open && (
        <div
          className="px-4 pb-4 slide-up"
          style={{ borderTop: '1px solid var(--border)' }}
        >
          {/* Streamer's editable message */}
          <p className="pt-3 mb-3" style={{ color: 'var(--text-3)', fontSize: 13, lineHeight: 1.5 }}>
            {prompt || DEFAULT_PROMPT}
          </p>

          {success ? (
            <div className="py-5 flex flex-col items-center gap-2 text-center">
              <div className="text-3xl">🎉</div>
              <p style={{ color: '#4ade80', fontWeight: 700, fontSize: 15 }}>Suggestion sent!</p>
              <p style={{ color: 'var(--text-4)', fontSize: 13 }}>
                Thanks! The streamer will review it.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div>
                <label className="field-label">Your name *</label>
                <input
                  className="input-field"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="How should the streamer call you?"
                  maxLength={40}
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2 sm:col-span-1">
                  <label className="field-label">Song title *</label>
                  <input
                    className="input-field"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="e.g. Cruel Angel's Thesis"
                    maxLength={100}
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="field-label">
                    Artist{' '}
                    <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0, color: 'var(--text-4)' }}>
                      (optional)
                    </span>
                  </label>
                  <input
                    className="input-field"
                    value={artist}
                    onChange={e => setArtist(e.target.value)}
                    placeholder="e.g. Yoko Takahashi"
                    maxLength={100}
                  />
                </div>
              </div>
              <div>
                <label className="field-label">
                  Message{' '}
                  <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0, color: 'var(--text-4)' }}>
                    (optional)
                  </span>
                </label>
                <input
                  className="input-field"
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder='"from Bocchi the Rock!" · "would be great for karaoke!"'
                  maxLength={120}
                />
              </div>

              {error && (
                <p
                  className="p-2.5 rounded-xl"
                  style={{ color: '#f87171', background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.18)', fontSize: 13 }}
                >
                  ⚠️ {error}
                </p>
              )}

              <div className="flex gap-2 pt-0.5">
                <button type="button" onClick={handleToggle} className="btn-ghost flex-1">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-accent flex-1"
                  style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}bb)` }}
                >
                  {loading ? 'Sending…' : <><Send size={13} /> Suggest</>}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
