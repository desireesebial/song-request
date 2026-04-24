import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Eye, EyeOff, Mail, Mic2 } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'

/* ─── Password helpers ───────────────────────────────────────── */
function PasswordInput({ value, onChange }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input type={show ? 'text' : 'password'} className="input-field pr-12"
        value={value} onChange={onChange} placeholder="••••••••" required minLength={8} />
      <button type="button" onClick={() => setShow(v => !v)}
        className="absolute right-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-4)' }}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  )
}

function PasswordStrength({ password }) {
  if (!password) return null
  const checks = [
    { label: '8+ chars', ok: password.length >= 8 },
    { label: 'Uppercase', ok: /[A-Z]/.test(password) },
    { label: 'Number', ok: /\d/.test(password) },
    { label: 'Symbol', ok: /[^A-Za-z0-9]/.test(password) },
  ]
  const score = checks.filter(c => c.ok).length
  const barColor = ['#f87171','#f87171','#fbbf24','#fbbf24','#4ade80'][score]
  const label = ['Too weak','Weak','Fair','Good','Strong'][score]
  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[0,1,2,3].map(i => (
          <div key={i} className="flex-1 h-1.5 rounded-full transition-all"
            style={{ background: i < score ? barColor : 'var(--border-input)' }} />
        ))}
      </div>
      <div className="flex items-center gap-3 flex-wrap">
        <span style={{ fontSize: 12, color: barColor, fontWeight: 700 }}>{label}</span>
        {checks.map(c => (
          <span key={c.label} style={{ fontSize: 11, color: c.ok ? '#4ade80' : 'var(--text-4)' }}>
            {c.ok ? '✓' : '○'} {c.label}
          </span>
        ))}
      </div>
    </div>
  )
}

/* ─── Email sent screen ──────────────────────────────────────── */
function EmailSentScreen({ email, onBack }) {
  return (
    <div className="text-center space-y-5 py-2">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl mx-auto"
        style={{ background: 'rgba(74,222,128,0.12)', border: '2px solid rgba(74,222,128,0.3)' }}>
        <Mail size={36} style={{ color: '#4ade80' }} />
      </div>
      <div>
        <h2 style={{ color: 'var(--text-1)', fontWeight: 900, fontSize: 22, marginBottom: 8 }}>Check your inbox!</h2>
        <p style={{ color: 'var(--text-3)', fontSize: 15, lineHeight: 1.6 }}>We sent a verification link to</p>
        <p style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 16, marginTop: 4 }}>{email}</p>
      </div>
      <div className="p-4 rounded-2xl text-left"
        style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
        <p style={{ color: 'var(--text-3)', fontSize: 14, lineHeight: 1.8 }}>
          1. Open the email from Supabase<br />
          2. Click <strong style={{ color: 'var(--text-1)' }}>Confirm your mail</strong><br />
          3. Come back here and sign in
        </p>
      </div>
      <p style={{ color: 'var(--text-4)', fontSize: 13 }}>Didn't get it? Check your spam folder.</p>
      <button onClick={onBack} className="btn-ghost w-full">← Back to Sign In</button>
    </div>
  )
}

/* ─── Main page ──────────────────────────────────────────────── */
export default function LoginPage() {
  const [tab, setTab] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [emailSent, setEmailSent] = useState(false)
  const navigate = useNavigate()
  const { toggle, isDark } = useTheme()

  const reset = () => setError('')

  const friendlyError = (msg) => {
    if (msg.includes('Invalid login credentials')) return 'Wrong email or password. Please try again.'
    if (msg.includes('Email not confirmed')) return 'Please verify your email first — check your inbox for the confirmation link.'
    if (msg.includes('User already registered')) return 'An account with this email already exists. Try signing in instead.'
    if (msg.includes('Password should be')) return 'Password must be at least 8 characters.'
    if (msg.includes('rate limit') || msg.includes('too many')) return 'Too many attempts. Please wait a moment and try again.'
    return msg
  }

  const handleSignIn = async (e) => {
    e.preventDefault(); reset(); setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) setError(friendlyError(error.message))
    else navigate('/dashboard')
  }

  const handleSignUp = async (e) => {
    e.preventDefault(); reset(); setLoading(true)
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    })
    setLoading(false)
    if (error) setError(friendlyError(error.message))
    else setEmailSent(true)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative"
      style={{ background: 'var(--bg-base)' }}>

      {/* Theme toggle */}
      <button onClick={toggle}
        className="absolute top-5 right-5 w-10 h-10 rounded-2xl flex items-center justify-center transition-all hover:scale-110"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
        <span className="text-lg">{isDark ? '☀️' : '🌙'}</span>
      </button>

      <div className="w-full max-w-md fade-up">
        {/* Brand */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
            style={{ background: 'rgba(167,139,250,0.15)', border: '1px solid rgba(167,139,250,0.3)' }}>
            <Mic2 size={20} style={{ color: '#a78bfa' }} />
          </div>
          <span style={{ color: 'var(--text-1)', fontWeight: 800, fontSize: 20, letterSpacing: '-0.3px' }}>SongRequest</span>
        </div>

        {/* Header */}
        <div className="mb-8 text-center">
          <h1 style={{ color: 'var(--text-1)', fontWeight: 900, fontSize: 30, letterSpacing: '-0.5px', lineHeight: 1.2 }}>
            {emailSent ? 'Check your inbox! 📬' : tab === 'signin' ? 'Welcome back 👋' : 'Create your account'}
          </h1>
          <p style={{ color: 'var(--text-3)', fontSize: 15, marginTop: 8 }}>
            {emailSent ? 'Almost there — one more step' : tab === 'signin' ? 'Sign in to your streamer dashboard' : 'Set up your song request page'}
          </p>
        </div>

        {/* Card */}
        <div className="rounded-3xl p-8" style={{ background: 'var(--bg-card)', border: '1.5px solid var(--border)', boxShadow: 'var(--shadow-lg)' }}>
          {emailSent ? (
            <EmailSentScreen email={email} onBack={() => { setEmailSent(false); setTab('signin') }} />
          ) : (
            <>
              {/* Tab switcher */}
              <div className="flex gap-1 p-1.5 rounded-2xl mb-6"
                style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
                {[['signin', 'Sign In'], ['signup', 'Create Account']].map(([id, label]) => (
                  <button key={id} onClick={() => { setTab(id); reset() }}
                    className="flex-1 py-2.5 rounded-xl font-semibold transition-all"
                    style={{
                      fontSize: 15,
                      ...(tab === id
                        ? { background: 'linear-gradient(135deg, #a78bfa, #8b5cf6)', color: '#fff', boxShadow: '0 4px 14px rgba(167,139,250,0.35)' }
                        : { color: 'var(--text-3)' })
                    }}>
                    {label}
                  </button>
                ))}
              </div>

              <form onSubmit={tab === 'signin' ? handleSignIn : handleSignUp} className="space-y-5">
                <div>
                  <label className="block mb-2" style={{ color: 'var(--text-2)', fontWeight: 600, fontSize: 15 }}>
                    Email address
                  </label>
                  <input type="email" className="input-field" value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com" required autoFocus />
                </div>
                <div>
                  <label className="block mb-2" style={{ color: 'var(--text-2)', fontWeight: 600, fontSize: 15 }}>
                    Password
                  </label>
                  <PasswordInput value={password} onChange={e => setPassword(e.target.value)} />
                  {tab === 'signup' && <PasswordStrength password={password} />}
                </div>

                {error && (
                  <div className="p-4 rounded-2xl" style={{ color: '#f87171', background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.2)', fontSize: 14, lineHeight: 1.6 }}>
                    ⚠️ {error}
                  </div>
                )}

                <button type="submit" disabled={loading} className="btn-accent w-full" style={{ fontSize: 16, padding: '14px 24px' }}>
                  {loading
                    ? <span className="flex items-center gap-2 justify-center">
                        <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31.4" strokeDashoffset="10" />
                        </svg>
                        {tab === 'signin' ? 'Signing in…' : 'Creating account…'}
                      </span>
                    : tab === 'signin' ? '✨ Sign In' : '🎤 Create Account'
                  }
                </button>
              </form>
            </>
          )}
        </div>

        <p className="text-center mt-6" style={{ color: 'var(--text-4)', fontSize: 13 }}>
          Viewers don't need an account — just share the main page link 💜
        </p>
      </div>
    </div>
  )
}
