import { useEffect, useState, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { parseBits, bitsLabel } from '../lib/bitsUtils'

/* ─── helpers ───────────────────────────────────────────────── */
function parseBg(bg) {
  if (!bg || bg === 'transparent') return 'transparent'
  if (bg === 'dark')  return '#0d0d0f'
  if (bg === 'light') return '#f5f5f6'
  return bg.startsWith('#') ? bg : `#${bg}`
}

function isLightBg(bg) {
  const resolved = parseBg(bg)
  if (resolved === 'transparent') return false
  const hex = resolved.replace('#','')
  const r = parseInt(hex.slice(0,2),16)
  const g = parseInt(hex.slice(2,4),16)
  const b = parseInt(hex.slice(4,6),16)
  return (r*0.299 + g*0.587 + b*0.114) > 128
}

const FONT_PX = { sm: 13, md: 15, lg: 19, xl: 24 }
const ROW_H   = { sm: 36, md: 44, lg: 56, xl: 68 }

const COL_LABELS = { pos:'#', title:'Song', artist:'Artist', source:'Source', requester:'By', note:'Note' }
const COL_FLEX   = { pos:'0 0 26px', title:'2 1 0', artist:'1.5 1 0', source:'1 1 0', requester:'1 1 0', note:'1 1 0' }

/* ─── Queue / Done overlay ───────────────────────────────────── */
function ListOverlay({ cfg }) {
  const [items, setItems] = useState([])
  const bg    = parseBg(cfg.bg)
  const light = isLightBg(cfg.bg)
  const tx1   = light ? '#0a0a14' : '#ffffff'
  const tx2   = light ? '#555578' : '#a0a0b8'
  const rawAcc = (cfg.accent || 'a78bfa').replace(/^#/, '')
  const acc   = /^[0-9a-f]{6}$/i.test(rawAcc) ? `#${rawAcc}` : '#a78bfa'
  const fs    = FONT_PX[cfg.size] || 15
  const rh    = ROW_H[cfg.size] || 44

  const load = async () => {
    const statuses = cfg.type === 'done' ? ['done','skipped'] : ['pending','playing']
    let q = supabase.from('queue').select('*, songs(title,artist,source)')
      .in('status', statuses)
      .order(cfg.type === 'done' ? 'created_at' : 'position', { ascending: cfg.type !== 'done' })
      .limit(Math.min(Math.max(parseInt(cfg.limit) || 8, 1), 50))
    if (cfg.streamerId) q = q.eq('user_id', cfg.streamerId)
    const { data } = await q
    setItems(data || [])
  }

  useEffect(() => {
    load()
    const chFilter = cfg.streamerId ? `user_id=eq.${cfg.streamerId}` : undefined
    const ch = supabase.channel(`overlay-${cfg.type}-${cfg.streamerId || 'global'}`)
      .on('postgres_changes', { event:'*', schema:'public', table:'queue', ...(chFilter ? { filter: chFilter } : {}) }, load)
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [])

  const cols = (cfg.cols || 'pos,title,artist,requester').split(',').filter(Boolean)

  const rowBg = (i, isPlaying) => {
    if (isPlaying) return `${acc}20`
    if (cfg.rowbg === 'solid')   return light ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'
    if (cfg.rowbg === 'minimal') return 'transparent'
    return light ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.04)'
  }
  const rowBorder = (isPlaying) => {
    if (isPlaying) return `1px solid ${acc}45`
    if (cfg.rowbg === 'minimal') return `0 0 1px 0 ${light ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)'}`
    return `1px solid ${light ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.06)'}`
  }

  return (
    <div style={{ background: bg, minHeight:'100vh', padding:'8px', fontSize: fs,
      fontFamily:"'Inter',-apple-system,sans-serif", WebkitFontSmoothing:'antialiased' }}>
      {cfg.header !== '0' && cols.length > 0 && (
        <div style={{ display:'flex', gap:8, padding:'4px 10px 6px',
          borderBottom:`1px solid ${light?'rgba(0,0,0,0.10)':'rgba(255,255,255,0.10)'}`, marginBottom:5 }}>
          {cols.map(c => (
            <div key={c} style={{ flex: COL_FLEX[c]||'1', color: acc,
              fontWeight:800, fontSize: fs-3, textTransform:'uppercase', letterSpacing:'0.06em',
              overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
              {COL_LABELS[c]||c}
            </div>
          ))}
        </div>
      )}
      <div style={{ display:'flex', flexDirection:'column', gap:3 }}>
        {items.length === 0
          ? <div style={{ color:tx2, textAlign:'center', padding:'18px 0', fontSize:fs-1 }}>
              {cfg.type === 'done' ? 'No songs played yet' : 'Queue is empty'}
            </div>
          : items.map((item, i) => {
              const isPlaying = item.status === 'playing'
              return (
                <div key={item.id} style={{ display:'flex', alignItems:'center', gap:8,
                  padding:`0 10px`, height: rh,
                  background: rowBg(i, isPlaying),
                  border: rowBorder(isPlaying),
                  borderRadius: cfg.rowbg === 'minimal' ? 0 : 8,
                  transition:'all 0.3s' }}>
                  {cols.map(c => (
                    <div key={c} style={{ flex: COL_FLEX[c]||'1', overflow:'hidden',
                      textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {c === 'pos' && (
                        isPlaying
                          ? <span style={{ color:acc, fontSize: fs+2 }}>▶</span>
                          : <span style={{ color:tx2, fontWeight:700 }}>{i+1}</span>
                      )}
                      {c === 'title' && <span style={{ color:tx1, fontWeight:700 }}>{item.songs?.title||'—'}</span>}
                      {c === 'artist' && <span style={{ color:tx2 }}>{item.songs?.artist||'—'}</span>}
                      {c === 'source' && <span style={{ color:tx2, fontStyle:'italic' }}>{item.songs?.source||''}</span>}
                      {c === 'requester' && <span style={{ color:tx2 }}>{item.requester_name}</span>}
                      {c === 'note' && <span style={{ color:tx2, fontStyle:'italic' }}>{item.note||''}</span>}
                    </div>
                  ))}
                </div>
              )
            })
        }
      </div>
    </div>
  )
}

/* ─── Karaoke overlay ────────────────────────────────────────── */
function KaraokeOverlay({ cfg }) {
  const [playing, setPlaying] = useState(null)
  const bg    = parseBg(cfg.bg)
  const light = isLightBg(cfg.bg)
  const rawAcc = (cfg.accent || 'a78bfa').replace(/^#/, '')
  const acc   = /^[0-9a-f]{6}$/i.test(rawAcc) ? `#${rawAcc}` : '#a78bfa'
  const style = cfg.kstyle || 'center'
  const fs    = FONT_PX[cfg.size] || 15

  const load = async () => {
    let q = supabase.from('queue').select('*, songs(title,artist,source)').eq('status','playing').limit(1).single()
    if (cfg.streamerId) q = supabase.from('queue').select('*, songs(title,artist,source)')
      .eq('status','playing').eq('user_id', cfg.streamerId).limit(1).single()
    const { data } = await q
    setPlaying(data || null)
  }

  useEffect(() => {
    load()
    const chFilter = cfg.streamerId ? `user_id=eq.${cfg.streamerId}` : undefined
    const ch = supabase.channel(`overlay-karaoke-${cfg.streamerId || 'global'}`)
      .on('postgres_changes', { event:'*', schema:'public', table:'queue', ...(chFilter ? { filter: chFilter } : {}) }, load)
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [])

  const tx1 = light ? '#0a0a14' : '#ffffff'
  const tx2 = light ? '#444466' : '#c0c0d8'

  if (!playing) return (
    <div style={{ background: bg, minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <p style={{ color: light ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.2)', fontFamily:"'Inter',sans-serif", fontSize:13 }}>
        Nothing playing
      </p>
    </div>
  )

  const song = playing.songs

  if (style === 'bar') {
    return (
      <div style={{ background: bg, minHeight:'100vh', display:'flex', alignItems:'flex-end' }}>
        <div style={{ width:'100%', padding:'10px 18px',
          background: bg === 'transparent' ? 'rgba(0,0,0,0.72)' : undefined,
          borderTop: `3px solid ${acc}` }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, fontFamily:"'Inter',sans-serif" }}>
            <span style={{ color:acc, fontSize: fs+2, fontWeight:900, flexShrink:0 }}>♪</span>
            <div>
              <div style={{ color: tx1, fontWeight:900, fontSize: fs+4, lineHeight:1.2,
                letterSpacing:'-0.02em', textShadow: bg==='transparent'?'0 2px 8px rgba(0,0,0,0.8)':undefined }}>
                {song?.title}
              </div>
              <div style={{ color:tx2, fontSize:fs, marginTop:1 }}>
                {song?.artist}{song?.source ? ` · from ${song.source}` : ''}
              </div>
            </div>
            {cfg.showrequester !== '0' && (
              <div style={{ marginLeft:'auto', textAlign:'right' }}>
                <div style={{ color:acc, fontSize:fs-2, fontWeight:700 }}>Requested by</div>
                <div style={{ color:tx1, fontSize:fs-1, fontWeight:600 }}>{playing.requester_name}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (style === 'corner') {
    return (
      <div style={{ background: bg, minHeight:'100vh', display:'flex',
        alignItems: cfg.corner?.includes('bottom') ? 'flex-end' : 'flex-start',
        justifyContent: cfg.corner?.includes('right') ? 'flex-end' : 'flex-start',
        padding:12 }}>
        <div style={{ padding:'12px 16px', borderRadius:14,
          background: bg==='transparent' ? 'rgba(0,0,0,0.72)' : light ? 'rgba(255,255,255,0.9)' : 'rgba(20,20,28,0.9)',
          border:`1.5px solid ${acc}38`,
          boxShadow:`0 6px 28px rgba(0,0,0,0.35)`,
          fontFamily:"'Inter',sans-serif", maxWidth:300 }}>
          <div style={{ color:acc, fontSize:fs-2, fontWeight:800, letterSpacing:'0.08em',
            textTransform:'uppercase', marginBottom:5 }}>♪ Now Singing</div>
          <div style={{ color:tx1, fontSize:fs+2, fontWeight:900, letterSpacing:'-0.02em', lineHeight:1.2 }}>
            {song?.title}
          </div>
          <div style={{ color:tx2, fontSize:fs, marginTop:3 }}>{song?.artist}</div>
          {song?.source && <div style={{ color:tx2, fontSize:fs-2, fontStyle:'italic', marginTop:2 }}>from {song.source}</div>}
          {cfg.showrequester !== '0' && (
            <div style={{ color:tx2, fontSize:fs-2, marginTop:7, paddingTop:7,
              borderTop:`1px solid ${light?'rgba(0,0,0,0.08)':'rgba(255,255,255,0.08)'}` }}>
              👤 {playing.requester_name}
              {playing.note && <span style={{ fontStyle:'italic' }}> · "{playing.note}"</span>}
            </div>
          )}
        </div>
      </div>
    )
  }

  // Center (default)
  return (
    <div style={{ background: bg, minHeight:'100vh', display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center', textAlign:'center', padding:28,
      fontFamily:"'Inter',sans-serif" }}>
      <div style={{ color:acc, fontSize:fs*2, marginBottom:14, lineHeight:1 }}>♪</div>
      <div style={{ color: light?'rgba(0,0,0,0.3)':'rgba(255,255,255,0.3)', fontSize:fs-2,
        fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:10 }}>
        Now Singing
      </div>
      <div style={{ color:tx1, fontSize:fs*2.2, fontWeight:900, letterSpacing:'-0.03em',
        lineHeight:1.1, maxWidth:700,
        textShadow: bg==='transparent'?`0 0 40px ${acc}80,0 2px 20px rgba(0,0,0,0.5)`:undefined }}>
        {song?.title}
      </div>
      <div style={{ color:tx2, fontSize:fs*1.2, fontWeight:500, marginTop:10 }}>{song?.artist}</div>
      {song?.source && (
        <div style={{ color:tx2, fontSize:fs, fontStyle:'italic', marginTop:5, opacity:0.75 }}>
          from {song.source}
        </div>
      )}
      {cfg.showrequester !== '0' && (
        <div style={{ color:tx2, fontSize:fs, marginTop:20, opacity:0.65 }}>
          Requested by <strong style={{ color:tx1, opacity:1 }}>{playing.requester_name}</strong>
          {playing.note && <span style={{ fontStyle:'italic' }}> · "{playing.note}"</span>}
        </div>
      )}
    </div>
  )
}

/* ─── Popup notification overlay ─────────────────────────────── */
function PopupOverlay({ cfg }) {
  const [current, setCurrent] = useState(null)
  const [phase, setPhase] = useState('hidden') // hidden | entering | visible | leaving
  const timerRef = useRef(null)
  const bg    = parseBg(cfg.bg)
  const light = isLightBg(cfg.bg)
  const rawAcc = (cfg.accent || 'a78bfa').replace(/^#/, '')
  const acc   = /^[0-9a-f]{6}$/i.test(rawAcc) ? `#${rawAcc}` : '#a78bfa'
  const fs    = FONT_PX[cfg.size] || 15
  const duration = parseInt(cfg.duration) || 8

  const showItem = (item) => {
    clearTimeout(timerRef.current)
    setCurrent(item)
    setPhase('entering')
    timerRef.current = setTimeout(() => {
      setPhase('leaving')
      timerRef.current = setTimeout(() => { setPhase('hidden'); setCurrent(null) }, 400)
    }, duration * 1000)
  }

  useEffect(() => {
    const chFilter = cfg.streamerId ? `user_id=eq.${cfg.streamerId}` : undefined
    const ch = supabase.channel(`overlay-popup-${cfg.streamerId || 'global'}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'queue', ...(chFilter ? { filter: chFilter } : {}) },
        async (payload) => {
          const { data } = await supabase.from('queue')
            .select('*, songs(title,artist,source)')
            .eq('id', payload.new.id)
            .single()
          if (data) showItem(data)
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(ch); clearTimeout(timerRef.current) }
  }, [duration])

  const pos = cfg.position || 'top-right'
  const posStyle = {
    'top-right':    { top: 16, right: 16 },
    'top-left':     { top: 16, left: 16 },
    'bottom-right': { bottom: 16, right: 16 },
    'bottom-left':  { bottom: 16, left: 16 },
  }[pos] || { top: 16, right: 16 }

  const popupStyle = cfg.style || 'card'
  const tx1 = light ? '#0a0a14' : '#ffffff'
  const tx2 = light ? '#444466' : '#b0b0c8'
  const { bits, note: displayNote } = current ? parseBits(current.note) : { bits: 0, note: '' }

  if (phase === 'hidden' || !current) {
    return <div style={{ background: bg, minHeight: '100vh' }} />
  }

  const song = current.songs

  let cardBg, cardBorder, cardShadow
  if (popupStyle === 'minimal') {
    cardBg = 'transparent'
    cardBorder = `none`
    cardShadow = 'none'
  } else if (popupStyle === 'banner') {
    cardBg = bg === 'transparent' ? 'rgba(0,0,0,0.80)' : (light ? 'rgba(255,255,255,0.95)' : 'rgba(15,15,20,0.95)')
    cardBorder = `2px solid ${acc}`
    cardShadow = `0 4px 32px rgba(0,0,0,0.4), 0 0 0 1px ${acc}30`
  } else {
    cardBg = bg === 'transparent' ? 'rgba(0,0,0,0.80)' : (light ? 'rgba(255,255,255,0.95)' : 'rgba(18,18,24,0.95)')
    cardBorder = `1px solid ${acc}35`
    cardShadow = `0 8px 40px rgba(0,0,0,0.4), 0 0 0 1px ${acc}20`
  }

  return (
    <div style={{ background: bg, minHeight: '100vh', position: 'relative', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute', ...posStyle,
          maxWidth: popupStyle === 'banner' ? '100%' : 340,
          width: popupStyle === 'banner' ? 'calc(100% - 0px)' : 'auto',
          ...(popupStyle === 'banner' ? { left: 0, right: 0, top: undefined, bottom: undefined,
            ...(pos.includes('bottom') ? { bottom: 0 } : { top: 0 }) } : {}),
          animation: phase === 'entering'
            ? 'popup-in 0.35s cubic-bezier(0.34,1.4,0.64,1) forwards'
            : 'popup-out 0.3s ease forwards',
          fontFamily: "'Inter',-apple-system,sans-serif",
          WebkitFontSmoothing: 'antialiased',
        }}
      >
        <div
          style={{
            background: cardBg,
            border: cardBorder,
            borderRadius: popupStyle === 'banner' ? 0 : 16,
            boxShadow: cardShadow,
            padding: popupStyle === 'banner' ? '10px 18px' : '14px 16px',
            backdropFilter: 'blur(12px)',
          }}
        >
          {/* Label */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: popupStyle === 'banner' ? 0 : 10 }}>
            <span style={{ color: acc, fontSize: fs-2, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              ♪ New Request
            </span>
            {bits > 0 && cfg.showbits !== '0' && (
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 3,
                background: 'rgba(245,158,11,0.15)', color: '#f59e0b',
                border: '1px solid rgba(245,158,11,0.3)',
                borderRadius: 99, fontSize: fs-4, fontWeight: 700,
                padding: '2px 7px',
              }}>
                ⚡ {bitsLabel(bits)}
              </span>
            )}
            {popupStyle === 'banner' && (
              <div style={{ marginLeft: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <span style={{ color: tx1, fontWeight: 800, fontSize: fs+2 }}>{song?.title}</span>
                <span style={{ color: tx2, fontSize: fs-1 }}>{song?.artist} · by {current.requester_name}</span>
              </div>
            )}
          </div>

          {popupStyle !== 'banner' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 10, background: `${acc}18`,
                  border: `1px solid ${acc}28`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, fontSize: fs+4,
                }}>
                  🎵
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: tx1, fontWeight: 800, fontSize: fs+1, lineHeight: 1.2,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {song?.title}
                  </div>
                  <div style={{ color: tx2, fontSize: fs-1, marginTop: 2 }}>{song?.artist}</div>
                  {song?.source && <div style={{ color: tx2, fontSize: fs-3, fontStyle: 'italic' }}>from {song.source}</div>}
                </div>
              </div>
              <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${light?'rgba(0,0,0,0.07)':'rgba(255,255,255,0.07)'}` }}>
                <span style={{ color: tx2, fontSize: fs-2 }}>
                  Requested by <strong style={{ color: tx1 }}>{current.requester_name}</strong>
                  {displayNote && <span style={{ fontStyle: 'italic' }}> · "{displayNote}"</span>}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ─── Router ─────────────────────────────────────────────────── */
export default function OverlayPage() {
  const [params] = useSearchParams()
  const type     = params.get('type') || 'queue'
  const username = params.get('user')
  const cfg      = Object.fromEntries(params.entries())

  const [streamerId, setStreamerId] = useState(null)
  const [resolved,   setResolved]   = useState(!username) // true immediately if no username needed

  useEffect(() => {
    if (!username) { setResolved(true); return }
    supabase.from('profiles').select('id').eq('username', username.toLowerCase()).single()
      .then(({ data }) => { if (data) setStreamerId(data.id); setResolved(true) })
  }, [username])

  if (!resolved) return null

  const cfgWithUser = { ...cfg, streamerId: streamerId || undefined }

  if (type === 'karaoke') return <KaraokeOverlay cfg={cfgWithUser} />
  if (type === 'popup')   return <PopupOverlay   cfg={cfgWithUser} />
  return <ListOverlay cfg={{ ...cfgWithUser, type }} />
}
