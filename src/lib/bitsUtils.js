/**
 * Priority system:
 *   1 = Bits       → note prefix [💎N]  e.g. [💎500] hi
 *   2 = Channel Pts → note prefix [🎯]  e.g. [🎯] hi
 *   3 = Normal      → no prefix
 */

export function parsePriority(note) {
  if (!note) return { type: 'normal', bits: 0, note: '', priority: 3 }

  const bitsMatch = note.match(/^\[💎(\d+)\](.*)/)
  if (bitsMatch) return { type: 'bits', bits: parseInt(bitsMatch[1]), note: bitsMatch[2].trim(), priority: 1 }

  const pointsMatch = note.match(/^\[🎯\](.*)/)
  if (pointsMatch) return { type: 'points', bits: 0, note: pointsMatch[1].trim(), priority: 2 }

  return { type: 'normal', bits: 0, note, priority: 3 }
}

// Backward-compat alias used in existing components
export function parseBits(note) {
  const p = parsePriority(note)
  return { bits: p.bits, note: p.note }
}

export function withBitsNote(bits, note) {
  if (!bits || bits <= 0) return note || null
  return `[💎${bits}]${note ? ` ${note}` : ''}`
}

export function withPointsNote(note) {
  return `[🎯]${note ? ` ${note}` : ''}`
}

export function bitsLabel(bits) {
  if (bits >= 10000) return `${(bits / 1000).toFixed(0)}K bits`
  if (bits >= 1000)  return `${(bits / 1000).toFixed(1)}K bits`
  return `${bits} bits`
}

export const BITS = {
  bg:     'rgba(245,158,11,0.12)',
  border: 'rgba(245,158,11,0.28)',
  text:   '#f59e0b',
  glow:   '0 0 14px rgba(245,158,11,0.22)',
}

export const POINTS = {
  bg:     'rgba(139,92,246,0.12)',
  border: 'rgba(139,92,246,0.28)',
  text:   '#8b5cf6',
  glow:   '0 0 14px rgba(139,92,246,0.22)',
}

export function priorityStyle(type) {
  if (type === 'bits')   return BITS
  if (type === 'points') return POINTS
  return null
}
