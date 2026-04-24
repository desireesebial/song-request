import { Youtube, ChevronDown, ChevronUp, Zap, Star } from 'lucide-react'
import { openYouTube } from '../../lib/youtube'
import { parsePriority, bitsLabel, BITS, POINTS } from '../../lib/bitsUtils'

function PriorityBadge({ parsed }) {
  if (parsed.type === 'bits') return (
    <span className="flex items-center gap-0.5" style={{
      background: BITS.bg, color: BITS.text, border: `1px solid ${BITS.border}`,
      borderRadius: 99, fontSize: 10, fontWeight: 700, padding: '1px 6px',
    }}>
      <Zap size={9} /> {bitsLabel(parsed.bits)}
    </span>
  )
  if (parsed.type === 'points') return (
    <span className="flex items-center gap-0.5" style={{
      background: POINTS.bg, color: POINTS.text, border: `1px solid ${POINTS.border}`,
      borderRadius: 99, fontSize: 10, fontWeight: 700, padding: '1px 6px',
    }}>
      <Star size={9} /> Points
    </span>
  )
  return null
}

function QueueItem({ item, index, accentColor }) {
  const parsed  = parsePriority(item.note)
  const isFirst = index === 0
  const pStyle  = parsed.type === 'bits' ? BITS : parsed.type === 'points' ? POINTS : null

  return (
    <div
      className="flex items-start gap-2.5 rounded-xl transition-all"
      style={{
        padding: '10px 12px',
        background: isFirst ? `${accentColor}0e` : pStyle ? pStyle.bg : 'var(--bg-subtle)',
        border: `1px solid ${isFirst ? accentColor + '28' : pStyle ? pStyle.border : 'var(--border)'}`,
      }}
    >
      {/* Position badge */}
      <div
        className="flex-shrink-0 rounded-lg flex items-center justify-center text-center mt-0.5"
        style={{
          width: 26, height: 26,
          background: isFirst ? `linear-gradient(135deg, ${accentColor}, ${accentColor}bb)` : pStyle ? pStyle.bg : 'var(--bg-elevated)',
          color: isFirst ? '#fff' : pStyle ? pStyle.text : 'var(--text-4)',
          fontWeight: 800, fontSize: 11,
          boxShadow: isFirst ? `0 2px 8px ${accentColor}35` : pStyle ? pStyle.glow : 'none',
        }}
      >
        {index + 1}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1">
          <span className="truncate" style={{ color: 'var(--text-1)', fontWeight: 600, fontSize: 13 }}>
            {item.songs?.title}
          </span>
          {item.songs?.youtube_url && (
            <button onClick={() => openYouTube(item.songs.youtube_url)} className="flex-shrink-0">
              <Youtube size={11} color="#FF0000" />
            </button>
          )}
        </div>
        <p className="truncate" style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 1 }}>{item.songs?.artist}</p>
        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
          <PriorityBadge parsed={parsed} />
          <span style={{ color: 'var(--text-4)', fontSize: 11 }}>👤 {item.requester_name}</span>
        </div>
      </div>
    </div>
  )
}

export default function QueuePanel({ queue, accentColor, isOpen, onToggle, isMobile }) {
  const panelContent = (
    <div className="space-y-1.5">
      {queue.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2 text-center">
          <div className="text-3xl">🎶</div>
          <p style={{ color: 'var(--text-3)', fontWeight: 600, fontSize: 13 }}>Queue is empty</p>
          <p style={{ color: 'var(--text-4)', fontSize: 12 }}>Be the first to request!</p>
        </div>
      ) : (
        queue.map((item, i) => (
          <QueueItem key={item.id} item={item} index={i} accentColor={accentColor} />
        ))
      )}
    </div>
  )

  const header = (
    <span style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 15 }}>
      Queue{' '}
      <span
        style={{
          background: `${accentColor}18`,
          color: accentColor,
          fontWeight: 700,
          fontSize: 11,
          padding: '2px 8px',
          borderRadius: 99,
          marginLeft: 4,
        }}
      >
        {queue.length}
      </span>
    </span>
  )

  if (isMobile) {
    return (
      <div
        className="fixed bottom-0 left-0 right-0 z-40 bottom-sheet"
        style={{
          background: 'var(--bg-elevated)',
          borderTop: '1px solid var(--border)',
          borderRadius: '20px 20px 0 0',
          maxHeight: '65vh',
          transform: isOpen ? 'translateY(0)' : 'translateY(calc(100% - 58px))',
          backdropFilter: 'blur(20px)',
        }}
      >
        <div className="flex flex-col items-center pt-2.5 pb-1">
          <div className="w-8 h-1 rounded-full mb-2" style={{ background: 'var(--border-input)' }} />
          <button onClick={onToggle} className="w-full flex items-center justify-between px-4 py-1.5">
            {header}
            {isOpen
              ? <ChevronDown size={16} style={{ color: 'var(--text-3)' }} />
              : <ChevronUp size={16} style={{ color: 'var(--text-3)' }} />}
          </button>
        </div>
        <div className="overflow-y-auto px-3 pb-6" style={{ maxHeight: 'calc(65vh - 62px)' }}>
          {panelContent}
        </div>
      </div>
    )
  }

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', backdropFilter: 'blur(12px)' }}
    >
      <div
        className="flex items-center px-4 py-3"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        {header}
      </div>
      <div className="p-3 overflow-y-auto" style={{ maxHeight: 480 }}>
        {panelContent}
      </div>
    </div>
  )
}
