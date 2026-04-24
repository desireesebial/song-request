import { useState } from 'react'
import { Save, Check, Copy, User, Link, Image, Map } from 'lucide-react'
import { supabase } from '../../lib/supabase'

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

function FieldRow({ label, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-700 uppercase tracking-wider"
        style={{ color: 'var(--text-3)', fontWeight: 700, letterSpacing: '0.05em', fontSize: 11 }}>
        {label}
        {hint && <span className="ml-2 normal-case font-400" style={{ color: 'var(--text-4)', fontWeight: 400 }}>{hint}</span>}
      </label>
      {children}
    </div>
  )
}

export default function ProfileTab({ profile, userId, accentColor, onProfileSaved, onStartTour }) {
  const [username,    setUsername]    = useState(profile?.username    || '')
  const [displayName, setDisplayName] = useState(profile?.display_name || '')
  const [avatarUrl,   setAvatarUrl]   = useState(profile?.avatar_url  || '')
  const [saving,  setSaving]  = useState(false)
  const [saved,   setSaved]   = useState(false)
  const [error,   setError]   = useState('')
  const [copied,  setCopied]  = useState(false)

  const viewerUrl = username
    ? `${window.location.origin}/${username}`
    : null

  const slugify = (v) => v.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 32)

  const handleSave = async () => {
    setError('')
    const slug = slugify(username)
    if (!slug) { setError('Username is required.'); return }
    if (slug.length < 3) { setError('Username must be at least 3 characters.'); return }

    const cleanAvatar = avatarUrl.trim()
    if (cleanAvatar && !/^https?:\/\//i.test(cleanAvatar)) {
      setError('Avatar URL must start with https://'); return
    }
    setSaving(true)
    const { error: err } = await supabase.from('profiles').upsert(
      { id: userId, username: slug, display_name: displayName.trim() || null, avatar_url: cleanAvatar || null },
      { onConflict: 'id' }
    )
    setSaving(false)
    if (err) {
      if (err.message.includes('unique') || err.message.includes('duplicate')) {
        setError('That username is already taken. Try another one.')
      } else {
        setError(err.message)
      }
      return
    }
    setUsername(slug)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
    onProfileSaved?.({ username: slug, display_name: displayName.trim() || null, avatar_url: avatarUrl.trim() || null })
  }

  const copyUrl = () => {
    if (!viewerUrl) return
    navigator.clipboard.writeText(viewerUrl).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    })
  }

  return (
    <div className="space-y-3">
      {/* Viewer URL banner */}
      {viewerUrl && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-2xl"
          style={{ background: `${accentColor}10`, border: `1px solid ${accentColor}25` }}>
          <Link size={14} style={{ color: accentColor, flexShrink: 0 }} />
          <div className="flex-1 min-w-0">
            <p style={{ color: 'var(--text-4)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>
              Your viewer page
            </p>
            <p className="font-mono truncate" style={{ color: accentColor, fontSize: 13, fontWeight: 600 }}>
              {viewerUrl}
            </p>
          </div>
          <button onClick={copyUrl}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold flex-shrink-0 transition-all"
            style={{
              background: copied ? 'rgba(74,222,128,0.12)' : `${accentColor}15`,
              color: copied ? '#4ade80' : accentColor,
              border: `1px solid ${copied ? 'rgba(74,222,128,0.3)' : accentColor + '30'}`,
            }}>
            {copied ? <><Check size={11}/> Copied!</> : <><Copy size={11}/> Copy</>}
          </button>
        </div>
      )}

      <Section title="Identity" icon={User}>
        <FieldRow label="Username" hint="used in your viewer page URL — lowercase, numbers, underscores only">
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-4)', fontSize: 14 }}>
              {window.location.host}/
            </span>
            <input
              className="input-field"
              style={{ paddingLeft: `${window.location.host.length * 8 + 20}px` }}
              value={username}
              onChange={e => setUsername(slugify(e.target.value))}
              placeholder="your_username"
              maxLength={32}
            />
          </div>
          <p style={{ color: 'var(--text-4)', fontSize: 11, marginTop: 4 }}>
            Only lowercase letters, numbers, and underscores. Min 3 characters.
          </p>
        </FieldRow>

        <FieldRow label="Display name" hint="shown to viewers in the header">
          <input
            className="input-field"
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            placeholder="e.g. KaraokeMiko"
            maxLength={50}
          />
        </FieldRow>
      </Section>

      <Section title="Profile Picture" icon={Image}>
        <FieldRow label="Avatar URL" hint="link to an image (PNG, JPG, WebP)">
          <input
            className="input-field"
            value={avatarUrl}
            onChange={e => setAvatarUrl(e.target.value)}
            placeholder="https://example.com/avatar.png"
          />
        </FieldRow>
        {avatarUrl && (
          /^https?:\/\//i.test(avatarUrl) ? (
            <div className="flex items-center gap-3 p-3 rounded-xl"
              style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
              <img src={avatarUrl} alt="preview"
                className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                onError={e => { e.target.style.display = 'none' }} />
              <p style={{ color: 'var(--text-3)', fontSize: 12 }}>Avatar preview — shown in your viewer page header.</p>
            </div>
          ) : (
            <p style={{ color: '#f87171', fontSize: 12 }}>⚠️ URL must start with https://</p>
          )
        )}
      </Section>

      {error && (
        <div className="px-4 py-3 rounded-2xl"
          style={{ background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.18)', color: '#f87171', fontSize: 13 }}>
          ⚠️ {error}
        </div>
      )}

      <button onClick={handleSave} disabled={saving}
        className="btn-accent w-full py-2.5"
        style={{ background: saved ? 'linear-gradient(135deg,#22c55e,#16a34a)' : undefined, fontSize: 14 }}>
        {saved ? <><Check size={14}/> Saved!</> : saving ? 'Saving…' : <><Save size={14}/> Save Profile</>}
      </button>

      {/* Tour restart */}
      {onStartTour && (
        <button onClick={onStartTour}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl transition-all hover:opacity-80"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-3)', fontSize: 13, fontWeight: 600 }}>
          <Map size={14} /> Restart guided tour
        </button>
      )}
    </div>
  )
}
