import { Youtube, ExternalLink, Link2Off } from 'lucide-react'
import { openYouTube } from '../../lib/youtube'

export default function YouTubePanel({ queue }) {
  const upcoming = queue.slice(0, 5)

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
      <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(255,0,0,0.10)', border: '1px solid rgba(255,0,0,0.18)' }}>
          <Youtube size={12} color="#FF0000" />
        </div>
        <h3 style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 13 }}>Up Next</h3>
        <span className="ml-auto" style={{ color: 'var(--text-4)', fontSize: 11 }}>quick-open</span>
      </div>

      <div className="p-3 space-y-1">
        {upcoming.length === 0 ? (
          <p className="text-sm text-center py-3" style={{ color: 'var(--text-4)', fontSize: 12 }}>No upcoming songs</p>
        ) : (
          upcoming.map((item, i) => {
            const song = item.songs
            const hasLink = !!song?.youtube_url
            return (
              <div key={item.id}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg transition-all"
                style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-4)', fontWeight: 800, fontSize: 11, width: 14, textAlign: 'center', flexShrink: 0 }}>{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="truncate" style={{ color: 'var(--text-1)', fontWeight: 600, fontSize: 12 }}>{song?.title}</p>
                  <p className="truncate" style={{ color: 'var(--text-4)', fontSize: 11 }}>{song?.artist}</p>
                </div>
                {hasLink ? (
                  <button onClick={() => openYouTube(song.youtube_url)}
                    className="flex-shrink-0 flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-700 text-white transition-all hover:opacity-85"
                    style={{ background: '#FF0000', fontWeight: 700, fontSize: 11, boxShadow: '0 2px 6px rgba(255,0,0,0.25)' }}>
                    <ExternalLink size={9} /> Open
                  </button>
                ) : (
                  <span className="flex items-center gap-1 flex-shrink-0" style={{ color: 'var(--text-4)', fontSize: 11 }}>
                    <Link2Off size={10} />
                  </span>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
