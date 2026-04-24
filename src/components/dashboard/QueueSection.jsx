import { useState } from 'react'
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Play, SkipForward, Trash2, Youtube, AlertTriangle, Zap, Star, ChevronUp, ChevronDown } from 'lucide-react'
import { openYouTube } from '../../lib/youtube'
import { parsePriority, bitsLabel, BITS, POINTS } from '../../lib/bitsUtils'
import Modal from '../shared/Modal'

function PriorityBadge({ parsed }) {
  if (parsed.type === 'bits') return (
    <span className="flex items-center gap-0.5 flex-shrink-0" style={{
      background: BITS.bg, color: BITS.text, border: `1px solid ${BITS.border}`,
      borderRadius: 99, fontSize: 10, fontWeight: 700, padding: '1px 6px',
    }}>
      <Zap size={9} /> {bitsLabel(parsed.bits)}
    </span>
  )
  if (parsed.type === 'points') return (
    <span className="flex items-center gap-0.5 flex-shrink-0" style={{
      background: POINTS.bg, color: POINTS.text, border: `1px solid ${POINTS.border}`,
      borderRadius: 99, fontSize: 10, fontWeight: 700, padding: '1px 6px',
    }}>
      <Star size={9} /> Channel Points
    </span>
  )
  return null
}

function SortableRow({ item, index, total, onPlayNow, onSkip, onRemove, onMoveUp, onMoveDown, accentColor }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  const [confirmRemove, setConfirmRemove] = useState(false)
  const song = item.songs
  const parsed = parsePriority(item.note)
  const { bits, note: displayNote } = parsed
  const pStyle = parsed.type === 'bits' ? BITS : parsed.type === 'points' ? POINTS : null

  return (
    <div
      ref={setNodeRef}
      className="flex items-center gap-2.5 p-2.5 rounded-xl group transition-all"
      style={{
        transform: CSS.Transform.toString(transform), transition,
        opacity: isDragging ? 0.5 : 1,
        background: isDragging ? 'var(--bg-elevated)' : pStyle ? pStyle.bg : 'var(--bg-subtle)',
        border: isDragging ? `1px solid ${accentColor}35` : pStyle ? `1px solid ${pStyle.border}` : '1px solid var(--border)',
        boxShadow: isDragging ? 'var(--shadow-md)' : pStyle ? pStyle.glow : 'none',
        zIndex: isDragging ? 10 : 'auto',
      }}
    >
      <div
        {...attributes}
        {...listeners}
        className="drag-handle flex-shrink-0 rounded-lg p-0.5 transition-colors"
        style={{ color: 'var(--text-4)' }}
      >
        <GripVertical size={13} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="truncate" style={{ color: 'var(--text-1)', fontWeight: 600, fontSize: 13 }}>
            {song?.title}
          </span>
          {song?.youtube_url && (
            <button onClick={() => openYouTube(song.youtube_url)} className="flex-shrink-0">
              <Youtube size={11} color="#FF0000" />
            </button>
          )}
          <PriorityBadge parsed={parsed} />
        </div>
        <p className="truncate" style={{ color: 'var(--text-3)', fontSize: 12 }}>{song?.artist}</p>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          <span style={{ color: 'var(--text-4)', fontSize: 11 }}>👤 {item.requester_name}</span>
          {displayNote && <span className="truncate" style={{ color: 'var(--text-4)', fontSize: 11 }}>· "{displayNote}"</span>}
          <span className="ml-auto flex-shrink-0" style={{ color: 'var(--text-4)', fontSize: 10 }}>
            {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-0.5 flex-shrink-0">
        <div className="flex flex-col gap-0.5 mr-0.5">
          <button
            onClick={() => onMoveUp(index)}
            disabled={index === 0}
            title="Move Up"
            className="w-5 h-5 rounded flex items-center justify-center transition-all hover:scale-110 disabled:opacity-20 disabled:cursor-not-allowed"
            style={{ background: 'var(--bg-elevated)', color: 'var(--text-3)', border: '1px solid var(--border)' }}
          >
            <ChevronUp size={10} />
          </button>
          <button
            onClick={() => onMoveDown(index)}
            disabled={index === total - 1}
            title="Move Down"
            className="w-5 h-5 rounded flex items-center justify-center transition-all hover:scale-110 disabled:opacity-20 disabled:cursor-not-allowed"
            style={{ background: 'var(--bg-elevated)', color: 'var(--text-3)', border: '1px solid var(--border)' }}
          >
            <ChevronDown size={10} />
          </button>
        </div>
        <button
          onClick={() => onPlayNow(item)}
          title="Play Now"
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-all hover:scale-110"
          style={{ background: 'rgba(34,197,94,0.12)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.18)' }}
        >
          <Play size={11} />
        </button>
        <button
          onClick={() => onSkip(item.id)}
          title="Skip"
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-all hover:scale-110"
          style={{ background: 'rgba(251,191,36,0.12)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.18)' }}
        >
          <SkipForward size={11} />
        </button>
        {confirmRemove ? (
          <div className="flex items-center gap-1">
            <button onClick={() => onRemove(item.id)}
              className="px-2 py-1 rounded-lg text-xs font-bold transition-all hover:scale-105"
              style={{ background: 'rgba(248,113,113,0.2)', color: '#f87171', border: '1px solid rgba(248,113,113,0.3)', fontSize: 11 }}>
              Remove
            </button>
            <button onClick={() => setConfirmRemove(false)}
              className="w-6 h-6 rounded-lg flex items-center justify-center transition-all hover:scale-110"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-4)', fontSize: 11 }}>
              ✕
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmRemove(true)}
            title="Remove"
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all hover:scale-110"
            style={{ background: 'rgba(248,113,113,0.12)', color: '#f87171', border: '1px solid rgba(248,113,113,0.18)' }}
          >
            <Trash2 size={11} />
          </button>
        )}
      </div>
    </div>
  )
}

export default function QueueSection({ queue, onPlayNow, onSkip, onRemove, onReorder, onMoveUp, onMoveDown, onClearAll, accentColor }) {
  const [clearConfirm, setClearConfirm] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    const oi = queue.findIndex(q => q.id === active.id)
    const ni = queue.findIndex(q => q.id === over.id)
    onReorder(arrayMove(queue, oi, ni))
  }

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
    >
      <div
        className="flex items-center justify-between px-4 py-3"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <h3 style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: 15 }}>Queue</h3>
          <span
            className="px-2 py-0.5 rounded-full"
            style={{ background: `${accentColor}18`, color: accentColor, fontWeight: 700, fontSize: 12 }}
          >
            {queue.length}
          </span>
        </div>
        {queue.length > 0 && (
          <button
            onClick={() => setClearConfirm(true)}
            className="text-xs px-2.5 py-1.5 rounded-lg transition-all hover:opacity-80"
            style={{ color: '#f87171', background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.18)', fontWeight: 600, fontSize: 12 }}
          >
            Clear All
          </button>
        )}
      </div>

      <div className="p-3">
        {queue.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2">
            <div className="text-2xl">🎶</div>
            <p style={{ color: 'var(--text-4)', fontSize: 13 }}>Queue is empty</p>
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={queue.map(q => q.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-1">
                {queue.map((item, index) => (
                  <SortableRow
                    key={item.id}
                    item={item}
                    index={index}
                    total={queue.length}
                    onPlayNow={onPlayNow}
                    onSkip={onSkip}
                    onRemove={onRemove}
                    onMoveUp={onMoveUp}
                    onMoveDown={onMoveDown}
                    accentColor={accentColor}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      <Modal open={clearConfirm} onClose={() => setClearConfirm(false)} title="Clear Queue?" size="sm">
        <div className="space-y-4">
          <div
            className="flex items-start gap-2.5 p-3 rounded-xl"
            style={{ background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.18)' }}
          >
            <AlertTriangle size={14} className="text-red-400 mt-0.5 flex-shrink-0" />
            <p style={{ color: '#f87171', fontSize: 13 }}>
              Remove all <strong>{queue.length}</strong> pending requests? This can't be undone.
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setClearConfirm(false)} className="btn-ghost flex-1">Cancel</button>
            <button
              onClick={() => { onClearAll(); setClearConfirm(false) }}
              className="flex-1 py-2 rounded-xl text-sm font-700 text-white"
              style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', fontWeight: 700, fontSize: 13 }}
            >
              Clear All
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
