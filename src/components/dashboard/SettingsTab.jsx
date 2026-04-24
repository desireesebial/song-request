import { useState, useEffect } from 'react'
import { Save, Palette, Sliders, Moon, Sun, Zap, Check, X } from 'lucide-react'
import { buildTwitchOAuthUrl, parseTwitchTokenFromHash, getTwitchUserId } from '../../lib/twitch'

const ACCENT_PRESETS = [
  { color: '#a78bfa', name: 'Violet' },
  { color: '#f472b6', name: 'Pink' },
  { color: '#fb7185', name: 'Rose' },
  { color: '#60a5fa', name: 'Blue' },
  { color: '#34d399', name: 'Emerald' },
  { color: '#fbbf24', name: 'Amber' },
  { color: '#f97316', name: 'Orange' },
  { color: '#e879f9', name: 'Fuchsia' },
  { color: '#22d3ee', name: 'Cyan' },
  { color: '#a3e635', name: 'Lime' },
]

// Try to import Twitch icon from lucide, fallback gracefully
function TwitchIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z" />
    </svg>
  )
}

function Toggle({ checked, onChange, accentColor }) {
  return (
    <button
      onClick={onChange}
      className="toggle-track"
      style={{
        width: 38, height: 21,
        background: checked ? `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)` : 'var(--border-input)',
        boxShadow: checked ? `0 2px 8px ${accentColor}35` : 'none',
      }}
    >
      <span
        className="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform"
        style={{ transform: checked ? 'translateX(19px)' : 'translateX(2px)' }}
      />
    </button>
  )
}

function Section({ title, icon: Icon, children }) {
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
      <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
        {Icon && <Icon size={14} style={{ color: 'var(--text-3)' }} />}
        <h3 style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 13 }}>{title}</h3>
      </div>
      <div className="p-4 space-y-4">{children}</div>
    </div>
  )
}

const LS_TWITCH = 'sr_twitch'
function loadTwitchSettings() {
  try { return JSON.parse(localStorage.getItem(LS_TWITCH)) || {} } catch { return {} }
}
function saveTwitchSettings(data) { localStorage.setItem(LS_TWITCH, JSON.stringify(data)) }

export default function SettingsTab({ settings, onSave, theme, onToggleTheme }) {
  const [form, setForm] = useState({ ...settings })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // Twitch settings (stored locally)
  const [twitch, setTwitch] = useState(loadTwitchSettings)
  const [twitchStatus, setTwitchStatus] = useState('idle') // idle | connecting | connected | error

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const setTw = (k, v) => setTwitch(t => {
    const next = { ...t, [k]: v }
    saveTwitchSettings(next)
    return next
  })

  // Check for OAuth token return from Twitch redirect
  useEffect(() => {
    const token = parseTwitchTokenFromHash()
    if (token) {
      setTw('access_token', token)
      setTwitchStatus('connected')
    }
  }, [])

  const handleSave = async () => {
    setSaving(true)
    await onSave(form)
    setSaving(false); setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleConnectTwitch = () => {
    if (!twitch.client_id) return
    const url = buildTwitchOAuthUrl(twitch.client_id, window.location.href.split('#')[0])
    window.location.href = url
  }

  const handleDisconnectTwitch = () => {
    setTw('access_token', '')
    setTw('channel_id', '')
    setTwitchStatus('idle')
  }

  const handleResolveTwitchChannel = async () => {
    if (!twitch.client_id || !twitch.access_token || !form.streamer_name) return
    setTwitchStatus('connecting')
    try {
      const id = await getTwitchUserId(form.streamer_name, twitch.client_id, twitch.access_token)
      if (id) { setTw('channel_id', id); setTwitchStatus('connected') }
      else setTwitchStatus('error')
    } catch { setTwitchStatus('error') }
  }

  const FieldRow = ({ label, hint, children }) => (
    <div className="space-y-1.5">
      <label className="block text-xs font-700 uppercase tracking-wider"
        style={{ color: 'var(--text-3)', fontWeight: 700, letterSpacing: '0.05em', fontSize: 11 }}>
        {label}
        {hint && <span className="ml-2 normal-case font-400" style={{ color: 'var(--text-4)', fontWeight: 400 }}>{hint}</span>}
      </label>
      {children}
    </div>
  )

  const ToggleRow = ({ label, hint, checked, onChange }) => (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p style={{ color: 'var(--text-1)', fontWeight: 500, fontSize: 14 }}>{label}</p>
        {hint && <p style={{ color: 'var(--text-4)', fontSize: 12, marginTop: 1 }}>{hint}</p>}
      </div>
      <Toggle checked={checked} onChange={onChange} accentColor={form.accent_color} />
    </div>
  )

  const twitchConnected = !!(twitch.access_token && twitch.channel_id)

  return (
    <div className="space-y-3">
      {/* Stream settings */}
      <Section title="Stream Settings" icon={Sliders}>
        <ToggleRow label="Accept Requests" hint="Let viewers submit song requests"
          checked={form.accepting_requests} onChange={() => set('accepting_requests', !form.accepting_requests)} />
        <ToggleRow label="Auto-open YouTube on Play" hint="Opens YouTube link when clicking Play Now"
          checked={form.auto_open_youtube} onChange={() => set('auto_open_youtube', !form.auto_open_youtube)} />
        <FieldRow label="Streamer Name">
          <input className="input-field" value={form.streamer_name} onChange={e => set('streamer_name', e.target.value)} />
        </FieldRow>
        <FieldRow label="Stream Title">
          <input className="input-field" value={form.stream_title} onChange={e => set('stream_title', e.target.value)} />
        </FieldRow>
        <FieldRow label="Suggestion Prompt" hint="Shown above the 'Suggest a Song' form on the viewer page">
          <textarea
            className="input-field resize-none"
            rows={2}
            value={form.suggestion_prompt || ''}
            onChange={e => set('suggestion_prompt', e.target.value)}
            placeholder="Don't see your song? Suggest it here — the streamer might add it!"
          />
        </FieldRow>
        <FieldRow label="Max Requests per Viewer">
          <div className="flex items-center gap-3">
            <input type="range" min={1} max={20} value={form.max_requests_per_viewer}
              onChange={e => set('max_requests_per_viewer', parseInt(e.target.value))}
              className="flex-1" />
            <span className="w-7 text-center font-800" style={{ color: 'var(--text-1)', fontWeight: 800, fontSize: 16 }}>
              {form.max_requests_per_viewer}
            </span>
          </div>
        </FieldRow>
      </Section>

      {/* Twitch integration */}
      <Section title="Twitch Bits Integration" icon={Zap}>
        <div className="space-y-3">
          {twitchConnected && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl"
              style={{ background: 'rgba(145,71,255,0.10)', border: '1px solid rgba(145,71,255,0.25)' }}>
              <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: '#9147ff' }}>
                <TwitchIcon size={11} />
              </div>
              <p style={{ color: '#bf94ff', fontWeight: 600, fontSize: 13, flex: 1 }}>
                Connected · Channel ID: {twitch.channel_id}
              </p>
              <button onClick={handleDisconnectTwitch}
                className="w-5 h-5 rounded-md flex items-center justify-center"
                style={{ background: 'rgba(248,113,113,0.12)', color: '#f87171' }}>
                <X size={11} />
              </button>
            </div>
          )}

          <FieldRow label="Twitch Client ID"
            hint={<a href="https://dev.twitch.tv/console" target="_blank" rel="noreferrer"
              className="underline" style={{ color: 'var(--accent)' }}>Get one here</a>}>
            <input className="input-field font-mono" value={twitch.client_id || ''}
              onChange={e => setTw('client_id', e.target.value)}
              placeholder="your_client_id_here" />
          </FieldRow>

          <FieldRow label="Channel Points Reward Name"
            hint="optional — leave blank to catch all redeems">
            <input className="input-field" value={twitch.reward_name || ''}
              onChange={e => setTw('reward_name', e.target.value)}
              placeholder='e.g. "Song Request"' />
          </FieldRow>

          <p style={{ color: 'var(--text-4)', fontSize: 12 }}>
            Add <strong style={{ color: 'var(--text-3)' }}>{window.location.origin}</strong> as an OAuth Redirect URI in your Twitch app, then connect below.
            Grants <code style={{ fontSize: 11 }}>bits:read</code> + <code style={{ fontSize: 11 }}>channel:read:redemptions</code>.
          </p>

          {!twitchConnected ? (
            <button
              onClick={handleConnectTwitch}
              disabled={!twitch.client_id}
              className="btn-accent w-full disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, #9147ff, #6441a5)' }}
            >
              <TwitchIcon size={14} /> Connect Twitch (bits:read)
            </button>
          ) : (
            <div className="space-y-2">
              <p style={{ color: 'var(--text-3)', fontSize: 12 }}>
                Channel ID resolved. Bits cheers from your channel will be detected and highlighted in the queue automatically.
              </p>
              {!twitch.channel_id && (
                <button onClick={handleResolveTwitchChannel}
                  className="btn-ghost w-full text-sm">
                  {twitchStatus === 'connecting' ? 'Resolving…' : 'Resolve Channel ID from Streamer Name'}
                </button>
              )}
            </div>
          )}
        </div>
      </Section>

      {/* Accent color */}
      <Section title="Accent Color" icon={Palette}>
        <div className="flex flex-wrap gap-2">
          {ACCENT_PRESETS.map(({ color, name }) => (
            <button key={color} onClick={() => set('accent_color', color)} title={name}
              className="w-8 h-8 rounded-xl transition-all hover:scale-110"
              style={{
                background: `linear-gradient(135deg, ${color}, ${color}99)`,
                outline: form.accent_color === color ? `3px solid ${color}` : '2px solid transparent',
                outlineOffset: 2,
                boxShadow: form.accent_color === color ? `0 3px 12px ${color}45` : 'none',
              }} />
          ))}
        </div>
        <div className="flex items-center gap-2.5">
          <input type="color" value={form.accent_color} onChange={e => set('accent_color', e.target.value)}
            className="w-9 h-9 rounded-xl cursor-pointer border-0 bg-transparent" />
          <input className="input-field" style={{ maxWidth: 120 }} value={form.accent_color}
            onChange={e => set('accent_color', e.target.value)} placeholder="#a78bfa" />
          <div className="w-9 h-9 rounded-xl flex-shrink-0" style={{ background: `linear-gradient(135deg, ${form.accent_color}, ${form.accent_color}99)` }} />
        </div>
      </Section>

      {/* Appearance */}
      <Section title="Appearance" icon={theme === 'dark' ? Moon : Sun}>
        <div className="flex items-center justify-between">
          <div>
            <p style={{ color: 'var(--text-1)', fontWeight: 500, fontSize: 14 }}>
              {theme === 'dark' ? '🌙 Dark Mode' : '☀️ Light Mode'}
            </p>
            <p style={{ color: 'var(--text-4)', fontSize: 12, marginTop: 1 }}>Switch dashboard and viewer theme</p>
          </div>
          <button onClick={onToggleTheme}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all hover:scale-[1.02]"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-2)', fontWeight: 500, fontSize: 13 }}>
            {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
          </button>
        </div>
      </Section>

      {/* Save */}
      <button onClick={handleSave} disabled={saving}
        className="btn-accent w-full py-2.5"
        style={{ background: saved ? 'linear-gradient(135deg, #22c55e, #16a34a)' : undefined, fontSize: 14 }}>
        {saved ? <><Check size={14} /> Saved!</> : saving ? 'Saving…' : <><Save size={14} /> Save Settings</>}
      </button>

    </div>
  )
}
