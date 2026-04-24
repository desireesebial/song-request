import { Youtube, CheckCircle2, SkipForward, ExternalLink, Copy, Check, Zap, Star } from 'lucide-react'
import { useState } from 'react'
import { openYouTube, extractYouTubeId } from '../../lib/youtube'
import { parsePriority, bitsLabel, BITS, POINTS } from '../../lib/bitsUtils'

export default function NowPlaying({ item, onDone, onSkip, accentColor }) {
  const [copied, setCopied] = useState(false)
  const song = item?.songs
  const videoId = song?.youtube_url ? extractYouTubeId(song.youtube_url) : null
  const thumbUrl = videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : null
  const parsed = item ? parsePriority(item.note) : { type: 'normal', bits: 0, note: '', priority: 3 }
  const { bits, note: displayNote } = parsed
  const pStyle = parsed.type === 'bits' ? BITS : parsed.type === 'points' ? POINTS : null

  const handleCopy = () => {
    if (!song?.youtube_url) return
    navigator.clipboard.writeText(song.youtube_url).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    })
  }

  if (!item) {
    return (
      <div
        className="rounded-2xl overflow-hidden flex flex-col items-center justify-center py-10 text-center relative"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
      >
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center mb-3"
          style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}
        >
          <span className="text-2xl">🎤</span>
        </div>
        <p style={{ color: 'var(--text-2)', fontWeight: 600, fontSize: 14 }}>Nothing playing</p>
        <p style={{ color: 'var(--text-4)', fontSize: 12, marginTop: 4 }}>Click "Play Now" to start</p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl overflow-hidden relative" style={{ border: `1px solid ${accentColor}28` }}>
      {/* Blurred bg */}
      {thumbUrl && (
        <div
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: `url(${thumbUrl})`,
            backgroundSize: 'cover', backgroundPosition: 'center',
            filter: 'blur(22px) brightness(0.25) saturate(1.6)',
            transform: 'scale(1.12)',
          }}
        />
      )}
      <div
        className="absolute inset-0 z-0"
        style={{
          background: thumbUrl
            ? 'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.75) 100%)'
            : `linear-gradient(135deg, ${accentColor}14, var(--bg-elevated))`,
        }}
      />
      {!thumbUrl && <div className="absolute inset-0 z-0" style={{ background: 'var(--bg-elevated)' }} />}

      {/* Content */}
      <div className="relative z-10 p-4">
        {/* Now playing indicator */}
        <div className="flex items-center gap-1.5 mb-3">
          <span className="w-1.5 h-1.5 rounded-full dot-pulse" style={{ background: accentColor }} />
          <span style={{ color: accentColor, fontWeight: 700, fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Now Playing
          </span>
          {pStyle && (
            <span
              className="flex items-center gap-0.5 ml-auto"
              style={{
                background: pStyle.bg, color: pStyle.text, border: `1px solid ${pStyle.border}`,
                borderRadius: 99, fontSize: 10, fontWeight: 700, padding: '2px 7px',
              }}
            >
              {parsed.type === 'bits'
                ? <><Zap size={9} /> {bitsLabel(bits)}</>
                : <><Star size={9} /> Channel Points</>}
            </span>
          )}
        </div>

        <div className="flex gap-3">
          {/* Thumbnail */}
          {thumbUrl ? (
            <div
              className="flex-shrink-0 w-16 h-11 rounded-xl overflow-hidden"
              style={{ boxShadow: `0 4px 16px rgba(0,0,0,0.4), 0 0 0 1.5px ${accentColor}35` }}
            >
              <img src={thumbUrl} alt={song.title} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div
              className="flex-shrink-0 w-16 h-11 rounded-xl flex items-center justify-center"
              style={{ background: `${accentColor}18`, border: `1px solid ${accentColor}28` }}
            >
              <span className="text-xl">🎵</span>
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h2 style={{ color: '#fff', fontWeight: 800, fontSize: 16, lineHeight: 1.2, textShadow: '0 1px 6px rgba(0,0,0,0.5)' }} className="truncate">
              {song.title}
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, marginTop: 1 }} className="truncate">{song.artist}</p>
            {song.source && <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11, fontStyle: 'italic' }} className="truncate">from {song.source}</p>}
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginTop: 3 }}>
              by <span style={{ color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>{item.requester_name}</span>
              {displayNote && <span> · "{displayNote}"</span>}
            </p>
          </div>
        </div>

        {/* YouTube row */}
        {song.youtube_url && (
          <div className="flex gap-1.5 mt-3">
            <button
              onClick={() => openYouTube(song.youtube_url)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-700 text-white transition-all hover:opacity-90"
              style={{ background: '#FF0000', boxShadow: '0 2px 10px rgba(255,0,0,0.3)', fontWeight: 700, fontSize: 12 }}
            >
              <Youtube size={12} /> YouTube <ExternalLink size={10} />
            </button>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all hover:opacity-80"
              style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(255,255,255,0.15)', fontSize: 12 }}
            >
              {copied ? <><Check size={11} color="#4ade80" /> Copied</> : <><Copy size={11} /> Copy</>}
            </button>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-1.5 mt-2">
          <button
            onClick={() => onDone(item.id)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-700 text-white transition-all hover:scale-[1.02]"
            style={{ background: 'linear-gradient(135deg, #22c55e, #16a34a)', boxShadow: '0 3px 12px rgba(34,197,94,0.25)', fontWeight: 700, fontSize: 12 }}
          >
            <CheckCircle2 size={13} /> Mark Done
          </button>
          <button
            onClick={() => onSkip(item.id)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs transition-all hover:opacity-80"
            style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.12)', fontSize: 12 }}
          >
            <SkipForward size={13} /> Skip
          </button>
        </div>
      </div>
    </div>
  )
}
