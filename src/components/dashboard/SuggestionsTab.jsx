import { useState, useMemo } from 'react'
import { Search, Check, Trash2, Plus, Lightbulb, Clock } from 'lucide-react'
import Modal from '../shared/Modal'
import { LANGUAGES, CATEGORIES } from '../../lib/songCatalog'
import { getThumbnailUrl, isValidYouTubeUrl } from '../../lib/youtube'

const EMPTY_FORM = { title: '', artist: '', source: '', language: 'English', category: 'Pop', youtube_url: '' }

function timeAgo(ts) {
  const diff = Date.now() - new Date(ts).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins  < 1)   return 'just now'
  if (mins  < 60)  return `${mins}m ago`
  if (hours < 24)  return `${hours}h ago`
  return `${days}d ago`
}

function AddSongModal({ suggestion, onSubmit, onCancel, accentColor }) {
  const [form, setForm] = useState({
    ...EMPTY_FORM,
    title:  suggestion?.song_title  || '',
    artist: suggestion?.song_artist || '',
  })
  const [ytError, setYtError] = useState('')
  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); if (k === 'youtube_url') setYtError('') }
  const thumbUrl = useMemo(() => getThumbnailUrl(form.youtube_url), [form.youtube_url])

  const Label = ({ children, hint }) => (
    <label className="block text-xs font-700 uppercase tracking-wider mb-1.5"
      style={{ color: 'var(--text-3)', fontWeight: 700, letterSpacing: '0.06em' }}>
      {children}
      {hint && <span className="ml-2 normal-case font-400 text-xs" style={{ color: 'var(--text-4)', fontWeight: 400 }}>{hint}</span>}
    </label>
  )

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.artist.trim()) return
    if (form.youtube_url && !isValidYouTubeUrl(form.youtube_url)) {
      setYtError('Please enter a valid YouTube URL'); return
    }
    onSubmit({ ...form, source: form.source.trim() || null, youtube_url: form.youtube_url.trim() || null })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {suggestion && (
        <div className="p-3 rounded-xl mb-1"
          style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
          <p style={{ color: 'var(--text-4)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
            Suggested by {suggestion.requester_name}
          </p>
          {suggestion.message && (
            <p style={{ color: 'var(--text-3)', fontSize: 12, fontStyle: 'italic' }}>"{suggestion.message}"</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Label>Title <span style={{ color: '#f87171' }}>*</span></Label>
          <input className="input-field" value={form.title} onChange={e => set('title', e.target.value)} required />
        </div>
        <div className="col-span-2">
          <Label>Artist <span style={{ color: '#f87171' }}>*</span></Label>
          <input className="input-field" value={form.artist} onChange={e => set('artist', e.target.value)} required />
        </div>
        <div className="col-span-2">
          <Label hint="optional">Source</Label>
          <input className="input-field" value={form.source} onChange={e => set('source', e.target.value)}
            placeholder='"Demon Slayer" · "Final Fantasy VII"' />
        </div>
        <div>
          <Label>Language</Label>
          <select className="input-field" value={form.language} onChange={e => set('language', e.target.value)}>
            {LANGUAGES.map(l => <option key={l}>{l}</option>)}
          </select>
        </div>
        <div>
          <Label>Category</Label>
          <select className="input-field" value={form.category} onChange={e => set('category', e.target.value)}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="col-span-2">
          <Label hint="optional">YouTube URL</Label>
          <input className="input-field" value={form.youtube_url} onChange={e => set('youtube_url', e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..." />
          {ytError && <p className="text-xs mt-1.5 text-red-400">⚠️ {ytError}</p>}
          {thumbUrl && (
            <div className="flex items-center gap-3 mt-2.5 p-2 rounded-xl"
              style={{ background: 'var(--bg-subtle)', border: '1px solid rgba(34,197,94,0.18)' }}>
              <img src={thumbUrl} alt="thumbnail" className="w-16 h-11 rounded-lg object-cover flex-shrink-0" />
              <p className="text-xs font-600 text-green-400">✓ Valid YouTube URL</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel} className="btn-ghost flex-1">Cancel</button>
        <button type="submit" className="btn-accent flex-1"
          style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)` }}>
          <Plus size={13}/> Add to Song List
        </button>
      </div>
    </form>
  )
}

export default function SuggestionsTab({ suggestions, onApprove, onReject, accentColor }) {
  const [search,  setSearch]  = useState('')
  const [approveTarget, setApproveTarget] = useState(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return suggestions.filter(s =>
      s.song_title.toLowerCase().includes(q) ||
      (s.song_artist || '').toLowerCase().includes(q) ||
      s.requester_name.toLowerCase().includes(q)
    )
  }, [suggestions, search])

  const pending  = filtered.filter(s => s.status === 'pending')
  const reviewed = filtered.filter(s => s.status !== 'pending')

  if (suggestions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
        <Lightbulb size={32} style={{ color: 'var(--text-4)' }} />
        <p style={{ color: 'var(--text-2)', fontWeight: 700, fontSize: 15 }}>No suggestions yet</p>
        <p style={{ color: 'var(--text-4)', fontSize: 13 }}>
          When viewers suggest songs via your viewer page, they'll appear here.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="relative">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ color: 'var(--text-4)' }} />
        <input className="input-field pl-8" placeholder="Search suggestions…"
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Pending */}
      {pending.length > 0 && (
        <div className="space-y-1.5">
          <p style={{ color: 'var(--text-4)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Pending ({pending.length})
          </p>
          {pending.map(s => (
            <div key={s.id}
              className="flex items-start gap-3 p-3 rounded-2xl"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: `${accentColor}12`, border: `1px solid ${accentColor}25` }}>
                <Lightbulb size={14} style={{ color: accentColor }} />
              </div>
              <div className="flex-1 min-w-0">
                <p style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 14 }}>{s.song_title}</p>
                {s.song_artist && <p style={{ color: 'var(--text-3)', fontSize: 12 }}>{s.song_artist}</p>}
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span style={{ color: 'var(--text-4)', fontSize: 11 }}>by {s.requester_name}</span>
                  <span style={{ color: 'var(--text-4)', fontSize: 11 }}>·</span>
                  <span className="flex items-center gap-1" style={{ color: 'var(--text-4)', fontSize: 11 }}>
                    <Clock size={10}/> {timeAgo(s.created_at)}
                  </span>
                </div>
                {s.message && (
                  <p className="mt-1 italic" style={{ color: 'var(--text-4)', fontSize: 12 }}>"{s.message}"</p>
                )}
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button onClick={() => setApproveTarget(s)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-700 transition-all hover:scale-105"
                  style={{ background: 'rgba(74,222,128,0.1)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.25)', fontWeight: 700 }}>
                  <Check size={11}/> Add
                </button>
                <button onClick={() => onReject(s.id)}
                  className="w-7 h-7 rounded-xl flex items-center justify-center transition-all hover:scale-105"
                  style={{ background: 'rgba(248,113,113,0.08)', color: '#f87171' }}>
                  <Trash2 size={11}/>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reviewed */}
      {reviewed.length > 0 && (
        <div className="space-y-1.5">
          <p style={{ color: 'var(--text-4)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Reviewed ({reviewed.length})
          </p>
          {reviewed.map(s => (
            <div key={s.id}
              className="flex items-start gap-3 p-3 rounded-2xl opacity-50"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="flex-1 min-w-0">
                <p style={{ color: 'var(--text-2)', fontWeight: 600, fontSize: 13 }}>{s.song_title}</p>
                {s.song_artist && <p style={{ color: 'var(--text-4)', fontSize: 11 }}>{s.song_artist}</p>}
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full flex-shrink-0"
                style={{
                  background: s.status === 'approved' ? 'rgba(74,222,128,0.1)' : 'rgba(248,113,113,0.1)',
                  color:      s.status === 'approved' ? '#4ade80' : '#f87171',
                }}>
                {s.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {filtered.length === 0 && suggestions.length > 0 && (
        <div className="flex flex-col items-center justify-center py-12 gap-2">
          <p style={{ color: 'var(--text-3)', fontSize: 13 }}>No suggestions match your search</p>
        </div>
      )}

      {/* Approve modal */}
      <Modal open={!!approveTarget} onClose={() => setApproveTarget(null)} title="Add Suggested Song" size="lg">
        {approveTarget && (
          <AddSongModal
            suggestion={approveTarget}
            accentColor={accentColor}
            onSubmit={(data) => { onApprove(approveTarget.id, data); setApproveTarget(null) }}
            onCancel={() => setApproveTarget(null)}
          />
        )}
      </Modal>
    </div>
  )
}
