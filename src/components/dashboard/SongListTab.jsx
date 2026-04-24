import { useState, useMemo, useRef, useEffect } from 'react'
import {
  Search, Plus, Edit2, Trash2, Check, Download,
  CheckSquare, Square, Music2, SlidersHorizontal,
  Eye, EyeOff, BookOpen, ChevronDown,
} from 'lucide-react'
import Modal from '../shared/Modal'
import { SONG_CATALOG, LANGUAGES, CATEGORIES } from '../../lib/songCatalog'
import { getThumbnailUrl, isValidYouTubeUrl } from '../../lib/youtube'

const ALL_LIST = '__all__'

/* ─── Toggle ─────────────────────────────────────────────────── */
function Toggle({ checked, onChange, accentColor }) {
  return (
    <button onClick={onChange} className="toggle-track"
      style={{
        width: 34, height: 18,
        background: checked ? `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)` : 'var(--border-input)',
        boxShadow: checked ? `0 1px 8px ${accentColor}35` : 'none',
      }}>
      <span className="absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full shadow-sm transition-transform"
        style={{ transform: checked ? 'translateX(18px)' : 'translateX(2px)' }} />
    </button>
  )
}

/* ─── List assign dropdown ───────────────────────────────────── */
function ListBadge({ song, lists, onAssign, accentColor }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const assigned = lists.find(l => l.id === song.list_id)

  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1 px-2 py-0.5 rounded-lg transition-all hover:scale-105"
        style={{
          background: assigned ? `${accentColor}12` : 'var(--bg-subtle)',
          border: `1px solid ${assigned ? accentColor + '30' : 'var(--border)'}`,
          color: assigned ? accentColor : 'var(--text-4)',
          fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', maxWidth: 100,
        }}>
        <span className="truncate" style={{ maxWidth: 70 }}>
          {assigned ? assigned.name : 'No list'}
        </span>
        <ChevronDown size={9} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 z-20 rounded-xl overflow-hidden shadow-xl"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', minWidth: 140 }}>
          <button
            onClick={() => { onAssign(song.id, null); setOpen(false) }}
            className="w-full flex items-center gap-2 px-3 py-2 text-left transition-colors"
            style={{
              background: !song.list_id ? `${accentColor}10` : 'transparent',
              color: 'var(--text-2)', fontSize: 12,
            }}
            onMouseEnter={e => { if (song.list_id) e.currentTarget.style.background = 'var(--bg-subtle)' }}
            onMouseLeave={e => { if (song.list_id) e.currentTarget.style.background = 'transparent' }}>
            {!song.list_id && <Check size={11} style={{ color: accentColor, flexShrink: 0 }} />}
            <span className={!song.list_id ? '' : 'pl-4'}>No list</span>
          </button>
          {lists.map(list => (
            <button key={list.id}
              onClick={() => { onAssign(song.id, list.id); setOpen(false) }}
              className="w-full flex items-center gap-2 px-3 py-2 text-left transition-colors"
              style={{
                background: song.list_id === list.id ? `${accentColor}10` : 'transparent',
                color: 'var(--text-2)', fontSize: 12,
              }}
              onMouseEnter={e => { if (song.list_id !== list.id) e.currentTarget.style.background = 'var(--bg-subtle)' }}
              onMouseLeave={e => { if (song.list_id !== list.id) e.currentTarget.style.background = 'transparent' }}>
              {song.list_id === list.id
                ? <Check size={11} style={{ color: accentColor, flexShrink: 0 }} />
                : <div style={{ width: 11, flexShrink: 0 }} />}
              <span className="truncate">{list.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Song form ──────────────────────────────────────────────── */
const EMPTY_FORM = { title: '', artist: '', source: '', language: 'English', category: 'Pop', youtube_url: '', list_id: null }

function SongForm({ initial = EMPTY_FORM, lists = [], defaultListId = null, onSubmit, onCancel, submitLabel = 'Add Song', accentColor }) {
  const [form, setForm] = useState({
    ...EMPTY_FORM,
    ...initial,
    source: initial.source || '',
    youtube_url: initial.youtube_url || '',
    list_id: initial.list_id ?? defaultListId ?? null,
  })
  const [ytError, setYtError] = useState('')
  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); if (k === 'youtube_url') setYtError('') }
  const thumbUrl = useMemo(() => getThumbnailUrl(form.youtube_url), [form.youtube_url])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.artist.trim()) return
    if (form.youtube_url && !isValidYouTubeUrl(form.youtube_url)) {
      setYtError('Please enter a valid YouTube URL'); return
    }
    onSubmit({ ...form, source: form.source.trim() || null, youtube_url: form.youtube_url.trim() || null })
  }

  const Label = ({ children, hint }) => (
    <label className="block text-xs font-700 uppercase tracking-wider mb-1.5"
      style={{ color: 'var(--text-3)', fontWeight: 700, letterSpacing: '0.06em' }}>
      {children}
      {hint && <span className="ml-2 normal-case font-400 text-xs" style={{ color: 'var(--text-4)', fontWeight: 400 }}>{hint}</span>}
    </label>
  )

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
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
          <Label hint="movie / show / game (optional)">Source</Label>
          <input className="input-field" value={form.source} onChange={e => set('source', e.target.value)}
            placeholder='"Demon Slayer" · "Final Fantasy VII" · "Barbie"' />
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
        {lists.length > 0 && (
          <div className="col-span-2">
            <Label hint="optional">Song List</Label>
            <select className="input-field" value={form.list_id || ''} onChange={e => set('list_id', e.target.value || null)}>
              <option value="">— No list —</option>
              {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
        )}
        <div className="col-span-2">
          <Label hint="optional">YouTube URL</Label>
          <input className="input-field" value={form.youtube_url} onChange={e => set('youtube_url', e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..." />
          {ytError && <p className="text-xs mt-1.5 text-red-400">⚠️ {ytError}</p>}
          {thumbUrl && (
            <div className="flex items-center gap-3 mt-2.5 p-2 rounded-xl"
              style={{ background: 'var(--bg-subtle)', border: '1px solid rgba(34,197,94,0.18)' }}>
              <img src={thumbUrl} alt="thumbnail" className="w-16 h-11 rounded-lg object-cover flex-shrink-0" />
              <p className="text-xs font-600 text-green-400" style={{ fontWeight: 600, fontSize: 12 }}>✓ Valid YouTube URL</p>
            </div>
          )}
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel} className="btn-ghost flex-1">Cancel</button>
        <button type="submit" className="btn-accent flex-1"
          style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)` }}>
          {submitLabel}
        </button>
      </div>
    </form>
  )
}

/* ─── Catalog import ─────────────────────────────────────────── */
function CatalogImport({ existingTitles, lists, onImport, onClose, accentColor }) {
  const [search,   setSearch]   = useState('')
  const [selected, setSelected] = useState(new Set())
  const [listId,   setListId]   = useState(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return SONG_CATALOG.filter(s =>
      !existingTitles.has(s.title.toLowerCase()) &&
      (s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q))
    )
  }, [search, existingTitles])

  const toggle = (key) => setSelected(prev => {
    const next = new Set(prev); next.has(key) ? next.delete(key) : next.add(key); return next
  })
  const toggleAll = () =>
    selected.size === filtered.length && filtered.length > 0
      ? setSelected(new Set())
      : setSelected(new Set(filtered.map(s => `${s.title}|||${s.artist}`)))

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-4)' }} />
        <input className="input-field pl-8 text-sm" placeholder="Search catalog…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {lists.length > 0 && (
        <div>
          <label className="block text-xs font-700 uppercase tracking-wider mb-1.5"
            style={{ color: 'var(--text-3)', fontWeight: 700, letterSpacing: '0.06em', fontSize: 10 }}>
            Add to list
          </label>
          <select className="input-field text-sm" value={listId || ''} onChange={e => setListId(e.target.value || null)}>
            <option value="">— No list —</option>
            {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
      )}

      <div className="flex items-center justify-between text-xs">
        <button onClick={toggleAll} className="flex items-center gap-1.5 transition-colors font-600"
          style={{ color: 'var(--text-3)', fontWeight: 600 }}>
          {selected.size === filtered.length && filtered.length > 0
            ? <CheckSquare size={12} style={{ color: accentColor }} />
            : <Square size={12} />}
          {selected.size === filtered.length && filtered.length > 0 ? 'Deselect all' : 'Select all'}
        </button>
        <span style={{ color: 'var(--text-4)', fontSize: 11 }}>
          <span style={{ color: accentColor, fontWeight: 700 }}>{selected.size}</span> selected · {filtered.length} available
        </span>
      </div>
      <div className="overflow-y-auto space-y-1" style={{ maxHeight: 260 }}>
        {filtered.length === 0 ? (
          <p className="text-sm text-center py-5" style={{ color: 'var(--text-3)', fontSize: 13 }}>
            {search ? '🔍 No matches found' : '✅ All catalog songs already imported!'}
          </p>
        ) : filtered.map(song => {
          const key = `${song.title}|||${song.artist}`
          const isSel = selected.has(key)
          return (
            <button key={key} onClick={() => toggle(key)}
              className="w-full flex items-center gap-2 p-2.5 rounded-xl text-left transition-all"
              style={{
                background: isSel ? `${accentColor}10` : 'var(--bg-subtle)',
                border: isSel ? `1px solid ${accentColor}35` : '1px solid var(--border)',
              }}>
              <div className="w-4 h-4 rounded-md flex items-center justify-center flex-shrink-0"
                style={{ background: isSel ? `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)` : 'var(--border-input)' }}>
                {isSel && <Check size={10} color="white" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate" style={{ color: 'var(--text-1)', fontWeight: 600, fontSize: 12 }}>{song.title}</p>
                <p className="truncate" style={{ color: 'var(--text-3)', fontSize: 11 }}>{song.artist} · {song.language} · {song.category}</p>
              </div>
            </button>
          )
        })}
      </div>
      <div className="flex gap-2">
        <button onClick={onClose} className="btn-ghost flex-1">Cancel</button>
        <button
          onClick={() => onImport(
            SONG_CATALOG.filter(s => selected.has(`${s.title}|||${s.artist}`)),
            listId
          )}
          disabled={selected.size === 0}
          className="btn-accent flex-1"
          style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)` }}>
          <Download size={13} /> Import {selected.size > 0 ? `(${selected.size})` : ''}
        </button>
      </div>
    </div>
  )
}

/* ─── List edit modal ────────────────────────────────────────── */
function ListEditModal({ list, onSave, onDelete, onClose, accentColor }) {
  const [name,      setName]      = useState(list.name)
  const [visible,   setVisible]   = useState(list.is_visible)
  const [delConfirm, setDelConfirm] = useState(false)

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="block text-xs font-700 uppercase tracking-wider"
          style={{ color: 'var(--text-3)', fontWeight: 700, letterSpacing: '0.05em', fontSize: 11 }}>
          List name
        </label>
        <input className="input-field" value={name} onChange={e => setName(e.target.value)}
          maxLength={40} autoFocus />
      </div>

      <div className="flex items-center justify-between p-3 rounded-xl"
        style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
        <div>
          <p style={{ color: 'var(--text-1)', fontWeight: 500, fontSize: 14 }}>Visible to viewers</p>
          <p style={{ color: 'var(--text-4)', fontSize: 12 }}>
            {visible ? 'Viewers can see and filter by this list' : 'Hidden — only you can see it'}
          </p>
        </div>
        <button onClick={() => setVisible(v => !v)} className="toggle-track"
          style={{
            width: 38, height: 21,
            background: visible ? `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)` : 'var(--border-input)',
            boxShadow: visible ? `0 2px 8px ${accentColor}35` : 'none',
          }}>
          <span className="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform"
            style={{ transform: visible ? 'translateX(19px)' : 'translateX(2px)' }} />
        </button>
      </div>

      <div className="flex gap-2">
        <button onClick={onClose} className="btn-ghost flex-1">Cancel</button>
        <button onClick={() => onSave({ name: name.trim() || list.name, is_visible: visible })}
          className="btn-accent flex-1"
          style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)` }}>
          <Check size={13}/> Save
        </button>
      </div>

      {!delConfirm ? (
        <button onClick={() => setDelConfirm(true)}
          className="w-full py-1.5 rounded-xl text-xs transition-all hover:opacity-80"
          style={{ color: '#f87171', background: 'rgba(248,113,113,0.06)', border: '1px solid rgba(248,113,113,0.18)', fontWeight: 600 }}>
          Delete this list
        </button>
      ) : (
        <div className="space-y-2 p-3 rounded-xl"
          style={{ background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.2)' }}>
          <p style={{ color: '#f87171', fontSize: 13 }}>
            Songs in this list won't be deleted — they'll just be unassigned. Continue?
          </p>
          <div className="flex gap-2">
            <button onClick={() => setDelConfirm(false)} className="btn-ghost flex-1" style={{ fontSize: 13 }}>Cancel</button>
            <button onClick={() => onDelete(list.id)}
              className="flex-1 py-2 rounded-xl text-sm font-700 text-white"
              style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', fontWeight: 700 }}>
              Delete List
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ─── Main component ─────────────────────────────────────────── */
const FILTER_ALL = 'All'

export default function SongListTab({
  songs, lists = [], accentColor,
  onAdd, onEdit, onToggleActive, onDelete, onAssignToList,
  onAddList, onSaveList, onDeleteList,
}) {
  const [activeListId,  setActiveListId]  = useState(ALL_LIST)
  const [editList,      setEditList]      = useState(null)
  const [search,        setSearch]        = useState('')
  const [filterLang,    setFilterLang]    = useState(FILTER_ALL)
  const [filterCat,     setFilterCat]     = useState(FILTER_ALL)
  const [addOpen,       setAddOpen]       = useState(false)
  const [catalogOpen,   setCatalogOpen]   = useState(false)
  const [editSong,      setEditSong]      = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const activeList = lists.find(l => l.id === activeListId)

  const songsInView = useMemo(() => {
    if (activeListId === ALL_LIST) return songs
    return songs.filter(s => s.list_id === activeListId)
  }, [songs, activeListId])

  const languages  = useMemo(() => [FILTER_ALL, ...new Set(songsInView.map(s => s.language))], [songsInView])
  const categories = useMemo(() => [FILTER_ALL, ...new Set(songsInView.map(s => s.category))], [songsInView])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return songsInView.filter(s => {
      if (filterLang !== FILTER_ALL && s.language !== filterLang) return false
      if (filterCat  !== FILTER_ALL && s.category !== filterCat)  return false
      if (q) return s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)
      return true
    })
  }, [songsInView, search, filterLang, filterCat])

  const existingTitles = useMemo(() => new Set(songs.map(s => s.title.toLowerCase())), [songs])

  // Reset language/category filter when switching lists
  const switchList = (id) => { setActiveListId(id); setFilterLang(FILTER_ALL); setFilterCat(FILTER_ALL); setSearch('') }

  const listSongCount = (listId) => songs.filter(s => s.list_id === listId).length

  return (
    <div className="space-y-3">

      {/* ── List tabs ── */}
      <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        {/* Tab strip */}
        <div className="flex items-center gap-1 p-2 overflow-x-auto"
          style={{ borderBottom: lists.length ? '1px solid var(--border)' : undefined }}>
          {/* All Songs tab */}
          <button onClick={() => switchList(ALL_LIST)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl flex-shrink-0 transition-all"
            style={activeListId === ALL_LIST
              ? { background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)`, color: '#fff', fontWeight: 700, fontSize: 12, boxShadow: `0 2px 10px ${accentColor}30` }
              : { background: 'var(--bg-subtle)', color: 'var(--text-3)', fontWeight: 500, fontSize: 12 }}>
            <BookOpen size={12} />
            All Songs
            <span className="rounded-full px-1.5 py-0.5 text-xs font-800"
              style={{
                background: activeListId === ALL_LIST ? 'rgba(255,255,255,0.25)' : 'var(--border)',
                color: activeListId === ALL_LIST ? '#fff' : 'var(--text-4)',
                fontSize: 10, fontWeight: 800,
              }}>
              {songs.length}
            </span>
          </button>

          {/* Custom list tabs */}
          {lists.map(list => (
            <button key={list.id} onClick={() => switchList(list.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl flex-shrink-0 transition-all"
              style={activeListId === list.id
                ? { background: `${accentColor}18`, color: accentColor, fontWeight: 700, fontSize: 12, border: `1.5px solid ${accentColor}35` }
                : { background: 'var(--bg-subtle)', color: 'var(--text-3)', fontWeight: 500, fontSize: 12 }}>
              {!list.is_visible && <EyeOff size={10} style={{ opacity: 0.5 }} />}
              <span className="max-w-24 truncate">{list.name}</span>
              <span className="rounded-full px-1.5 py-0.5 text-xs font-800 flex-shrink-0"
                style={{
                  background: activeListId === list.id ? `${accentColor}20` : 'var(--border)',
                  color: activeListId === list.id ? accentColor : 'var(--text-4)',
                  fontSize: 10, fontWeight: 800,
                }}>
                {listSongCount(list.id)}
              </span>
            </button>
          ))}

          {/* New list button */}
          <button onClick={onAddList}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl flex-shrink-0 transition-all hover:opacity-80"
            style={{ background: 'var(--bg-subtle)', color: 'var(--text-4)', fontSize: 12, border: '1px dashed var(--border)' }}>
            <Plus size={11} /> New List
          </button>
        </div>

        {/* Active list toolbar (only for custom lists) */}
        {activeList && (
          <div className="flex items-center justify-between px-3 py-2"
            style={{ background: `${accentColor}06` }}>
            <div className="flex items-center gap-2">
              <span style={{ color: accentColor, fontWeight: 700, fontSize: 13 }}>{activeList.name}</span>
              {activeList.is_visible
                ? <span className="flex items-center gap-1 text-xs" style={{ color: '#4ade80' }}><Eye size={10}/> Visible to viewers</span>
                : <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-4)' }}><EyeOff size={10}/> Hidden from viewers</span>
              }
            </div>
            <button onClick={() => setEditList(activeList)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs transition-all hover:scale-105"
              style={{ background: `${accentColor}12`, color: accentColor, border: `1px solid ${accentColor}25`, fontWeight: 600 }}>
              <Edit2 size={11}/> Edit List
            </button>
          </div>
        )}
      </div>

      {/* ── Toolbar ── */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-40">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-4)' }} />
          <input className="input-field pl-8" placeholder="Search songs…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button onClick={() => setCatalogOpen(true)} className="btn-ghost flex items-center gap-1.5 flex-shrink-0 text-sm">
          <Download size={13} /> Catalog
        </button>
        <button onClick={() => setAddOpen(true)} className="btn-accent flex items-center gap-1.5 flex-shrink-0 text-sm"
          style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)` }}>
          <Plus size={13} /> Add Song
        </button>
      </div>

      {/* ── Filters ── */}
      <div className="rounded-xl p-3 space-y-2"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal size={12} style={{ color: 'var(--text-4)' }} />
          <span style={{ color: 'var(--text-4)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Filter</span>
          {(filterLang !== FILTER_ALL || filterCat !== FILTER_ALL) && (
            <button onClick={() => { setFilterLang(FILTER_ALL); setFilterCat(FILTER_ALL) }}
              className="ml-auto" style={{ color: accentColor, fontSize: 11, fontWeight: 600 }}>Clear</button>
          )}
        </div>
        <div>
          <p style={{ color: 'var(--text-4)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 5 }}>Language</p>
          <div className="scroll-strip">
            {languages.map(lang => (
              <button key={lang} onClick={() => setFilterLang(lang)} className="pill flex-shrink-0 transition-all"
                style={filterLang === lang
                  ? { background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)`, color: '#fff', borderColor: 'transparent', boxShadow: `0 2px 10px ${accentColor}30` }
                  : { background: 'var(--bg-subtle)', color: 'var(--text-3)', borderColor: 'var(--border)' }}>
                {lang}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p style={{ color: 'var(--text-4)', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 5 }}>Category</p>
          <div className="scroll-strip">
            {categories.map(cat => (
              <button key={cat} onClick={() => setFilterCat(cat)} className="pill flex-shrink-0 transition-all"
                style={filterCat === cat
                  ? { background: `${accentColor}18`, color: accentColor, borderColor: `${accentColor}45` }
                  : { background: 'var(--bg-subtle)', color: 'var(--text-3)', borderColor: 'var(--border)' }}>
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Song table ── */}
      <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3 px-4 text-center">
            <Music2 size={28} style={{ color: 'var(--text-4)' }} />
            <p style={{ color: 'var(--text-3)', fontWeight: 600, fontSize: 13 }}>
              {search
                ? 'No songs match your search'
                : activeListId !== ALL_LIST
                  ? 'No songs in this list yet — add some or assign existing ones'
                  : 'Your library is empty'}
            </p>
            {!search && activeListId === ALL_LIST && (
              <div className="flex gap-2 flex-wrap justify-center">
                <button onClick={() => setCatalogOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-600 transition-all hover:scale-105"
                  style={{ background: `${accentColor}15`, color: accentColor, border: `1px solid ${accentColor}30`, fontWeight: 600 }}>
                  <Download size={13} /> Import from catalog
                </button>
                <button onClick={() => setAddOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-600 transition-all hover:scale-105"
                  style={{ background: 'var(--bg-elevated)', color: 'var(--text-2)', border: '1px solid var(--border)', fontWeight: 600 }}>
                  <Plus size={13} /> Add manually
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Song', 'List', 'Source', 'Lang.', 'Cat.', 'YT', 'Active', ''].map((h, i) => (
                    <th key={i} className="text-left px-3 py-2.5 text-xs font-700 uppercase tracking-wider"
                      style={{ color: 'var(--text-4)', fontWeight: 700, letterSpacing: '0.05em', fontSize: 10 }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(song => (
                  <tr key={song.id} className="transition-colors"
                    style={{ borderBottom: '1px solid var(--border)', opacity: song.is_active ? 1 : 0.45 }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-subtle)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td className="px-3 py-2">
                      <p className="font-600 truncate max-w-[130px]" style={{ color: 'var(--text-1)', fontWeight: 600, fontSize: 13 }}>{song.title}</p>
                      <p className="truncate" style={{ color: 'var(--text-3)', fontSize: 11 }}>{song.artist}</p>
                    </td>
                    <td className="px-2 py-2">
                      <ListBadge song={song} lists={lists} onAssign={onAssignToList} accentColor={accentColor} />
                    </td>
                    <td className="px-2 py-2">
                      <span className="italic" style={{ color: 'var(--text-4)', fontSize: 11 }}>{song.source || '—'}</span>
                    </td>
                    <td className="px-2 py-2 hidden sm:table-cell">
                      <span style={{ color: 'var(--text-3)', fontSize: 11 }}>{song.language}</span>
                    </td>
                    <td className="px-2 py-2 hidden md:table-cell">
                      <span style={{ color: 'var(--text-3)', fontSize: 11 }}>{song.category}</span>
                    </td>
                    <td className="px-2 py-2 text-center">
                      <span className="w-1.5 h-1.5 rounded-full inline-block"
                        style={{ background: song.youtube_url ? '#22c55e' : 'var(--border-input)' }} />
                    </td>
                    <td className="px-2 py-2">
                      <Toggle checked={song.is_active} onChange={() => onToggleActive(song.id, !song.is_active)} accentColor={accentColor} />
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => setEditSong(song)}
                          className="w-6 h-6 rounded-lg flex items-center justify-center transition-all hover:scale-110"
                          style={{ background: 'var(--bg-subtle)', color: 'var(--text-3)' }}>
                          <Edit2 size={11} />
                        </button>
                        <button onClick={() => setDeleteConfirm(song)}
                          className="w-6 h-6 rounded-lg flex items-center justify-center transition-all hover:scale-110"
                          style={{ background: 'rgba(248,113,113,0.08)', color: '#f87171' }}>
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Song" size="lg">
        <SongForm
          lists={lists}
          defaultListId={activeListId !== ALL_LIST ? activeListId : null}
          onSubmit={d => { onAdd(d); setAddOpen(false) }}
          onCancel={() => setAddOpen(false)}
          accentColor={accentColor}
        />
      </Modal>

      <Modal open={catalogOpen} onClose={() => setCatalogOpen(false)} title="Import from Catalog" size="lg">
        <CatalogImport
          existingTitles={existingTitles}
          lists={lists}
          onImport={(songs, listId) => { onAdd(songs, listId); setCatalogOpen(false) }}
          onClose={() => setCatalogOpen(false)}
          accentColor={accentColor}
        />
      </Modal>

      <Modal open={!!editSong} onClose={() => setEditSong(null)} title="Edit Song" size="lg">
        {editSong && (
          <SongForm
            initial={editSong}
            lists={lists}
            onSubmit={d => { onEdit(editSong.id, d); setEditSong(null) }}
            onCancel={() => setEditSong(null)}
            submitLabel="Save Changes"
            accentColor={accentColor}
          />
        )}
      </Modal>

      <Modal open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Song?" size="sm">
        {deleteConfirm && (
          <div className="space-y-3">
            <p style={{ color: 'var(--text-2)', fontSize: 14 }}>
              Delete <strong style={{ color: 'var(--text-1)' }}>"{deleteConfirm.title}"</strong>? This can't be undone.
            </p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteConfirm(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={() => { onDelete(deleteConfirm.id); setDeleteConfirm(null) }}
                className="flex-1 py-2 rounded-xl text-sm font-700 text-white"
                style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', fontWeight: 700 }}>
                Delete
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!editList} onClose={() => setEditList(null)} title="Edit List" size="sm">
        {editList && (
          <ListEditModal
            list={editList}
            accentColor={accentColor}
            onSave={(data) => { onSaveList(editList.id, data); setEditList(null) }}
            onDelete={(id) => {
              onDeleteList(id)
              setEditList(null)
              if (activeListId === id) setActiveListId(ALL_LIST)
            }}
            onClose={() => setEditList(null)}
          />
        )}
      </Modal>
    </div>
  )
}
