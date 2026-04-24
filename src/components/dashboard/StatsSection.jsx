import { Star } from 'lucide-react'

export default function StatsSection({ songs, queueAll, accentColor }) {
  const totalSongs    = songs.filter(s => s.is_active).length
  const today         = new Date(); today.setHours(0, 0, 0, 0)
  const requestsToday = queueAll.filter(q => new Date(q.created_at) >= today).length
  const totalRequests = queueAll.length

  const countMap = {}
  queueAll.forEach(q => { countMap[q.song_id] = (countMap[q.song_id] || 0) + 1 })
  const topId   = Object.entries(countMap).sort((a, b) => b[1] - a[1])[0]?.[0]
  const topSong = topId ? songs.find(s => s.id === topId) : null

  const stats = [
    { emoji: '🎵', value: totalSongs,    label: 'Songs' },
    { emoji: '⚡', value: requestsToday, label: 'Today' },
    { emoji: '📊', value: totalRequests, label: 'All time' },
  ]

  return (
    <div className="rounded-2xl p-3" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
      <div className="grid grid-cols-3 gap-2 mb-2.5">
        {stats.map(({ emoji, value, label }) => (
          <div key={label}
            className="flex flex-col items-center p-2.5 rounded-xl text-center"
            style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
            <span className="text-base mb-1">{emoji}</span>
            <p style={{ color: 'var(--text-1)', fontWeight: 800, fontSize: 18, lineHeight: 1 }}>{value}</p>
            <p style={{ color: 'var(--text-4)', fontSize: 10, marginTop: 2 }}>{label}</p>
          </div>
        ))}
      </div>
      {topSong && (
        <div className="flex items-center gap-2 p-2.5 rounded-xl"
          style={{ background: `${accentColor}0c`, border: `1px solid ${accentColor}20` }}>
          <Star size={11} style={{ color: accentColor, flexShrink: 0 }} />
          <p className="truncate" style={{ color: 'var(--text-2)', fontSize: 11 }}>
            Top: <span style={{ color: 'var(--text-1)', fontWeight: 600 }}>{topSong.title}</span>
          </p>
        </div>
      )}
    </div>
  )
}
