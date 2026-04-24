import { useState, useMemo, useCallback } from 'react'
import { Copy, Check, ExternalLink, Monitor, List, CheckSquare2, Mic2, RefreshCw, Bell } from 'lucide-react'

/* ─── shared helpers ─────────────────────────────────────────── */
const CHECKERBOARD = `repeating-conic-gradient(#aaa 0% 25%, #eee 0% 50%) 0 0 / 16px 16px`

function buildUrl(params) {
  const p = new URLSearchParams(Object.entries(params).filter(([,v]) => v !== undefined && v !== ''))
  return `${window.location.origin}/overlay?${p}`
}

function CopyBtn({ url }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 2500)
    })
  }
  return (
    <button onClick={copy}
      className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold text-white transition-all hover:opacity-85 flex-shrink-0"
      style={{ background: copied ? 'linear-gradient(135deg,#22c55e,#16a34a)' : 'linear-gradient(135deg,#a78bfa,#7c3aed)', whiteSpace: 'nowrap', fontSize: 13 }}>
      {copied ? <><Check size={13}/> Copied!</> : <><Copy size={13}/> Copy Link</>}
    </button>
  )
}

function Preview({ url }) {
  const [key, setKey] = useState(0)
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <p className="field-label">Live Preview</p>
        <button onClick={() => setKey(k => k+1)}
          className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg transition-colors"
          style={{ color: 'var(--text-3)', background: 'var(--bg-elevated)', border: '1px solid var(--border)', fontSize: 11 }}>
          <RefreshCw size={10}/> Refresh
        </button>
      </div>
      <div className="rounded-xl overflow-hidden relative" style={{ height: 180 }}>
        <div className="absolute inset-0" style={{ background: CHECKERBOARD, opacity: 0.4 }} />
        <iframe key={key} src={url} className="w-full h-full relative z-10"
          style={{ border: 'none', display: 'block' }} title="Overlay Preview" />
      </div>
      <p style={{ color: 'var(--text-4)', fontSize: 11 }}>
        Checkerboard = transparent background area.
      </p>
    </div>
  )
}

function UrlRow({ url }) {
  return (
    <div className="flex gap-2 items-start">
      <div className="flex-1 p-2.5 rounded-xl text-xs font-mono break-all"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-3)', lineHeight: 1.5, fontSize: 11 }}>
        {url}
      </div>
      <CopyBtn url={url} />
    </div>
  )
}

function ObsSteps() {
  return (
    <div className="p-3.5 rounded-xl space-y-1.5"
      style={{ background: 'rgba(167,139,250,0.05)', border: '1px solid rgba(167,139,250,0.15)' }}>
      <p style={{ color: '#a78bfa', fontWeight: 700, fontSize: 12 }}>How to add in OBS</p>
      <ol className="space-y-1" style={{ color: 'var(--text-2)', fontSize: 12 }}>
        <li><span style={{ color: 'var(--text-1)', fontWeight: 700 }}>1.</span> Sources → <strong>+</strong> → <strong>Browser</strong></li>
        <li><span style={{ color: 'var(--text-1)', fontWeight: 700 }}>2.</span> Paste link → set width/height to match canvas</li>
        <li><span style={{ color: 'var(--text-1)', fontWeight: 700 }}>3.</span> For transparent bg: leave OBS browser background as-is</li>
      </ol>
    </div>
  )
}

/* ─── Config row helpers ─────────────────────────────────────── */
function Row({ label, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="field-label">{label}</label>
      {children}
    </div>
  )
}

function Pill({ active, onClick, children }) {
  return (
    <button onClick={onClick}
      className="pill text-xs transition-all"
      style={active
        ? { background: 'linear-gradient(135deg,#a78bfa,#7c3aed)', color: '#fff', borderColor: 'transparent', boxShadow: '0 2px 10px rgba(124,58,237,0.3)' }
        : { background: 'var(--bg-elevated)', color: 'var(--text-3)', borderColor: 'var(--border)' }}>
      {children}
    </button>
  )
}

const BG_OPTS = [
  { id: 'transparent', label: 'Transparent' },
  { id: 'dark',        label: 'Dark' },
  { id: 'light',       label: 'Light' },
]
const BG_PREVIEW = {
  transparent: CHECKERBOARD,
  dark: '#0d0d0f',
  light: '#f5f5f6',
}

function BgPicker({ value, onChange }) {
  const [custom, setCustom] = useState('')
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {BG_OPTS.map(({ id, label }) => (
          <button key={id} onClick={() => { onChange(id); setCustom('') }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-600 transition-all"
            style={{
              background: BG_PREVIEW[id] || id,
              border: value === id && !custom ? `2px solid #a78bfa` : '2px solid transparent',
              boxShadow: value === id && !custom ? '0 0 0 2px rgba(167,139,250,0.25)' : 'none',
              color: id === 'light' ? '#0a0a14' : '#fff',
              fontSize: 12, fontWeight: 600,
            }}>
            {label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <input type="color" value={custom || '#000000'} onChange={e => { setCustom(e.target.value); onChange(e.target.value) }}
          className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent flex-shrink-0" />
        <input className="input-field text-xs" value={custom}
          onChange={e => { setCustom(e.target.value); if (e.target.value) onChange(e.target.value) }}
          placeholder="Custom color e.g. #1a1a2e" />
      </div>
    </div>
  )
}

/* ─── Queue / Done overlay config ────────────────────────────── */
const ALL_COLS = [
  { id: 'pos', label: 'Position' }, { id: 'title', label: 'Song Title' },
  { id: 'artist', label: 'Artist' }, { id: 'source', label: 'Source' },
  { id: 'requester', label: 'Requester' }, { id: 'note', label: 'Note' },
]

function ListConfig({ type, username }) {
  const [cfg, setCfg] = useState({
    bg: 'transparent', cols: ['pos','title','artist','requester'],
    limit: 8, size: 'md', accent: 'a78bfa', header: '1', rowbg: 'glass',
  })
  const set = (k, v) => setCfg(c => ({ ...c, [k]: v }))
  const toggleCol = id => set('cols', cfg.cols.includes(id) ? cfg.cols.filter(x => x !== id) : [...cfg.cols, id])

  const url = buildUrl({ type, ...cfg, cols: cfg.cols.join(','), accent: cfg.accent.replace(/^#/,''), user: username || undefined })

  return (
    <div className="space-y-4">
      <div className="card p-4 space-y-4">
        <Row label="Background"><BgPicker value={cfg.bg} onChange={v => set('bg',v)} /></Row>
        <Row label="Columns">
          <div className="flex flex-wrap gap-1.5">
            {ALL_COLS.map(({ id, label }) => {
              const on = cfg.cols.includes(id)
              return (
                <button key={id} onClick={() => toggleCol(id)}
                  className="flex items-center gap-1 pill text-xs"
                  style={on
                    ? { background: 'rgba(167,139,250,0.14)', color: '#a78bfa', borderColor: 'rgba(167,139,250,0.35)' }
                    : { background: 'var(--bg-elevated)', color: 'var(--text-3)', borderColor: 'var(--border)' }}>
                  {on && <Check size={10}/>} {label}
                </button>
              )
            })}
          </div>
        </Row>
        <Row label={`Max rows: ${cfg.limit}`}>
          <input type="range" min={1} max={20} value={cfg.limit} onChange={e => set('limit', e.target.value)} className="w-full" />
        </Row>
        <div className="grid grid-cols-2 gap-3">
          <Row label="Font size">
            <div className="flex gap-1.5">
              {[['sm','S'],['md','M'],['lg','L']].map(([v,l]) => (
                <Pill key={v} active={cfg.size===v} onClick={() => set('size',v)}>{l}</Pill>
              ))}
            </div>
          </Row>
          <Row label="Row style">
            <div className="flex gap-1.5">
              {[['glass','Glass'],['solid','Solid'],['minimal','Lines']].map(([v,l]) => (
                <Pill key={v} active={cfg.rowbg===v} onClick={() => set('rowbg',v)}>{l}</Pill>
              ))}
            </div>
          </Row>
        </div>
        <Row label="Accent color">
          <div className="flex items-center gap-2">
            <input type="color" value={`#${cfg.accent.replace(/^#/,'')}`}
              onChange={e => set('accent', e.target.value.replace('#',''))}
              className="w-8 h-8 rounded-lg cursor-pointer border-0 flex-shrink-0" />
            <span style={{ color: 'var(--text-2)', fontSize: 13 }}>#{cfg.accent.replace(/^#/,'')}</span>
          </div>
        </Row>
        <Row label="Column headers">
          <div className="flex gap-1.5">
            <Pill active={cfg.header==='1'} onClick={() => set('header','1')}>Show</Pill>
            <Pill active={cfg.header==='0'} onClick={() => set('header','0')}>Hide</Pill>
          </div>
        </Row>
      </div>
      <Preview url={url} />
      <div className="card p-3.5 space-y-3">
        <p style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 13 }}>Your overlay link</p>
        <UrlRow url={url} />
        <button onClick={() => window.open(url,'_blank','noopener,noreferrer')}
          className="flex items-center gap-1.5 btn-ghost text-xs py-2">
          <ExternalLink size={12}/> Open in new tab
        </button>
        <ObsSteps />
      </div>
    </div>
  )
}

/* ─── Karaoke overlay config ─────────────────────────────────── */
function KaraokeConfig({ username }) {
  const [cfg, setCfg] = useState({
    bg: 'transparent', size: 'md', accent: 'a78bfa',
    kstyle: 'center', showrequester: '1', corner: 'bottom-left',
  })
  const set = (k, v) => setCfg(c => ({ ...c, [k]: v }))

  const url = buildUrl({ type: 'karaoke', ...cfg, accent: cfg.accent.replace(/^#/,''), user: username || undefined })

  return (
    <div className="space-y-4">
      <div className="card p-4 space-y-4">
        <Row label="Background"><BgPicker value={cfg.bg} onChange={v => set('bg',v)} /></Row>
        <Row label="Layout style">
          <div className="flex flex-wrap gap-1.5">
            {[['center','🎯 Centered'],['bar','📺 Bottom Bar'],['corner','📌 Corner Card']].map(([v,l]) => (
              <Pill key={v} active={cfg.kstyle===v} onClick={() => set('kstyle',v)}>{l}</Pill>
            ))}
          </div>
          <p style={{ color: 'var(--text-4)', fontSize: 11, marginTop: 4 }}>
            {cfg.kstyle==='center' && 'Big title centered — great for full-screen karaoke.'}
            {cfg.kstyle==='bar' && 'Thin bar at the bottom — minimal, doesn\'t cover video.'}
            {cfg.kstyle==='corner' && 'Small card in a corner — out of the way.'}
          </p>
        </Row>
        {cfg.kstyle === 'corner' && (
          <Row label="Corner position">
            <div className="flex flex-wrap gap-1.5">
              {[['top-left','↖ TL'],['top-right','↗ TR'],['bottom-left','↙ BL'],['bottom-right','↘ BR']].map(([v,l]) => (
                <Pill key={v} active={cfg.corner===v} onClick={() => set('corner',v)}>{l}</Pill>
              ))}
            </div>
          </Row>
        )}
        <Row label="Font size">
          <div className="flex gap-1.5">
            {[['sm','S'],['md','M'],['lg','L'],['xl','XL']].map(([v,l]) => (
              <Pill key={v} active={cfg.size===v} onClick={() => set('size',v)}>{l}</Pill>
            ))}
          </div>
        </Row>
        <Row label="Show requester name">
          <div className="flex gap-1.5">
            <Pill active={cfg.showrequester==='1'} onClick={() => set('showrequester','1')}>Show</Pill>
            <Pill active={cfg.showrequester==='0'} onClick={() => set('showrequester','0')}>Hide</Pill>
          </div>
        </Row>
        <Row label="Accent color">
          <div className="flex items-center gap-2">
            <input type="color" value={`#${cfg.accent.replace(/^#/,'')}`}
              onChange={e => set('accent', e.target.value.replace('#',''))}
              className="w-8 h-8 rounded-lg cursor-pointer border-0 flex-shrink-0" />
            <span style={{ color: 'var(--text-2)', fontSize: 13 }}>#{cfg.accent.replace(/^#/,'')}</span>
          </div>
        </Row>
      </div>
      <Preview url={url} />
      <div className="card p-3.5 space-y-3">
        <p style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 13 }}>Your karaoke overlay link</p>
        <UrlRow url={url} />
        <div className="p-2.5 rounded-xl" style={{ background: 'rgba(251,191,36,0.07)', border: '1px solid rgba(251,191,36,0.18)', color: '#fbbf24', fontSize: 12 }}>
          💡 Place on top of your karaoke video in OBS. Use transparent bg so only text shows.
        </div>
        <ObsSteps />
      </div>
    </div>
  )
}

/* ─── Popup notification overlay config ─────────────────────── */
function PopupConfig({ username }) {
  const [cfg, setCfg] = useState({
    bg: 'transparent',
    accent: 'a78bfa',
    position: 'top-right',
    duration: '8',
    showbits: '1',
    size: 'md',
    style: 'card',
  })
  const set = (k, v) => setCfg(c => ({ ...c, [k]: v }))

  const url = buildUrl({ type: 'popup', ...cfg, accent: cfg.accent.replace(/^#/,''), user: username || undefined })

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-xl" style={{ background: 'rgba(34,211,238,0.06)', border: '1px solid rgba(34,211,238,0.18)', color: '#22d3ee', fontSize: 12 }}>
        🔔 This overlay shows an animated card whenever a new song is requested. Add it as a Browser Source in OBS — it listens in real-time.
      </div>

      <div className="card p-4 space-y-4">
        <Row label="Position">
          <div className="grid grid-cols-2 gap-1.5">
            {[
              ['top-right', '↗ Top Right'],
              ['top-left', '↖ Top Left'],
              ['bottom-right', '↘ Bottom Right'],
              ['bottom-left', '↙ Bottom Left'],
            ].map(([v, l]) => (
              <Pill key={v} active={cfg.position===v} onClick={() => set('position',v)}>{l}</Pill>
            ))}
          </div>
        </Row>

        <Row label="Card style">
          <div className="flex gap-1.5">
            {[['card','Card'],['banner','Banner'],['minimal','Minimal']].map(([v,l]) => (
              <Pill key={v} active={cfg.style===v} onClick={() => set('style',v)}>{l}</Pill>
            ))}
          </div>
        </Row>

        <Row label="Font size">
          <div className="flex gap-1.5">
            {[['sm','S'],['md','M'],['lg','L']].map(([v,l]) => (
              <Pill key={v} active={cfg.size===v} onClick={() => set('size',v)}>{l}</Pill>
            ))}
          </div>
        </Row>

        <Row label={`Auto-hide after: ${cfg.duration}s`}>
          <input type="range" min={3} max={30} value={cfg.duration} onChange={e => set('duration', e.target.value)} className="w-full" />
        </Row>

        <Row label="Show bits badge">
          <div className="flex gap-1.5">
            <Pill active={cfg.showbits==='1'} onClick={() => set('showbits','1')}>Show</Pill>
            <Pill active={cfg.showbits==='0'} onClick={() => set('showbits','0')}>Hide</Pill>
          </div>
        </Row>

        <Row label="Background">
          <BgPicker value={cfg.bg} onChange={v => set('bg',v)} />
        </Row>

        <Row label="Accent color">
          <div className="flex items-center gap-2">
            <input type="color" value={`#${cfg.accent.replace(/^#/,'')}`}
              onChange={e => set('accent', e.target.value.replace('#',''))}
              className="w-8 h-8 rounded-lg cursor-pointer border-0 flex-shrink-0" />
            <span style={{ color: 'var(--text-2)', fontSize: 13 }}>#{cfg.accent.replace(/^#/,'')}</span>
          </div>
        </Row>
      </div>

      <Preview url={url} />
      <div className="card p-3.5 space-y-3">
        <p style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 13 }}>Your popup overlay link</p>
        <UrlRow url={url} />
        <div className="p-2.5 rounded-xl" style={{ background: 'rgba(34,211,238,0.06)', border: '1px solid rgba(34,211,238,0.15)', color: '#22d3ee', fontSize: 12 }}>
          💡 Recommended OBS size: 400×200 at your desired corner. Leave transparent for full effect.
        </div>
        <ObsSteps />
      </div>
    </div>
  )
}

/* ─── Main component ─────────────────────────────────────────── */
const TABS = [
  { id: 'queue',   label: 'Queue',       icon: List,        desc: 'Pending requests & now playing' },
  { id: 'done',    label: 'Done Songs',  icon: CheckSquare2, desc: 'Recently played songs' },
  { id: 'karaoke', label: 'Karaoke',     icon: Mic2,        desc: 'Now playing overlay for karaoke' },
  { id: 'popup',   label: 'Popup',       icon: Bell,        desc: 'Notification on new requests' },
]

export default function OverlayConfig({ accentColor, username }) {
  const [tab, setTab] = useState('queue')

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="card p-4">
        <div className="flex items-center gap-2.5 mb-1">
          <Monitor size={16} style={{ color: accentColor }} />
          <h2 className="section-title">OBS Overlays</h2>
        </div>
        <p style={{ color: 'var(--text-3)', fontSize: 13 }}>
          Add as a <strong style={{ color: 'var(--text-2)' }}>Browser Source</strong> in OBS. All overlays update in realtime.
        </p>
        {!username && (
          <p className="mt-2 text-xs" style={{ color: '#fbbf24' }}>
            ⚠️ Set up your username in the Profile tab first so overlay URLs include your streamer ID.
          </p>
        )}
      </div>

      {/* Tab selector — horizontal scroll on mobile */}
      <div className="scroll-strip gap-2">
        {TABS.map(({ id, label, icon: Icon, desc }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className="flex-shrink-0 flex flex-col items-start p-3 rounded-xl text-left transition-all"
            style={{
              minWidth: 120,
              background: tab === id ? `${accentColor}14` : 'var(--bg-card)',
              border: `1.5px solid ${tab === id ? accentColor + '45' : 'var(--border)'}`,
              boxShadow: tab === id ? `0 3px 14px ${accentColor}18` : 'none',
            }}
          >
            <Icon size={16} style={{ color: tab === id ? accentColor : 'var(--text-3)', marginBottom: 6 }} />
            <p style={{ color: tab === id ? accentColor : 'var(--text-1)', fontWeight: 600, fontSize: 13 }}>{label}</p>
            <p style={{ color: 'var(--text-4)', fontSize: 10, marginTop: 2, lineHeight: 1.3 }}>{desc}</p>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="fade-up" key={tab}>
        {tab === 'queue'   && <ListConfig type="queue"  username={username} />}
        {tab === 'done'    && <ListConfig type="done"   username={username} />}
        {tab === 'karaoke' && <KaraokeConfig            username={username} />}
        {tab === 'popup'   && <PopupConfig              username={username} />}
      </div>
    </div>
  )
}
