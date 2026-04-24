import { useState } from 'react'
import { Youtube, Music } from 'lucide-react'
import { openYouTube } from '../../lib/youtube'

const LANG_COLORS = {
  Japanese: '#f472b6',
  Korean:   '#60a5fa',
  Filipino: '#fbbf24',
  English:  '#34d399',
  Spanish:  '#f97316',
  Other:    '#94a3b8',
}
const CAT_COLORS = {
  Anime:      '#a78bfa',
  Pop:        '#f472b6',
  OPM:        '#fbbf24',
  Vocaloid:   '#22d3ee',
  'K-Pop':    '#60a5fa',
  Ballad:     '#fb7185',
  'Game OST': '#34d399',
  Other:      '#94a3b8',
}

function Tag({ label, color }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 9px',
        borderRadius: 99,
        fontSize: 11,
        fontWeight: 600,
        background: `${color}14`,
        color,
        border: `1px solid ${color}28`,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  )
}

export default function SongCard({ song, onRequest, inQueue, requestsClosed, accentColor }) {
  const [hovered, setHovered] = useState(false)
  const disabled = requestsClosed || inQueue
  const langColor = LANG_COLORS[song.language] || LANG_COLORS.Other
  const catColor  = CAT_COLORS[song.category]  || CAT_COLORS.Other

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="flex items-center gap-3 rounded-xl transition-all duration-150"
      style={{
        padding: '11px 14px',
        background: hovered ? 'var(--bg-elevated)' : 'var(--bg-card)',
        border: hovered ? `1px solid ${accentColor}35` : '1px solid var(--border)',
        transform: hovered ? 'translateY(-1px)' : 'none',
        boxShadow: hovered ? `var(--shadow-sm), 0 0 0 1px ${accentColor}15` : 'none',
      }}
    >
      {/* Icon */}
      <div
        className="flex-shrink-0 rounded-xl flex items-center justify-center"
        style={{
          width: 40, height: 40,
          background: hovered ? `${accentColor}18` : 'var(--bg-subtle)',
          border: `1px solid ${hovered ? accentColor + '30' : 'var(--border)'}`,
          transition: 'all 0.15s',
        }}
      >
        <Music size={16} style={{ color: hovered ? accentColor : 'var(--text-4)', transition: 'color 0.15s' }} />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            className="truncate"
            style={{ color: 'var(--text-1)', fontWeight: 600, fontSize: 14, lineHeight: 1.3 }}
          >
            {song.title}
          </span>
          {song.youtube_url && (
            <button
              onClick={(e) => { e.stopPropagation(); openYouTube(song.youtube_url) }}
              className="flex-shrink-0 transition-transform hover:scale-125"
              title="Watch on YouTube"
            >
              <Youtube size={13} color="#FF0000" />
            </button>
          )}
        </div>
        <p className="truncate" style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 1 }}>{song.artist}</p>
        {song.source && (
          <p className="truncate italic" style={{ color: 'var(--text-4)', fontSize: 11, marginTop: 1 }}>
            from {song.source}
          </p>
        )}
        <div className="flex flex-wrap gap-1 mt-1.5">
          <Tag label={song.language} color={langColor} />
          <Tag label={song.category} color={catColor} />
        </div>
      </div>

      {/* Action */}
      <div className="flex-shrink-0">
        {inQueue ? (
          <div
            className="flex items-center gap-1.5 rounded-lg"
            style={{
              padding: '7px 12px',
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border)',
              color: 'var(--text-3)',
              fontWeight: 500,
              fontSize: 12,
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: accentColor }} />
            In queue
          </div>
        ) : (
          <button
            onClick={() => !disabled && onRequest(song)}
            disabled={disabled}
            className="btn-accent"
            style={{
              padding: '8px 16px',
              fontSize: 13,
              background: disabled ? 'var(--bg-subtle)' : `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)`,
              boxShadow: disabled ? 'none' : `0 3px 12px ${accentColor}35`,
              color: disabled ? 'var(--text-4)' : '#fff',
              border: disabled ? '1px solid var(--border)' : 'none',
            }}
          >
            {requestsClosed && !inQueue ? 'Closed' : 'Request'}
          </button>
        )}
      </div>
    </div>
  )
}
